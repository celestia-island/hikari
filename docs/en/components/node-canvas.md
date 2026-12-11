---
title: NodeCanvas
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas

`HkNodeCanvas` is the base view for a pannable, zoomable node surface: a camera over a piece of content, with an edge layer, an optional Canvas2D layer, a screen-space overlay and a minimap dock. Industrial topologies, media pipelines, topic maps and ladder diagrams are all the same shape — a camera over content — and this is that shape.

- Reach for it when the content is free-form (anything you can draw in world units) and the component's job is the camera: wheel zoom on a fixed grid, drag panning, `fit()`, pinch, and the screen ↔ world mapping.
- A graph whose content is a set of boxes the component positions for you, with node dragging and a camera it owns, is [Board](./board.md). A lane board of cards is [Kanban](./kanban.md); the empty mount underneath everything is [BlankCanvas](./blank-canvas.md).
- Everything else — node look, node data, node layout — is yours, drawn through the default slot in **world** units.

## Import

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` is the defaults object (`zoomFactor` 1.05, `minZoom` 0.2, `maxZoom` 4, `zoomGridStep` 0.05, `fitPadding` 40, `fitCap` 1.25); the mirror pins the same six as `NODE_CANVAS_*` constants. In Rust the mirror is a plain function, `NodeCanvas(NodeCanvasProps { … })`.

## The four layers and the camera transform

The render, top to bottom:

```text
div.hk-node-canvas [data-pannable] [aria-label] [touch-action:none]
  canvas.hk-node-canvas-canvas     ← your 2D context target (pointer-events: none)
  svg.hk-node-canvas-edges         ← the routed edges, inside the camera transform
    g[transform="translate(X Y) scale(K)"]
  div.hk-node-canvas-layer         ← the default slot: WORLD units
    style="transform: translate(Xpx, Ypx) scale(K)"
  div.hk-node-canvas-overlay       ← the overlay slot: SCREEN units, unscaled
  div.hk-node-canvas-minimap       ← the minimap slot, in a corner
```

The camera is `{ k, x, y }`: `k` is the zoom factor (1 is 1:1) and `x` / `y` translate the content origin in **screen** pixels. The layer applies `translate(x, y) scale(k)` from a `transform-origin: 0 0`, so world coordinate `w` paints at `w · k + (x, y)`. The overlay deliberately does *not* scale — chrome stays readable at every zoom.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "0px",
  top: "0px",
  width: "160px",
  height: "64px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};
const tag: CSSProperties = { position: "absolute", bottom: "8px", right: "8px", color: "#8b949e", fontSize: "12px" };

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      contentBounds={{ x: 0, y: 0, width: 520, height: 260 }}
      minimap={false}
      ariaLabel="Pipeline"
      v-slots={{
        default: () => <div style={node}>Compressor</div>,
        overlay: () => <span style={tag}>1:1</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            aria_label: Some("Pipeline".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;padding:12px;background:#1d232c;color:#c9d1d9;border-radius:8px",
                    "Compressor"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "1:1" }
            },
        }
    }
}
```

The `children` / `overlay` / `minimap_slot` fields have no default, so each is `Option<Element>` on the wire; `children` and `overlay` take a bare `rsx!` block above (the slot rule for this component). An **empty** slot cannot be written as `rsx! {}` — the macro rejects it with "Expected element, braced expression, or control flow" — so a canvas with no default content passes an empty element such as `rsx! { span { } }` instead.

## Zoom, pan, fit and the clamp

Vue owns the camera unless you pass `camera` as `v-model:camera`; with a controlled camera it mirrors your writes back through a small pending-request queue and stops auto-fitting. The gesture set:

- **Wheel** zooms by `zoomFactor` per tick, anchored at the pointer, snapped to `zoomGridStep` (`0` disables snapping) and clamped to `[minZoom, maxZoom]`.
- **Drag** pans; a press has to travel before it counts as a drag (`PAN_SLOP`), otherwise it is a tap.
- **Pinch** zooms about the midpoint of two touch pointers (when `pinchable`).
- **`fit()`** frames `contentBounds` with `fitPadding` around it, capped at `fitCap` so a tiny graph is not blown up.
- **`clampToBounds`** (on by default) refuses any camera that would push the content hull more than half a viewport past the visible edge.

