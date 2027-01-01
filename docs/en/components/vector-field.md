---
title: VectorField
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` turns one real embedding vector into a comparable picture: every dimension becomes a point inside a sphere or cube, and a fixed orthographic view projects that shape onto a canvas 2D plot.

Positive, negative and zero entries use separate theme inks, while an eight-step ladder of dot size and opacity follows `|value| / max|value|`, so 768-, 1024- and 3072-dimension rows look different at a glance.

- The caption under the plot is built from the `model` prop and the dimension count (`"DeepSeek Embedding · 768 dims"`), keeping the raw embedding separate from its label.
- The layout is deterministic for a given dimension count and `shape`: no random numbers and no invented values, so the same vector always paints the same field.
- `null` and `[]` render the empty state (`"Not embedded"` and a dashed outline), and `NaN` or infinite entries are skipped and excluded from the statistics.

## Import

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

The component is Vue-only (no Rust counterpart), and the same package entry exports the pure helpers `vectorFieldStats`, `vectorFieldPoints` and `vectorFieldFrame`, plus the `HVectorField` alias.

## How the field is drawn

The sphere places dimension `i` of `n` on a spherical Fibonacci lattice (the golden-angle spiral of Vogel 1979, revisited by Roberts 2018), and the cube places it on a 3D Halton sequence with bases 2, 3 and 5 (Halton 1960); both views share a fixed orthographic projection (yaw 45°, then pitch `atan(1 / sqrt(2))`) that fits the cube into the same unit disc as the sphere.

- The value does not move its point; it is carried by sign (negative, zero and positive inks) and by an eight-step magnitude ladder, so strong dimensions stay readable above weak ones.
- A table row can mount one `HkVectorField` at `size={40}` with `:show-caption="false"`; a detail panel can use a larger `size` and keep the default caption.
- The canvas reads `--hk-vector-field-ink-positive`, `--hk-vector-field-ink-negative`, `--hk-vector-field-ink-zero` and `--hk-vector-field-ink-frame`, so the drawing follows light and dark themes without hard-coded colours.

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

Passing `vector={null}` or `vector={[]}` produces the dashed empty outline with the localized "Not embedded" caption and no `canvas` element.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## Accessibility

- The plot is `role="img"` and its accessible name is `ariaLabel` when supplied, otherwise the localized summary of dimension count, min, max, mean and L2 norm.
- The caption and summary use the eleven hikari locales under `hikari::vectorField.*`; a host can override the plot name with `ariaLabel` and format the summary numbers with `formatValue`.
- The canvas itself is `aria-hidden="true"`, and in the empty state the caption is also hidden from assistive technology because the plot's accessible name already says "Not embedded".
- All dimensions in one row share one canvas, so dozens of rows with hundreds to thousands of dimensions add no per-dimension DOM nodes; a `ResizeObserver` plus listener teardown keeps repaints scoped to the visible layout.

## Related components

- [CalendarHeatmap](./calendar-heatmap.md) shows a value grid over time; a vector field is the same idea applied to one vector's dimensions.
- [GaugeRing](./gauge-ring.md) is the compact single-value readout for the statistics this component summarizes in text.
