---
title: Minimap
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap

- In [ImageViewer](./image-viewer.md) it is the navigator under the canvas for the whole session, `collapsible` so the user can hide it; the viewer no longer drops to the toolbar-only form at fit (user direction 2026-12-30), so the toolbar-only form is now a host's explicit opt-in.
- Mount it on its own over any surface with the same camera model — a canvas, a 3D scene, a board — feeding `zoom` / `panX` / `panY` and handling `zoomTo` / `reset` / `panDelta`.
- Without an `imageSrc`, without boxes and without `toolbarOnly` it renders nothing at all; a map with nothing to say is not drawn.

## Import

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

The Rust form is a plain function, `Minimap(MinimapProps { … })`. In Vue the box type is `{ id, bounds: { x, y, w, h }, color }`; in Rust the same shape is `MinimapBox { id, bounds: MinimapRect, … }`, and the hub is `Option<MinimapPoint>`. Both `content_bounds` and the zoom governance carry defaults, so an empty component block renders a usable toolbar.

## The map, the boxes and the viewport rectangle

The drawn map is a fixed 200×110 viewBox. The world rect it shows is the content inflated by an overpan of `max(content * 0.5, viewport * 0.3)` on each axis, fitted with `min(sx, sy)` and centred on the shorter axis — that overpan is what lets the viewport rectangle travel past the content's edge without leaving the map. `overpan` is that inflation as a fraction of the content's extent: `0.5` by default, and `0` shows the content alone, which is what an image navigator wants (its viewport rectangle cannot leave the picture, so the picture fills the card instead of a quarter of it); the viewport floor scales with the fraction — 60% of the viewport times `overpan`, 30% at the default. Each box is a rounded rectangle in its own colour at 28% opacity; the hub is a small filled circle with a drop shadow; the viewport is a dashed, unfilled rectangle at 85% opacity, derived from the camera (`left = -panX / zoom`, then projected).

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` The Rust map is one trusted markup string rendered through `dangerous_inner_html` on a `display: contents` host, because the host stack creates elements in the HTML namespace and an `rsx!` `svg { … }` child would never paint. Every consumer string that enters that markup (`color`, `imageSrc`) is attribute-escaped, and the numbers are formatted by the same helper that keeps `100` rather than Rust's `100.0` in the percent label.

## An image background, and the toolbar-only form

`imageSrc` turns the map into an image navigator: the picture fills its `imageBounds` (falling back to `contentBounds`) and the boxes are drawn over it. That is the shape the viewer uses, and it is also why the map renders even with no boxes once an `imageSrc` is set: the image itself is content.

`toolbarOnly` drops the map and keeps the zoom bar. It exists for one situation: a host whose viewport rectangle is uninformative at rest but which still owes the user zoom controls. The viewer used to opt in at fit zoom; since 2026-12-30 it keeps the whole card resident and `collapsible` instead, so the form is a host's explicit choice.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

The governance above is a 30%–800% camera, which is what a viewer with a `MAX_ZOOM` of 8 and a small fit scale needs: the default range is a 50%–200% camera with 5% steps, and a host with a wider native range overrides all three.

## The zoom bar and its slider

The bar is laid out in three seats: the reset button (when its prop allows) at the inline start, the ± zoom pair flanking the centred percentage label as one cluster, and the collapse button (when its prop allows) at the inline end. `zoomStepPercent` steps the buttons, clamped into `[minZoomPercent, maxZoomPercent]`; a button disables itself at its end of the range through `canZoomIn` / `canZoomOut`, which the host computes when its camera floor is dynamic.

The label is a button that opens a slider pop upward from the bar. `zoomTo` carries a `source`: `"step"` for the ± buttons, a **relative** one-rung request the consumer may apply directionally, and `"slider"` for the pop, an **absolute** target the consumer must land on and never push past. The slider itself is bounded by min/max alone — the endpoints that gate the buttons deliberately do not gate it, so a host with a dynamic floor clamps inside its own `zoomTo` handler.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue emits `zoomTo(percent, source)`; the mirror folds the two into one `MinimapZoomRequest { percent, source }`, a `MinimapZoomSource::{Step, Slider}`. The slider pop is **controlled** in Rust (`slider_open` + `on_slider_open_change`), because the crate has no document-level listener seam: Vue installs capture-phase `pointerdown` / `keydown` listeners on `document` while the pop is open, the labels toggle it, and a real map drag dismisses it — the mirror keeps the toggle and the drag dismissal but leaves Escape and outside-click to the host.

Collapsing is controlled on the Rust side too: Vue's `collapsed` is `undefined` for the uncontrolled form (the component owns the flag), while the mirror takes `collapsed` as a prop and reports the intent on `on_collapsed_change`. Collapsing also dismisses the pop, like Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

The second map above is the collapsed affordance: a small semi-transparent map-icon button that sits where the card sat, and whose press reports `false` on `on_collapsed_change` so the host can expand it again.

**Snapshot limit.** A Rust fence renders the still chrome for the state it was handed — the map, the bar, and the pop when `slider_open` is set — and no handler runs, so a snapshot never shows a drag in progress or a pop that the host opened in response to a press.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**Props** — `Minimap`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## Accessibility

- The zoom bar is a row of native `<button>` elements, each named by a localized `aria-label` ("Zoom out", "Zoom in", "Reset view", "Hide minimap"); the glyphs are `aria-hidden` decoration.
- The percentage label is a button with `aria-haspopup="dialog"` and `aria-expanded`, so a screen reader knows it opens something and whether that something is open. The pop's slider is a normal slider with the zoom level as its value.
- A step button disables itself at its end of the range — native `disabled`, so it leaves the Tab order while the state holds; the reset button is absent rather than disabled when it is not offered, which is the honest shape for "nothing to reset".
- The map itself is decoration: the `svg` carries no role, no title and no text alternative, and the shapes inside it are not reachable. The camera's real state is the percentage in the label, which is the only number a screen-reader user hears.
- The collapsed affordance is a single button named "Show minimap" whose visible content is a map glyph, `aria-hidden` — so the label is the whole name and the glyph cannot be read as text.
- Both pointer paths are mouse-only in the Rust mirror: the card binds `mousedown` / `mousemove` / `mouseup`, so touch produces no drag, and a drag that leaves the card stops emitting until the pointer returns (the card's own `mouseup` and the `buttons == 0` guard still end it). The zoom buttons are the keyboard-reachable path on both sides, and panning stays on the host's surface.

## Related components

- [ImageViewer](./image-viewer.md) — the viewer this map navigates, and the camera model both of them assume.