`fitOnLoad` frames the component's **own** camera on start, and stops for good once the camera has been moved by hand — so a late `contentBounds` change cannot throw the user's view away. `fitControlled` opts a host-supplied camera into that first framing.

The mirror turns all of it into pure helpers the host drives: `node_canvas_zoom_by`, `node_canvas_fit_camera`, `node_canvas_settle`, `node_canvas_clamp_camera_to_bounds`, `node_canvas_lod_level`, `node_canvas_layer_transform`, `node_canvas_world_to_screen`.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.6, x: -40.0, y: -24.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Compressor"
                }
                div { style: "position:absolute;left:260px;top:120px;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Radiator"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "160%" }
            },
        }
    }
}
```

The snapshot is a **controlled still frame**: a camera at 1.6× translated off origin. Nothing animates and no gesture is running — the Rust fold shows where the camera prop puts the content, which is exactly what a host that drives the camera itself will see.

## Edges: routing, sides and the injected-markup consequence

An edge is `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`, with `from` / `to` in **world** coordinates. `edgeRouting` picks the default strategy and an individual edge overrides it: `bezier` (a cubic whose control points leave along the anchor side normals, the default), `orthogonal` (a Manhattan elbow), or `direct` (a straight line). `fromSide` / `toSide` (`N` / `S` / `E` / `W`) pin which side the line leaves and arrives on instead of letting the router guess from the delta; `subpaths` overrides the visible geometry entirely for hand-routed runs.

`interactiveEdges` is off by default. Turning it on adds a fat invisible hit stroke over every edge, hover highlighting that dims the rest (`hoverDimming`), and the `edge-hover` / `edge-click` / `edge-contextmenu` events — a touch long-press on an edge synthesizes the context menu, so pointer and touch share one menu path.

**[D]** The Rust mirror's edge layer is injected markup: tairitsu's element tree has no SVG-namespace creation path, so the whole `<svg>` goes through `dangerous_inner_html` on a `display:contents` host. An injected subtree carries no vdom event binding, so the hover / click / contextmenu protocol is **host-side** there. The markup still exposes `data-edge-id` and `data-edge-type` on every stroke, the hover and the selection are controlled props (`hovered_edge_id` / `selected_edge_id`), and the rules survive as pure helpers: `node_canvas_edge_classes`, `node_canvas_edge_hit_width`, `node_canvas_edge_hold_survives`.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Camera = { k: number; x: number; y: number };
type Edge = {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  routing?: "bezier" | "orthogonal" | "direct";
  dashed?: boolean;
};

const frame: CSSProperties = { height: "200px" };
const camera: Camera = { k: 1, x: 0, y: 0 };
const edges: Edge[] = [
  { id: "steam", from: { x: 160, y: 32 }, to: { x: 300, y: 32 }, label: "steam", routing: "bezier" },
  { id: "water", from: { x: 160, y: 96 }, to: { x: 300, y: 96 }, routing: "orthogonal", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      camera={camera}
      edges={edges}
      edgeRouting="direct"
      interactiveEdges={true}
      selectedEdgeId="water"
      contentBounds={{ x: 0, y: 0, width: 460, height: 160 }}
      minimap={false}
      ariaLabel="Two-pipe schematic"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        NodeCanvas {
            width: 640.0,
            height: 200.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 460.0, height: 160.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            edge_routing: EdgeRouting::Direct,
            interactive_edges: true,
            selected_edge_id: Some("water".to_string()),
            edges: vec![
                NodeCanvasEdge {
                    id: "steam".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 32.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 32.0 },
                    label: Some("steam".to_string()),
                    routing: Some(EdgeRouting::Bezier),
                    ..Default::default()
                },
                NodeCanvasEdge {
                    id: "water".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 96.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 96.0 },
                    routing: Some(EdgeRouting::Orthogonal),
                    dashed: Some(true),
                    ..Default::default()
                },
            ],
            children: rsx! { span { } },
            overlay: rsx! { span { } },
        }
    }
}
```

