---
title: GaugeRing
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing

`HkGaugeRing` stacks concentric percentage rings — outermost first — around an optional centered read-out. Each ring is `{ pct, color, trackColor }` and is drawn as an arc of its circumference, so a 72% ring is a track with a 72% sweep on top of it. It is the "how full is this one figure" surface: quota use, budget spent, cache hit rate, task progress.

- Reach for it when a handful of related shares belong together and a number alone would not show how close to the ceiling you are. Those shares should share an axis — usually a unit where 100% means "used up".
- A single linear amount is a progress bar; a breakdown of one total into parts is [DonutChart](./donut-chart.md); a value over time is [TrendChart](./trend-chart.md).
- The Rust form is the same component with one extra convenience (`pct` / `color` / `trackColor` when `rings` is `None`) and no mount animation.

## Import

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

The Vue form is `HkGaugeRing`; `rings` is required there. The Rust function is `GaugeRing(GaugeRingProps { … })` and `rings` is `Option<Vec<GaugeRingData>>`: `None` takes the single-ring convenience, `Some(vec![])` reproduces Vue's "no ring at all". Inside `rsx!` every other prop may be omitted and takes Vue's default.

## Rings, radii and the ring cap

Rings are laid out from the outside in. The first radius is `(size - strokeWidth) / 2`; every following ring steps in by `strokeWidth + gap`, and the loop **stops** as soon as the next radius would be smaller than half a stroke — a small gauge silently draws fewer rings than you passed rather than overlapping them. `size` is the outer diameter and the root is exactly `size × size` on both sides.

`pct` is clamped at the top only (`Math.min(pct, 100)`), so `120` draws a full ring and `-20` draws a negative offset — the arc disappears behind the track instead of throwing. That is the shipped behaviour on both sides, kept rather than "fixed".

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

The middle ring is the one place the two forms are spelled differently: Vue has no single-ring shorthand and always passes an array, while Rust's `pct` / `color` / `track_color` are only read when `rings` is `None`. The third gauge passes an empty array on purpose — `Some(vec![])` is Vue's `rings={[]}`, an empty frame with a read-out and no ring.

## The center read-out, sizes and gaps

`centerValue` is the headline (`.hk-gauge-ring-value`) and `centerLabel` the caption under it (`.hk-gauge-ring-label`); both are absent when empty, and the whole center block disappears when both are. There is no other slot — a gauge with a chart inside it is two components stacked by the host.

`strokeWidth` (default 8) and `gap` (default 6) are in px and are not scaled by `size`, so a 44px gauge with three rings runs out of room per the ring cap above. Sizes in the examples above are chosen against that: a 120px frame happily carries one ring, not three.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## The animation, and what the mirror does not carry

`animate` (default true) is the sweep: Vue renders the arcs at progress `0`, flips to `1` on the next frame through the animation bus, and keeps a `0.8s` `stroke-dashoffset` transition on the arc. `rings` changing re-kicks the ramp, so a new value sweeps from zero rather than jumping.

**[D]** The Rust mirror has no ramp: it always passes the settled `1.0`, because a render pass there may not hold reactive state. The `0.8s` transition is still emitted on the arc, so a re-render that hands over a new `pct` animates from its previous offset; only the from-zero mount sweep is missing. `prefers-reduced-motion` is handled by the stylesheet, on both sides.

Colors ride **inline `style` declarations as well as** the `stroke` presentation attribute, in both forms. That is deliberate and documented in both sources: a `var()` reference inside a presentation attribute is not substituted on every engine, and Firefox would otherwise drop the declaration and paint `stroke: none` — an invisible ring.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```

The Rust card for this one would be the declarative frame above with a fixed `pct`; a snapshot has no handler to run, so the paired examples stay on the first two sections.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**Props** — `GaugeRing`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

## Accessibility

- There is no role and no accessible name anywhere in the markup: the SVG is a decorative drawing, and the read-out is two plain `div`s. The percentage is therefore only reachable as text when the host passes it in `centerValue` — a gauge whose value lives only in the arc is silent.
- `centerLabel` sits *after* the value in DOM order, so a screen reader reads "72%" then "Tokens used". Put the noun first in the label ("used: 72" with `centerValue="used"`) if the reading order matters.
- Nothing is focusable and nothing can be focused into: no keyboard path, no tooltip, no hover state. An interactive quota control needs a real control beside it.
- The track color is the only thing separating "the rest of the ring" from the page, so pass the same `trackColor` the examples use (`rgb(var(--color-text) / 8%)`) into a host that themes the surface.

## Related components

- [DonutChart](./donut-chart.md) — one total split into parts, when the parts matter and not just how full the ring is.
