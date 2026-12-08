---
title: DragDropTree
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree` in Vue and `DragDropTree` in Rust are the same legacy tree reorder surface on two sides of the crate boundary: a `div.hk-drag-drop-tree` of rows (`div.hk-drag-node`, each with a `⋮⋮` handle, a title, and its children nested one level deeper), and a press-and-release across rows turned into one `DropEvent`. Both halves run the **same mouse-driven state machine** — a press is recorded on `mousedown`, armed past a 5px threshold, highlighted per row under the pointer, and committed on release — and neither half uses native HTML5 drag-and-drop. The prop surface is the same seven fields (`data`, `draggable`, `dropAllowed` / `drop_allowed`, `class`, and the three gesture callbacks `allowDrag` / `allow_drag`, `allowDrop` / `allow_drop`, `onDrop` / `on_drop`), and both halves export the same vocabulary around it (`DropTarget`, `DropEvent`, `DropPosition`, `DRAG_ARM_PX`, and the pure rules `dragPressArmed` / `drag_press_armed`, `dragLeaveAction` / `drag_leave_action`, `dragDropMoves` / `drag_drop_moves`).

- **This is a mouse gesture, not native HTML5 drag.** The rows carry no `draggable` attribute in either half; the reorder is bound to `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (see "The gesture"). Native drag interop, the browser's drag image and touch reordering are unavailable — documented consequences of the Rust half's L88 rebinding, kept faithfully by the mirror.
- The tree is a **view plus a reorder notification**, not a data mutator: it never rewrites `data`. The host applies the move and re-renders.
- For a plain tree without reordering, use [Tree](./tree.md); for the legacy node markup, [TreeNode](./tree-node.md); for a flat list with the same grammar, [HkDraggableList](./draggable-list.md) — its arm-distance rule is the one `DRAG_ARM_PX` follows.

## Import

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

The Rust form is a plain function, `DragDropTree(DragDropTreeProps { … })`. Inside `rsx!` every prop may be omitted except `data`: `draggable` and `drop_allowed` default to `true`, the three callbacks to `None`. `DragTreeNodeData` is a `#[define_props]` struct whose defaults are all empty, so `..Default::default()` works when you only need `item_key` and `title`. The recursive row renderer is private in the Rust half (`RenderDragNode`, not part of the public surface); the Vue half renders rows through an internal closure the same way, so neither half asks the host to build rows.

## The gesture

A reorder is a **two-step** gesture, and both halves run the same two gates:

