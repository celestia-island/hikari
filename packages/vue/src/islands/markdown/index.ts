/**
 * `@tairitsu-island/markdown` — the markdown island.
 *
 * ONE implementation of "markdown source in, sanitised HTML out", shared by
 * the two renderers hikari ships:
 *
 *   * the Vue renderer (`HkMarkdownRenderer`) imports this module directly;
 *   * the Rust/WASM renderer WILL reach it through tairitsu's WIT import
 *     `island-markdown.render`, whose glue adapter
 *     (`packages/browser-glue/src/runtime/islandMarkdown.ts`) looks the module
 *     up in `globalThis.__TAIRITSU_ISLAND_MODULES__` and calls the same `render`
 *     — once a published `tairitsu-web` carries the binding. Until then the
 *     Rust mirror's GFM subset is a SEPARATE implementation that no WIT path
 *     reaches (see PR #1925, Known limits).
 *
 * The contract the adapter holds this module to is exactly one SYNC function:
 *
 *     render(src: string): string
 *
 * A non-string return (including a Promise) is a contract violation the adapter
 * answers `err` for; an empty string is a legitimate render (an empty
 * document). There are no options, no container handle and no event channel —
 * adding any of them requires widening the WIT first, not this file.
 *
 * ZERO FRAMEWORK DEPENDENCIES: it imports `marked` and `dompurify` (the same
 * majors the Vue side pinned) and NOTHING from `packages/vue`,
 * `packages/components`, `vue` itself, or `./scheme`'s callers — that is what
 * makes it loadable in a plain Node realm, which is what lets the contract gate
 * render the corpus through it without a browser.
 *
 * TWO MODULES in the shipped import graph, not one: this renderer, and
 * `./scheme.ts` (the shared
 * dangerous-URL rule, which `runtime/hyperlink.ts` also imports — sharing it is
 * what removed the duplication a drift test could not police). Everything else
 * the island owns — the parse, the sanitiser policy, the fence-language
 * whitelist, the mermaid carrier — is in THIS file, and that is deliberate: a
 * render module and a policy module would buy nothing and cost a cross-module
 * import for the privilege.
 *
 * It lives under `packages/vue/src/` — INSIDE the package that ships it — because
 * the repository publishes `packages/vue` as SOURCE: its `files` covers `src/`
 * and nothing outside it, so a module anywhere else would be an import no
 * consumer's build could resolve (the measured failure of this island's first
 * revision). Its two dependencies, `marked` and `dompurify`, resolve through
 * `packages/vue/node_modules` like every other import in this package.
 *
 * THE DOM. `marked` is pure string work, but DOMPurify needs a document. The
 * island resolves one at call time from `globalThis.window` — in a browser that
 * is the page, and in a Node lane the caller installs a shim before rendering
 * (`./domShim.ts`, which `scripts/island_contract.py` uses; the Vue suite has
 * vitest's own happy-dom document and needs no shim). No DOM is NOT a licence to
 * skip sanitising: `render` THROWS, and the adapter reports the message as `err`
 * rather than handing back unsanitised HTML.
 */

import type { Renderer, Tokens } from "marked";
import type DOMPurifyFactory from "dompurify";

// ---------------------------------------------------------------------------
// The URL policy
// ---------------------------------------------------------------------------

/**
 * The dangerous-scheme rule is NOT restated here: it lives in `./scheme.ts`,
 * which imports nothing, and `runtime/hyperlink.ts` imports the same rule.
 *
 * The history is worth keeping, because it is why the shape changed. The rule
 * used to be duplicated — importing from the Vue package would break the island's
 * "loads in a plain Node realm" property — and a `drift.test.ts` was written to
 * compare the copies. A reviewer then showed the ceiling of that design: the test
 * enumerated a fixed list of schemes, so adding `|jar` to ONE copy left all 21
 * assertions green while the two predicates already disagreed about `jar:`. A
 * sampled comparison cannot see a set grow.
 *
 * A shared module cannot drift at all, which is stronger than a test that notices
 * drift. Re-exported so existing importers of the island keep working.
 */
// Extension-less on purpose: that is what the package's own TypeScript settings
// and its bundler expect. The contract gate imports this module in a plain Node
// ESM runtime, which does NOT guess extensions, so its resolve hook appends
// `.ts` for relative specifiers — the same hook that pins the engines.
import { isDangerousUrl } from "./scheme";

export { isDangerousUrl };

