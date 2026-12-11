---
title: ProgressBar
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar

`HkProgressBar` is the horizontal progress track: one fill inside a rounded rail, with three status inks, three track heights, an optional caption line and a segmented mode for the bars that show how a whole is divided rather than how far a single job got.

- A single ratio inside a round tile — a score, a quota badge, an upload ring in a toolbar — is an [HkProgressRing](./progress-ring.md), which reads at sizes where a track would be a sliver.
- An operation with an unknown duration is announced by an [HkSpinner](./spinner.md) or by the body of a [HkLoadingVeil](./loading-veil.md); a bar with no `value` already draws the indeterminate sweep, but it says nothing about what is happening.

## Import

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## Value, secondary and status

`value` is read against `max` (default `100`) and clamped to 0–100%, so a caller may pass bytes, rows or minutes and let the bar do the arithmetic. `secondary` draws a buffered fill behind the primary one — the shape of an upload, where the light fill is what the server has confirmed. `status` picks the ink: `loading` (the default), `done` or `error`. The last stage also shows `size="md"` — one of the three track heights (`xs`, `sm` — the default — and `md`), detailed under Sizes below.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## Sizes and the label line

`size` sets the rail's height: `xs`, `sm` (the default) and `md`. With `showLabel` a caption line sits above the track — the rounded percentage by default, or whatever `label` says, which is how a job's name or "12 of 20 files" gets in. Leave `value` unset and the track runs the indeterminate sweep instead (the last stage below).

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## Segments

`segments` switches the track to blocks: each entry is a percentage of the whole, laid left to right in the order given, with any CSS colour — including `rgb(var(--x) / a)` space syntax so CSS variables resolve. The entries must not sum past 100. Segmented mode ignores `status` and has no single value to print, so only an explicit `label` shows. In Rust an empty vector still selects the mode, exactly like Vue's empty array.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```

## Bursty sources: monotone, debounce and the ghost trail

Producers whose ticks arrive in bursts (or over a lossy event channel) have three opt-in mechanisms, all of them riding the shared animation context and all of them off by default:

- `monotone` holds the displayed value at its running maximum - progress only ever moves forward while the pass runs; a `null` value clears the hold, so a new pass restarts from scratch. For producers whose event channel can deliver an older sample after a newer one.
- `debounceMs` coalesces bursts: the first change of a burst applies immediately, and everything landing inside the armed window applies as ONE trailing update. The window itself is a bus-ridden one-shot, so it parks with the rest of the animation context under reduced motion, where values apply instantly instead.
- `ghost` renders a translucent trailing layer under the solid fill, one beat behind: the bus frames ease it toward the live value exponentially, so a burst reads as one smooth comet-trail motion and a backward correction shrinks gently instead of snapping. It renders only in the plain determinate path, and not at all under reduced motion - instant fills ARE the reduced-motion bar.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkProgressBar value={40} monotone debounceMs={120} ghost />
  </div>
);
```

In Rust the same fields exist on ProgressBar (monotone, debounce_ms, ghost, trail): the trail position is fed by the host's own animation clock, since the smoothing runtime lives where the frames live.

## Accessibility

- The track exposes no ARIA role of its own: a bar that carries a number must say so in text. Use `showLabel` with a `label` of your own ("12 of 40 files") rather than relying on the fill's width.
- Do not lean on the status ink alone: `done` and `error` should also be stated in the surrounding copy or the caption, since the fill colour is the only difference.
- The indeterminate sweep says nothing about progress or duration — pair it with a short line of text saying what is running.
- The segments are decorative slices of one whole; give the bar a caption naming the total, because assistive technology cannot add up block widths.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**Props** — `ProgressBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## Related components

- [HkProgressRing](./progress-ring.md) — the same ratio as a circular arc, for badges and compact tiles.
- [HkSpinner](./spinner.md) — the inline busy indicator for work that has no measurable width.
- [HkLoadingVeil](./loading-veil.md) — a blocking overlay when a whole page is waiting.
- [HkSkeleton](./skeleton.md) — the placeholder shape of the content that is still loading.
- [HkEmptyState](./empty-state.md) — what a region shows when the load finished with nothing in it.
