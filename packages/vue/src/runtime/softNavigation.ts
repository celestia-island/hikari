/**
 * The family's ONE soft-navigation context (user direction 2026-12-02:
 * the docs shell's client-side router upstreams here — hosts stop owning
 * private fetch/swap/fallback sequences and mount this runtime instead).
 *
 * Framework-free on purpose: the lagrange docs shell wires it with two
 * host callbacks (unmount + rerun) today; any future host runtime imports
 * the same module-scoped pipeline, so every soft-navigating page shares
 * one interception gate, one commit ordering, one fallback ladder.
 *
 * WHAT IT DOES — one delegated click listener intercepts same-origin
 * document links, fetches the target page, and lets the host swap the two
 * stateful nodes — the page payload (`applyPayload`, the JSON the shell
 * re-reads) and the body markup (`applyMarkup`) — under
 * `history.pushState`; `popstate` runs the same path with push disabled.
 * The host's `rerun` hydrates the swapped markup AFTER the commit.
 *
 * SOFT NAVIGATION IS AN OPTIMIZATION, NEVER A CORRECTNESS DEPENDENCY.
 * Every failure lands on a full browser navigation (the plain MPA path),
 * never on a dead page:
 *
 *   - pre-install programmatic navigations ride `location.assign`;
 *   - non-soft-navigable URLs (cross-origin, non-document) ride the
 *     plain navigation at their own gate;
 *   - fetch/parse failure — the OLD page is still live — rides
 *     `location.assign`;
 *   - a vanished shell mount point or a failed re-swap AFTER the old page
 *     was torn down rides `location.assign` too (the one path where a
 *     fallback re-load is the honest exit: the target page's own boot
 *     recovery then runs against a fresh document);
 *   - a mount (`rerun`) failure after the swap rides `location.assign`
 *     as well — the old residual "URL advanced, page dead" shape dies
 *     here, because a fresh load of the target URL re-runs the whole
 *     boot contract the swapped document can no longer satisfy.
 *
 * THE COMMIT ORDERING IS LOAD-BEARING (lagrange #224 review round 8,
 * verified in real Chromium): under a View Transition the update callback
 * (and therefore the DOM swap) is DEFERRED. Pushing history and re-running
 * the host's mount before `updateCallbackDone` settles hydrates the OLD
 * markup — the reader sees the new content with nothing wired (strictly
 * worse than the white flash this router removes). The pipeline awaits
 * `updateCallbackDone` BEFORE `pushState` + `rerun`.
 */

import { reportHkRuntime } from "./registry";

/** Host-replaceable halves of the swap. The two writers are separate
 *  functions because real hosts keep the payload and the markup in
 *  different nodes (a JSON script tag vs the app mount point). */
export interface SoftNavigationSwap {
  /** Write the fetched page's payload JSON into the live document
   *  (the node the host shell re-reads on rerun). Return false when the
   *  payload node is gone — the swap then reports failure. */
  applyPayload(payload: string): boolean;
  /** Write the fetched page's body markup into the live document (the
   *  host's app mount point). Return false when the mount node is gone —
   *  the deploy-window shape (a cached page naming a swapped-out shell);
   *  the router then hands over to a full navigation instead of leaving
   *  a blank page whose URL already moved. */
  applyMarkup(markup: string): boolean;
}

/** Host lifecycle hooks plus the swap. `unmountPage` runs before the
 *  first markup write (a live Vue app owns the mount subtree); `rerun`
 *  hydrates the swapped document. `select` receives the parsed target
 *  document and returns the pieces the host knows how to swap — returning
 *  nullish means "this host cannot render that page" and rides the
 *  full-navigation fallback. */
export interface SoftNavigationHost extends SoftNavigationSwap {
  /** Tear down the outgoing page's live app BEFORE any markup write. */
  unmountPage(): void;
  /** Bring the swapped document live (hydrate the new markup). A
   *  rejection is NOT retried in place: the router falls back to a full
   *  navigation of the target URL (a fresh load re-runs the whole boot
   *  contract the failed mount abandoned). */
  rerun(): Promise<void>;
  /** Extract the host's pieces from the fetched document. The default
   *  reads `#lagrange-page-data` (payload) and `#app` (markup) — the
   *  docs-shell shapes. Hosts with different nodes replace this. */
  select?(doc: Document): { payload: string; markup: string } | null;
  /** Applied after a successful fresh navigation (push=true). The
   *  default scrolls the viewport to the top; back/forward entries
   *  restore their own scroll through the browser's scrollRestoration. */
  onPush?(): void;
  /** Metadata applied from the fetched document AFTER the swap lands
   *  (title, `<html lang>`, description). The default writes
   *  `document.title`, `document.documentElement.lang` and the meta
   *  description — the residual from lagrange #224 (a soft navigation
   *  used to leave the OLD page's tab title and language behind). */
  applyMeta?(doc: Document): void;
}

