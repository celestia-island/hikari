---
title: Minimap3D
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D

`HkMinimap3D` is the stereoscopic corner minimap of [Board3D](./board-3d.md): a small second view of the scene showing the main camera's glyph, the view-plane frame and a marker per object, with a zoom bar, a slider pop and a collapse affordance. It belongs to the board-3d composite and is mounted by the board by default.

The card has two modes, and they are different instruments. `mode="map"` is the renderer described above. `mode="gizmo"` is a **view controller** — a navigation ball drawn in SVG from the main camera's pose alone, with two ride-along arcs mirrored across it — roll on the inline-start side and field of view on the inline-end side — so no second GL context stays alive; the bar's toggle switches between them at any time.

### When to use it

- You rarely mount it yourself: [Board3D](./board-3d.md) docks it in the bottom right when `ready` and not `failed`, and gates it on its own `minimap` prop.
- A 2D minimap over a node graph is a different component on its parent family — `Minimap` under [Board](./board.md).
- The Rust mirror owns the card chrome and the controller's maths; the map camera, the marker meshes and the GL surface are the host's (see the third section).

## Import

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` takes a required `engine` — the `Board3DEngine` that [Board3D](./board-3d.md) emits from `ready` — and nothing else mandatory. That requirement is real: the setup reads `engine.camera`, `engine.controls` and `engine.objects()` immediately, so a placeholder object throws at mount. A host that wants the card mounts a board and hands the emitted engine down; there is no engine-free form of the Vue component. The Rust mirror takes no engine at all: the renderer, the scene graph, the controls and the GL surface are host state, so the map camera arrives as controlled props instead.

`collapsible` grows the minimize button in the zoom bar; `defaultCollapsed` mounts straight into the folded map-icon state, in which case the renderer initializes lazily on first expand — a folded-at-mount map never builds a GL surface at all. `defaultMode` picks the starting mode. `zoomControls` (default `true`) keeps the − / percent / + triple in the bar; a consumer whose main view is a perspective 3D camera turns it off, because the percentage is the map camera's own auto-fit radius and never moves with the main camera's zoom. The reset button, the mode toggle and the collapse button stay in both modes.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## The map mode: zoom ladder, slider and reset

The zoom ladder runs from 50% to 250% in 15% steps, with 100% meaning "everything fits" and higher meaning closer; `zoomPercent` is clamped into that range, and a non-finite value reads as 100. The bar is laid out in three seats: the reset and mode buttons at the inline start, the step-out/step-in pair flanking the centred percent label as one cluster, and the collapse button at the inline end. Pressing the percent label opens the slider pop, whose ends are labelled with the ladder bounds and whose slider is the same sm slider the rest of the family uses. With `zoomControls={false}` the percent label and the step-out/step-in pair leave the bar; the reset, mode and collapse buttons stay.

The reset button is a control, not part of the zoom triple: it stays in the bar in both modes and with `zoomControls={false}`. It levels the horizon (roll back to 0°), restores the lens the board mounted with — even one outside the controller's 10°–120° ladder, because the host's `applyCameraConfig` owns the clamp — closes the slider pop, lands the map ladder on 100%, reseeds the map eye, then calls the host's `onReset`. A mounted lens outside (0°, 180°) cannot be restored meaningfully and falls back to the default 45°. A read-out board (`controls.enabled === false`) is never written, though the host's callback still runs; the SCADA 3D pickup wires its camera fit there.

The map camera orbits on a sphere around the main camera, seeded so the first frame already shows a useful angle; a drag sweeps it, and a refit is throttled to 300 ms so a moving scene does not re-fit on every frame. The main camera's glyph and the view-plane frame ride a helper layer, so markers resolve against the scene while the glyphs stay legible on top.

`[D]` The **wheel does not step the ladder** on the Rust side even though the event is typed and carries a real `deltaY`: the binding exists only to stop the page scroll and keep the gesture off the board. The host drives zoom through `zoom_percent` and `on_zoom_to`, and the buttons and slider still step it. `[D]` The reset button reports Vue's three facts as three calls: `on_reset`, `on_zoom_to(100)` and `on_slider_open_change(false)`.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## The gizmo mode: the navigation ball and the FOV column

The controller is a ball with a ring, an outline, three axes and six handles — one per axis end, painted back to front — plus a roll dot. Handles are `role="button"` with `aria-disabled` and an accessible name; the ring is a drag surface for the horizon roll. An end the board cannot actually fly to — a polar window that stops short of that view, like a turntable globe and its poles — carries `data-reachable="false"`, dims, leaves the tab order and is announced disabled: a control that looks live and does nothing reads as broken, so the card states which views the scene has. Two arcs mirror each other across the ball on the same 200×110 drawing surface: the field-of-view arc on the inline-end side (its caption and value column reads the lens in degrees) and the roll arc on the inline-start side (its column reads the horizon roll). Both are `role="slider"` rails with a value column, a keyboard contract and an absolute drag. The bar's shape is now the same in both modes: the controller's former roll triple is gone, and the mode button becomes "Show minimap".

The roll arc is an absolute ladder from −180° to +180° that names the angle outright — a press or drag sets the roll directly on the very frame it happens (the controller drives the host's own controls update through `applyCameraConfig`, so a demand-rendered host repaints at once instead of waiting for the next unrelated change), the keyboard steps 1° / 4° with Home / End at the ends, and a readout at the ±180° seam keeps the sign the user walked to, because those are one pose. `steerable` is what the ball reflects — when the board does not accept steering, the controller degrades to a read-out: no gestures, no ring grab zone, both arcs disabled.

`[D]` Steering is **reported, never performed**: Vue mutates the board's own `OrbitControls`, `camera.up` and engine flights in place; the mirror emits the already-resolved numbers the controls call would take (`on_steer` for `rotateLeft` / `rotateUp`, `on_dolly` for the wheel, `on_fov` for `applyCameraConfig`, `on_axis_view` for an axis-end tap, `on_roll` / `on_roll_to` for the ring and the roll arc). The host keeps the polar window and decides whether an axis view is reachable. The mirror has no polar window to read, so it cannot ask that question: every end it paints is `data-reachable="true"` while the board is steerable AND an `on_axis_view` handler is wired, and all six read `false` otherwise — it reports the tap through `on_axis_view` and lets the host decide; the same boolean drives their `tabindex` / `aria-disabled`. A Vue host that owns the snap itself defines `engine.axisView(axis, sign)` — presence of the hook takes all six ends over: the controller levels the horizon, hands over the press without issuing the snap flight (only the press's own flight-cancel `flyTo(..., 0)`, which every press makes), and marks every end reachable, because the host has taken the question (a runtime that widens its own polar window for the flight can snap to views the window alone calls unreachable).

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## Folding, the chrome contract and the host-owned surface

Folding renders a small map-icon button in the card's place; pressing it expands. The bar hides itself while a drag is in progress, and the zoom chrome marks its own gestures so a press on the bar never arms an orbit.

`[D]` Every 3D API is host-owned, one by one: the second `PerspectiveCamera` (fov 48, near 0.1, far 10000), the helper-layer glyphs, the view-plane frame, the per-object marker meshes and their colour, `addPostRender` / `removePostRender`, and the `dispose()` + `forceContextLoss()` on unmount. The mirror renders Vue's bare `canvas.hk-minimap3d-canvas` shell with the same `width`/`height` attributes when the host injects no canvas, so a host that resolves the element by class still finds it.

`[D]` The labels differ in source but not in wording: Vue hard-codes the `zoomToolbar.*` literals, while the mirror reads `components.hk.minimap3d.*` and `components.hk.zoomToolbar.resetView` through `t()` with those same words as fallbacks, so the English DOM is identical. `[D]` There is no document-level pop dismissal and no pointer capture on the Rust side: Escape and outside-click for the slider pop belong to the host, and a drag that leaves the card stops until the pointer returns.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Props** — `Minimap3D`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## Accessibility

- Every bar button carries an accessible name and a matching `title`, and the mode button reads "Show view controller" or "Show minimap" according to what a click brings; the reset button keeps "Reset view", the map-only zoom controls keep "Zoom out" / "Zoom in" / "Zoom level", and the controller's two arcs carry their own slider names ("Roll", "Field of view").
- The map mode's percent label is a button with `aria-haspopup="dialog"` and `aria-expanded` tracking the slider pop, so the pop is announced as a disclosure rather than appearing out of nowhere. In the controller, the two arcs are the sliders: each is a `role="slider"` with `aria-orientation`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow`, `aria-valuetext` and `aria-disabled`, and both accept arrow / PageUp / PageDown / Home / End keys.
- The slider pop's scale labels at both ends are `aria-hidden`, because the slider itself carries the value and the range; they are visual context only.
- The frozen state is a single button named "Show minimap" — there is exactly one control in that state, and it does one thing.
- The navigation ball emits per-handle `role="button"`, `tabindex` and `aria-disabled`, so the axis ends are exposed to assistive technology; the two arcs are focusable sliders beside it. `[D]` They are **not keyboard-activatable on the Rust side**: the ball arrives as one trusted markup string, so no per-node key listener can be attached. A press-and-release inside the handle's slop fires `on_axis_view`; a host that wants keyboard parity owns the key handling of an SVG it re-emits.
- Panning the overview, dragging the ball and dragging the ring are drag gestures with no keyboard equivalent on either side; the bar's buttons are the keyboard-reachable subset, which is why they carry names.
- The card is a pointer instrument inside a larger pointer instrument: the board itself is unfocusable, so nothing here is reachable without a pointer unless the host provides its own controls in the board's overlay.

## Related components

- [Board3D](./board-3d.md) — the scene surface this minimap belongs to, and the component that docks it by default.
