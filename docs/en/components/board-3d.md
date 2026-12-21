---
title: Board3D
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D

`HkBoard3D` is the family's 3D scene surface: a container with a canvas, a world camera with orbit / zoom / pan, world-anchored HTML label chips, an optional stereoscopic minimap and an overlay layer for the page's own chrome. Every scene-like page builds on it.

The board owns the *feel* of the scene — camera policy, orbit windows, the fit and flight maths, picking, theme sync — and the page owns the content. It is to [Board](./board.md) what a 3D scene is to a 2D node graph: the same "surface owns the camera, page owns the objects" split, on a real Three.js renderer.

This is a **composite**. Its two children each have a page:

- [Minimap3D](./minimap-3d.md) — the corner stereoscopic minimap the board docks in the bottom right.
- [StarSystem](./star-system.md) — a ready-made star / planet / satellite scene built on this board.

### When to use it

- Reach for it when the content is objects at world positions seen through a movable camera: a topology in 3D, an operations scene, a model viewer.
- A 2D node graph is [Board](./board.md); a camera over arbitrary DOM is [NodeCanvas](./node-canvas.md); a plain full-bleed canvas for a renderer the host owns is [BlankCanvas](./blank-canvas.md).
- The Rust crate is a WASI target: it owns every piece of arithmetic and the surface — a canvas slot, the label layer, the controlled chrome — but no WebGL, no scene and no picking. The second section is that split.

The board carries the in-page card's rounded corners itself: the root takes its radius from the theme's `--radius-lg` and clips its own layers, so a host no longer wraps it in a rounded frame. A full-bleed host sets `--hk-surface-radius: 0` on the board (Vue) or on an ancestor — the Rust form has no style prop, so the knob rides a host class or wrapper.

## Import

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

The Rust component is a plain function, `Board3D(Board3DProps { … })`, at the crate root with its value types. Two props are required because they have no default and are not `Option`: `minimap_slot` (an `Element`, mounted in the dock) and `children` (the overlay layer). Omitting either is a compile error, so a board with no minimap still passes something — an empty fragment or a one-line placeholder.

Two exports on the Vue side are layer numbers rather than props: `BOARD3D_MAIN_LAYER` and `BOARD3D_HELPERS_LAYER` are the render layers the board itself uses, exported so a host's own helper objects can opt into the same tiering.

## The surface, the camera and the two sides

Vue builds a `THREE.WebGLRenderer`, a `PerspectiveCamera` and `OrbitControls` on mount, runs a frame loop, raycasts picks against the registered objects, and owns the whole GPU lifetime. `fov`, `initialPosition`, `initialTarget`, `minDistance`, `maxDistance`, `enablePan` and `transparentBackground` are **static after mount** — the camera is constructed once, so changing any of them needs a remount.

`[D]` The Rust mirror has none of that. Its canvas is a **slot**: the host acquires the element by `canvas_id`, opens its own context and keeps the scene, the content and the raycast. In exchange the mirror exports every decision as a pure function — `board3d_resolved_pose` (both clamps applied), `board3d_orbit_window` and `board3d_orbit_elevation_window` (the normalised windows), the flight poses (`board3d_fly_pose`, `board3d_focus_pose`, `board3d_frame_pose`, `board3d_topdown_pose`), the pick conversion (`board3d_pointer_ndc`) and the clipping formula (`board3d_clipping_planes`) — so a host reproduces Vue's camera byte for byte.

`ready` is what gates the minimap dock; `failed` swaps the surface for the fallback slot (or a localized note), and `error` carries whatever message the host caught. Vue's `ready(engine)` emit and its `error` emit have no direct analogue: there is no engine handle to hand out.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Orbit windows, labels and the overlay

The camera's distance window is `minDistance` / `maxDistance` (2 … 600 by default); a reversed window is normalised. The elevation window is `minPolarAngle` / `maxPolarAngle` in degrees from the scene's `+Y` axis, the full 0…180° sphere by default. **Equal values pin the elevation and leave azimuth as the only orbit axis** — the turntable a globe picker needs — and a reversed window normalises the same way. While the board is not `interactive`, both windows relax to their full range on the Rust side, because an externally driven camera must never be fought.

