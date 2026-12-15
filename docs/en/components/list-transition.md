---
title: ListTransition
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition

`HkListTransition` is the keyed-list choreography: rows fade and scale in, collapse the space they occupied on remove, and let their siblings glide into the new places. It is the base container for "list items changed" in the library — rows, cards, waterfalls all run their add / remove / reorder through it instead of a hand-rolled tween, so the choreography, the animation report and the reduced-motion collapse are written once.

- Reach for it around any keyed list you render: give each row a stable key, wrap the list, and the add / remove / move gets the family's motion for free. A bulk-rendered list that should appear silently keeps `appear` off, which is the default.
- The list sibling of [Crossfade](./crossfade.md): that one swaps **one** generation of content in place, this one animates **many** rows at once and also owns the space they free.
- For a single pane that must keep its instance alive, use [PaneHolder](./pane-holder.md); for one content swap whose box changes, [TransitionContainer](./transition-container.md).

## Import

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` is a plain function, `ListTransition(ListTransitionProps { … })`; inside `rsx!` every prop may be omitted — an empty `items` and no `leaving` rows is a legal empty list that renders no rows and does not panic. The Vue form takes its rows as keyed default-slot children; the mirror takes them as an `items` vector of `ListTransitionItem { key, content }`, plus a `leaving` vector for the rows the host is still holding.

## Variants, durations and the move track

Five enter/leave variants, all named `hk-list-{variant}` in the DOM:

- `pop` (default), `slide`, `fade` — the standard enter/leave fades; a leaving row is lifted out of flow (`position: absolute`) so the space contracts instantly.
- `grow` — a scale-in with a one-beat stagger; the leave collapses in place and the siblings close the gap after it.
- `reveal` — a height-aware squeeze: entering rows expand from 80% of their natural height and leaving rows shrink back, so the container's own height animates.
- `surface` — the window choreography: a row rises 10px while settling from 97% scale and fading in, and leaves by sinking back; siblings glide into the freed space.

Three custom properties carry the clock: the move (FLIP) track runs `--hk-list-duration` (0.3s), and the enter and leave tracks run half of it (0.15s) and start **at the same time** as the move — an old row shrinks away while its neighbours glide, nothing waits for anything. A host overrides per instance with `duration` / `enterDuration` / `leaveDuration` (CSS times, published as the three properties on the host element), or sets the properties on any ancestor, since custom properties inherit.

`move` opts into the FLIP pass on the siblings; with it off, the host element carries `hk-list-move-disabled` instead. Vue-only: the Rust mirror still writes that class (its `move_enabled` prop), but tairitsu patches without a FLIP pass, so nothing glides there either way.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**The snapshot is a still frame; the choreography is not in it.** The Rust card draws one batch: three active rows in `items` order and one retained ghost trailing them. The phase is the default `Idle`, so no row carries a transition class and the ghost is simply an extra row at the tail — the picture of a batch that has settled. Every step that would make it move (a row staging at `-enter-from`, the siblings FLIPping, the ghost shrinking away) is driven by the host runtime, and a snapshot renders markup without running any of it.

## The controlled batch (Rust) against TransitionGroup (Vue)

Vue's `TransitionGroup` runs the batch through per-child hooks: `beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` refcount one reported-transition window, and `beforeLeave` is where the leaving row is pinned at its pre-patch geometry so the absolute-positioned ghost stays exactly where the user last saw it. tairitsu has no transition hooks, so the mirror turns the batch into a **controlled `phase`**:

- `enter` — the batch just armed: entering rows at `*-enter-from`, leaving rows at `*-leave-from`.
- `entering` — running: entering rows at `*-enter-to`, leaving rows at `*-leave-to`.
- `leaving` — tail: active rows are settled, only the outgoing rows still animate.
- `idle` — nothing in flight; no classes at all.

`list_transition_row_classes` is the complete table; `list_transition_name` gives `hk-list-none` when `disabled` (and then the phase mapping is unchanged, only the prefix moves), `list_transition_ghost_keys` is the retention rule — a key that is back in `items` is never ghosted, duplicates collapse and empty keys never key a row — and `list_transition_uses_absolute_leave` is the set of variants whose leave rule needs the host's geometry pin, and `list_transition_enter_ms` is the budget a variant needs, which is why every variant stays inside the 320 ms report window.

Two structural deltas that show even in a still frame: the mirror **wraps every row in a plain `div` whose class list is exactly what `list_transition_row_classes()` returns** — `hk-list-{variant}-enter-active` with `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`, or `hk-list-{variant}-leave-active` with `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`, with the `hk-list-none` prefix when `disabled` — carrying the patch key and `data-list-key`, because tairitsu cannot inject a class into a caller-supplied element; a host whose layout is sensitive to the extra box targets its rows through `[data-list-key]` or styles its own row content. A row that has settled (`Idle`) carries no class at all, and there is no second, stable wrapper class: `.hk-list-item`, the box the retired markdown sheet used to paint, has neither an emitter nor a rule left in this tree. And the mirror has five variants, not six: Vue's `surface` variant (the window choreography) has no counterpart, so `ListTransitionVariant` offers `pop` / `slide` / `fade` / `grow` / `reveal` and a Rust host that wants the surface motion has to build it, or use the Vue component.

Row durations are the sheet's custom properties in Rust, not props, so the report budget is the constant `LIST_TRANSITION_REPORT_MS` (320 ms) rather than Vue's per-instance widening.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

That fence pins the interesting still: `phase: Entering` puts `hk-list-slide-enter-to` on the two surviving rows and `hk-list-slide-leave-to` on the retained `one`, which trails the batch — the frame in which the ghost is on its way out and the survivors have already landed. `appear` is Vue-only: a controlled host expresses the mount-time enter by starting at `Enter`, and the mirror simply has no such prop.

## Reduced motion, and the geometry the host owes

The sheet disables the motion under `prefers-reduced-motion: reduce` and under the host's `html[data-css-animations="0"]` switch — a list is exactly the place where a fold or a filter can remove ten rows at once, and the collapse must not become a slideshow for a reader who asked it not to. Because the opt-out is written in the sheet (not as an inline duration), a media query reaches it in both forms.

The one thing a Rust host owes the mirror is the pin: for the variants whose leave rule lifts a row out of flow (`pop` / `slide` / `fade` / `grow`), the ghost is positioned against the host's padding box, and a shrink-to-fit host refits its origin the moment the ghost leaves the flow. Vue pins the row at its pre-patch geometry in `beforeLeave` and compensates in the same patch pass; the mirror leaves that measurement to the host — `list_transition_uses_absolute_leave` names the class of variants that need it, and the host sizes and positions the retained rows itself.

The animation report is refcounted across a batch in both forms: a batch of N rows arms N claims on the shared track, and the track stays armed until the last row settles — so JS choreography that has to outlive the CSS work (a sheet repositioning after a row disappears) is not cut short.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**Props** — `ListTransition`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## Accessibility

- Dying rows are dead content in Vue: a leaving row is set `inert` before it is pinned out of flow, so it takes no clicks and — more importantly — no Tab focus. `pointer-events: none` alone would not do that; a Tab landing mid-leave would focus a doomed control and drop focus to `body` when it unmounts. The mirror cannot mark a row inert for the host (its rows are plain boxes); a host that keeps ghosts around should do the same.
- Announce the batch, not the rows: `TransitionGroup` adds no live region and no list role, and neither does the mirror. If rows appear or disappear without the user's action (a filter, a refresh), the count belongs in the host's own status line.
- Keys are identity, not labels: a row's `data-list-key` is what the motion follows. Reusing a key for different content makes the moved row look like an edit; changing a key for the same row makes it look like a remove plus an insert.
- Under reduced motion the rows simply appear and disappear — the sheet's own collapse, no inline duration to override — so no content is ever parked mid-transition.
- The host element is a plain container with no role: the list semantics (`ul` / `li`, or an ARIA list) are the host's to provide, and this component neither adds nor removes them. Pass `tag="ul"` and keyed `<li>` rows when the list is a list in the document sense.

## Related components

- [Crossfade](./crossfade.md) — one generation of content swapped in place; this component's many-row sibling.
- [TransitionContainer](./transition-container.md) — one content swap whose box morphs, when the "list" is really a single panel.
- [DirectionalSwap](./directional-swap.md) — direction-aware pane exchange; Vue only, like this page's remaining Vue-side deltas.
- [PaneHolder](./pane-holder.md) — the keep-mounted alternative when rows must not be rebuilt.
