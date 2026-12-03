---
title: DraggableList
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList

`HkDraggableList` is a reorderable list: a `role="list"` column of rows, each with a grip handle on its leading edge and a trailing actions lane, where a press-and-move hands the host a new order instead of animating one itself. It owns the gesture (threshold, ghost, placeholder marker, click guard) and the markup; the row order stays the host's array.

- Reach for it when the objects have an order the user can change — a factor ladder, a saved view's column order, a task queue. For a list nobody reorders, [ListRow](./list-row.md) or [Table](./table.md) is simpler; for a grid of tiles reordered in two dimensions, [DraggableGrid](./draggable-grid.md).
- The component **never reorders its own props**. `reorder(fromIndex, toIndex)` is a request: the host applies it to its array and passes the new one back, so every reorder is one undoable write.
- Filters above the list belong to [FilterBar](./filter-bar.md) or [FilterTrigger](./filter-trigger.md); this page covers the list only.

## Import

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

The Rust form is a plain function, `DraggableList(DraggableListProps { … })`, fed by `DraggableListItem::new(key, content)` (plus `.with_actions(…)`). Inside `rsx!` `items`, `locked_keys` and `class` may be omitted; the two drag props are `Option`s and default to "settled".

## Rows, keys and the drag lifecycle

An item is `{ key, locked?, … }`: `key` is the row's identity (its patch key and what the event handlers report), `locked` is accepted but never read — locking is expressed with `lockedKeys` only. The row body and the actions lane come from the `item` and `actions` slots (`{ item, index, locked }` each). The rows are `role="listitem"` inside `role="list"`, and the list's accessible name is `label` (`aria-label`); without it the list is still a list, just unnamed.

A drag pins three visible things. The **source row** goes `data-dragging="true"` (dimmed); the root goes `data-dragging=""` while the gesture is live; the row **under the placeholder** carries `data-placeholder="before"` when it sits above the source and `after` when it sits below — the edge is the gap the row will move into. Locked rows go `data-locked="true"` and hide their grip (`data-hidden`), keeping the lane reserved so the content columns stay aligned. When every row is locked the root carries `data-all-locked="true"` and the sheet collapses the lane — a list that cannot reorder should not show grips that do nothing.

The order only changes on the host's write: `reorder(from, to)` fires at release, and only when the placeholder moved off the source row.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**The drag itself cannot be shown in the Rust card.** The mirror has no pointer engine: drag the TSX rows and the list reorders because the host applied `reorder`; the Rust card is a settled snapshot of the same list, and its `rsx!` never runs a gesture. The Rust side paints the drag's *state* from props (below), so a static preview is all it can be.

## The Rust form: a state mirror, not an engine

`DraggableList` renders the same DOM `HkDraggableList` renders mid-drag, but from props instead of from a gesture. `dragging_index` is Vue's `drag.fromIndex`, `placeholder_index` is `drag.placeholderIndex`, and leaving `placeholder_index` unset keeps Vue's own default: the placeholder starts on the source row. Every point Vue observes with a DOM measurement is either a callback or a pure function here — `on_drag_start` fires from the row's press, `on_drag_over` from the row the pointer enters (the browser's own hit test), and `draggable_list_placeholder_for` re-runs Vue's midpoint walk from measured midpoints a host supplies. The pointer capture, the cloned ghost (`div.hk-draggable-list-ghost` is not rendered — its sheet rules are registered, so a host overlay that opts into the class paints identically), the 5px arm hysteresis (`draggable_list_armed`) and the 300ms click swallow (`draggable_list_swallow_click`, with the timestamp the host keeps) are the host's, because none of them can live in a mirror that stores nothing.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

The second Rust list is the state the TSX card can only reach by dragging: row 0 is the dimmed source and row 2 writes `data-placeholder="after"`. Both cards show the **same settled list first**; on the Rust side an equivalent snapshot is all that is available, so a reader comparing the two should drag the first TSX list and watch the second Rust list.

## Locking, the handle lane and host-shaped rows

Three things decide what a row can show. `lockedKeys` is the only lock channel (matching by key), and it changes three surfaces at once: the row's `data-locked`, its hidden handle, and the all-locked root marker. The `handle` slot replaces the default grip on every row — pass it to draw a different glyph, not to move the handle, whose lane is fixed so rows stay aligned. The `actions` slot renders in a lane beside the content (never inside it), so a row keeps one full-width body whatever buttons it carries, and locked rows may still carry actions.

`axis="horizontal"` lays the rows in one never-wrapping row and switches only the pointer geometry — the arm reads `|dx|` instead of the hypot, the ghost follows both axes, and the placeholder compares horizontal midpoints. Roles, slots, the reserved lane and the commit-on-release contract are identical on both axes. `class` is appended after the component's own root class; the content lane is the host's to style.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

The trailing lane is per item in Rust (`DraggableListItem::actions`) where Vue's is one component-level slot: fill every item and the DOM is byte-identical, fill none and it matches Vue's no-slot output, and the mixed case — impossible in Vue — renders the lane only where it was given. `axis` has no Rust counterpart; the mirror is the vertical list, and its `handle` slot is the one grip for every row.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**Props** — `DraggableList`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Accessibility

- The root is a `role="list"` and every row a `role="listitem"`; the structure is announced whether or not `label` names it, so pass `label` ("Panel order") and keep the rows' own text meaningful.
- The grip is a drawing, not a control: it carries no role, no name and no tabindex, and it is `aria-hidden` decoration. The reorder gesture is pointer-only — a keyboard user has no equivalent on this component, so expose the same order change through your own controls (move up / move down buttons in the `actions` slot, or a drag handle in a different widget) when the order matters.
- The locked state is expressed by `data-locked` and the hidden grip, not by `aria-disabled`; if the lock must reach assistive technology, say it in the row content or in an `aria-label` on the row's own control.
- Nothing about the drag is announced: the ghost, the placeholder edge and the source dim are visual state. A reorder completes silently, so the host should announce the result (a polite live region, or focus staying on the moved row's own control).

## Related components

- [DraggableGrid](./draggable-grid.md) — the same gesture over rows of cells, with an append slot and a phantom row.
- [ListRow](./list-row.md) — a static row, when nothing reorders.
- [Table](./table.md) — the tabular container these lists feed.
- [FilterBar](./filter-bar.md) — the filter row a reorderable list usually sits under.
