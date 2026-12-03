---
title: ProgressRing
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing

`HkProgressRing` is the circular progress arc: a stroked ring around an optional centre, sized in pixels, with a `success` / `exception` ink, an optional background track, a centred percentage and a slot for whatever the caller wants in the middle.

- A ratio that reads as a length — a job with real steps, a file transfer, a storage split — is an [HkProgressBar](./progress-bar.md), where the eye judges the remaining track at a glance.
- Work with no measurable fraction has no arc to draw: use an [HkSpinner](./spinner.md) instead of a ring frozen at zero.

## Import

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## Value, size and variant

`value` is a 0–100 percentage; `pct` overrides it when the caller already has a rounded figure. `size` is the outer diameter in pixels and `strokeWidth` the band's thickness — the geometry is computed from those two, so any pair draws a clean ring. `variant` recolours the arc: `normal` (the default), `success` or `exception`. `showTrack` draws the background circle; turn it off when the ring sits on its own dial.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## The centre

`showLabel` prints the rounded percentage at a fifth of the ring's diameter. The default slot replaces it with your own content — a check glyph when the transfer finished, a count, a caption — which is the shape to reach for when the number alone does not say what the ring is measuring. In the Rust mirror that slot is the `overlay` element prop, and a present overlay suppresses the built-in label exactly like Vue.

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## Segments

`segments` draws one arc per entry instead of a single fill: each value is a percentage of the whole ring, arcs are laid head to tail, and a one-percent gap is carved between neighbouring arcs so they never touch. Values are clamped to what remains up to 100%, and the arcs that collapse to nothing are skipped. `value`, `pct` and `variant` are ignored in this mode, and the accessible total becomes the sum of the segments. Colour rides an inline `stroke`, so `rgb(var(--x) / a)` resolves.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```

## Accessibility

- The root is a `progressbar`: it publishes `aria-valuenow` (the percentage, or the segment sum), a minimum of 0 and a maximum of 100, so the ring needs no separate caption to be readable.
- The arc is clipped from a full circle with a dash offset, which means the value survives zoom and print at any pixel size — nothing about the ring depends on colour alone to convey the number.
- In segments mode the total is rounded to one decimal and clamped to 100; the arcs themselves are not announced individually.
- The ring is not interactive; it takes no focus and no keyboard input.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**Props** — `ProgressRing`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## Related components

- [HkProgressBar](./progress-bar.md) — the same ratio as a track, with segments and a caption line.
- [HkSpinner](./spinner.md) — an indefinite busy indicator where a ring would read as a stalled one.
- [HkSkeleton](./skeleton.md) — the placeholder shape of whatever the ring is measuring.
- [HkEmptyState](./empty-state.md) — the panel to show when the wait ends with nothing.
- [HkIconButton](./icon-button.md) — an icon-only trigger, when the ring is meant to sit inside a button.