`selectedEdgeId` is the host's selection and keeps that edge in the selected class regardless of hover; in Vue it is a prop, in Rust `selected_edge_id`, and both forms spell the payload the same way. The Vue examples above declare the camera and edge shapes locally (`type Camera` / `type Edge`) because the barrel exports the component and `NODE_CANVAS_DEFAULTS` but not the geometry interfaces — the component re-exports them from its own module, not from the package root.

## Print mode and the retired exporters

`printMode` turns the surface into a fixed paper box (`printPaper` picks the size, `auto` follows the viewport), drops `data-pannable`, and unbinds every gesture including the wheel — a print surface never takes scrolling. The mirror keeps `print_mode` + `print_paper` and pins the box through `node_canvas_paper_size`.

Vue also exposes `exportSVG()` and `exportPNG()`. Those are **retired in the mirror**: they build DOM nodes, which a WASI host cannot. The vector payload is already in the DOM as injected markup, so a Rust host serialises what it rendered.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            print_mode: true,
            minimap: false,
            aria_label: Some("Printed schematic".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:20px;top:20px;width:200px;height:80px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center",
                    "Printed layout"
                }
            },
            overlay: rsx! { span { } },
        }
    }
}
```

## Interaction

Vue's gestures ride the pointer family: `pointerdown` / `pointermove` / `pointerup` / `pointercancel` plus a window-level release, with real pointer capture and a `ResizeObserver` that keeps the viewport measurement current. The mirror re-bases the whole machine on the **mouse family** (`mousedown` / `mousemove` / `mouseup`) and keeps its gesture state in a module-level registry keyed by `instance_key`, with Vue's `PAN_SLOP` still gating the first move.

The consequences are declared, not accidental:

- **Touch panning is unavailable.** A touch screen produces no `mousemove` sequence, so the mouse-based chain never starts.
- **A pan that leaves the surface stops tracking** until the pointer returns; the root-level `mouseup` ends a release inside the surface, and a release outside it is the host's to report (`node_canvas_blur` is the escape hatch).
- **The two-pointer pinch is unreachable** from the component's own bindings: the mouse reads as one pointer id. The pure pinch machine stays exported for a host that tracks real pointer ids.
- **The wheel steps nothing.** The handler calls `preventDefault` while `zoomable` (the page must not scroll under the canvas) and reads none of the payload: the host drives the camera through the `camera` prop.
- **`instance_key` must be non-empty** for the gestures to register. An unset key would alias every default-keyed canvas into one shared registry slot, so the registry functions short-circuit on the empty string.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "40px",
  top: "40px",
  width: "180px",
  height: "72px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};

export default () => {
  const camera = ref({ k: 1, x: 0, y: 0 });
  return (
    <div style={frame}>
      <HkNodeCanvas
        v-model:camera={camera.value}
        contentBounds={{ x: 0, y: 0, width: 460, height: 220 }}
        minimap={false}
        ariaLabel="Pannable pipeline"
        v-slots={{ default: () => <div style={node}>Wheel to zoom, drag to pan</div> }}
      />
    </div>
  );
};
```

