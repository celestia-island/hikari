# Surface parity fixtures

One JSON file here is the SINGLE truth for both renderers: `batch1.surface.json`
is decoded by the Rust side (`packages/surface/examples/dump_fixture.rs`) and
imported by the Vue side (`packages/vue/src/surface/HkSurfaceHost.ssr.test.tsx`).
Neither renderer has its own sample any more — that is the whole point of the
file, because two hand-written samples can only ever prove that each renderer
is self-consistent.

## "Page-body equivalence", executably

Two renders of the same fixture are **page-body equivalent** when, after the
normalization below, their trees are **isomorphic**: the same element sequence at
every depth, the same tag names, the same `data-surface-node` seat on the same
node, the same attribute set (names AND values), the same class set, and the same
text — apart from the paths listed in `known-divergences.json`.

That is the whole definition. It is deliberately stricter than a screenshot diff
(which forgives a class rename that changes layout) and stricter than a string
diff on the raw markup (which fails on Vue's slot-comment protocol for reasons
that have nothing to do with the page).

### The normalization — the ONLY differences forgiven

| Step | What it removes | Why it is not page body |
| --- | --- | --- |
| comment nodes dropped | `<!--[-->`, `<!--]-->`, `<!---->` | Vue's SSR writes one per slot boundary; it is a serialization protocol, never an element a user sees |
| empty `style` dropped **(only)** | `style=""` | Vue writes it for an empty style object and it paints nothing. Every OTHER empty value (`disabled=""`, `hidden=""`, `aria-hidden=""`) is load-bearing and participates in the comparison |
| attributes compared as a SET | source order | attribute order carries no meaning |
| `class` split, sorted as a set | class-word ORDER | `.a.b` and `.b.a` cascade identically |
| text whitespace-collapsed, empty dropped | slot-boundary whitespace | Vue emits the indent between slot boundaries as text |
| `style` split on `;`, empty entries dropped, compared as an ORDERED sequence of `(name, value)` | the SEPARATOR convention only — Vue's SSR joins a style OBJECT and leaves a trailing semicolon, the vdom does not | both declare the same properties in the same order; a trailing `;` starts an empty declaration, which CSS ignores. **Order is KEPT** on purpose: `margin:0;margin-top:8px` and the reverse are different pages, because `margin` is a shorthand the later declaration resets. Reproducing the full cascade would need a shorthand/longhand table, so this over-reports a pure reordering of DISTINCT properties — a deliberate fail-safe, since a false positive is visible and a false green ships the page |

Nothing else is normalized — in particular tag and attribute NAMES keep their
original SPELLING. `html.parser` lowercases both, so a comparator that stored
what it was handed silently equated `viewBox` with `viewbox` (two different
attribute names, and `viewBox` is the SVG one). The original text is recovered
from the parser and compared, so a case difference between the two renderers is
a reported difference rather than a false green.

Everything else is compared exactly. In particular a **renamed class word**, a
**dropped or added attribute**, a **reordered or added element**, and a
**changed text or glyph** all fail. The comparator pins this itself:
`python3 scripts/surface_parity.py --selftest` runs its controls and prints the
count it actually executed (`selftest: OK (<n> controls)`) — the number is
derived from the calls, never written down here, because two earlier revisions
of this file quoted 15 and then 26 against 18 and 28 real ones.

The controls are: normalization POSITIVES (a class-word reordering, SSR slot
comments, an empty `style`, collapsible whitespace); CASE (a `viewBox` /
`viewbox` pair must FAIL, and so must an uppercase tag or attribute name);
PER-DIFFERENCE cases (on a listed path a changed tag, an added attribute,
changed text, a changed descendant, an extra child, a changed tail child, a
lying entry — all must still FAIL while the one recorded difference is
excused); the RATCHET (a recorded difference that stops occurring fails, and a
lying entry is reported stale rather than merely noticed as a diff); and the
DIGEST (every field of the tail encoder is deleted for real and a NAMED control
must go red, and two different trees must never collide). The GLYPH controls
drop or re-wrap a real svg element (the drag grip's circles, the row-actions
ellipsis, the loading ring): each must FAIL, because the comparator treats the
svg and its geometry children as page body, while attribute order inside that
svg stays normalized.

### `known-divergences.json` is a ratchet, not a skip list

Each entry names one normalized path and the **exact differences** it excuses
(`{"kind": "class", "rust": [...], "vue": [...]}`, and the `tag` / `attr` /
`text` / `children` shapes). The comparator still compares that path like every
other path — tag, class set, every attribute, text, whole subtree — and drops
ONLY a difference whose signature equals a recorded one. So a listed path can
still fail on anything its entry does not describe.

The recorded `rust` / `vue` values are what the match is made against, so an
entry that lies about what it excuses excuses nothing. And a recorded difference
that stops occurring makes its entry **STALE**, failing the check: an allowance
may not outlive the bug it documents.

