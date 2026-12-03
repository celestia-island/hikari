---
title: DraggableGrid
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid

`HkDraggableGrid` is a reorderable grid: rows of cells, each cell a grip plus a body, where a press-and-move drops a cell into a real cell slot, a row's append slot, or a phantom row past the last one. Like its list sibling it owns the gesture and the markup, and the host owns the array — `reorder(from, to)` reports addresses, never a mutated grid.

- Reach for it when the objects sit in a mosaic the user can rearrange — a dashboard's tiles, a gallery's frames, a pinned board. For a single column the list is [DraggableList](./draggable-list.md); for a grid that is never reordered, [Masonry](./masonry.md) or [Table](./table.md).
- Rows are ragged: `rows` is a `GridItem[][]` and each row may carry a different count. A cell is `{ key, … }`, and `key` is the cell's identity in both the patch and the drag payload.
- **The append slot is part of the contract.** A drop may land one past a row's last cell (the row appends) or in a phantom row after the last real row (a new row appears where the host chooses to put it).

## Import

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

The Rust form is `DraggableGrid(DraggableGridProps { … })`, fed by `DraggableGridItem::new(key, content)` built into `Vec<Vec<…>>`. Inside `rsx!` only the two drag props are optional flags — `rows`, `locked_keys` and `class` may be omitted too.

## Cells, addresses and the drop space

An address is `{ row, col }`. A **real cell** is `col < row_len`; a row's **append slot** is `col == row_len`; the **phantom row** is `row == len(rows) && col == 0`. The first two are what a pointer can produce, the third appears only after a full row redirects the placeholder — a row at capacity (`MAX_COLS = 3`) that does not hold the source pushes the placeholder to the first slot of the next row.

Markers: the source cell goes `data-dragging="true"` while the root carries `data-dragging=""`; the placeholder cell draws its left edge (`data-placeholder="before"`), the row it lands past draws its right edge (`data-placeholder-row="after"`), and the phantom renders as `.hk-draggable-grid-row-phantom` with a single target cell. Each row carries `data-cols` and the `--hk-grid-cols` custom property (at least 1, so an empty row stays legible).

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**The drag cannot run in a snapshot.** Move a TSX cell with the mouse: the placeholder follows the pointer, the append slot at a row's end is reachable, and the drop reaches `reorder`. The Rust card renders the same grid settled; its props describe a mid-drag frame instead (next section), and nothing in `rsx!` starts a gesture.

## The Rust form: addresses from keys, state from props

The mirror's drag is `dragging_key` (a cell key, resolved to its first row-major address) plus `placeholder` (a `DraggableGridAddress`). Leaving `placeholder` off keeps the source address, which is Vue's value at press time. `on_drag_start` fires from a cell's press and reports `DraggableGridDrag { from, key }`; `on_drag_over` reports the cell the pointer entered; `on_drop` reports `DraggableGridDrop { from, to }` — the same pair Vue's `reorder` emits — and `on_drag_end` closes the gesture.

Everything Vue measures is arithmetic here: `draggable_grid_row_for` walks row midpoints, `draggable_grid_col_for` walks a row's cell midpoints and falls back to the append slot (`cell_mids.len()`), `draggable_grid_full_row_redirect` ports the capacity rule, and `draggable_grid_address_in_bounds` gates a host-supplied placeholder before it can become a drop target. The ghost, the pointer capture, the zoom division and the frame-scheduling are the host's — the mirror renders `div.hk-draggable-grid-ghost`'s sheet rules but not the node.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

The second Rust grid is the phantom row in its opened state: the placeholder sits at `(2, 0)` — past the two real rows — so `.hk-draggable-grid-row-phantom` renders under the grid. No TSX prop can ask for that frame; the TSX card reaches it only by dragging past the last row.

## Fill, the append slot and geometry helpers

Rows fill by their cell count: a row of three, two, one — the ragged shape is yours to build, and the sheet's `--hk-grid-cols` keeps each row's stretch honest. The append slot is a legal drop target but **not a cell**, so a host that flattens the grid for a linear API should use `draggable_grid_linear_index` (which returns `None` for a slot) and `draggable_grid_address_at` (its inverse over the same ragged rows) rather than guessing a stride.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

An empty row still claims one column (`draggable_grid_col_count`) so its insertion marker and `flex-basis` keep the row readable; an empty row owns no linear index either, so `draggable_grid_address_at(&[[], [a]], 0)` is `(1, 0)`. The `handle` slot replaces the grip on every cell, and `class` is appended to the root. There is no axis choice here — a grid has two.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**Props** — `DraggableGrid`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Accessibility

- The grid is a **pure visual layout**: no `role`, no `aria-label`, and cells are plain `div`s with a drawing as their grip. Screen readers see the cell contents in DOM order and nothing else, so if the cell order carries meaning, mirror it in your own markup (a nested list, or labelled controls) rather than relying on this component.
- The grip is decoration with no role and no tabindex, and the reorder gesture is pointer-only. Provide a keyboard path in your cell content — up / left / right / down buttons, a "move" menu, or an order-by-select — when reordering is a requirement rather than a convenience.
- Locked cells (`lockedKeys`) are only marked with `data-locked` and a hidden grip; the state does not reach assistive technology. Say it in the cell's own content, or disable the cell's keyboard move controls too.
- The drag produces no announcement — the dim, the edges and the phantom are visual. Announce the drop in a live region if the reorder is part of a task, and keep focus on a control inside the moved cell.
- Fixing the row capacity at three is a layout convention, not a semantic one: a row that holds more cells than `MAX_COLS` simply cannot be left for a next-row append, and the phantom redirect never fires for it.

## Related components

- [DraggableList](./draggable-list.md) — the one-column sibling, with a locked marker the list turns into a collapsed grip lane.
- [Masonry](./masonry.md) — a static mosaic, when the tiles never move.
- [Table](./table.md) — the row container for tabular data.
- [FilterBar](./filter-bar.md) — the strip above a board or roster.
