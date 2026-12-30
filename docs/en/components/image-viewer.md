---
title: ImageViewer
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer

- the overview and zoom chrome is [Minimap](./minimap.md), mounted under the canvas as soon as the image has loaded — overview map included while the view sits at fit, with a hide button on the zoom bar and the collapsed card reduced to a small map button;
- the camera model itself (fit, zoom floor, pan clamp, cursor) is the contract both sides share, and the Rust mirror exports it as pure functions;
- [HkImageLightbox](./image-lightbox.md) hosts this viewer for the full-window case, and [HkImagePreview](./image-preview.md) is the tile that opens one.

- Reach for it when the pixels matter and the container is smaller than the image: a screenshot, a scan, a diagram, a photo that has to be inspected.
- For an image that simply belongs in the layout, an `<img>` is the right element; the viewer earns its keep with zoom and pan.
- Booting a viewer costs the hull: measurements, gestures, a minimap. A thumbnail grid should not mount one per cell.

## Import

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue requires `src`; `alt` defaults to `""`. The Rust form is a plain function, `ImageViewer(ImageViewerProps { … })` and — unlike most mirrors — it takes the whole camera as props, because it owns no state.

## The camera: fit, zoom and pan

`fit = min(1, cw / iw, ch / ih)` — never an upscale — is both the resting zoom and the zoom floor; `MAX_ZOOM` (8) is the ceiling. Panning is clamped so a drawn image larger than the viewport can never expose a gap (it may move between `viewport - drawn` and `0`), while one that fits is centred. The resting state is that centred fit, and the initial fit/centre placement never animates: the transform glide stays disarmed until each load-driven positioning has committed.

Vue's own gestures: the wheel zooms about the cursor, a double-click jumps between fit and `min(MAX_ZOOM, fit * 3)`, dragging pans, and a two-finger touch pinch zooms about the midpoint. All of them write the same three camera numbers.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` The mirror takes the camera as props because it owns no state: `scale` is an `Option<f64>` where `None` (the default) means "Vue's resting camera" — the fit scale — and `Some(zoom)` is an explicit request, clamped into `[fit, 8]` at render time. `loading` is Vue's `loaded` **inverted**, because a Rust prop cannot default to `true` without lying about the first render: `loading: true` (the default) is Vue's initial state. The viewport and content boxes are props too — Vue measures `clientWidth` and `naturalWidth`, which a component cannot do in that host — and a zero on either side means "unknown", which falls back to `fit = 1` and an unclamped pan.

## Loading, cursors and rotation

The `<img>` is mounted immediately and carries `.is-loading` until its own `load` fires; a spinner sits over it meanwhile. The image region's inline cursor is derived, not styled by hand: `zoom-in` at fit, `grab` once zoomed, `grabbing` while dragging. The `alt` text is forwarded verbatim, so a viewer over a gallery gives each frame its own description.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

The Rust pair computes the camera the way `setZoom` + `clampPan` would, so the frame shows a 2× view anchored at the clamped corner rather than an arbitrary offset. `rotation_turns` is a Rust-side extension: `0` (the default) produces Vue's transform string byte for byte, and a non-zero quarter turn rotates the drawn image **and** the fit/pan box with it, which is what an EXIF-tagged photo or an orientation switch needs. Vue has no rotation prop.

## Host controls and the minimap

In Vue the viewer renders [Minimap](./minimap.md) under the canvas as soon as the image has loaded and feeds it the camera and the content bounds. The card stays whole for the entire session — overview map included at fit, where the dashed viewport rectangle simply covers the whole thumbnail (user direction 2026-12-30, superseding the earlier toolbar-only-at-fit form: the user wanted the navigator resident, not collapsed by default) — and it is `collapsible`: the zoom bar's inline-end seat hides it, and the collapsed state is the small map button that brings it back. The viewer hands the minimap `overpan={0}`: a picture navigator never needs room beyond the picture — the pan is clamped to it, so the viewport rectangle cannot leave it — and without the historical half-content overpan the thumbnail fills the 200×110 card instead of a quarter of it.

The Rust mirror does not compose the minimap itself — that wiring is Vue's, and it reads the container with live measurements a state-free component cannot take — so it exposes a `controls` slot instead: the host mounts whatever navigator it wants in the same place. The camera math the host needs is exported — `image_viewer_wheel_scale`, `image_viewer_anchor_pan`, `image_viewer_double_click_target`, `image_viewer_transform` — so a host can implement the gestures and hand numbers back.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

