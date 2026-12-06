---
title: DonutChart
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart

`HkDonutChart` draws a donut ring plus a chunked DOM legend: path segments on a square viewBox (inner radius 40%, outer 68%, starting at 12 o'clock and running clockwise in input order), legend rows that stack in fixed-height columns with each share shown inline, and a paired hover focus that lifts a slice and its legend row while dimming the rest.

- Reach for it when the question is "what share of the whole" — a set of counts that add up and should be compared as fractions.
- A series that has to be compared as magnitudes rather than shares is [BarChart](./bar-chart.md); a donut normalizes, a bar chart does not.
- Geometry lives in a pure module (`donutSlices` in Vue, `donut_slices` in Rust), pinned by its own tests, so both forms compute identical arcs from identical entries.

## Import

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` and `HkDonutSlice` are exported from the barrel by name. In Rust the mirror is a plain function, `DonutChart(DonutChartProps { … })`; an entry is `DonutEntry { key, label, value, color, icon }`.

## Entries, shares and the default fill ladder

`entries` is required. Each entry is `{ key, label, value, color?, icon? }`: `key` is the stable identity used for hover focus and the select payload, `label` is the localized name, and `value` is the raw magnitude. Shares are computed against the **shown sum**, so non-positive entries are dropped and everything else is renormalized. A single entry at 100% is split into two 180° halves, because a lone 360° arc degenerates.

Colors are pre-resolved: an entry's own `color` wins, and an entry without one rides a ten-step ladder of `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))` descending from 100% — token-pure, so a theme flip repaints the ring without any JavaScript. Pass counts in descending order for the intended look.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## The legend, its columns and the centre caption

The legend is `div.hk-donut__legend` holding `div.hk-donut__legend-col` columns of `legendRows` rows each (5 by default). Each row is a colour dot, a label and the share as an integer percentage with a `%`. `showLegend` (default `true`) removes the whole legend when off; the ring keeps its accessible name either way.

The percentage in a row is the **integer** `Math.round` of the raw share, and it is the same number the slice's hint uses — re-rounding the 2-decimal `percent` could disagree with the legend, so the implementation rounds once and stores it.

`centerValue` paints an optional caption inside the ring, anchored to the middle of the box. It is free text: nothing is computed into it, so a total, a count or a label is the host's choice. `size` (150 by default) is the square ring's intrinsic width and height and its viewBox, so a larger ring is a larger drawing, not a scaled one.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## Empty state, hints and the hover focus

When every entry is zero or the list is empty, the component renders `div.hk-donut.hk-donut--empty` with `emptyText` ("No data") and nothing else — no ring, no legend.

`hintOf` builds each slice's hover text; the default is `"{label} · {value} · {percentInt}%"`. The string lands in the slice's `aria-label` and `data-hint` and on its legend row's `data-hint` — hikari draws no native title bubble, so the host's tooltip reads the attribute.

Hovering a slice or its legend row lifts the pair (`is-hot`) and dims the block's siblings (`is-dim`) without rescaling any shape. The mirrored hover state is cleared whenever `entries` change, because a hovered element can unmount under a held pointer without firing `mouseleave` — a dead key would otherwise dim the whole chart until the pointer deliberately re-entered it.

The documented deltas between the two forms:

- **Hover focus is not mirrored.** The paired lift needs a reactive per-instance `hovered` value, which the Rust form forbids; the classes stay in the mirrored sheet but the mirror never emits them.
- **`select` is wired on legend rows only.** Vue also emits from each slice `<path>`; those live inside an opaque `dangerous_inner_html` blob where no Rust listener can attach. With `showLegend: false` the mirror therefore has **no click channel at all**.
- **The scoped `legendIcon` slot becomes `DonutEntry::icon`**, an optional node rendered in place of the row's text label — the colour dot and the row hint stay, exactly like Vue's slot.
- **`hintOf` is a `Callback<DonutSlice, String>`** in Rust; `None` reproduces Vue's default. Attribute fallthrough (`class` / `style`) is not mirrored.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
        }
    }
}
```

The Vue card is the interactive one: a click on a slice or on a legend row emits the entry's `key`. The Rust card is the same chart with a custom hint formatter; a snapshot never runs a pointer, so it paints with no hover lift and no selection.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `string` |

### Rust

**Props** — `DonutChart`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

## Accessibility

- The root is a div with `role="img"` and an `aria-label`. With no explicit `ariaLabel` the name is the legend summary — every slice as `"{label} {percentInt}%"`, joined with commas — which is readable for a handful of slices and unusable for a dozen; pass a real name.
- The donut is announced as **one image**. The legend rows, the colour dots and the percentages inside the same subtree are not separately reachable: a screen-reader user gets the summary, not the table. A host that needs a per-slice breakdown must render its own list beside the chart.
- Each slice path has `tabindex="0"` and its hint as `aria-label`, so the slices are Tab stops even though they are inside a `role="img"` container. That is a contradiction worth knowing about: focus enters the slices but the surrounding structure is not exposed.
- The pair focus is colour and opacity only (`is-hot` / `is-dim`), with no accessible counterpart — a screen reader hears no change when the pointer moves across the ring.
- The legend rows are divs with a `data-hint` attribute and a click handler, not buttons: they are not focusable and have no role, so the legend's own `select` path is pointer-only.
- The default fill ladder is a ten-step mix of the primary token, which is an ordered shade scale, not a categorical palette — adjacent slices in the middle of the ladder are close in lightness. Pass explicit `color`s when the slices must be told apart without the legend.

## Related components

- [BarChart](./bar-chart.md) — the same aggregate drawn as comparable magnitudes instead of shares.
