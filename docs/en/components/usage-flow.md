---
title: UsageFlow
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow

`HkUsageFlow` is a three-stage Sankey — caller → upstream → model — drawn over one window of usage, with a legend table of every registered model under it. It answers "where did the traffic go": which key drove which backend into which model, and which models are registered but idle. The component is **dumb by design**: the host aggregates the rows, picks the metric (tokens, requests, cost) and supplies the locale strings; this component lays the settled numbers out.

- Reach for it on an admin or console surface that has to show a distribution across three known dimensions at once. The layout is metric-agnostic — the same rows render for any magnitude.
- Ribbons are filled with the **target** node's color, so a flow always reads as "into that bar".
- A two-level breakdown is a [DonutChart](./donut-chart.md) plus a legend; a value over time is [TrendChart](./trend-chart.md). This component owns the third dimension.

## Import

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` has **no Rust counterpart** in this release: the crate ships no `UsageFlow`, so a Rust page either renders the numbers as a table or hosts the Vue island. Everything below is the Vue contract, and the three sections are all TSX fences for that reason.

## Rows, the roster and the layout frame

`rows` is one entry per distinct `{ source, middle, target }` triple with the metric as `value`. The component does not aggregate: if you hand it the same triple twice, both rows are drawn. A row whose value is not a positive number contributes nothing, and a set with **no** positive rows renders the empty face rather than an axis with no bars.

`models` is the *complete* registered roster. Roster order fixes each model's color slot, so a model with no traffic keeps its swatch and appears as a greyed `--idle` legend row instead of vanishing. Models that served traffic without a roster entry are appended after the roster — the chart shows what happened, the legend shows what exists.

`width` / `height` are the SVG `viewBox`, in layout units, not CSS pixels: the chart scales to its container with `preserveAspectRatio="xMidYMid meet"`, and the label text is sized in those same units, so a host picks a width that matches its column instead of chasing breakpoints.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

The label inside a bar is dropped when the bar is too short to carry readable text (`labelVisible`), so the strings never stack on top of each other in a dense tail; the `data-hint` payload and the legend row still name that node.

## Collapsing a long tail

`maxNodes` caps the nodes per column and folds the tail into one bucket labelled by `othersLabel` — pass a localized string ("Others", "其他"). The cap is clamped to at least `2` and to what the frame can actually stack, so a host cannot ask for a layout that does not fit. The bucket keeps the ordinary node shape, so it hover-hints and legend-lists like any other.

`labelMaxChars` is the truncation budget for a node label in character units, with CJK counting two — a mixed-script key id does not get twice the room of a Latin one. Hovering still gives the full string through `data-hint`.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

With `maxNodes={2}` the upstream column keeps its two largest bars and folds `edge-apac` into "Others"; the model column does the same, and the legend still lists all four registered models with the traffic each one actually carried.

## Numbers, colors and the empty face

`formatValue` formats every legend number and every hint; leave it out and the runtime locale's `toLocaleString()` is used, which is why a host that pins a locale passes its own formatter. The legend's percentage column comes from `formatFlowPercent` on the **unrounded** share, so the rows can be re-summed without drift.

`colors` overrides the built-in semantic ladder (theme-token expressions). The legend swatch, the bar fill and the ribbon fill all read from the same resolved color, so overriding it once is enough. `showLegend={false}` drops the table but keeps the chart's accessible name — which then falls back to the legend's own share summary string.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

Hand it `rows={[]}` and the component swaps to `hk-usage-flow--empty`: the `emptyText` line, plus the roster table when one was supplied so "all registered models" is still answerable. That branch reads every row as `0%` and `--idle`, which is the honest state, not an error. The empty face reserves the chart's aspect-ratio footprint (the same area the chart would occupy at the container's width), and the roster legend wraps below it.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## Accessibility

- When there is data, the pie-style `<svg>` is `role="img"` and owns the accessible name: `ariaLabel` when given, otherwise a share summary built from the legend ("sonnet 71%, embed 0%"). The per-bar `aria-label`s are deliberately absent — an `img`-role subtree is presentational, so they would be dead markup.
- The legend table below the chart is real text (`ul` / `li` rows with a label, a value and a percentage) and **is** the accessible breakdown. Keep `showLegend` on unless the host renders the same numbers elsewhere.
- In the empty face the root is a `role="group"` with `ariaLabel` (or no name at all) and the `emptyText` inside it; the legend rows still list every model at `0`.
- Hover hints ride `data-hint`, the family convention — there is no native `title` bubble and no chart library, so nothing opens on its own and nothing traps focus.
- Nothing is focusable: no bar and no legend row takes focus, so a keyboard user reads the table, not the chart.

## Related components

- [DonutChart](./donut-chart.md) — the two-level share breakdown, when a third dimension would be more chart than the page can read.
