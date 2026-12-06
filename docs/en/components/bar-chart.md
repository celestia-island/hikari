---
title: BarChart
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart

`HkBarChart` draws one bar per bucket over a hand-authored declarative SVG — no chart library — with guide lines at zero, half and a nice maximum, an x label under every bar, and hover hints carried through the consumer's own tooltip channel. It is dumb by design: the caller aggregates and passes settled buckets in.

- Reach for it when a series of labelled magnitudes has to be compared at a glance — playtime per day, counts per tier, requests per hour.
- A share-of-total breakdown of the same numbers is [DonutChart](./donut-chart.md); a bar chart answers "how big is each", a donut answers "what fraction of the whole".
- All geometry lives in a pure layout module (`barLayout` in Vue, `bar_layout` in Rust), both pinned by their own tests, so the two forms draw identical paths from identical values.

## Import

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

The Vue type for a bucket (`HkBarChartBar`) is **not** re-exported from the barrel; declare your own `{ label: string; value: number; hint?: string }` array and let it infer, or import the type from the component's own module. In Rust the mirror is a plain function, `BarChart(BarChartProps { … })`; a bucket is `BarDatum { label, value, hint }`.

## Buckets, the frame and the axis ladder

`bars` is required: buckets in axis order (oldest → newest for a trend). `width` and `height` are the SVG viewBox, 640×220 by default; CSS scales the drawing, so the frame is a proportion, not a pixel budget.

The vertical scale is not the raw maximum: `nice_max` rounds the peak up a 1-2-5 ladder, so a peak of 3 draws an axis to 5 and a peak of 3.7 draws to 4 — an axis that reads "4" rather than "3.7". Zero, negative and `NaN` input falls back to `1`, so a chart always has a sane axis. The three guides are drawn at 0, half and the nice maximum, each with its value as an axis label.

Bars are equal slots: a slot is `(width − 2 × 44) / n` wide, the bar inside it is 62% of the slot capped at 36px, and only the top corners are rounded (clamped so a squat bar never inverts them).

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## Values, hints and the empty state

`formatValue` turns every number the chart writes — the axis guides, the optional above-bar labels and the derived accessible name — into text; the default is `String(Math.round(v))` in Vue and the same integer rounding in the mirror. Pass a formatter when the magnitudes are not plain counts (a duration, a percentage, a currency).

A bucket's `hint` lands in the bar's `aria-label` **and** in its `data-hint` attribute; the default is `"{label}: {formatted value}"`. Hikari renders no native tooltip bubble — the host's own tooltip reads `data-hint`, which is why the same string serves both purposes.

When every bucket is zero or the list is empty, the component draws nothing but a `div.hk-bar-chart.hk-bar-chart--empty` carrying `emptyText` ("No data"). A zero bucket inside a non-empty chart draws no bar at all: no invisible sliver to hover, so nothing to click or focus there.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## The dim pair, slot marks and the delta surface

Two optional props carry the tier-histogram's needs. `showValues` paints the formatted value as a small label above each bar — a zero bucket gets no label, so an unplayed slot never shows a stray "0". `activeIndex` is the head of a **dim pair**: the bar at that index keeps its hover lift (`data-hot`) and every other bar is dimmed (`data-dim`, about 0.45 opacity). The host wires it from the `hover` events; `null` draws no pair.

A bucket's `icon` replaces its visible x label with a mark — the supership star — positioned from the 24-unit lucide box onto a 12-unit mark centred on the label's optical centre. The accessible string still uses the bucket's `label`.

The documented deltas between the two forms:

- **`select` is not mirrored.** Vue's bars are individually clickable `<path>`s and emit `select(index)`; the mirror's marks live inside an opaque `dangerous_inner_html` blob where no Rust listener can be attached, so the mirror exposes no `on_select` rather than one that could never fire. Each bar keeps Vue's `data-hint` / `aria-label` / `tabindex="0"`, so a host can delegate by bucket index itself.
- **`formatValue` is a `Callback`.** Vue takes a plain function; the mirror takes `Option<Callback<f64, String>>`, and `None` reproduces Vue's default.
- **Attribute fallthrough is not mirrored.** The mirror's root is an inert `display: contents` host, not Vue's `<svg>` root, so a `class` / `style` passed to `<BarChart>` has nowhere to land.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
        }
    }
}
```

The Vue card is the interactive one: hovering, focusing or clicking a bar writes `activeIndex` from the host and the dim pair follows. The Rust card is the same chart with a `Callback` formatter — a snapshot never runs a hover, so it paints with no pair at all.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**Props** — `BarChart`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## Accessibility

- The svg carries `role="img"` and an `aria-label`. With no explicit `ariaLabel` the name is derived by joining every bucket as `"{label} {formatted value}"`, which is a usable fallback for a handful of bars and unreadable for thirty — pass a real name.
- Each bar is a path with `tabindex="0"`, so the bars are keyboard-reachable and each one's `aria-label` is its hint. The chart's accessible content is therefore the sum of the bars, not a visual structure — which is the right trade for a flat series.
- Because `aria-label` on the path replaces the path's own content, the hover hint **is** the accessible name; a host's visual tooltip and its spoken text must stay in sync, which is why both come from the same string.
- The dim pair is colour and opacity only: `data-dim` reduces a bar's opacity to about 45% with no accessible counterpart, so a screen reader hears the same labels whether or not a pair is active.
- The axes and x labels are text nodes inside the same `<svg role="img">`, which means a screen reader takes the image's name and **does not** walk the individual text nodes. Do not rely on the axis labels being announced.
- Vue's bars respond to `select` on click; nothing in either form provides a keyboard equivalent of "activate this bar", so a click-only drill-down is pointer-only.

## Related components

- [DonutChart](./donut-chart.md) — the share-of-total ring for the same kind of aggregate.
