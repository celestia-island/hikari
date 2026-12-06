---
title: Canvas (legacy)
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas (legacy)

`Canvas` is the Rust crate's thinnest wrapper: a single canvas element with `width` and `height` attributes and an optional class and style. It draws nothing, owns no context and runs no loop — it is a box on which a host may call `getContext("2d")`.

This page documents a **legacy migration surface**. `Canvas` settled in the Rust crate before the component pages existed and it has **no Vue twin** — `packages/vue/src` ships no `HkCanvas`, so nothing in the Vue barrel exports one. It is documented so a Rust host can keep using it; a new surface that needs a camera over content should reach for [NodeCanvas](./node-canvas.md), whose `canvas.hk-node-canvas-canvas` layer is the same idea with the camera, the edge layer and the overlay already wired.

- The file name promises more than it delivers: `basic/canvas.rs` is headed "Canvas component with requestAnimationFrame integration", and neither the props nor the render mention `requestAnimationFrame` anywhere. There is no frame callback, no mode switch, no resize observer — just the element.
- What the file *does* define and never uses is a `CanvasMode` enum (`Once` / `Loop`, defaulting to `Once`). No prop carries it, and no code path reads it, so it is an exported type with no effect on the rendered tree.
- If the goal is a full-bleed mount a renderer can measure and the host can dispose of cleanly, that is [BlankCanvas](./blank-canvas.md); if it is a camera over content, that is [NodeCanvas](./node-canvas.md).

## Import

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

`Canvas` is unusual among the crate's components: it declares its parameters **inline** rather than through a props struct, so there is no `CanvasProps` to import and the `#[props(default)]` marker is what gives `class` and `style` their empty-string defaults. Inside `rsx!` it is called like any other element — `Canvas { width: 320, height: 180 }` — with `width` and `height` required and `class` / `style` optional.

## The element and its two required sizes

`width` and `height` are `u32` and are written as the canvas's `width` / `height` **attributes** — the drawing-buffer size in device pixels, not the CSS box. There is no prop for the CSS size, so a canvas rendered at 320×180 attributes inside a 640px-wide container is displayed at its attribute size (the sheet only sets `display: block`, a small border radius and a transparent background). A host that wants the two sizes to differ writes them in `style` and sets the attributes to the buffer resolution it will actually draw at.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`, `style` and the class-merge rule

`class` is not simply appended: if it is empty the element gets the literal `hk-canvas`, and if it is not, the two are joined with a space (`hk-canvas host-canvas`). That matters for CSS ordering — your class always comes **after** the library's, so your rules win at equal specificity without any `!important`.

`style` is written onto the element verbatim when non-empty and omitted when empty, which is how a host adds a background, a border or an explicit CSS size. The sheet's own rule contributes only `display: block`, `border-radius: var(--radius-sm, 4px)` and `background-color: transparent`.

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## In a sized container, and in print

The element takes its box from `style` only, so the two things a host most often wants — a canvas that fills a card, and a canvas that is a fixed drawing surface — are two different styles. The first sets `width:100%` and a `height` (the drawing buffer does not follow the CSS box, so the buffer stays at the attribute size and the browser scales it); the second sets both, leaving the attributes as the buffer resolution.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

The first canvas stretches to the container and its buffer stays 320×160, so a host that draws at 320×160 gets a slightly soft upscale rather than a crisp redraw. The second is a plain 64×64 swatch. Neither case triggers any code inside the component: there is no resize listener, so the host owns re-rendering on a size change.

## Why it is still here, and what to use instead

- **No context, no lifecycle.** The component never calls `getContext`, never handles `devicePixelRatio`, and never reacts to a resize. A host that draws into it owns all of that — including clearing the buffer when the element's CSS size changes, since the drawing buffer does not follow the CSS box.
- **No accessibility affordance.** A bare canvas is announced as an image with no name and no fallback content; there is no `aria-label` prop and no children to put fallback text into.
- **`CanvasMode` is dead.** The `Once` / `Loop` distinction suggests a frame loop this component does not have; do not build on it.

For anything beyond "an empty canvas element", prefer [NodeCanvas](./node-canvas.md) (camera, edges, overlay, minimap and a documented LOD model, with the canvas layer already positioned) or [BlankCanvas](./blank-canvas.md) (a measured mount with a ready gate, so a renderer never initialises against a 0 × 0 box).

<!-- api:start -->
## API

### Rust

**Props** — `Canvas`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- The element is a bare canvas: it has no role, no accessible name and no fallback content, so a screen-reader user is told there is a canvas and nothing more. The component offers no way to add a name — the host must wrap it and label the wrapper.
- Nothing inside is focusable and there is no keyboard path, because there is no interaction model at all.
- Any informative graphic drawn into the buffer is invisible to assistive technology: the host is responsible for a text alternative, inside or beside the wrapper.
- A bitmap canvas is resolution-dependent: the attributes define the intrinsic size, so a container that stretches it produces a blurry image on a high-DPI display unless the host renders the buffer at the device-pixel size itself.

## Related components

- [NodeCanvas](./node-canvas.md) — the camera-over-content surface with a canvas layer, for anything past an empty element.
