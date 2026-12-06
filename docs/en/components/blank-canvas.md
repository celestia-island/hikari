---
title: BlankCanvas
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas

`HkBlankCanvas` is the base view for a full-bleed mount: a 100% × 100% host box, a size-ready gate, resize and teardown signals, and an overlay layer drawn above the mount. The component draws **nothing** of its own — no background, no grid, no empty state, no call to action — which is exactly what makes it a canvas base rather than a panel.

- Reach for it when a view *is* a canvas and nothing else: a 3D twin hands the whole surface to a three.js renderer, an embedded editor hands it to whatever the host embeds. The shape of those views is not a layout this library should model.
- The size gate exists for one concrete bug: initialising a WebGL context (or an editor) against a 0 × 0 element is the cause of the "first frame is wrong, then it settles" flicker. Waiting one frame for layout is cheaper than rebuilding the surface.
- A camera over node content is [NodeCanvas](./node-canvas.md); a graph of wired boxes is [Board](./board.md). Both are rich surfaces — this one is the empty box underneath them.

## Import

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` is `{ width, height }` in whole CSS pixels and is exported from both sides. In Rust the mirror is a plain function, `BlankCanvas(BlankCanvasProps { … })`.

## The three layers

The render is exactly three elements:

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

The mount is `position: absolute; inset: 0` inside a `position: relative` root, so the host's renderer can size itself from the element's box without the component contributing any layout of its own. The overlay is `inset: 0` with `pointer-events: none` on the layer and `pointer-events: auto` re-enabled on each direct child — device cards, leader lines and HUD panels sit over the canvas while the canvas keeps receiving gestures between them.

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

The `children` shape is the rsx slot rule for this component: `BlankCanvasProps::children` is the one field without a default, so it is `Option<Element>` on the wire and takes a bare `rsx!` block. The `overlay` takes `Some(…)`, because it is declared `Option<Element>`. The two cards are *not* the same diagram: Vue's shows a slot-rendered placeholder inside the mount plus an overlay badge, and the Rust mirror only appears again in the next section, because a slot's content there is host markup rather than a component feature.

## The ready gate and the size bookkeeping

Vue keeps a `ready` ref and flips it on the first non-zero measurement. Its `publish()` decision table is short and the mirror exports it as pure functions so a host that runs its own observer reaches byte-identical decisions:

| Situation | What happens |
| --- | --- |
| not ready, measured 0 on either axis | nothing; try again on the next reading |
| not ready, measured non-zero | set `ready`, call `onMount(el, size)` **once** |
| ready, size unchanged | nothing |
| ready, size changed | store it, call `onResize(size)` |

`blank_canvas_measure(width, height)` rounds with `Math.round` semantics (half toward +∞), so a 10.5px box reads 11 on both sides instead of Rust's default half-away-from-zero 10. `blank_canvas_publish(ready, previous, next)` is the table above without the side effects, `blank_canvas_size_after` is the "only store a changed box" half, and `blank_canvas_has_size` is the non-zero test.

The gate is published as `data-ready`: Vue writes `data-ready=""` once ready and omits the attribute before, and the mirror does the same through `blank_canvas_data_ready`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

The two boxes are identical except for `data-ready`, which is what a host's CSS keys off to hide a surface until it has a real size. Vue never lets you set `ready` — it is derived; the mirror exposes it as a prop precisely because it has no observer of its own.

## What is mirrored and what is the host's

The Vue component owns the lifecycle: `onMounted` schedules a `requestAnimationFrame` and a `ResizeObserver`, `publish()` fires the `onMount` / `onResize` callbacks, and `onBeforeUnmount` disconnects the observer and fires `onUnmount` **only if** the gate had opened (a surface that never initialised has nothing to dispose).

The mirror cannot hold that state or reach an observer, so the split is:

- **No `onMount` / `onResize` / `onUnmount` props.** The host owns the observer that would fire them; a prop that can never fire would be a dead channel. What the mirror *does* ship is the decision table above, so the host's observer and Vue's agree.
- **`expose({ size, ready, measure })` has no Rust equivalent.** In Vue you read the box through a template ref; in Rust you hold the `BlankCanvasSize` your own measurement produced and pass `ready` down from it.
- **The props are `aria_label` / `children` / `overlay` / `ready`** — Vue's `ariaLabel`, default slot, `overlay` slot and internal `ready` ref.

Vue's `BlankCanvasSize` values are rounded before they reach a callback, so a host that stores the raw `getBoundingClientRect()` width gets a fractional number back on one side and an integer on the other. Round first; `blank_canvas_measure` is the function that does it.

Two hosts reach the same verdict through the exported table: measuring a 640×360 box on a not-yet-ready surface yields `blank_canvas_publish(false, size(0,0), size(640,360))` → the mount event, and a later 640×361 reading yields the resize event; a 0 on either axis yields nothing at all. A host that runs its own observer therefore reproduces Vue's behaviour without copying its closures.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**Props** — `BlankCanvas`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## Accessibility

- The root is a plain div. `ariaLabel` becomes its `aria-label`, but a div with no role is **not** a named region — assistive technology will mostly ignore the label. If the surface must be a landmark, wrap it in a `<main>` / `<section>` landmark or give the wrapper a role; the label alone does not do it.
- The component contributes no focusable element and no Tab stop. Any keyboard affordance is the host's.
- The overlay layer is `pointer-events: none` with per-child re-enabling, which is a hit-testing rule and not an accessibility rule: the overlay's children stay in the tab order, so a HUD built here must manage its own focus and must not swallow the canvas's keyboard gestures.
- The mount has no `role="application"`, so screen readers stay in browse mode over it. A renderer that implements its own keyboard model should be announced as one by the host, not by this box.
- Nothing announces the ready transition. A host that reacts to `onMount` by starting a load should announce the result itself; `data-ready` is a styling hook, not a live region.

## Related components

- [NodeCanvas](./node-canvas.md) — the camera-over-content surface; the next step up from a blank mount.
