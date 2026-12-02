# Soft Navigation: One Router Context for the Family

An in-site jump either swaps the page in place or it is a full navigation —
and every failure must land on the full navigation, never on a dead page.
The family has ONE soft-navigation context: hikari's
`runtime/softNavigation.ts`. Every MPA host that wants white-flash-free
jumps — the lagrange docs shell today, any future host runtime — installs
it, wires two callbacks, and never rolls its own fetch/swap/fallback
sequence.

## The fallback ladder

Soft navigation is an optimization, never a correctness dependency. Every
failure lands on a full browser navigation (the plain MPA path):

- **Pre-install** — a programmatic `navigateTo` before the host booted
  rides `location.assign`.
- **The gate** — a URL that is not a same-origin document (cross-origin,
  non-`.html`) rides the plain navigation at its own gate.
- **Fetch/parse failure** — the old page is still live; `location.assign`
  re-navigates.
- **A failed swap after teardown** (vanished shell mount, throwing
  update callback whose retry also fails) — `location.assign` is the
  honest exit: the target page's own boot recovery then runs against a
  fresh document.
- **A mount failure after the swap** — also `location.assign`. The old
  behavior (log and move on) left "URL advanced, page dead": the boot
  contract had already run on a document that could no longer satisfy
  it, and nothing would ever recover. A fresh load re-runs the whole
  contract.

## The commit ordering is load-bearing

Under a View Transition the update callback — and therefore the DOM swap —
is DEFERRED. Pushing history and re-running the host's mount before
`updateCallbackDone` settles hydrates the OLD markup: the reader sees the
new content with nothing wired, strictly worse than the white flash this
router removes. The pipeline awaits `updateCallbackDone` BEFORE
`pushState` + `rerun` (measured in real Chromium; the defect survived six
all-green review rounds in lagrange #224 because happy-dom has no View
Transition).

A RESOLVED `updateCallbackDone` says "the callback ran", not "the swap
landed" — a vanished shell makes the swap return false inside a perfectly
resolved transition. The callback's verdict crosses the await, and a
failed commit re-hands to the fallback ladder.

## The one context

`installSoftNavigation(host, options)` installs the pipeline once per page
(a second install is a loud no-op: it warns and keeps the FIRST
registered host):

- `applyPayload(payload)` / `applyMarkup(markup)` — the two swap writers
  (real hosts keep the payload and the markup in different nodes).
  Returning false reports a vanished node; the router falls back rather
  than absorb the failure in place.
- `unmountPage()` — tears down the outgoing page's live app BEFORE any
  markup write.
- `rerun()` — brings the swapped document live. A rejection rides the
  fallback ladder.
- `select(doc)` — optional; extracts the pieces from the fetched
  document. The default reads `#lagrange-page-data` (payload) and `#app`
  (markup) — the docs-shell shapes.
- `applyMeta(doc)` — optional; the default writes `document.title`,
  `<html lang>` and the meta description from the fetched document. A
  soft navigation that leaves the old page's tab title and language
  behind is a defect (the lagrange #224 residual this default closes).
- `onPush()` — optional; the default scrolls the viewport to the top on
  a fresh navigation (back/forward entries restore their own scroll
  through the browser's `scrollRestoration`).
- `options.documentSuffix` — the soft-navigable pathname suffix,
  default `".html"`.

`navigateTo(href)` is the programmatic entry (sidebar links, locale
pickers): before install it rides `location.assign`; after install it
runs the same pipeline as a click. Interception excludes modifier-clicks,
non-primary buttons, `target` != `_self`, `download` links, ANY fragment
target — a pushState commit cannot deliver the fragment scroll (the
browser's hash-jump only runs on a real navigation), so fragment links
ride the full navigation, which handles the scroll natively — and
cross-origin / non-document hrefs.

The pipeline reports itself to the runtime registry
(`readHkRuntime("softNavigation")`) on install and pulses on every soft
navigation and every full-navigation fallback, so field occurrences are
countable.

## Who consumes it

- **The lagrange docs shell** — wires `applyPayload`/`applyMarkup` to its
  `#lagrange-page-data` script tag and `#app` mount point, `rerun` to its
  page setup, and imports `navigateTo` for the sidebar and locale
  picker. It holds no fetch/swap code of its own.
- **Any future MPA host** — imports the same module-scoped pipeline and
  holds the same fallback ladder, the same commit ordering, and the same
  interception gate.

## What does not belong

A host that imports `fetch` + `innerHTML` swap + `history.pushState` for
in-site jumps is a fork of the router: it re-learns the VT ordering, the
stale-navigation drops, and the fallback ladder the runtime already
handles, and re-arms the dead-page defect with every new caller. The
exception is a host boundary that cannot reach the bundle at all — and
that one copies the contract, loudly.
