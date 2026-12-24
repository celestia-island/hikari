import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

import {
  isDangerousUrl,
  isSafeFenceLanguage,
  MERMAID_ENGINE_GLOBAL,
  preload,
  render,
} from "../../islands/markdown";

/**
 * The island loads `marked`/`dompurify` LAZILY (126,523 B of emitted chunks —
 * 52,180 + 74,343 — and most consumers never render markdown), and `render` is
 * synchronous by contract — so
 * a caller awaits `preload()` once. This suite is such a caller; the renderer
 * does the same in `renderMarkdown`, and the contract gate does it in its Node
 * driver. Awaiting here once is what keeps every case below synchronous.
 *
 * MUT:island-lazy-load — the lazy-load property is pinned in TWO real places, not
 * here: `hkMarkdownLazyLoad.test.ts` (a cold `render` refuses with a message
 * naming `preload()`) and `scripts/check_published_markdown_island.py`'s bundle
 * control (a renderer consumer gets the engines as separately-imported chunks).
 * This comment used to name a control that did not exist.
 */
beforeAll(async () => {
  await preload();
});

/**
 * The island module's own contract, asserted directly.
 *
 * WHAT THIS FILE IS FOR, given `scripts/island_contract.py` already renders the
 * whole corpus through this module: the gate compares the two ROUTES against
 * each other, so it can only ever prove they agree — not that either one
 * SANITISES. These tests pin the properties the gate deliberately does not:
 * that the output carries no active content, that an empty document is a
 * legitimate render rather than a failure, and that the module refuses to
 * produce HTML it could not sanitise.
 *
 * MUT:island-gate-is-blind — the gate compares the two routes to each other, so
 * deleting the sanitiser entirely would still leave it green; these tests are the
 * half that says the output is actually safe.
 */

const here = dirname(fileURLToPath(import.meta.url));
// `here` is packages/vue/src/components/__tests__ — two levels up is
// packages/vue/src, then into the island's own fixtures directory.
// MUT:island-corpus-path — pointing this constant one level off makes the suite
// fail at import (ENOENT) rather than silently testing nothing.
const CORPUS = join(here, "../../islands/markdown/fixtures/corpus.json");
/**
 * The engine module whose global name the island must match. Read as SOURCE
 * rather than imported: the assertion is about the pair of string literals
 * agreeing, and importing the module would let a refactor satisfy the test while
 * changing the name on both sides without a behaviour that still works (the
 * island does not call this module — it reads the global).
 */
// MUT:island-engine-source — this reads the engine's SOURCE rather than importing
// it; swapping to an import makes the assertion satisfy itself (both sides move
// together) and the engine-global control stops firing.
const ENGINE_SOURCE = join(here, "../../mermaid/engine.ts");

/**
 * The corpus LENGTH, pinned alongside `scripts/island_contract.py`'s name set.
 *
 * This suite reads the corpus file directly, so without a pin of its own a case
 * deleted from the file would silently shorten the loop below and the suite would
 * still pass. The pin here is a COUNT; the gate pins the NAMES. It was named
 * `EXPECTED_CASE_NAMES` and described as "mirrored from the gate's pin", which
 * claimed something it never did: a case RENAMED or REPLACED at the same count
 * stays green on both sides.
 */
const EXPECTED_CASE_COUNT = 46;