export interface SoftNavigationOptions {
  /** Only hrefs whose resolved pathname ends with this suffix are soft
   *  navigable (default `".html"` — the MPA docs shape). */
  documentSuffix?: string;
}

/** The pipeline's own view of the host: `select` defaults to the docs
 *  shapes, `applyMeta` defaults to title/lang/description, `onPush`
 *  defaults to scrolling to the top. */
interface ResolvedHost extends SoftNavigationHost {
  select(doc: Document): { payload: string; markup: string } | null;
  applyMeta(doc: Document): void;
  onPush(): void;
}

let installed = false;
let navSeq = 0;
// The host handoff, registered by installSoftNavigation. The programmatic
// `navigateTo` reads it (the click and popstate listeners close over their
// own `host` argument instead); `registeredSuffix` is the companion
// module-level knob both shapes read.
let registeredHost: ResolvedHost | null = null;

// Runtime-registry reporting (the "context of contexts"): reports itself
// on INSTALL (not at module init — importing the module must not claim an
// installed router) and pulses on every soft navigation and every
// full-navigation fallback, so field occurrences are countable from
// readHkRuntime("softNavigation").
let softNavs = 0;
let fullNavFallbacks = 0;
let softNavRuntime: ReturnType<typeof reportHkRuntime> | null = null;
function ensureSoftNavRuntime() {
  return (softNavRuntime ??= reportHkRuntime("softNavigation", {
    kind: "hook",
    description: "Client-side soft navigation: intercepts same-origin document links and swaps the page under the host's unmount/rerun handoff; every failure falls back to a full navigation.",
    read: () => ({ softNavs, fullNavFallbacks }),
  }));
}

/** Same-origin document-page hrefs only: documents under the site. */
function isSoftNavigable(anchor: HTMLAnchorElement, suffix: string): boolean {
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#")) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  try {
    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin) return false;
    // ANY fragment target rides the full navigation (the R2 fix): a
    // pushState commit cannot deliver the fragment scroll — the browser's
    // hash-jump only runs on a real navigation — so a cross-page
    // `guide.html#section` link soft-navigated to the top of the target
    // page. In-page anchors are included here by the same token (an
    // in-page anchor is not a navigation at all).
    if (url.hash) return false;
    if (!url.pathname.endsWith(suffix)) return false;
    return true;
  } catch {
    return false;
  }
}

/** The ONE interception+swap pipeline behind every soft navigation.
 *  Resolves when the new page is rendered (or the fallback rode). Throws
 *  never escape: failures land as full navigations by design. */
