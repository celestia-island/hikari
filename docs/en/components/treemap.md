---
title: Treemap
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap

`HkTreemap` is the family's native squarified treemap: DOM-painted cells, no chart library, no `<svg>`. Cells are laid out by the squarify algorithm (Bruls / Huizing / van Wijk) so that a composition reads as area — the biggest leaf is the biggest box, and every box carries its label and its share as far as there is room.

The reading order is a ladder, not a cut: a tall cell shows label, value and share; a shorter one shows the label alone; a cell too small for text stays a silent colour block whose tooltip carries the full description. The visually hidden summary and the hover hint always describe every leaf regardless of what fits on screen.

- The **interactive** version — click a group to drill into it, pan and zoom, breadcrumb — is [TreemapStage](./treemap-stage.md). This page is the static chart; that page is the surface you operate.
- A composition that is a proportion rather than a hierarchy is `DonutChart` or `BarChart`; a treemap charges area to a tree.
- The Rust form, `Treemap`, shares the layout core with `TreemapStage` — literally the same pure functions in `data::treemap` — and differs from Vue in three documented places (measurement, tooltips, formatter).

## Import

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` is the barrel's default export for this module (`HkTreemap`, with `HTreemap` as the alias), and it also exports the two types a host needs: `HkTreemapNode` and `HkTreemapValueFormatter`. `Treemap` is a plain function at the crate root, `Treemap(TreemapProps { … })`, and `TreemapNode` is a crate-root name **not** in the prelude (`TreemapProps` is).

## The node model

A node is `{ id, label, value, color?, children?, labelItalic? }`. A node with a **non-empty `children` list is a group**: its own `value` is never trusted, it is derived from its descendants, so pass `0` and let the layout add up the leaves. A node with no children is a leaf and its `value` is its area.

`color` is an optional opaque sRGB colour — `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` / `rgba()` or `hsl()` / `hsla()`. The cells are DOM-painted, so any CSS colour would technically work at render time, but the label's contrast ink and the legend still need a parseable concrete value, so unparseable or translucent colours fall back to the inherited palette colour. The parser is strict on the Rust side (a trailing-garbage string like `"10x"` does not parse and falls back, where JavaScript's `parseFloat` would have truncated it).

`labelItalic` marks a bucket that is explicitly **unknown** or unattributed — it renders the label in italics so the box does not read as an ordinary category — and it is inherited by descendants.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

The `api` group above declares `value: 0` **on purpose**: its real weight (64) comes from its two children, and the legend still prints `api 64 (64%)` because the layout derives the total. Both cards are 480px wide by construction — the Vue card passes `height={240}` and lets the chart measure its own width, the Rust card is told `width: 480.0` explicitly, which is the measurement delta below.

## Layout, legend and the ladder

The chart draws one flat list of cells in one coordinate space: a group contributes a colour **plate** (the group's fill, `aria-hidden`), a **head band** (capped at 22px, carrying the group label plus its value/share) and then its children, which ride above the plate in paint order. Depth order is the paint order, so nested cells need no z-index bookkeeping.

`showLegend` (default `true`) paints a categorical legend strip above the chart: one item per **visible leaf**, with the swatch, the label, the value and the percent. `emptyText` (default "No data") is the empty state. `valueFormatter` is a `(value: number) => string`; without one the default is `String(value)` — the mirror spells it `Option<Callback<f64, String>>` and `None` is exactly the same default.

The ladder is computed per cell from its painted width and height against fixed floors (24px minimum width for a label, 56×40 for value and share). A bigger box therefore reveals more, and the meta line always reads `value · percent`.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

The italic bucket is the point of this pair: `unattributed` renders with `hk-treemap__label--unknown` in both the cell and the legend, so an explicit "we do not know who this is" bucket never reads as a normal category named "unattributed". The formatter is where the two sides part company in code: a function prop in Vue, a `Callback<f64, String>` in Rust — same output, different plumbing.

## Measurement, tooltips and number text

Three deltas matter when comparing the two forms, and all three are structural rather than cosmetic.

- **No measurement API in Rust.** Vue measures the chart element (`ResizeObserver` → `clientWidth` / `clientHeight`) and lays out into the measured box, so the chart is responsive and fills its parent. The mirror has no such API: it takes the canvas box as `width` / `height` props (default 320 each) and writes `height` onto `.hk-treemap__body`. A host must pass the width it actually renders at, or the cells will be laid out into the wrong rectangle.
- **No per-cell tooltip in Rust.** Vue wraps every cell in `HkTooltip` whose wrapper *is* the absolute cell frame, so hovering a box shows a floating description. The mirrored `Tooltip` has no `style` prop and a `position:relative` wrapper, so it cannot serve as that frame; the mirror puts the same hint text in each cell's native `title` instead. The information is the same, the presentation is the platform's.
- **`summary_id` becomes a host concern.** Vue allocates the visually hidden summary paragraph's id with `useId()`, unique per instance and SSR-safe. The mirror defaults to the literal `hk-treemap-summary`, so **two treemaps on one page share an id** unless the host passes distinct `summary_id` values — and duplicate ids mean the `aria-describedby` of both charts points at the first paragraph. Pass one per chart.

Number text also differs at the edges: `toFixed(1)` rounds half away from zero, Rust's `{:.1}` rounds half to even, and `1e21` prints differently. For the ordinary values a chart carries the two agree; an exact midpoint percentage may not.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**Props** — `Treemap`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## Accessibility

- The chart region is a single `role="img"` named by `ariaLabel` (default "Treemap"), and it is `aria-describedby` the hidden summary paragraph whenever there is data. Screen-reader users therefore get the chart's name and a full text description of every visible leaf — `api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)` — instead of having to walk dozens of unlabelled boxes.
- Every painted cell also carries its own `role="img"` and `aria-label` (`label: value · percent`) plus a matching `title`. Because the parent region is already an image with a description, these nested names are mostly redundant for a screen reader and useful for pointer hover; they are harmless, not load-bearing.
- The group's colour plate is `aria-hidden="true"` — it is the fill behind the children, not content.
- The `labelItalic` marker is **visual only**: nothing in the markup or the accessible name says "unknown". If the distinction matters, put it in the label text ("unattributed") as the example above does.
- The visible legend is an ordinary `<ul>` of `<li>` items with the label as text; it is readable and its swatch is `aria-hidden`. It duplicates the summary's information, so a screen reader meets the same figures twice — accept that, or set `showLegend={false}` when the summary is the only description you want.
- Colours are the host's input, and ink is derived from each solid plate's own luminance (WCAG contrast), falling back to pure black when neither white nor the family near-black clears AA. A **translucent** colour is not measured — it falls back to the theme's text token — so a low-alpha fill can still produce low-contrast labels; pass opaque colours.
- Nothing in the static chart is focusable: no cell is a button, no stop is added to the Tab order, and there is no keyboard way to reach a specific cell's tooltip. That is what [TreemapStage](./treemap-stage.md) exists for — its cells are real buttons.

## Related components

- [TreemapStage](./treemap-stage.md) — the interactive sibling: the same layout core, with drill-down, pan/zoom and keyboard-activatable cells.