describe("the island's sanitiser", () => {
  // MUT:island-corpus-sanitised — bypassing the sweep (`render` returning
  // `sanitize(html)` directly) reds this case by name.
  it("strips every adversarial payload the corpus carries", () => {
    const corpus = JSON.parse(
      readFileSync(CORPUS, "utf-8"),
    ) as { cases: Array<{ name: string; src: string }> };
    // The corpus is the coverage; a case that disappears must not be a silent
    // narrowing just because this suite reads the file itself.
    expect(corpus.cases.length, "corpus case count").toBe(EXPECTED_CASE_COUNT);
    // The whole corpus, not a hand-picked subset: a case added to the corpus is
    // automatically subject to the "no active content survives" claim below.
    //
    // EVERY case runs here, including `adversarial-iframe-style`: happy-dom
    // fires a BACKGROUND fetch for an `<iframe>`'s `src` while parsing, and that
    // fetch fails for the corpus's non-resolving hostname — but it is async, it
    // does not touch the return value, and nothing asserts on it. (Measured:
    // 36 ms, output `"\n"`. An earlier revision skipped this case believing the
    // fetch was eager; it is not, and a skip keyed by name silently stopped
    // covering a renamed case.) The assertions are the point; the shim's noise
    // on stderr is not.
    //
    // MUT:island-no-case-skipped — the rendered-case COUNT below is bumped one per
    // `render`, so a name-keyed `continue` reds it by leaving the count short.
    // (The corpus-length pin above cannot see a skip: it counts the file, not the
    // renders. That distinction is why this counter exists.)
    // One increment per case that is actually RENDERED, so a skip inside the loop
    // shows up as a short count. Pinned against the corpus length at the end.
    let renderedCases = 0;
    for (const { name, src } of corpus.cases) {
      const html = render(src);
      // COUNTED AFTER THE RENDER, not before. The first version incremented first,
      // so a `continue` placed after the increment left every case unrendered and
      // the counter full — measured: 15/15 green with the render skipped.
      // MUT:island-count-after-render — moving this increment back above the
      // render re-opens that hole.
      renderedCases += 1;
      expect(html, name + " must not emit a script element").not.toMatch(/<script/i);
      expect(html, name + " must not emit an event handler").not.toMatch(/\son[a-z]+=/i);
      expect(html, name + " must not emit a javascript: URL").not.toMatch(/javascript:/i);
      expect(html, name + " must not emit a vbscript: URL").not.toMatch(/vbscript:/i);
      expect(html, name + " must not emit a data: URL").not.toMatch(/(?:src|href)\s*=\s*"\s*data:/i);
    }
    // The skip-detector: every case must have been rendered. A `continue` keyed
    // by name leaves this short without touching `corpus.cases.length`.
    expect(renderedCases, "every corpus case must be rendered").toBe(corpus.cases.length);
  });

  it("renders raw HTML through the sanitiser rather than passing it", () => {
    // The sanitiser is what makes an active payload inert. If it were skipped,
    // DOMPurify would not be in the pipeline at all and this would come back
    // verbatim.
    const html = render('<img src=x onerror="alert(1)"> and <script>alert(2)</script>');
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<script");
  });

  it("removes an executable element, not merely its attributes", () => {
    // MUT:island-sweep-removes-elements — dropping the executable-element pass
    // from `sweepDangerousMarkup` reds this case with the <script> element
    // present in the output (measured; the three sanitiser tests fail together).
    // MEASURED GAP (see the island's `sweepDangerousMarkup` docstring): a
    // sanitiser in some environments returns a non-leading <script> verbatim, and
    // the pre-island pipeline did too — so this asserts the island's OWN sweep,
    // not the sanitiser's behaviour. The element must be GONE, not emptied: an
    // emptied <script> is still a script node a later stage could re-arm.
    const html = render("before <script>alert(1)</script> after");
    expect(html).not.toMatch(/<script/i);
    expect(html).toContain("before");
    expect(html).toContain("after");
    // The same for an arbitrary element carrying an inline handler.
    const handler = render('<p onclick="alert(1)" onfocus="alert(2)">styled</p>');
    expect(handler).not.toMatch(/\son[a-z]+=/i);
    expect(handler).toContain("styled");
  });

  it("refuses the form and style vocabulary a fake overlay is built from", () => {
    // MUT:island-profile — rendering without SANITISE_PROFILE reds every
    // assertion here (DOMPurify's defaults admit form/input/button/select/
    // textarea and the style attribute). A markdown body is prose: a form
    // is how a body author would mount a full-page "re-enter your token"
    // overlay whose submission the delegated click handler never sees.
    const html = render(
      '<form action="/steal" method="post"><label for="t">Token</label>' +
        '<input id="t" name="token" type="password"><button type="submit">Go</button>' +
        "<select><option>a</option></select><textarea rows=2></textarea></form>" +
        '<p style="position:fixed;inset:0">overlay</p>',
    );
    for (const tag of ["form", "input", "button", "select", "option", "textarea", "label"]) {
      expect(html, tag).not.toContain("<" + tag);
    }
    expect(html).not.toMatch(/\sstyle=/i);
    // The words survive as text: the profile drops the elements, not the
    // reader's content, and the style attribute went with nothing else.
    expect(html).toContain("Token");
    expect(html).toContain("Go");
    expect(html).toContain("overlay");
    // `optgroup` is in the list too (DOMPurify's defaults admit it).
    expect(render("<select><optgroup label=\"g\"><option>a</option></optgroup></select>")).not.toContain("<optgroup");

    // The markdown vocabulary is untouched: a link, inline code, a fence and
    // a table all survive the narrower profile.
    const prose = render("**b** and `c` and [l](https://x.example/)\n\n```js\nlet x = 1;\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |");
    expect(prose).toContain("<strong>b</strong>");
    expect(prose).toContain("<code>c</code>");
    expect(prose).toContain('href="https://x.example/"');
    expect(prose).toContain("<table>");
  });

  it("keeps a GFM task list's state while forbidding input", () => {
    // MUT:island-task-checkbox — with marked's own checkbox renderer (an
    // `<input disabled type=checkbox>`), the profile strips it and both items
    // lose their state; the island's span renderer keeps it and never emits
    // an input. (Reach: the docs shell renders page bodies through this
    // island, and the guides carry task lists.)
    const html = render(["- [x] done", "- [ ] todo"].join(String.fromCharCode(10)));
    expect(html).not.toContain("<input");
    const boxes = html.match(/<span class="hk-md-task"[^>]*><\/span>/g) ?? [];
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toContain('aria-checked="true"');
    expect(boxes[0]).toMatch(/\schecked(=""|=checked)?[\s>]/);
    expect(boxes[1]).toContain('aria-checked="false"');
    expect(boxes[1]).not.toMatch(/\schecked/);
    // The items keep their text and their list-item shape (the sanitiser
    // may or may not keep a space between the span and the text).
    expect(html).toMatch(/<\/span>\s*done<\/li>/);
    expect(html).toMatch(/<\/span>\s*todo<\/li>/);
  });

  it("neutralises a dangerous link to an inert span with no href", () => {
    // The face that matters: no anchor at all, so middle-click and "open in new
    // tab" have nothing to read — not merely "the href was rewritten".
    const html = render("[me](javascript:alert(1))");
    expect(html).not.toContain("<a");
    expect(html).toContain("hk-md-link-neutralized");
    expect(html).toContain("me");
  });

  it("keeps a legitimate link and a custom scheme intact", () => {
    const web = render("[docs](https://docs.celestia.world/meta/cla.html)");
    expect(web).toContain('href="https://docs.celestia.world/meta/cla.html"');
    // A custom scheme is the HOST's to adjudicate, so the island must not strip
    // it — only the script-executing ones are the island's business.
    const vscode = render("[open](vscode://file/tmp/x)");
    expect(vscode).toContain("vscode://file/tmp/x");
  });
});

describe("the island's contract shape", () => {
  it("treats an empty string as a legitimate render", () => {
    // An empty document is HTML the guest asked for; the err arm is reserved for
    // failures, or "empty" would be indistinguishable from "broken".
    expect(render("")).toBe("");
  });

  it("is synchronous and returns a string", () => {
    const result = render("# title");
    expect(typeof result).toBe("string");
    // A thenable here would be a WIT contract violation; the adapter would
    // answer err for it, so the module must never produce one.
    // MUT:island-sync-contract — making `render` async reds this assertion, which
    // is the shape the WIT adapter answers `err` for.
    expect(typeof (result as unknown as { then?: unknown }).then).toBe("undefined");
  });

  it("refuses a non-string instead of coercing it", () => {
    // `String(undefined)` is "undefined" — a successful render of literal text,
    // which is exactly the silent-wrong-answer this refusal prevents.
    expect(() => render(undefined as unknown as string)).toThrow(/takes a string/);
    expect(() => render(42 as unknown as string)).toThrow(/takes a string/);
  });

  // MUT:island-fail-closed — removing the realm guard moves the failure EARLIER:
  // `currentRealm()` returns null, the next line dereferences `realm.window`, and
  // the caller gets a bare "Cannot read properties of null" TypeError instead of
  // the island's own sentence naming the missing DOM. This case reds either way;
  // what it protects is the DIAGNOSABLE message, not merely "it throws".
  it("refuses to render when the realm has no DOM", () => {
    // FAIL CLOSED: DOMPurify with no document returns its INPUT unchanged, so a
    // render that proceeded here would hand back unsanitised HTML. The island
    // must throw instead, and the adapter reports that message as err.
    const scope = globalThis as unknown as Record<string, unknown>;
    const saved = scope.window;
    try {
      delete scope.window;
      expect(() => render("# x")).toThrow(/no DOM|unsanitised/i);
    } finally {
      scope.window = saved;
    }
  });
});

describe("the URL predicate the renderer and the sweep share", () => {
  it("rejects every script-executing scheme", () => {
    for (const href of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "  javascript:alert(1)",
      "vbscript:msgbox(1)",
      "data:text/html,<script>alert(1)</script>",
      "file:///etc/passwd",
      "blob:https://app.example/uuid-1",
      "filesystem:https://app.example/temporary/x",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
    ]) {
      expect(isDangerousUrl(href), href).toBe(true);
    }
  });

  it("keeps http(s), mail, relative and custom schemes", () => {
    for (const href of [
      "https://docs.celestia.world/x",
      "mailto:security@celestia.world",
      "tel:+8610000000000",
      "cla.md",
      "#section",
      "vscode://file/x",
      "zoommtg://zoom.us/join?confno=1",
    ]) {
      expect(isDangerousUrl(href), href).toBe(false);
    }
  });
});

