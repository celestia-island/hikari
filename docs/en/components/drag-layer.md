---
title: DragLayer (legacy)
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer (legacy)

`DragLayer` is the Rust crate's older drag visualisation: a fixed full-viewport overlay that renders a **floating preview card** at a `(x, y)` position plus an optional centred "Drop here" zone, while `is_dragging` is true. `DragItem` is the shape that populates the preview. This page documents a **legacy migration surface** — it keeps existing Rust pages building; new surfaces should use [DraggableList](./draggable-list.md) or [DraggableGrid](./draggable-grid.md), whose drag state and marker contract are the current pair.

- **No Vue counterpart, and no mirror.** There is no `HkDragLayer`: this is a Rust-only component left over from the pre-mirror crate, and it shares its name with nothing in the Vue barrel.
- It owns **no gesture** — not the press, not the hit-testing, not the drop. A host computes `position` and `is_dragging` itself and passes them in; the layer paints them.
- The current pair draws its own drag feedback *inside* the source surface (a dimmed row, an insertion edge, a phantom row). Use those unless a page still depends on a free-floating preview card.

## Import

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer` is a plain function, `DragLayer(DragLayerProps { … })`. Inside `rsx!` every prop may be omitted: `drag_item` is `None`, `position` is `(0, 0)`, both booleans are `false` and `class` is the empty string.

## The preview card and the position

The overlay renders nothing at all unless `is_dragging` is true — the whole component is a conditional, so a page can mount it unconditionally and pay nothing while no drag is running. With the flag on, the `drag_item` (an id, a `label` and an `item_type`) becomes a single card: the label on the first line and the type beneath it, both plain text. The card is positioned from the `position` pair, written into the node as `left: {x}px; top: {y}px` — the host converts its pointer coordinates, this component never reads the pointer.

`class` is appended to the root's class list from the page's own string, alongside the palette's drag-layer class — the one host hook the pages that still use this component rely on.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

A still frame of the legacy preview: the card at (24, 24). The overlay itself is fixed to the viewport and paints on top of everything, so a page-only preview naturally shows it over the example surface.

## The drop zone overlay

`show_drop_zones` adds a second block inside the same overlay: a full-inset zone container holding one dashed "Drop here" box, centred by its own inline style, with the primary colour's dashed border and a light tint. It is a **presence hint, not a drop target** — the overlay root is `pointer-events: none`, so the box is inert to the pointer whatever the sheet's own `:hover` rule says, and a host that needs real drop targets implements and wires them itself. Like the card, it renders only while `is_dragging` is on.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## Migrating away from it

The current pair replaces the two halves of this component in reverse order: the **drag feedback** is now rendered by the source surface itself — `data-dragging` on the row or cell, `data-placeholder` / `data-placeholder-row` edges, the phantom row in the grid and the host-mounted ghost class — and the **position** is no longer a prop but a measurement the host owns (`draggable_list_placeholder_for`, `draggable_grid_row_for` / `draggable_grid_col_for` take midpoints, not pixels).

What the newer pair does not give a migrating page is a free-floating preview detached from the list. If a page truly needs one, a host overlay that opts into the mirrored ghost class (`hk-draggable-list-ghost` or `hk-draggable-grid-ghost`) paints with the same sheet rules as the Vue runtime — that is the supported shape; keep `DragLayer` only while the migration is in flight.

<!-- api:start -->
## API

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

## Accessibility

- The overlay is invisible to assistive technology in the sense that matters: it is a fixed layer of plain `div`s and text, with no roles, no live region and no focus. Screen-reader users learn nothing from it — the drag is not announced when it starts and not announced when it ends.
- The "Drop here" box is decorative text inside a `pointer-events: none` layer. It is not a button, not focusable and not teachable; do not rely on it to communicate a valid target.
- The card's label and type text are read in DOM order if a user navigates into the layer, which they normally will not — the layer is not focusable.
- Because the host owns the gesture, the host owns the accessible path too: announce the drag start and the drop result in your own live region, and provide a keyboard alternative (move buttons, a reorder menu) if the order matters.
- The current pair ([DraggableList](./draggable-list.md), [DraggableGrid](./draggable-grid.md)) has the same limitation — their grips are decoration and the reorder is pointer-only — so migrating narrows the surface but does not on its own solve the keyboard path.

## Related components

- [DraggableList](./draggable-list.md) — the current reorderable list, with in-surface drag feedback.
- [DraggableGrid](./draggable-grid.md) — the current reorderable grid, with an append slot and a phantom row.
- The current pair has no floating preview at all: both draw their feedback in place, and a host-mounted ghost is the nearest replacement for this layer's card.