async function navigate(
  href: string,
  options: { push: boolean; host: ResolvedHost; suffix: string },
): Promise<void> {
  const seq = ++navSeq;
  const { push, host, suffix } = options;

  // Gate: callers must pass soft-navigable URLs — a passthrough shape
  // (external, non-document) rides the plain navigation instead of being
  // fetched-and-swapped (the same contract the click path enforces at
  // its own gate).
  try {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || !url.pathname.endsWith(suffix)) {
      location.assign(href);
      return;
    }
    // An in-page anchor is not a navigation at all (the R4 pocket: the
    // click gate excludes bare-`#` hrefs, but the programmatic entry
    // arrives here too). Same path + search with only a hash difference
    // resolves inside the LIVE document — the browser scrolls natively —
    // and the popstate leg uses this entry as well: a fragment traversal
    // (a.html#x ⇄ a.html#y) is a same-document scroll the browser
    // performs itself; fetching and swapping the identical page would be
    // pure waste.
    if (
      url.pathname === location.pathname &&
      url.search === location.search &&
      url.hash
    ) {
      return;
    }
    // Fresh navigations with a fragment ride the full navigation too
    // (same R2 reasoning as the click gate: pushState cannot deliver the
    // fragment scroll). The popstate leg skips this — back/forward
    // entries restore their own scroll through scrollRestoration (and
    // same-page fragment traversals already returned above).
    if (push && url.hash) {
      location.assign(href);
      return;
    }
  } catch {
    location.assign(href);
    return;
  }

  // Phase 1 — fetch and parse. Any failure here means the OLD page is
  // still live: fall back to the plain MPA navigation (soft navigation
  // is an optimization, never a correctness dependency).
  let payload: string;
  let markup: string;
  // The parsed target document, kept for the post-swap metadata pass
  // (title / lang / description live in its head).
  let parsed: Document | null = null;
  try {
    const response = await fetch(href, { headers: { accept: "text/html" } });
    if (!response.ok) throw new Error(`soft navigation fetch: ${response.status}`);
    const html = await response.text();
    if (seq !== navSeq) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const selected = host.select(doc);
    if (!selected) {
      throw new Error("soft navigation: fetched page is missing the app payload");
    }
    payload = selected.payload;
    markup = selected.markup;
    parsed = doc;
  } catch (err) {
    if (seq !== navSeq) {
      // A superseded navigation's failure is dropped (the newer one owns
      // the outcome) — but not silently: this is the one path whose whole
      // job is to rescue a failed load, so a 3am debugger must see that
      // it fired and why it stood down.
      console.warn("soft navigation: superseded navigation failed, dropping:", err);
      return;
    }
    console.error("soft navigation: fetch/parse failed, full navigation:", err);
    fullNavFallbacks++;
    softNavRuntime?.pulse();
    location.assign(href);
    return;
  }
  if (seq !== navSeq) return;

  // Phase 2 — commit. From here the old page is being replaced ON PURPOSE:
  // a swap-phase error is NEVER absorbed in place (the page would be dead
  // while the URL moved); every failure re-hands to a plain navigation —
  // a fresh load re-runs the whole boot contract the broken swap cannot
  // satisfy.
  host.unmountPage();
  // The swap writes the payload and the markup — NOTHING else. Scrolling
  // is not part of the swap: the default onPush ran here once, INSIDE the
  // View Transition callback (against the pre-push view, baked into the
  // captured frame) — R2 moved it next to the pushState below.
  const swap = (): boolean => {
    try {
      if (!host.applyPayload(payload)) return false;
      if (!host.applyMarkup(markup)) return false;
      return true;
    } catch (err) {
      console.error("soft navigation: swap failed:", err);
      return false;
    }
  };
  // ORDERING IS LOAD-BEARING (see the module head): `rerun` hydrates the
  // swapped markup in place (a hydrate-mode mount that TRUSTS the existing
  // markup). Under a View Transition the update callback is deferred, so
  // awaiting its `updateCallbackDone` BEFORE history/rerun is what
  // guarantees the new markup is on screen when the host mounts —
  // otherwise the host hydrates the OLD page's DOM and the committed page
  // is a dead, non-interactive document.
  const documentWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => {
      updateCallbackDone: Promise<void>;
    };
  };
  let committed = false;
  if (typeof documentWithVT.startViewTransition === "function") {
    // The callback's swap verdict has to cross the await: a RESOLVED
    // `updateCallbackDone` says "the callback ran", not "the swap landed"
    // (a vanished shell makes swap return false inside a perfectly
    // resolved transition).
    let callbackSwapped = false;
    try {
      await documentWithVT.startViewTransition(() => {
        // A superseded navigation must not swap: the transition was
        // already requested, so the callback still fires — but the page
        // belongs to the newer navigation now (the R2-found stale-commit
        // pocket; nothing below the await would have stopped it).
        if (seq !== navSeq) return;
        callbackSwapped = swap();
      }).updateCallbackDone;
      if (seq !== navSeq) return;
      committed = callbackSwapped;
    } catch (err) {
      // `updateCallbackDone` rejected (the update callback threw). The
      // outgoing app is already unmounted, so the page must not be left
      // blank: retry the swap once, and if that also fails, hand over to
      // a plain navigation.
      if (seq !== navSeq) return;
      console.error("soft navigation: view transition failed, swapping directly:", err);
      committed = swap();
    }
  } else {
    committed = swap();
  }
  if (!committed) {
    fullNavFallbacks++;
    softNavRuntime?.pulse();
    location.assign(href);
    return;
  }

  // The navigation is REAL from here on: counters pulse at commit (R2),
  // not at request — a superseded or failed navigation is not a soft
  // navigation the registry should count.
  softNavs++;
  softNavRuntime?.pulse();

  // Metadata follows the page the reader is now on (the #224 residual:
  // the tab title and `<html lang>` used to stay on the OLD page's
  // values). Applied AFTER the swap is committed, BEFORE the host's
  // mount — the host may read `document.title` while hydrating.
  if (parsed) {
    try {
      host.applyMeta(parsed);
    } catch {
      // A metadata write is cosmetic; it must never take the page down.
    }
  }

  if (push) {
    history.pushState({}, "", href);
    // Scroll AFTER the URL commit and OUTSIDE the transition callback:
    // the viewport moves to the page the URL now names. A throwing host
    // onPush is cosmetic — it must not unmount the commit.
    try {
      host.onPush();
    } catch {
      // Deliberately swallowed: scroll positioning never takes the page down.
    }
  }
  try {
    await host.rerun();
  } catch (err) {
    // The residual "URL advanced, page dead" shape dies here: a mount
    // failure on a swapped document cannot be recovered in place (the
    // boot contract already ran), so the honest exit is a fresh load of
    // the target URL — the browser re-runs the whole boot contract.
    console.error("soft navigation: mount failed, full navigation:", err);
    fullNavFallbacks++;
    softNavRuntime?.pulse();
    location.assign(href);
  }
}

