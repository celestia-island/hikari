---
title: VirtualTree
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree` in Vue and `VirtualTree` in Rust are the same legacy windowing device on two sides of the crate boundary: a scroll viewport for a large, already-expanded tree. Both halves flatten the whole `data` tree into one list of `(node, depth)` pairs, size a spacer to `rows × item_height`, and render only the rows inside the scroll window plus `overscan` extra rows above and below — each pinned at `top: index × item_height` with `padding-left: depth × 24px`. The prop surface is the same six fields (`data`, `height`, `itemHeight` / `item_height`, `overscan`, `class`, and the scroll report: Vue's `onScroll` prop against Rust's `on_scroll`). It is a legacy-parity mirror: it exists so a Rust page and a Vue page can draw the same window, not so new surfaces should pick it.

- **It does not fold.** Every node is always expanded — the flatten walk recurses into every child unconditionally, and the component owns no open set, no chevron and no toggle. It is a windowing device, not a tree control.
- For a real tree with folding, selection and a keyboard cursor use [Tree](./tree.md); for a JSON payload use [JsonTree](./json-tree.md); for the legacy per-node markup use [TreeNode](./tree-node.md).

## Import

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

The Rust form is a plain function, `VirtualTree(VirtualTreeProps { … })`. `VirtualTreeNodeData` (the data type) is **not** in the prelude — take it from the crate root. Inside `rsx!` every prop may be omitted except `data`: `height` defaults to `"400px"`, `item_height` to `32`, `overscan` to `5`, `on_scroll` to `None`. The Vue form takes the same fields in Vue's spelling and requires `data`.

## The window, and how it moves

`height` is a CSS string, not a number: both halves keep it verbatim for the viewport's inline style and also parse it to compute how many rows fit (`container_height / item_height`, rounded up). The parse is the Rust form's `height.parse::<f64>().unwrap_or(400.0)`, mirrored through the full **`f64` grammar**: a **unitless** decimal with an optional exponent parses, and so do `inf` / `infinity` / `nan` (case-insensitive, signable) — `"NaN"` parses to NaN and `"inf"` to ±Infinity; everything else — the default `"400px"`, and every unit-carrying (`"60vh"`, `"24rem"`) or empty string — fails the parse and falls back to `400.0`. What happens next mirrors the Rust `as usize` saturation: the NaN/±Inf count saturates, so a `"NaN"` height leaves only the `overscan` pad visible and an `"inf"` height widens the window to the whole tree. The Vue half runs the same grammar and the same saturation, so the two windows move identically even for the exotic values. The spacer is sized from the flattened row count, so the scrollbar reflects the whole tree even though only a window of rows exists in the DOM.

Scrolling is where the halves reach the same number by different plumbing: the position is a signal/ref and the handler that writes it is the viewport's scroll event. The Rust handler is compiled **only for `wasm32`** (it reads the offset through the platform helper `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`), so on any other target its window never advances; the Vue half binds the native `scroll` event and reads `scrollTop` directly, so the same callback (`onScroll` / `on_scroll`, carrying the offset) works in any browser and simply never fires on the server. Both window arithmetics are the same three lines: `start = floor(scrollTop / item_height)`, the visible count `ceil(window / item_height)`, and `overscan` rows padded onto both ends.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

The snapshot is a still: with no scroll the window sits at offset 0, and the rows below the visible slot are simply not built.

## Rows, depth and the sheet that finally matches

A row is a `div` carrying the **same** class as the root — `hk-virtual-tree` — plus an inline absolute position and a `data-key` attribute holding the node id; inside it a `span.hk-tree-node-content` holds the title. Root and rows therefore share one class name and are distinguishable only by the root's inline `overflow: hidden; height: …` and by `data-key` being absent on the root. Depth reaches only the inline `padding-left`, so nesting is visual. `disabled` adds `hk-tree-node-disabled` and does **not** stop the row from rendering: there is no click handler on a row at all, so a disabled node is distinguishable from an enabled one only by paint.

The row lookup is worth knowing before putting this in front of a big tree: for each visible row the component searches the whole flattened list for the node's id to recover its index — an O(n) scan per visible row on every render, so the cost grows with the tree, which is exactly what the component is supposed to avoid. Duplicate ids collapse onto the first occurrence's slot, in both halves.

**Sheet history:** the crate's own sheet (`styles/components/virtual-scroll.scss`) styled `hk-virtual-scroll-*` names this component never emits — a mismatch that left the Rust rows unpainted. That legacy sheet retired with the mirror wave, and the Rust half now compiles the vendored mirror sheet (`vue-mirror/components/HkVirtualTree.scss`) straight from the registry: the sheet that matches the runtime markup is the family's only paint, and both halves render from it.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

## Behaviour the caller should plan for

- **Every node is visible.** There is no way to filter, fold or hide a branch; to show a partial tree, hand in a pruned `data`.
- **The window is sized before the data is known — and the halves diverge on a change.** In the Rust half `container_height` is pinned once (the memo never reads `height` again), so changing `height` at runtime does not re-derive the visible count; the Vue half re-parses `height` reactively (a `computed`), so the same change moves its window.
- **The scroll report is edge-gated.** The Rust half reports only under wasm; the Vue half reports on every real scroll event. A static snapshot renders window zero in both — that is why this page has no interaction example.
- **Offsets are per-node, not per-window.** The visible rows are rendered from their absolute index in the flattened list, so the slice is a window of **all** rows starting near the scroll offset — the `overscan` rows above the start are included on every render, and a tree shorter than the window renders in full.
- **No loading or empty state.** An empty `data` renders the shell with a zero-height spacer in both halves.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

### Rust

**Props** — `VirtualTree`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## Accessibility

- **The root is not a named region.** The root is a plain `div.hk-virtual-tree` with no `role="tree"`, no `aria-label`; the rows likewise carry no `role="treeitem"` and no `aria-level`. What a screen reader gets is a run of `div`s containing text, with the nesting expressed only by padding — and the rows share the root's class name, so even a host-side selector cannot tell the two apart without `data-key`.
- **The viewport is not a scroll region a keyboard user can enter.** The scroller is `div.hk-virtual-tree-viewport` with `overflow-y: auto` and no `tabindex`, so it is not a focus stop; rows that the window has not rendered are not in the accessibility tree at all — the announced content changes as the pointer user scrolls.
- **No row is focusable and nothing is selected or expanded.** There is no `aria-selected`, `aria-expanded` or `aria-disabled` anywhere, and `disabled` is carried by an inert class name, so a disabled node is announced exactly like an enabled one.
- The spacer (`position:absolute; height: rows × item_height; pointer-events: none`) is an empty `div`; it is harmless to a reader but it is the only element that tells the page how long the list is, and it is not exposed.
- Because only the visible window exists in the DOM, **find-in-page and screen-reader "read all" see a fraction of the list**. For an accessible large list the host needs its own controls (a filter, a pager) rather than a pure virtualiser.

## Related components

- [Tree](./tree.md) — the supported tree with folding, selection and a keyboard cursor.
- [TreeNode](./tree-node.md) — the legacy node markup this component flattens.
- [JsonTree](./json-tree.md) — the JSON viewer, with a real `role="tree"` root.
- [DragDropTree](./drag-drop-tree.md) — the legacy reorder surface over the same tree data idea.