The Rust pair mounts the **[Minimap](./minimap.md)** mirror into the `controls` slot — the one navigator that does have a Rust twin — which is exactly what a host would do to reproduce Vue's composition. `[D]` Pointer handling differs in one place worth knowing: the mirror binds the real `pointerdown` / `pointermove` / `pointerup` / `pointercancel` chain and forwards the typed event, but a release **outside** the canvas has no `pointerup` there (no component-side capture), so it is recovered from the first `pointermove` reporting `buttons == 0` — and only while the host keeps `dragging: true`, which is the contract that makes that recovery possible.

**Snapshot limit.** A Rust fence renders the still camera it was handed: the `<img>` is present with its transform and cursor, the spinner is absent once `loading: false`, and no gesture handler ever runs in the snapshot.

## Overlay: drawing in image space

The `overlay` slot is where a host draws **in the picture's own pixels** — selection handles, strokes, markers — without re-implementing the camera. Its wrapper rides the very transform the `<img>` rides (one computed string: same pan, same zoom, same armed glide), so whatever the slot draws tracks the pixels it annotates through every gesture. The slot receives `{ width, height, zoom }`: the natural size is the coordinate frame, and `zoom` is the camera scale — size chrome at `1 / zoom` to keep handles and strokes constant on screen.

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

Pointer contract: the wrapper is **pointer-transparent**. A pointer over an un-drawn region reaches the picture and pans exactly as before; slot content opts in with `pointer-events: auto`, and a pointer that lands on opted-in content **never pans the viewer nor is captured by it** (unless the content hands the region back — see below) — that gesture belongs to the consumer — while wheel zoom, double-click zoom and the two-finger pinch keep working from anywhere (a consumer mid-stroke sees the second `pointerdown` and can cancel its own stroke). The overlay mounts only once the image has loaded, since a sizeless frame has no coordinates, and drops with a `src` change until the new picture resolves.

 The wrapper tracks opted-in pointers in the **capture phase**, so a consumer may stop propagation on its own content — a swallowed `pointerup` leaves no ghost finger — and a capture the consumer takes and releases is its own: the viewer never retires a pointer it did not capture. The slot is re-invoked on every camera render (each pan / zoom frame hands it fresh props), so keep drawing state in child components or outside the slot, never in the slot closure; and the second `pointerdown` a stroke-cancelling consumer listens for is visible from the viewer container or above — and from the consumer's own element when the finger lands on it; an element off the event path (slot content the finger missed) cannot see it.

Opted-in content may hand a region **back** to the viewer: an element (or an ancestor up to the wrapper) carrying `data-hk-viewer-pan`. A pointer landing there pans and is captured exactly as if it had landed on the picture — the hand grabs it — while the consumer still sees the bubbling press (it may deselect on it). The wrapper wears the picture's own cursor (`zoom-in` at fit, `grab` zoomed, `grabbing` while panning), so slot content that lets the cursor inherit reads as the same surface; [ImageAnnotator](./image-annotator.md)'s select tool marks its empty space this way.

`[D]` The overlay is Vue only: the Rust mirror has no slot for it yet — the mirror's `controls` surface is the minimap's seat, not a drawing layer.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**Props** — `ImageViewer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## Accessibility

- The `<img>` carries `alt` verbatim, so the viewer's accessible content is exactly the description the host wrote — an empty `alt` makes it decorative, which is the right call inside a lightbox that already names the image elsewhere.
- The canvas is not focusable and the gestures are pointer-driven: a keyboard user cannot pan or zoom it. The minimap's buttons ([Minimap](./minimap.md)) are the keyboard-reachable zoom path, and a host that needs keyboard panning must add its own controls.
- The loading spinner has no text label; the image being announced without pixels yet is the honest state, and an error is not rendered as a distinct surface either — the `error` handler reports the failure and the host decides what to show.
- The derived cursor is a visual affordance only — it never becomes the accessible name of anything — so nothing about the gesture changes what a screen reader reads.
- Zoom is expressed visually and in the minimap's percentage readout; there is no `aria-valuenow` on the canvas itself, so a screen-reader user learns the zoom level from the navigator's label, not from the image.

## Related components

- [Minimap](./minimap.md) — the overview and zoom chrome this viewer mounts under its canvas, and the one navigator a Rust host can slot in itself.