Every entry present today is a **component-mirror** gap (the Rust mirror of a Vue
component in `packages/components`), not a surface-renderer gap: it is visible to
any caller of that component. Fixing one belongs to that component's own parity
work; this suite keeps it bounded and visible in the meantime.

## Where this definition ends: glyph DRAWINGS

The comparator above compares the whole document, so it DOES compare the
drawing of every glyph the shipped fixture happens to use — `<path>`,
`<polyline>`, their `d`/`points` attributes, and the `<svg>` frame around
them are ordinary elements to it.

What it cannot see is a glyph **no fixture exercises**. This fixture uses
`package` (once named, once as the `emptyState` default), so the other twenty
words in the `SurfaceIcon` catalogue are not drawn by either side in this
document — they are renderable, and compared by nobody HERE.

The exhaustive per-word comparison lives one level down, in
`packages/surface/src/render_tests.rs`: `every_word_draws_the_same_picture_as_vue_not_just_the_same_class`
walks `SurfaceIcon::ALL` and compares each word's drawing against
`icon-bodies.vue.json` — the Vue side's own output, committed as a checked
artifact and kept honest by `scripts/sync-icon-bodies.py`. A wrong drawing in
a word this fixture does not use is therefore caught there. What stays outside
BOTH lanes is a glyph with no `SurfaceIcon` word at all: `packages/components`
draws icon markup of its own in more places than this catalogue reaches, and
none of those has a Vue-side dump to compare against.

## Running it

```sh
python3 scripts/surface_parity.py --selftest   # the comparator alone, no repo
python3 scripts/surface_parity.py --check      # render both sides and compare
```

`--check` shells out to `cargo run -p hikari-surface --example dump_fixture
--features render` and to `vitest run src/surface/HkSurfaceHost.ssr.test.tsx` with
`HIKARI_SURFACE_DUMP` set, so the parity step itself needs the Vue node deps
and the Rust toolchain; the wasm bindings are built in that lane because its
OTHER steps (`pnpm test` / `pnpm lint`) import them. Both
renders go through the REAL components on each side — the Rust half calls
`hikari-components`' component functions, the Vue half renders `HkSurfaceHost` —
so a component-level regression on either side moves this check.

## What this fixture covers, and what it does not

The fixture exercises `column` / `row` / `card` / `emptyState` / `button` / `tag` /
`divider` / `table` / `filterBar` / `loadMore` / `pager` (the bar's three faces:
first page with the read-out on, a small-rung mid-run page with both ellipses,
and a large-rung disabled bar carrying the sizer). The two non-default size
rungs are in the fixture on purpose: round 1 found the TSX host casting the wire
words (`small`/`large`) straight into the class list, which the sheet does not
style; a default-only fixture could not see it.

Two catalog kinds are deliberately absent, because their Rust and Vue forms carry
geometry computed from different inputs, so comparing them would call a genuine
difference a defect:

* `statCard` — the Vue form draws a gauge ring from `pct`; the Rust mirror draws
  its own ring geometry.
* `trendChart` — a pen polyline over a rolling time window; the two sides do not
  plot the same sample set.

The Rust renderer refuses both BY NAME (`RenderError::UnsupportedKind`) rather
than skipping them silently, so a fixture that grows one fails loudly. Adding
either kind to the fixture means first making the two component forms agree, and
then deleting its divergence entries at the same time.

### And what a KIND can carry that the fixture does not reach

Covering a kind is not covering all its props. Three declared values that used
to render knowingly differently are now ON this document, so the comparison
exercises them every run:

| declared value | old measured difference | what closed it |
| --- | --- | --- |
| `TableNode.draggable` | 70 node diffs | the drag grip is now the real lucide `GripVertical` `<svg>` from the packed glyph archive (a `MdiIcon::GripVertical` variant), directly in `span.hk-table-drag-handle` |
| `TableNode.manageable` | 45 node diffs | the row-actions glyph is the bare lucide `ellipsis` `<svg>` passed as the `IconButton` default slot, so `span.hk-icon-button-icon` holds it directly instead of the Rust `IconButton`'s own `span.hk-icon` box |
| `LoadMoreState.Loading` | 25 node diffs | the loading ring is a real `svg.hk-btn-ring` element tree, a DIRECT child of the button like Vue's, with no wrapping `<span>` |

A fourth value (`FilterBarNode.activeCount` = 0, the default) used to differ
by one node because the reset verb rendered disabled: the Button family spelled
that boolean `disabled="disabled"` while Vue's SSR emits a bare `disabled`. The
boolean-attribute convention now uses presence form on both sides, so zero is
covered too.

Each is documented at its own declaration (the place a producer reads). Every
declared value the fixture sets is now rendered by the comparison; a new one
that renders differently fails it by design — that is the signal to fix the
component pair, not to add a divergence entry.