/**
 * Programmatic soft navigation to a same-origin document URL — the entry
 * the host's own navigation surfaces use instead of
 * `window.location.assign`. Resolves when the new page is rendered (or
 * the fallback rode). Throws never escape: failures land as full
 * navigations by design.
 */
export async function navigateTo(href: string): Promise<void> {
  // A bare-`#` href is an in-page anchor, not a navigation (R4: the
  // pre-install assign would reload the page for a scroll the browser
  // performs natively). Same grace the click gate applies.
  if (href.startsWith("#")) return;
  if (!registeredHost) {
    // The host has not booted yet — ride the plain navigation.
    location.assign(href);
    return;
  }
  await navigate(href, {
    push: true,
    host: registeredHost,
    suffix: registeredSuffix,
  });
}

let registeredSuffix = ".html";

/** The default `applyMeta`: title + `<html lang>` + meta description —
 *  the three fields a soft navigation used to leave stale (the #224
 *  residual). Reads the fetched document, writes the live one. */
export function defaultApplyMeta(doc: Document): void {
  const title = doc.querySelector("head > title")?.textContent;
  if (title) document.title = title;
  const lang = doc.querySelector("html")?.getAttribute("lang");
  if (lang) document.documentElement.setAttribute("lang", lang);
  const description = doc
    .querySelector("meta[name=description]")
    ?.getAttribute("content");
  const liveDescription = document.querySelector("meta[name=description]");
  if (description && liveDescription) {
    liveDescription.setAttribute("content", description);
  }
}

/** The default `select`: the docs-shell shapes — the payload JSON script
 *  tag and the app mount point's inner markup. */
export function defaultSelect(
  doc: Document,
): { payload: string; markup: string } | null {
  const data = doc.getElementById("lagrange-page-data")?.textContent;
  const body = doc.getElementById("app")?.innerHTML;
  if (data == null || body == null) return null;
  return { payload: data, markup: body };
}

/**
 * Install the family soft-navigation pipeline: the delegated click gate,
 * the popstate runner, and the programmatic `navigateTo` handoff.
 * Idempotent — a second install is a no-op (one page, one router).
 */
export function installSoftNavigation(
  host: SoftNavigationHost,
  options: SoftNavigationOptions = {},
): void {
  if (installed) {
    // A silent no-op is indistinguishable from success: a host that boots
    // twice (a misplaced re-bootstrap, a dev-mode double mount) must see
    // WHY its second options never took effect (R2 — the registry's own
    // re-report warning is the house pattern).
    console.warn(
      "soft navigation: already installed on this page; keeping the FIRST registered host",
    );
    return;
  }
  installed = true;
  registeredSuffix = options.documentSuffix ?? ".html";
  const resolved: ResolvedHost = {
    ...host,
    select: host.select ?? defaultSelect,
    applyMeta: host.applyMeta ?? defaultApplyMeta,
    onPush: host.onPush ?? (() => window.scrollTo(0, 0)),
  };
  registeredHost = resolved;
  ensureSoftNavRuntime();

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest?.("a");
    if (!anchor) return;
    if (!isSoftNavigable(anchor, registeredSuffix)) return;
    event.preventDefault();
    void navigate(anchor.href, { push: true, host: resolved, suffix: registeredSuffix });
  });

  // Deliberate constraints: entries carry no state (pushState stores an
  // empty object), so scroll restoration relies on the browser's
  // scrollRestoration and per-entry payloads are out of scope for this
  // router.
  window.addEventListener("popstate", () => {
    void navigate(location.href, { push: false, host: resolved, suffix: registeredSuffix });
  });
}
