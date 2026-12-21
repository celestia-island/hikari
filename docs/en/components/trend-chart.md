---
title: TrendChart
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart

`HkTrendChart` draws labelled time series — the component calls them *pens* — over a rolling time window, with optional alarm threshold guides. Each pen is `{ label, data: [{ time, value }], thresholds? }` and each threshold group is `hh` / `h` / `l` / `ll`, drawn as dashed and dotted horizontal guides in the alarm colors.

- Reach for it when the question is "what is this metric doing right now": CPU, latency, queue depth, request rate. The window is the last `timeWindowMs` (five minutes by default), not a whole history.
- It is **dependency-free**: there is no ECharts, no canvas, no measurement API, no animation. The component is a hand-drawn declarative SVG subtree, so the first render *is* the finished frame — a snapshot and a live chart are the same markup.
- A categorical breakdown over one window is [DonutChart](./donut-chart.md); a bar comparison across categories is `HkBarChart`. Neither of those carries a time axis.

## Import

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

The Rust form is a plain function, `TrendChart(TrendChartProps { … })`. Inside `rsx!` every prop may be omitted; a chart with no `pens` renders an empty frame. The whole projection lives in pure functions on both sides — `trend_geometry` in `data::trend_chart`, `trendGeometry` in `trendGeometry.ts` — and the render layer only concatenates strings.

## Pens, samples and the rolling window

A sample is `{ time: epochMs, value }`, and the samples of a pen are assumed to be in ascending time order; the component sorts nothing. The window is closed on both ends, `now - timeWindowMs … now`, and anything older or newer is dropped before projection. Samples that land on the same x still draw a real segment, so a dense series is a polyline and a one-sample series draws nothing (a polyline needs two points).

`now` is a **prop on both sides**, and it is the one clock in the component. Leave it out and the window freezes at the newest sample across every pen, which is what makes an indistinguishable render reproducible; pass a timestamp and the window ends there. A non-positive `timeWindowMs` collapses the window to an instant instead of dividing by zero.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

Neither side draws a legend: pen *labels* are carried in the data but never painted, so the host writes the key itself (the TSX card does it with a small list under the frame). That is deliberate on both sides and not a styling gap.

## Threshold guides

A pen's `thresholds` object holds up to four values: `hh` and `ll` are the dashed extremes, `h` and `l` the dotted soft limits. Each present value becomes one horizontal line at its projected y, drawn **before** the pens so a pen stays readable over it. The colors are fixed, not themed: `hh` and `ll` are `#FF1744`, `h` is `#FF6D00`, `l` is `#FFD600` — the alarm ladder the component inherited from the ECharts build it replaced.

`showThresholds` (default `true`) is the kill switch for all of them. A threshold outside the displayed value range is clipped away, not clamped to the edge, so a guide you cannot cross is simply not shown.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## The extras the Vue form carries

`HkTrendChart` accepts optional props beyond the Rust mirror's frame: chart-level named `guides` (dashed tier lines with left-edge labels), per-sample dot ink (`TrendPoint.fill` / `.hint`), y-axis gridline numbers (`yAxisFormat` plus the `yAxisClearancePx` collision rule), baseline x ticks (`xTickCount` + `xTickFormat` + `xTickDomain`), a faint background `grid`, a resizable `plotPadding` frame, a stepped y extent (`yDomain` with `padToMultiple` / `minSpan` / `floorAtZero`) and a `preserveAspectRatio` override. **With all of them absent the markup is byte-identical to the Rust mirror's** — which is why the paired examples above look the same on both sides.

`grid` (default `false`) draws faint plot ink ONLY on the tick positions the axis extras define: horizontal lines need `yAxisFormat` (three of them — floor, mid, ceiling), vertical lines need `xTickCount` with `xTickFormat`. No ticks, no grid.

`plotPadding` is a partial inset map, `{ top?, right?, bottom?, left? }`, in viewBox px: an omitted side keeps the full-size frame's own gutter (30 top / 20 right / 40 bottom / 50 left), so a compact card can spend its height on the plot instead of inheriting a full-size chart's gutters — `HkMetricCard` passes `{ top: 4, right: 8, bottom: 20, left: 32 }`.

`xTickDomain` (default `"data"`) selects what the x ticks span. `"data"` keeps the legacy rule: ticks spread over the samples shown and the count clamps to how many exist, so a page with one sample collapses the axis. `"window"` labels the whole rolling `timeWindowMs` frame instead, so ticks stay put while samples arrive one at a time — each label is still formatted by `xTickFormat`.

The same markup is also available as a pure string without mounting Vue: `renderTrendChartSvg(pens, options)` is exported from the package root, so a host can inline a static export or set it as a `data:` URL. `trendGeometry`, `trendPenColor`, `trendWindowEnd` and the `TREND_CHART_*` constants are exported alongside it.

**[D]** The Rust mirror stops at that shared frame: it records `grid`, `plotPadding` and `xTickDomain` on its props without implementing them, and it has no `guides`, no dots, no axis text, no `yDomain` and no `preserveAspectRatio`, and it always renders the area fill under each line — Vue's default frame does too, so the base pictures match, but the extras exist only on the Vue side. Host attribute fallthrough (`class` / `style` on `<HkTrendChart>`) is also Vue-only; wrap the Rust chart in a `div` when it needs placement.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

The `guides` entries above are written inline rather than through a `TrendGuide[]` annotation on purpose: `HkTrendChart.tsx` re-exports `TrendGuide` and `TrendYDomain` from its own module, but `packages/vue/src/index.ts` stops short of those two names — `import { type TrendGuide } from "@celestia-island/hikari"` is a `TS2305` today, while `TrendPen`, `TrendPoint` and `AlarmThresholds` come through the barrel.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**Props** — `TrendChart`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## Accessibility

- The root is a `div` with no role and no accessible name on **either** side, and the pen labels are never rendered. A screen reader gets nothing from the chart, so the host must supply the text alternative: a caption, a `figure` / `figcaption` pair, or an adjacent table of the same numbers.
- Every ink layer is decoration: the `<svg>` carries `aria-hidden`-equivalent invisibility only because nothing in it is text — threshold guides, area fills and polylines are paths with no accessible content.
- Nothing is interactive. There is no hover readout, no crosshair, no tooltip and no keyboard path; the component never claims focus. A chart a user must interrogate needs the numbers published next to it.
- The color ladder (theme primary → success → warning → error → info, by pen index) and the fixed alarm colors are the only channel that separates one pen from another, so a host with more than two pens on one frame should also distinguish them by something other than hue.

## Related components

- [DonutChart](./donut-chart.md) — the same dependency-free SVG approach for a share-of-total breakdown rather than a time axis.