Labels are world-anchored chips: a host registers an object with a `label` element and a `labelOffset`, and the board keeps a `CSS2DObject` per id so re-registering replaces the chip instead of stacking one. On the Rust side labels arrive as data — `Board3dLabel { id, text, anchor, offset, class }` — and are projected with the same maths; a chip whose anchor leaves the frustum takes `display:none` rather than being removed.

The overlay layer is the default slot: the page's own chrome, laid over the canvas, with the sheet making children opt back into pointer events. `[D]` The Rust dock is a plain classless container — it mounts the host's minimap content and adds nothing — because Vue's `HkMinimap3D` root already carries the `hk-minimap hk-minimap3d` classes and a same-class wrapper would produce a DOM Vue never produces.

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## Picking, hover and the minimap dock

Vue owns picking: it keeps a `lastHover`, raycasts on hover and on click, applies a 4 px Manhattan press-to-release slop so a grab is not a click, and emits `objectClick` / `objectHover` with the registered id. A grab cancels any in-flight camera flight.

`[D]` The Rust mirror cannot raycast, so it emits the **probe** instead: `on_pick` carries `Board3dPointerPick { client_x, client_y, ndc }`, where `ndc` is present only when the host supplied `canvas_rect` (Vue reads the bounding rect live). `on_pointer_move` and `on_pointer_leave` carry the same kind of fact, and `on_label_click` reports a chip activation. Child-to-root resolution against the host's ids is `board3d_pick_resolve`. All of it is bound to the **mouse family** (`mousedown` / `mouseup` / `mousemove`, a constant pointer id), so a touch screen produces no `mousemove` sequence and touch orbiting is unavailable; a press dragged off the canvas loses its release, which the root's own `mouseup` cancels.

The minimap docks in the bottom right and mounts [Minimap3D](./minimap-3d.md) once the board is ready. `minimapCollapsible` gives it the fold affordance, `minimapDefaultCollapsed` mounts it folded (the renderer then initializes lazily on first expand, so a folded-at-mount map never builds a GL surface), `minimapDefaultMode` picks the stereoscopic map or the navigation ball, and `zoomControls` toggles the minimap's zoom bar (percentage + buttons — the reset, the mode toggle and the collapse button stay) for hosts that dock the map in a context where the zoom controls are dead — e.g. a perspective 3D scene, where the percentage is the map's own auto-fit radius and not a scene zoom. `[D]` On the Rust side those three are configuration the host forwards to its own minimap content — `minimap_collapsible`, `minimap_default_collapsed` and `minimap_default_mode` reach no DOM attribute at all.

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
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
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**Props** — `Board3D`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## Accessibility

- The board is a visual surface with **no role, no accessible name and no tabindex** on either side: it is a `div` containing a `canvas`. A screen-reader user reaches the label chips as text but gets no announcement that a 3D scene exists, and a keyboard user cannot focus it.
- The label chips are the accessible content: Vue attaches the host's own element (so the host decides its semantics), and the Rust mirror projects `text` into a `div` carrying the host's `class`. Give the registered element real text and, when it is an affordance, a real role — the board adds only `hk-board3d-label`.
- All camera interaction — orbit, zoom, pan, picking — is pointer-only on both sides, and the Rust side is additionally mouse-family only, so a touch or keyboard user has no path to the camera. A host that needs one should render its own controls in the overlay slot.
- The fallback note ("3D is unavailable on this device") is plain text in a `div`; it is not a live region, so a host that flips `failed` after mount should announce the change itself.
- The minimap is a pointer instrument too: its buttons carry accessible names, but panning the overview and dragging the navigation ball are drag gestures. See [Minimap3D](./minimap-3d.md).
- Theme sync in Vue happens through a `MutationObserver` on the document element, so the scene follows a light/dark switch without the host doing anything; the Rust side takes the resolved colours from the host, which is where a host's own theme listener belongs.

## Related components

- [Minimap3D](./minimap-3d.md) — the corner minimap this board docks, with its zoom bar, slider pop and navigation ball.