This is the interactive card: the wheel zooms about the pointer and snapping to the 0.05 grid, a background drag pans, and `fit()` is available through the component's exposed handle. There is no Rust background for it — a snapshot is a still frame and the whole card is the gesture.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `camera` | <code>Object as PropType&lt;NodeCanvasCamera &#124; undefined&gt;</code> | `undefined` | — |
| `contentBounds` | <code>Object as PropType&lt;NodeCanvasBounds &#124; null&gt;</code> | `null` | — |
| `minZoom` | `Number` | `NODE_CANVAS_DEFAULTS.minZoom` | — |
| `maxZoom` | `Number` | `NODE_CANVAS_DEFAULTS.maxZoom` | — |
| `zoomFactor` | `Number` | `NODE_CANVAS_DEFAULTS.zoomFactor` | — |
| `zoomGridStep` | `Number` | `NODE_CANVAS_DEFAULTS.zoomGridStep` | — |
| `fitPadding` | `Number` | `NODE_CANVAS_DEFAULTS.fitPadding` | — |
| `fitCap` | `Number` | `NODE_CANVAS_DEFAULTS.fitCap` | — |
| `fitFloor` | `Number` | `undefined` | — |
| `fitOnLoad` | `Boolean` | `true` | — |
| `fitControlled` | `Boolean` | `false` | — |
| `pannable` | `Boolean` | `true` | — |
| `zoomable` | `Boolean` | `true` | — |
| `clampToBounds` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapPlacement` | `String as PropType<MinimapPlacement>` | `"bottom-right"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `edges` | `Array as PropType<NodeCanvasEdge[]>` | `() => []` | — |
| `edgeRouting` | `String as PropType<EdgeRouting>` | `"bezier" as EdgeRouting` | — |
| `interactiveEdges` | `Boolean` | `false` | — |
| `selectedEdgeId` | <code>String as PropType&lt;string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `hoverDimming` | `Boolean` | `true` | — |
| `lodThresholds` | `Object as PropType<LodThresholds>` | `() => ({ ...LOD_DEFAULTS })` | — |
| `onFrame` | <code>Function as PropType&lt;((frame: NodeCanvasFrameContext) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `printMode` | `Boolean` | `false` | — |
| `printPaper` | `String as PropType<PrintPaper>` | `"auto" as PrintPaper` | — |
| `tweenMs` | `Number` | `0` | — |
| `pinchable` | `Boolean` | `true` | — |
| `respectReducedMotion` | `Boolean` | `true` | — |
| `pointerScale` | <code>Function as PropType&lt;(() =&gt; { x: number; y: number }) &#124; undefined&gt;</code> | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**Props** — `NodeCanvas`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `camera` | `Option<NodeCanvasCamera>` | `None` | The controlled camera (Vue: `camera`, `v-model:camera`). |
| `inner_camera` | `Option<NodeCanvasCamera>` | `None` | Vue's internal seed camera (used only when `camera` is absent — Vue's `inner` ref, which `fitOnLoad` frames). |
| `content_bounds` | `Option<NodeCanvasBounds>` | `None` | The content hull, in world units — what `fit` frames and what the bounds clamp refuses to strand. |
| `width` | `f64` | `0.0` | The measured viewport in CSS px (Vue: the `ResizeObserver`). |
| `height` | `f64` | `0.0` | — |
| `origin` | `Option<NodeCanvasPoint>` | `None` | The root box's client-space origin, subtracted from a pointer position before a wheel zoom or a pinch (Vue: `getBoundingClientRect()`). |
| `min_zoom` | `f64` | `NODE_CANVAS_MIN_ZOOM (0.2)` | Smallest zoom the camera will settle on. |
| `max_zoom` | `f64` | `NODE_CANVAS_MAX_ZOOM (4.0)` | Largest zoom the camera will settle on. |
| `zoom_factor` | `f64` | `NODE_CANVAS_ZOOM_FACTOR (1.05)` | One wheel/trackpad step multiplies zoom by this factor. |
| `zoom_grid_step` | `f64` | `NODE_CANVAS_ZOOM_GRID_STEP (0.05)` | Zoom is snapped to this grid (0 disables snapping). |
| `fit_padding` | `f64` | `NODE_CANVAS_FIT_PADDING (40.0)` | Padding (px) left around the content when fitting. |
| `fit_cap` | `f64` | `NODE_CANVAS_FIT_CAP (1.25)` | Largest zoom `fit` will choose. |
| `fit_floor` | `Option<f64>` | `None` | Smallest zoom `fit` will choose, independent of the manual minimum. |
| `fit_on_load` | `bool` | `true` | Frame the content immediately instead of starting at 1:1. |
| `fit_controlled` | `bool` | `false` | Also frame a host-supplied `camera` (Vue: `fitControlled`). |
| `pannable` | `bool` | `true` | Whether dragging pans the camera. |
| `zoomable` | `bool` | `true` | Whether the wheel zooms. |
| `clamp_to_bounds` | `bool` | `true` | Keep the content within reach (the bounds clamp). |
| `minimap` | `bool` | `true` | Mount the minimap in the corner (Vue: `minimap`). |
| `minimap_placement` | `MinimapPlacement` | `MinimapPlacement::BottomRight` | Which corner the minimap takes. |
| `aria_label` | `Option<String>` | `None` | The surface's accessible name. |
| `edges` | `Vec<NodeCanvasEdge>` | `[]` | Edges to render between nodes. |
| `edge_routing` | `EdgeRouting` | `EdgeRouting::Bezier` | Default routing strategy for edges (each edge may override it). |
| `interactive_edges` | `bool` | `false` | Make the edge layer interactive: halo ink, the hover/dim class table and the fat hit strokes. |
| `selected_edge_id` | `Option<String>` | `None` | The edge id that stays highlighted regardless of hover — the host's selection. |
| `hover_dimming` | `bool` | `true` | Dim the edges that are neither hovered nor selected while one IS hovered. |
| `lod_thresholds` | `LodThresholds` | `LodThresholds::default()` | Zoom thresholds for level of detail. |
| `print_mode` | `bool` | `false` | Print mode: no gestures, a fixed paper box. |
| `print_paper` | `PrintPaper` | `PrintPaper::Auto` | Paper size for print mode (`auto` follows the viewport). |
| `tween_ms` | `f64` | `0.0` | Camera tween duration in ms (0 disables tweening). |
| `pinchable` | `bool` | `true` | Two-finger pinch-to-zoom on touch devices. |
| `respect_reduced_motion` | `bool` | `true` | Snap tweens when reduced motion is active. |
| `reduced_motion` | `bool` | `false` | Whether reduced motion is active (Vue: a `matchMedia` computed). |
| `pointer_scale` | `(f64, f64)` | `(1.0, 1.0)` | DPI scale provider: maps pointer coordinates to drawn coordinates for a canvas inside a CSS `zoom`/`transform: scale()` container. |
| `hovered_edge_id` | `Option<String>` | `None` | The controlled hovered edge id (Vue's `hoveredEdgeId` ref — see the header for why it cannot be the component's). |
| `instance_key` | `String` | `""` | The gesture registry key (Vue's per-mount closures). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the 2D context. |
| `children` | `Element` | `(empty)` | Default slot: the host draws node content in WORLD coordinates. |
| `overlay` | `Element` | `(empty)` | Overlay slot: screen-coordinate chrome (inspectors, rails, HUD). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the component owns where the map sits, the host owns what it shows. |
| `on_camera_change` | `Option<EventHandler<NodeCanvasCamera>>` | `None` | A gesture (or an imperative camera move) resolved to a new camera. |

<!-- api:end -->

## Accessibility

- The root is a div that takes its `aria-label` from `ariaLabel`, but a `div` with no role is not a named region: the label is mostly inert. Wrap the canvas in the landmark the page needs.
- Nothing inside is focusable, and neither form ships keyboard pan or keyboard zoom. A mouse-only surface is the honest reading; a keyboard path is host work.
- `touch-action: none` is set inline only when `pannable` or `zoomable` and only outside print mode, so a surface that consumes the gesture stops the page scrolling under the finger and a print surface never does.
- The edge hit strokes exist only while `interactiveEdges`, and they are path elements that are not focusable — the context menu they open is pointer- and touch-only. Provide a second path to the same action.
- `printMode` removes the gesture surface but keeps the visual payload, which is the right shape for "render this, do not interact with it".

## Related components

- [Board](./board.md) — the node-and-edge board that positions your boxes for you and owns its own camera.