1. **Arming** — a `mousedown` on a row only *records* the press (key, `clientX`, `clientY`); the drag is not published until the pointer has moved past `DRAG_ARM_PX` (5px, strictly more than 5 — `dragPressArmed` / `drag_press_armed` is the rule, the same `Math.hypot(...) <= ARM_PX` early return `HkDraggableList` runs). Arming fires from the row's `mousemove` **or** from `mouseenter`, because a fast flick can leave the source row before a move event lands on it; the source key always comes from the pending press, never from the row the pointer entered. Only at that moment does the ghost rise, the dragged key get written, and `allowDrag` fire once with `(key, true)` — a notification, not a veto.
2. **Commit** — a release on the row the press started from is a CLICK, not a reorder (`dragDropMoves` / `drag_drop_moves` rejects `from == to`, the same rejection the header picker's reorder rule applies), and it retires the gesture **without** an emit. A release on a different row fires `allowDrop` and then `onDrop` with a `DropEvent`, and retires the gesture either way.

`mouseenter` on a row highlights it (`hk-drag-node-drag-over`) and draws `div.hk-drop-line` under it while `drop_allowed` is on; `mouseleave` clears the highlight. Only the primary button commits, and the row stops propagation so a nested row cannot commit a second drop.

Leaving the surface is the `window pointerup` substitute (`dragLeaveAction` / `drag_leave_action`): a pending press is retired outright (nothing was armed), and an armed drag is retired unless a drag-over target survived the exit — which is what clears a ghost left behind by a release over the OS chrome. The root's `mouseup` retires a release that landed on tree padding.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

The snapshot is a still: the rows and their handles draw, and no gesture state exists because no handler ran.

## Drop position, and what a drop actually reports

`DropPosition` has three values (`Before`, `After`, `Inside`) and `DropTarget` carries `{ targetKey, position }` / `{ target_key, position }` — but the commit path **hard-codes `Inside`** for every drop it emits, in both halves. The enum's other two variants are never produced, so a host cannot build "insert above / below" from `onDrop` alone; the reported position always says "inside the target". `allowDrop` fires first (also a notification — its handler cannot veto), then `onDrop`.

`allowDrag` has the same shape: it is a notification at arm time, not a permission check. A row that must not start a drag is refused by `draggable: false` on the tree or `disabled: true` on the node (the press handler checks both before recording anything), not by returning from the callback. `drop_allowed: false` / `dropAllowed: false` gates the **highlight and the drop line only** — a release still commits.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

With `draggable: false` the `⋮⋮` glyph is gone from every handle (it is gated on `draggable` and on the node not being disabled), while the rows and the children keep rendering — so the second tree reads as a plain list, which is exactly the shape this flag is for.

## Rows, handles and depth

Each node is a `div.hk-drag-node` (plus `hk-drag-node-dragging` / `-drag-over` / `-disabled`), containing `div.hk-drag-handle` → the `⋮⋮` glyph (only when `draggable` and not `disabled`) → `div.hk-node-content` with the title, and, while dragging, a `div.hk-drag-ghost`. Children go into `div.hk-node-children`, indented by the sheet's `--hi-drag-indent` (24px). Both halves ship the same sheet for this chrome — the Rust half compiles the vendored mirror sheet itself (`vue-mirror/components/HkDragDropTree.scss`; the legacy `styles/components/drag.scss` retired with the mirror wave), and the Vue half imports the very sheet it mirrors — so the ghost, the drop line and the disabled wall-off paint identically.

Nesting is carried by `depth`, but nothing visible consumes it: the sheet indents through the nested `.hk-node-children` wrappers, and `depth` itself only travels down the recursion. A `disabled` node dims, gets `cursor: not-allowed` and — by the sheet's rule — `pointer-events: none`, which takes its whole subtree out of pointer reach, not just the node.

The tree is not flattened and not foldable: every node renders its children unconditionally, so a large tree renders in full and cannot be collapsed.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

### Rust

**Props** — `DragDropTree`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- **The whole surface is pointer-only, in both halves.** Rows are `div`s: no `tabindex`, no role, no key bindings, and no equivalent of "move up / move down". A keyboard or screen-reader user cannot reorder anything, cannot even learn that reordering exists.
- **No tree semantics.** The root `div.hk-drag-drop-tree` has no `role="tree"`, the rows no `role="treeitem"` and no `aria-level`, and there is no `aria-grabbed` / `aria-dropeffect` (both deprecated, and absent here anyway). Nesting is announced as nothing.
- **No live announcement of the gesture.** The ghost, the drop line and the highlight are `div`s with classes only — no text, no `aria-live` region — so a drop-target change is invisible to a screen reader even if the row were focusable.
- The `⋮⋮` handle is plain text in a `span` with no label: it reads as two vertical ellipses with no explanation, and it is the only affordance that says "this row moves".
- A `disabled` node is dimmed and pointer-inert, but nothing announces the state; the `hk-drag-node-disabled` class is the only carrier.
- The gesture also has an unavoidable **pointer-only open**: arming requires a `mousemove` past 5px, and a touch screen produces no `mousemove` at all, so reordering is unavailable on touch devices. A host that needs touch reordering needs a different surface.

## Related components

- [Tree](./tree.md) — the supported tree with folding, selection and a keyboard cursor.
- [TreeNode](./tree-node.md) — the legacy node markup, without the reorder gesture.
- [VirtualTree](./virtual-tree.md) — the legacy flattening viewport for large trees.
- [HkDraggableList](./draggable-list.md) — the Vue reorder surface for a flat list; its arm-distance rule is the one `DRAG_ARM_PX` follows.