/**
 * The fence languages the code-block markup will carry.
 *
 * A language tag is interpolated into a class name and a visible label, so it is
 * whitelisted rather than escaped: a fence like ```ru"st``` must not reach
 * the markup as an attribute break. The character set and the 32-char ceiling are
 * the ones the Vue renderer has used since the perfsec follow-up;
 * `packages/components/src/display/markdown_renderer.rs`
 * (`markdown_language_is_safe`) mirrors the same rule for the SSR fallback.
 */
export function isSafeFenceLanguage(lang: string): boolean {
  if (typeof lang !== "string") return false;
  if (lang.length === 0 || lang.length > 32) return false;
  return /^[a-zA-Z0-9+#._-]+$/.test(lang);
}

// ---------------------------------------------------------------------------
// Host-provided engines (the hljs convention)
// ---------------------------------------------------------------------------

/**
 * The global a host installs its mermaid parser on. The island deliberately does
 * not import hikari's mermaid engine: it reads the same global the Vue side's
 * `getMermaidEngine()` reads. A test drives both names off one constant, so
 * renaming one without the other reds rather than silently disabling every
 * mermaid fence.
 */
export const MERMAID_ENGINE_GLOBAL = "hkMermaidParser";

interface Highlighter {
  highlight(code: string, options: { language?: string }): { value: string };
}

interface MermaidProbe {
  parse(source: string): unknown;
}

function realmGlobal(name: string): unknown {
  return (globalThis as unknown as Record<string, unknown>)[name];
}

/** The realm's mermaid engine, when a host installed one. */
function mermaidEngine(): MermaidProbe | null {
  const engine = realmGlobal(MERMAID_ENGINE_GLOBAL) as Partial<MermaidProbe> | undefined;
  return engine && typeof engine.parse === "function" ? (engine as MermaidProbe) : null;
}

function highlighter(): Highlighter | null {
  const hljs = realmGlobal("hljs") as Partial<Highlighter> | undefined;
  return hljs && typeof hljs.highlight === "function" ? (hljs as Highlighter) : null;
}

// ---------------------------------------------------------------------------
// The DOM plumbing
// ---------------------------------------------------------------------------

/**
 * The sanitise pass, memoised per realm.
 *
 * A fresh DOMPurify instance per render would rebuild its hook table and
 * element/attribute allow-lists every call, and a streamed reply renders on every
 * coalesced chunk. The instance is bound to the window it was created for, so the
 * memo is keyed by that window rather than being one module global: two realms in
 * one process (a test suite's happy-dom and a jsdom-in-Node lane, say) must not
 * share a purifier.
 */
const purifiers = new WeakMap<object, { sanitize(input: string): string }>();

interface DomRealm {
  window: object;
  parseHtml(html: string): Document;
}

/**
 * The realm this render runs in, or `null` when there is no DOM at all.
 *
 * Read at CALL time, not import time: a Node lane installs its shim on
 * `globalThis` before the first `render`, and a page may only have a document
 * once it boots.
 */
function currentRealm(): DomRealm | null {
  const scope = globalThis as unknown as {
    window?: { document?: unknown; DOMParser?: unknown };
    DOMParser?: unknown;
  };
  const win = scope.window;
  if (!win || typeof win !== "object" || !win.document) return null;
  const Parser =
    (typeof win.DOMParser === "function" ? win.DOMParser : undefined) ??
    (typeof scope.DOMParser === "function" ? scope.DOMParser : undefined);
  if (Parser === undefined) return null;
  return {
    window: win,
    parseHtml(html: string): Document {
      const parser = new (Parser as new () => {
        parseFromString(input: string, type: string): Document;
      })();
      return parser.parseFromString(html, "text/html");
    },
  };
}

function purifierFor(realm: DomRealm): { sanitize(input: string): string } {
  const cached = purifiers.get(realm.window);
  if (cached) return cached;
  // DOMPurify takes a `WindowLike` (the handful of constructors it calls), not a
  // `Window`: a happy-dom Window satisfies it at runtime but not in the type
  // system, and the cast is the honest way to say "this realm answers the
  // constructor probes below, verified by `isSupported` immediately after".
  if (purifyFactory === null) engine(); // throws the diagnosable "preload()" refusal
  const purify = purifyFactory!(realm.window as unknown as Parameters<typeof DOMPurifyFactory>[0]);
  // FAIL CLOSED. DOMPurify reports `isSupported === false` when it could not find
  // a usable DOM, and in that state `sanitize` returns its INPUT unchanged —
  // measured against a bare Node realm, where a hostile payload comes straight
  // back. Returning that as "sanitised HTML" is the one failure this island must
  // never have, so it is refused here instead.
  if (!purify.isSupported) {
    throw new Error(
      "@tairitsu-island/markdown: DOMPurify reports no usable DOM in this realm; " +
        "refusing to return unsanitised HTML",
    );
  }
  const bound = {
    sanitize: (input: string) =>
      purify.sanitize(input, {
        ...SANITISE_PROFILE,
      }),
  };
  purifiers.set(realm.window, bound);
  return bound;
}

/**
 * THE SANITISER PROFILE — deliberately narrower than DOMPurify's defaults.
 *
 * The defaults admit `form`, `input`, `button`, `select`, `textarea` and the
 * inline `style` attribute. None of those is markdown, and together they let
 * an author render a convincing full-page overlay with a fake "re-enter your
 * token" form — a reader's submission is NOT intercepted by the delegated
 * click handler (which claims only `a[href]`), so it POSTs and the host page
 * navigates away. That is phishing-grade, not script execution (the sweep
 * still removes every executable element and handler), but a markdown body is
 * prose and nothing here needs a form. `style` goes for the same reason: it
 * is how such an overlay is positioned. Inline code spans and fenced code
 * blocks (which the renderer marks up itself) are untouched.
 *
 * The profile is a module constant on purpose: it must be the SAME for every
 * realm and every render, and the island contract gate renders the corpus
 * through both routes against this one object.
 */
// `as const` would hand DOMPurify a readonly tuple, which its `Config` type
// refuses; the lists are never mutated, and the sweep reads them by join().
const SANITISE_PROFILE: { FORBID_TAGS: string[]; FORBID_ATTR: string[] } = {
  FORBID_TAGS: ["form", "input", "button", "select", "option", "optgroup", "textarea", "label", "fieldset", "legend", "datalist", "output", "progress", "meter"],
  FORBID_ATTR: ["style"],
};

/**
 * SECURITY: drop every surviving dangerous URL — and every executable element —
 * from the FINAL html.
 *
 * WHY THIS IS THE BRACES AND NOT A DUPLICATE OF DOMPurify. Two holes are measured,
 * not hypothesised:
 *
 *   1. `renderer.link` only sees marked's LINK tokens, so raw HTML written
 *      straight into the markdown (`<a href="javascript:…">`) rides
 *      `renderer.html` through to the sanitise pass.
 *   2. some environments' sanitisers do not remove an element that is not the
 *      FIRST node. Measured under happy-dom 20 (the environment the Vue suite
 *      runs in): `DOMPurify.sanitize("<script>alert(2)</script>")` gives
 *      `"alert(2)"` but `sanitize("a<script>alert(2)</script>")` gives the
 *      script element back VERBATIM. The pre-island pipeline produced exactly the
 *      same string for the same input, so this is not a regression — it is the
 *      "sanitiser is unreliable under some environments" case the renderer's own
 *      history already records (the perfsec follow-up), and the browser behaves
 *      correctly. But "the browser is fine" is not a property the module can
 *      rely on when its output is also consumed by a Node lane.
 *
 * So the sweep enforces the two things a sanitised document must never contain,
 * whatever path produced them: an executable ELEMENT (`script`, `style`,
 * `iframe`, `object`, `embed`, …) and a dangerous URL attribute. The element is
 * REMOVED entirely, the attribute is dropped and its element kept (the text stays
 * visible, the navigation face does not).
 *
 * KNOWN BLIND SPOT, shared with the pre-island pipeline (identical on master):
 * the URL sweep walks `a`/`area`/`img`, so an SVG `<use href="javascript:…">`
 * is not checked there. DOMPurify is the guard for that shape in a browser; this
 * sweep does not add a second one. Fixing it belongs in its own slice with its
 * own fixture — noted in PR #1925's Known limits rather than silently widened
 * here, because widening the sweep would change output bytes for shapes no case
 * in this corpus covers.
 */
function sweepDangerousMarkup(html: string, realm: DomRealm): string {
  try {
    const doc = realm.parseHtml(html);
    let swept = false;
    // Executable elements. `template` is included because its content is inert
    // until cloned, but a consumer that clones it would resurrect whatever the
    // sanitiser left inside.
    for (const element of [...doc.querySelectorAll("script, style, iframe, object, embed, template, base, link, meta")]) {
      element.remove();
      swept = true;
    }
    // The profile's vocabulary, enforced HERE and passed to the sanitiser too.
    // The sweep is the half that holds in EVERY realm: the measured happy-dom
    // unreliability applies to a per-call config (an `<input>` after a text
    // node comes back verbatim with the profile set), so in the Node lane the
    // sweep is the only enforcement and the config is unpinnable there. In a
    // browser DOMPurify honours the config, so the sanitiser is the first
    // line and this the second. A form element is
    // UNWRAPPED, not removed: its text (labels, button captions) is the
    // reader's content; only the element and its controls go.
    for (const element of [
      ...doc.querySelectorAll(
        SANITISE_PROFILE.FORBID_TAGS.join(","),
      ),
    ]) {
      if (element.tagName.toLowerCase() === "input") {
        element.remove();
      } else {
        element.replaceWith(...element.childNodes);
      }
      swept = true;
    }
    for (const element of [...doc.querySelectorAll("[style]")]) {
      element.removeAttribute("style");
      swept = true;
    }
    for (const anchor of [...doc.querySelectorAll("a[href], area[href]")]) {
      if (isDangerousUrl(anchor.getAttribute("href") ?? "")) {
        anchor.removeAttribute("href");
        swept = true;
      }
    }
    for (const image of [...doc.querySelectorAll("img[src]")]) {
      if (isDangerousUrl(image.getAttribute("src") ?? "")) {
        image.removeAttribute("src");
        swept = true;
      }
    }
    // Inline event handlers, whatever produced them (`onclick` on a raw HTML
    // block survives some parser/attribute combinations).
    for (const element of [...doc.querySelectorAll("*")]) {
      for (const name of element.getAttributeNames()) {
        if (/^on/i.test(name)) {
          element.removeAttribute(name);
          swept = true;
        }
      }
    }
    return swept ? doc.body.innerHTML : html;
  } catch {
    // A realm whose parser refuses this document still gets DOMPurify's output:
    // the sweep is defence in depth, and losing it must not lose the render.
    return html;
  }
}

// ---------------------------------------------------------------------------
// The render
// ---------------------------------------------------------------------------

/**
 * LAZY ENGINE LOADING — and it must stay lazy.
 *
 * WHY: a VALUE import here evaluates `marked` and `dompurify` the moment this
 * module is loaded, which puts both libraries on the initial payload of any
 * entry that reaches `HkMarkdownRenderer`. The pre-island renderer loaded them
 * lazily (`await Promise.all([ensureMarked(), ensureDOMPurify()])` on the first
 * non-plain parse); this restores exactly that behaviour.
 *
 * NOTE WHAT IS NOT CLAIMED: a value import here does NOT change a barrel-only
 * consumer's bundle, because that entry graph never reaches this module — it is
 * tree-shaken out, and measured byte-identical on the eager tree. The saving is
 * for entries that DO reach the renderer.
 *
 * WHAT IT ACTUALLY BUYS, measured on a `vite build --lib` bundle of this package
 * (minify off, `vue` external), and stated narrowly because the first revision of
 * this comment claimed more than the measurement supports:
 *
 *   * a consumer that does NOT import the markdown renderer pays NOTHING for this
 *     module either way. Importing `HkToast` from the root barrel produced a
 *     bundle whose bytes are IDENTICAL with and without this change, because the
 *     island is tree-shaken out of that entry graph entirely. (The 41,878 B /
 *     117,877 B often quoted for these two libraries are their SOURCE file sizes,
 *     not bundle bytes, and they were never in that bundle.)
 *   * a consumer that DOES import `HkMarkdownRenderer` gets the libraries as two
 *     separate dynamically-imported chunks — measured: `marked.esm-*.mjs` at
 *     52,180 B and `purify.es-*.mjs` at 74,343 B — instead of inlined into the
 *     entry. That defers ~126 KB off the initial payload for a page that has a
 *     markdown surface but has not rendered one yet.
 *   * and, unchanged from the pre-island renderer, importing this module does not
 *     touch `marked`'s module-global defaults.
 *
 * WHY `preload()` AND NOT A DYNAMIC IMPORT INSIDE `render`: `render` is
 * SYNCHRONOUS by contract — the WIT op it serves is synchronous, and the adapter
 * answers `err` for a thenable. So the modules cannot be awaited where they are
 * used; they are awaited ONCE, by whoever is about to render.
 *
 * WHO CALLS `preload()`, and what happens if nobody does:
 *   * `HkMarkdownRenderer.parse()` — already async, and it is the point where
 *     master used to load them;
 *   * `scripts/island_contract.py` — once, before the corpus;
 *   * a TAIRITSU HOST MUST AWAIT IT AFTER INSTALLING THIS ISLAND. tairitsu's
 *     install doors (`__TAIRITSU_ISLANDS__.install`, `installIslands`, and
 *     `loadComponent({ islands })`) are synchronous and do not await anything, so
 *     a host that installs and then immediately calls `render` through the WIT
 *     adapter gets a cold render. That is REPORTED, not silent: `render` throws a
 *     message naming `preload()`, the adapter turns it into the WIT `err` string,
 *     and the guest sees the reason instead of a blank card. A host that renders
 *     markdown should `await island.preload()` once at boot.
 */
let markedModule: typeof import("marked") | null = null;
let purifyFactory: (typeof import("dompurify"))["default"] | null = null;
let loading: Promise<void> | null = null;

/** Load the two engines. Idempotent and safe to await from several callers. */
export async function preload(): Promise<void> {
  if (markedModule !== null && purifyFactory !== null) return;
  if (loading === null) {
    loading = Promise.all([import("marked"), import("dompurify")])
      .then(([markedImport, purifyImport]) => {
        markedModule = markedImport;
        purifyFactory = purifyImport.default;
      })
      .finally(() => {
        loading = null;
      });
  }
  await loading;
}

/** True once `preload()` finished; `render` requires it. */
export function isReady(): boolean {
  return markedModule !== null && purifyFactory !== null;
}

/**
 * The marked instance this island parses through (see `markedInstance`).
 *
 * Kept as a named accessor rather than reaching for the export at each call site
 * so the "shared instance, per-call options" decision is written in one place.
 */
function engine(): typeof import("marked") {
  if (markedModule === null) {
    throw new Error(
      "@tairitsu-island/markdown: the markdown engines are not loaded. Await " +
        "\`preload()\` before calling \`render()\` — \`render\` is synchronous by " +
        "contract (the WIT op it serves is), so it cannot await them itself.",
    );
  }
  return markedModule;
}

function markedInstance(): typeof import("marked")["marked"] {
  // The SHARED instance from the module export, not a private \`new Marked()\`.
  // Two reasons, and the second is why this is not a preference:
  //
  //   1. it is what the pre-island renderer used, so \`marked.parse\` stays the
  //      observable "a full body render happened" counter that
  //      \`HkMarkdownRenderer.stream.test.tsx\` spies on (it counts parses to
  //      prove streaming coalesces) — a private instance would make the library
  //      uncountable from outside;
  //   2. options are passed PER CALL below instead of through
  //      \`marked.setOptions()\`, which is the part that must NOT happen at import
  //      time: \`setOptions\` mutates module-global state and would silently change
  //      how every other \`marked\` consumer in the page parses. Measured:
  //      \`marked.defaults\` is untouched when the options ride the parse call.
  return engine().marked;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tryHighlight(code: string, lang?: string): string {
  try {
    const hljs = highlighter();
    if (hljs) return hljs.highlight(code, { language: lang }).value;
  } catch {
    // A host highlighter that throws must not take the whole render down: the
    // escaped source is still a correct, unstyled code block.
  }
  return escapeHtml(code);
}

/**
 * One marked renderer, built per call.
 *
 * Built per call rather than shared: `marked.Renderer` instances carry the
 * overrides and marked passes the renderer as `this`, so a shared instance is
 * mutable state, not a function table — a cross-render leak waiting to happen.
 * The construction is cheap next to the parse.
 */
function buildRenderer(): Renderer {
  const renderer = new (engine().Renderer)();

  renderer.code = function ({ text, lang }: Tokens.Code): string {
    // A mermaid fence becomes a CARRIER block the renderer's consumer swaps for a
    // mounted diagram after the DOM settles. The carrier is a PRE, never a
    // wrapper DIV: a div leading the sanitised string is not universally kept by
    // the sanitise pass, while pre/code survive every observed shape.
    if (lang === "mermaid" && mermaidEngine()) {
      return `<pre class="hk-md-mermaid-src" data-mermaid="pending"><code>${escapeHtml(text)}</code></pre>`;
    }
    const highlighted = tryHighlight(text, lang);
    // The language tag is whitelisted before it is interpolated (depth in
    // defence: the DOMPurify pass is the primary guard, this keeps the raw
    // template safe on its own).
    const safeLang = isSafeFenceLanguage(lang ?? "") ? (lang as string) : "";
    const langAttr = safeLang ? ` language-${safeLang}` : "";
    const langLabel = safeLang ? `<span class="hk-md-code-lang">${safeLang}</span>` : "";
    return `<div class="hk-md-code-wrap"><div class="hk-md-code">${langLabel}<pre><code class="hljs${langAttr}">${highlighted}</code></pre></div></div>`;
  };

  // SECURITY: an anchor's HREF must never carry a script scheme. The delegated
  // click covers plain activation, but middle-click / "open in new tab" reads the
  // attribute directly, and the sanitiser is unreliable under some environments
  // (happy-dom strips odd shapes), so a dangerous href renders as an inert span
  // with NO href at all. Legit custom protocols (`vscode:`, …) keep their
  // attribute — the host's coordinator decides on click.
  renderer.link = function (this: Renderer, token: Tokens.Link): string {
    if (isDangerousUrl(token.href)) {
      const text = this.parser.parseInline(token.tokens);
      return `<span class="hk-md-link-neutralized" title="link removed: unsafe scheme">${text}</span>`;
    }
    return (engine().Renderer).prototype.link.call(this, token);
  };

  // Tables size to their content: a wide one pushes every ancestor's min-content
  // width past its box, and clipping hosts leave the far columns unreachable. Two
  // levels: `.hk-md-table-wrap` is the rail HOST, `.hk-md-table-scroll` is the
  // viewport that actually rails. Rail the TABLE itself — normal tables keep
  // their full-width layout; only a genuinely overflowing one grows the
  // horizontal scroll.
  renderer.table = function (this: Renderer, token: Tokens.Table): string {
    const inner = (engine().Renderer).prototype.table.call(this, token);
    return `<div class="hk-md-table-wrap"><div class="hk-md-table-scroll">${inner}</div></div>`;
  };

  // A GFM task item's checkbox is rendered as a SPAN, not marked's own
  // `<input disabled type="checkbox">`: the profile below forbids `input`
  // (a body author must not mount a form), and a blanket forbid would strip
  // every task list's state. The span carries the state as data and ARIA so
  // a reader's checkbox stays legible and assistive tech still reads it; it
  // is never interactive (a markdown body is read-only).
  renderer.checkbox = function (token: Tokens.Checkbox): string {
    const checked = token.checked ? " checked" : "";
    return `<span class="hk-md-task" role="checkbox" aria-checked="${token.checked ? "true" : "false"}"${checked}></span>`;
  };

  return renderer;
}

/**
 * Render markdown source to sanitised HTML.
 *
 * SYNCHRONOUS, and it must stay that way: the WIT op is synchronous, so a Promise
 * return would be a contract violation the adapter answers `err` for.
 * `marked.parse` is told `async: false` for the same reason.
 *
 * @throws when this realm has no DOM to sanitise in — never returns unsanitised
 *   markup.
 */
export function render(src: string): string {
  if (typeof src !== "string") {
    // The WIT face types this as `string`, so a non-string reaching here is a
    // caller bug rather than a document; refusing is how the adapter turns it
    // into a diagnosable `err` instead of a mysterious `[object Object]`.
    throw new TypeError(`@tairitsu-island/markdown: render(src) takes a string, got ${typeof src}`);
  }
  const realm = currentRealm();
  if (realm === null) {
    throw new Error(
      "@tairitsu-island/markdown: no DOM in this realm, so markdown cannot be sanitised; " +
        "install a document on globalThis.window before rendering",
    );
  }
  // Options ride the CALL, never `setOptions`: the module-global defaults must
  // stay exactly as the page found them.
  const raw = markedInstance().parse(src, {
    renderer: buildRenderer(),
    async: false,
    gfm: true,
    breaks: true,
  });
  const html = typeof raw === "string" ? raw : "";
  return sweepDangerousMarkup(purifierFor(realm).sanitize(html), realm);
}

/**
 * The module namespace shape a host installs under
 * `globalThis.__TAIRITSU_ISLAND_MODULES__`.
 *
 * The adapter reads `render` off whatever a host installs, so exporting the named
 * function above is already enough; this object exists so a host that installs
 * `import * as island` and a host that installs this default are the same thing
 * to the adapter.
 */
export default { render };
