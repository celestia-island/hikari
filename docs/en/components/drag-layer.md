---
title: DragLayer
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer` in Vue and `DragLayer` in Rust are the same component on two sides of the crate boundary: a fixed, full-viewport overlay that paints only while a drag is in flight — a floating preview card centred on the pointer, plus an optional centred "Drop here" hint. The prop surface is the same five fields in both halves (`dragItem` / `drag_item`, `position`, `isDragging` / `is_dragging`, `showDropZones` / `show_drop_zones`, `class`), and neither half owns the gesture: the host computes the coordinates and the flag and passes them in, the layer paints them.

- A reorderable list that draws its own drag feedback in place is an [HkDraggableList](./draggable-list.md) — it owns the press, the threshold, the ghost and the insertion marker, so nothing needs a floating card.
- A grid whose drop lands in a real cell slot or an append row is an [HkDraggableGrid](./draggable-grid.md); its marker contract replaces the coordinates this layer asks for.
- When what you need is placement rather than a drag visual, an [HkFloatingLayer](./floating-layer.md) is the pointer-transparent, viewport-fixed band — the same layering idea without a preview card or a drag flag.

## Import

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

The Rust form is a plain function, `DragLayer(DragLayerProps { … })`, and every field has a default, so inside `rsx!` every prop may be omitted. The Vue form takes the same fields with Vue's spelling: `dragItem`, `isDragging` and `showDropZones` are the camel form of `drag_item`, `is_dragging` and `show_drop_zones`, and the item's own fields are `id`, `label` and `itemType` against Rust's `id`, `label` and `item_type`.

## The preview card and the position

With the flag on and an item supplied, the item becomes one card: `label` on the first line and `itemType` beneath it, both plain text at 14px and 12px. The card is placed by the `position` pair, written into the node as `left: {x}px; top: {y}px` with a `translate(-50%, -50%)` of its own, so the pair is the pointer point the card hangs from rather than its top-left corner. Both halves write the coordinates verbatim — the layer never reads the pointer, never measures a row, and never converts anything, so a host that computes viewport pixels passes viewport pixels.

`id` is the host's bookkeeping field; it is carried in the item and never painted. The card does carry a fade-and-scale entry animation (150ms), which the snapshot below cannot show and a live gesture pays once per drag start.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

The card is a still frame: the snapshot mounts the layer with the flag already on, so the coordinates are fixed and nothing follows a pointer.

## The drop hint

`showDropZones` adds a second block inside the same overlay: a full-inset zone container holding one dashed "Drop here" box, centred by its own inline style, with the primary colour's dashed border, a light tint and a hover rule. That box is a **presence hint, not a drop target** — the overlay root is `pointer-events: none`, so the box is inert to the pointer and the sheet's own `:hover` rule can never fire. A host that needs real drop targets implements and wires them outside this layer.

The hint's text is the one string that is not a prop, and the two halves fill it differently: Vue reads the catalogue key `hikari::dragLayer.dropHere`, so the hint follows the page's locale; Rust writes the literal `"Drop here"`. Pass a translated sentence through your own copy if the Rust side must match, or keep the hint off and announce the valid target yourself.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## The switch and the class hook

The whole component is a conditional, twice over: `isDragging` gates the overlay, and `dragItem` / `showDropZones` gate the two blocks inside it. A page can therefore mount the layer unconditionally and pay nothing while no drag is running — Vue returns `null`, Rust returns `VNode::empty()`, and neither emits a wrapper. `class` is appended to the fixed root's own class list (`hk-drag-layer`) and is the host hook: the Vue half drops an empty string instead of appending it, the Rust half appends the trailing space along with it, and neither difference is visible.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## Detached preview versus in-surface feedback

The pair that replaced most of this component's call sites draws its feedback **inside** the source surface: a dimmed row, an insertion edge, a phantom row, driven by `data-dragging` and `data-placeholder` attributes on the rows themselves. Those components measure midpoints rather than pixels, so a host hands them an index and not a coordinate pair.

What the newer pair does not give a page is a preview detached from the list. If a page truly needs one, this is the shipped shape for it — and the card is deliberately thin: two lines of text and no interactivity, because everything interesting about the gesture stays with the host. A host-built overlay that opts into the mirrored ghost class (`hk-draggable-list-ghost` or `hk-draggable-grid-ghost`) paints with the same sheet rules as the Vue runtime and is the other supported answer.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## Accessibility

- The overlay announces nothing. It is a fixed layer of plain `div`s and text with no roles, no live region and no focus, so a screen-reader user learns nothing when the drag starts and nothing when it ends.
- The hint is decorative text inside a `pointer-events: none` layer: not a button, not focusable, not announced as a target. Never rely on it to communicate that a drop is valid.
- Neither half is reachable by keyboard, and the card's two lines are only read if a user navigates into the layer, which they normally cannot do.
- Because the host owns the gesture, the host owns the accessible path too: announce the drag start and the drop result in your own live region, and provide a keyboard alternative (move buttons, a reorder menu) wherever the order matters.
- The same limitation applies to the in-surface pair — their grips are decoration and their reorder is pointer-only — so moving to them narrows the surface but does not, on its own, give you a keyboard path.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**Props** — `DragLayer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Related components

- [HkDraggableList](./draggable-list.md) — the current reorderable list, with in-surface drag feedback.
- [HkDraggableGrid](./draggable-grid.md) — the current reorderable grid, with an append slot and a phantom row.
- [HkFloatingLayer](./floating-layer.md) — pointer-transparent viewport-fixed chrome, without a preview card.
- [HkDragDropTree](./drag-drop-tree.md) — the Rust tree reorder surface, which carries real drop targets.