describe("the fence-language whitelist", () => {
  it("accepts the tags a fence really carries", () => {
    for (const lang of ["rust", "ts", "c++", "c#", "objective-c", "json5", "node.v2"]) {
      expect(isSafeFenceLanguage(lang), lang).toBe(true);
    }
  });

  it("rejects interpolation-shaped tags", () => {
    for (const lang of ['<script>alert(1)</script>', '" onload="alert(1)', "<img src=x>", "a b", "a=b", ""]) {
      expect(isSafeFenceLanguage(lang), lang).toBe(false);
    }
    expect(isSafeFenceLanguage("a".repeat(33))).toBe(false);
    expect(isSafeFenceLanguage("a".repeat(32))).toBe(true);
  });
});

describe("the host engines the island reads off the realm", () => {
  it("renders a mermaid fence as a carrier only when an engine is installed", () => {
    const fence = "\u0060\u0060\u0060";
    const source = ["# Doc", "", fence + "mermaid", "graph TD", fence, "", "tail"].join("\n");
    const scope = globalThis as unknown as Record<string, unknown>;
    try {
      // No engine: the ordinary code block, the exact economy the hljs
      // convention gives syntax highlighting.
      delete scope[MERMAID_ENGINE_GLOBAL];
      const plain = render(source);
      expect(plain).toContain("hk-md-code-wrap");
      expect(plain).not.toContain("hk-md-mermaid-src");

      // With an engine: the carrier block a renderer swaps for a mounted diagram.
      scope[MERMAID_ENGINE_GLOBAL] = { parse: () => ({}) };
      const carried = render(source);
      expect(carried).toContain("hk-md-mermaid-src");
      expect(carried).toContain('data-mermaid="pending"');
    } finally {
      delete scope[MERMAID_ENGINE_GLOBAL];
    }
  });

  // MUT:island-engine-global — renaming MERMAID_ENGINE_GLOBAL in
  // mermaid/engine.ts alone reds this case ("expected 'hkMermaidParser2' to be
  // 'hkMermaidParser'"); before the source read it stayed green.
  it("does not import hikari's mermaid engine, it reads the shared global", () => {
    // The name is the contract with `mermaid/engine.ts`: the island never imports
    // that module (it may not import from the Vue package at all), so the two
    // sides agree on a STRING. Asserting the island's literal alone would be a
    // tautology — renaming the engine's global while leaving the island alone
    // keeps such a test green and silently disables every mermaid fence. So the
    // opposite half is read out of the engine's own SOURCE.
    const engineSource = readFileSync(ENGINE_SOURCE, "utf-8");
    const declared = /MERMAID_ENGINE_GLOBAL\s*=\s*"([^"]+)"/.exec(engineSource);
    expect(declared, "mermaid/engine.ts must declare MERMAID_ENGINE_GLOBAL").not.toBeNull();
    expect(
      declared?.[1],
      "the island and mermaid/engine.ts must name the same global",
    ).toBe(MERMAID_ENGINE_GLOBAL);
  });
});
