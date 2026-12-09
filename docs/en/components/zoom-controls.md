---
title: ZoomControls
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls` in Vue and `ZoomControls` in Rust are the same component on two sides of the crate boundary: the older zoom cluster — a zoom-out button, an optional percentage readout, a zoom-in button and a reset button, laid out on one inline row. Unlike the current [ZoomToolbar](./zoom-toolbar.md) it holds the zoom level **itself**, seeded once from the `zoom` prop. It is a legacy-parity mirror: it exists so a Rust page and a Vue page can draw the same cluster, not so new surfaces should pick it.

- The two are **not** the same component with a different skin. `ZoomToolbar` is stateless: every intent is an event and the host owns the camera. `ZoomControls` is stateful: it mutates its own signal, clamps the result itself, and reports the new level through `on_zoom_change` / `onZoomChange`. Mounting `ZoomControls` and a viewer that also owns a camera gives you two competing sources of truth.
- The token families differ too. This cluster's sheet is written in `--hi-*` (`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`), while the toolbar mirrors the Vue sheet's `--color-*` / `--space-*` family. A host that themes only one family gets one of them unstyled.
- A pan-and-zoom surface that ships its own camera is [ImagePreview](./image-preview.md) or [NodeCanvas](./node-canvas.md).

## Import

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

Both halves take the same eight-field surface; the Vue form spells it `zoom`, `minZoom`, `maxZoom`, `step`, `showPercentage`, `showSlider`, `class` and `onZoomChange`, and every prop has its default, so a host may omit all of them.

## The level, the step and the clamps

`zoom` is an **integer percentage** (`100` is the resting level, and the default). `step` (`25`) is added on zoom-in and subtracted on zoom-out, and the result is clamped: zoom-in takes the `max_zoom` ceiling and zoom-out floors at `min_zoom`, so both directions stay inside the bands. `min_zoom` is `25` and `max_zoom` is `400` by default.

The buttons' disabled state is derived from the **current signal value**, not from the prop: zoom-in is enabled while the level sits below `max_zoom` and zoom-out while it sits above `min_zoom` — so a cluster seeded outside its own bands still renders the correct disabled halves. The reset button is never disabled — it is always rendered, and pressing it writes `100` regardless of the bands, so a host that sets `min_zoom` above `100` gets a reset that lands below its own floor.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

The first cluster sits at 100% with both step buttons live. The second is pinned at the `max_zoom` ceiling, so its zoom-in button renders disabled. The third is at the floor and disables zoom-out. The disabled state is both a `disabled` attribute and the `hk-zoom-controls-button-disabled` class.

## The readout and the slider flag

`show_percentage` (`true`) renders `div.hk-zoom-controls-percentage` with the current value as a bare integer and a `%`. It is tabular-numeral, centred and given a 50px minimum width so the cluster does not jitter as the digits change.

`show_slider` is **declared but not rendered** on both halves. The sheet carries a `.hk-zoom-controls-slider` rule and the prop surface exposes the flag, but the render function emits no slider element at all, so setting it to `true` changes nothing in the DOM. Treat it as dead weight: a host that wants a slider draws one next to the cluster.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## Reporting a change, and `class`

`on_zoom_change` is `Option<EventHandler<u32>>` in Rust and `onZoomChange` in Vue, and it fires **after** the internal value is written, with the clamped new value. It is called from all three handlers, which is what lets a host mirror the level into its own model. The component still keeps its own copy — the prop is a seed, not a controlled value — so a host that writes back into `zoom` should expect the internal signal to win until the component remounts.

One localization split: the reset button's tooltip reads the catalogue key `hikari::zoomControls.reset` in Vue, so it follows the page's locale; Rust writes the literal `title="Reset to 100%"`. `class` is appended to the container's class list after `hk-zoom-controls` (the Vue half drops an empty string instead of appending it, the Rust half appends the trailing space along with it, and neither difference is visible). There is no `style` prop.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## Source notes: what a migration must not inherit

- **A seed prop with no write-back path.** `zoom` seeds the internal signal once; nothing re-syncs it when the prop changes. A host that owns a camera cannot make this component follow it — that is the structural reason the replacement was written stateless.
- **Reset ignores the bands.** The reset handler writes `100` unconditionally, even when `min_zoom > 100` or `max_zoom < 100`, so reset can land outside the range the two step buttons enforce.
- **`show_slider` does nothing**, as described above.

None of these are bugs to work around in new code; they are the reasons to prefer [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**Props** — `ZoomControls`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## Accessibility

- The three buttons are native button elements. The zoom-out and zoom-in buttons have **no accessible name** — they contain only an icon, and the only text on the reset button is its `title="Reset to 100%"` (the catalogue key in Vue, the literal in Rust), which a browser uses as a fallback name. A screen-reader user hears "button, button, Reset to 100%", so put an `aria-label` on the cluster's wrapper, or wrap each button with your own labelled control.
- The icons are 18px marks — minus, magnify-plus and a magnifier, carried by the crate's MDI set in Rust and by lucide in Vue. They are not marked `aria-hidden`, so a screen reader may stop on the inline SVG; the icon set adds no title text of its own.
- The readout changes silently. There is no `role="status"` and no live region, so a keyboard user who presses zoom-in twice hears nothing — the new level is only visible.
- `disabled` is native, so a limit removes the button from the Tab order rather than greying it in place.

## Related components

- [ZoomToolbar](./zoom-toolbar.md) — the stateless mirror of the canonical Vue cluster; the replacement for this component on new surfaces.
