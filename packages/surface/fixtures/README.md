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

Everything else is compared exactly. In particular a **renamed class word**, a
**dropped or added attribute**, a **reordered or added element**, and a
**changed text or glyph** all fail. The comparator pins this itself:
`python3 scripts/surface_parity.py --selftest` runs its controls and prints the
count it actually executed (`selftest: OK (<n> controls)`) — the number is
derived from the calls, never written down here, because two earlier revisions
of this file quoted 15 and then 26 against 18 and 28 real ones.

The controls are: normalization POSITIVES (a class-word reordering, SSR slot
comments, an empty `style`, collapsible whitespace); PER-DIFFERENCE cases (on a
listed path a changed tag, an added attribute, changed text, a changed
descendant, an extra child, a changed tail child, a lying entry — all must
still FAIL while the one recorded difference is excused); and the RATCHET (a
recorded difference that stops occurring fails).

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

## `icon-bodies.vue.json` — the Vue half of the icon comparison

`every_word_draws_the_same_picture_as_vue_not_just_the_same_class` compares
each icon word's DRAWING (element tags plus their attributes, attribute order
normalized) between the two renderers. The Rust side renders; the Vue side is
this committed file, produced by
`packages/vue/src/surface/iconBodies.dump.test.ts`.

It is a **copy**, so it can go stale. `scripts/sync-icon-bodies.py` re-runs that
dump and compares the bytes:

```sh
python3 scripts/sync-icon-bodies.py          # check (CI runs this)
python3 scripts/sync-icon-bodies.py --write  # regenerate after a Vue-side change
```

**After `--write`, always re-run
`cargo test -p hikari-surface --features render`.** `--write` replaces the ground
truth with whatever Vue draws *now*, so it is the one command that can launder a
Vue-side change: it cannot tell "the fixture was stale" from "Vue started drawing
something else". The Rust comparison is the only gate that notices the two sides
stopped agreeing — if it goes red, the fix belongs in the renderer, not in this
file.

The gate exists because a stale copy is worse than no copy: review round 8 built
a self-consistent forgery by redirecting a glyph in `lucide_map.py`, repacking,
and then hand-editing the matching entry here — every other gate stayed green
while the two sides drew different pictures.

## Running it

```sh
python3 scripts/surface_parity.py --selftest   # the comparator alone, no repo
python3 scripts/surface_parity.py --check      # render both sides and compare
```

`--check` shells out to `cargo run -p hikari-surface --example dump_fixture
--features render` and to `vitest run src/surface/HkSurfaceHost.ssr.test.tsx` with
`HIKARI_SURFACE_DUMP` set, so it needs both toolchains and nothing else. Both
renders go through the REAL components on each side — the Rust half calls
`hikari-components`' component functions, the Vue half renders `HkSurfaceHost` —
so a component-level regression on either side moves this check.

## What this fixture covers, and what it does not

The fixture exercises `column` / `row` / `card` / `emptyState` / `button` / `tag` /
`divider`. Two catalog kinds are deliberately absent, because their Rust and Vue
forms carry geometry computed from different inputs, so comparing them would call
a genuine difference a defect:

* `statCard` — the Vue form draws a gauge ring from `pct`; the Rust mirror draws
  its own ring geometry.
* `trendChart` — a pen polyline over a rolling time window; the two sides do not
  plot the same sample set.

The Rust renderer refuses both BY NAME (`RenderError::UnsupportedKind`) rather
than skipping them silently, so a fixture that grows one fails loudly. Adding
either kind to the fixture means first making the two component forms agree, and
then deleting its divergence entries at the same time.
