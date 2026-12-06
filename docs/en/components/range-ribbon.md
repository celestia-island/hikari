---
title: RangeRibbon
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon

`HkRangeRibbon` is a sequence-ribbon waterfall in two layers projected from one host-supplied sequence. The top layer (`data-layer="minimap"`) is a compact strip that paints every lane's segments clipped to the **domain** and never follows the window, so the place you are looking at stays locatable; it owns the brush surface, the window frame, the two outside scrims, both edge handles and the reset button. The lower layer (`data-layer="detail"`) is the taller lane list focused on the selected window, with the track normalized to that window.

- Reach for it when a long sequence has structure you need to point at — a replay's frames, a schedule's slots, a budget's drawdown — and the reader has to choose a sub-range of it without losing the whole.
- The ribbon owns **no content vocabulary**: `lanes` is your row structure, `segments` are its parts, and `domain` is the axis they are measured on (default `[0, 1]`, the familiar 0%…100%).
- `minimal` mode is the bare dual-handle range bar without lane rows or a detail layer, for a form value rather than a chart. A plain progress amount is `HkProgressBar`; a time-series chart is [TrendChart](./trend-chart.md).

## Import

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` has **no Rust counterpart**: the crate ships no `RangeRibbon`, so a Rust page gets the bar only by hosting the Vue island. All three sections below are TSX fences for that reason.

## Lanes, segments and the domain axis

A lane is `{ key, label }` and a segment is `{ id, lane, start, end, label }` plus optional `tone` (`success` / `secondary` / `warning` / `error` / `muted`), `status` (`pending` / `error`), a free-form `kind` forwarded as `data-kind` for styling hooks, and a `tip` card (`{ title, lines? }`) shown on hover or focus.

`start` and `end` are **absolute coordinates on the caller's domain axis**, never fractions of the zoomed view. A window of `[0.35, 0.67]` starts the detail at 0 and ends it at 100% however the domain is placed; with the default axis those coordinates are the familiar 35%…67%. Content outside the domain is clipped away, and space inside it that content does not fill stays blank — a 10% lead-in is simply blank lead-in.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` is controlled when you pass it and uncontrolled when you omit it entirely (`undefined`), and `window === null` is a controlled full view. Because the emitted value is always in domain coordinates, you can filter your own row list with it unchanged — no rescaling on the host side.

## Brushing, the keyboard and reset

Drag on the strip to brush a new window, drag either edge handle to resize it, and reset with the reset button, a double-click on the strip, Escape anywhere inside the ribbon, or Home while the range surface (strip, handle or reset button) holds focus. The strip itself is a focusable `role="slider"`: the arrow keys slide the window and Shift plus arrows resize it, in steps of 5% of the axis span. Each handle is a slider of its own and nudges only its edge.

`minWindow` is the floor on window width in domain units (default `0.02`), capped at the axis span. `windowEnabled={false}` is the kill switch: the ribbon becomes a static full-domain view, a supplied window is ignored, and every window affordance — handles, scrims, reset — disappears.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

A segment is a `role="button"` with `tabindex={0}` that emits `select` on click and on Enter or Space, so the two channels a reader needs — pick a range, pick a segment — both exist. `selectedId` is host-owned: pass the id back and the segment paints as selected.

## The axis, `headroom`, and minimal mode

`domain` is the axis everything is measured on. It is sanitized: two finite numbers with a positive span, an inverted pair is sorted, and anything else (not an array, non-finite members, zero width) falls back to the unit axis. That is how a 200% budget (`[0, 2]`), a centred axis (`[-0.5, 1.5]`) or a zoomed window of interest (`[0.2, 0.8]`) are expressed.

`headroom` is the **deprecated** shorthand for the trailing-axis case: a positive value means the axis is `[0, 1 + headroom]`, so the "110%" reading is `headroom={0.1}`, and a valid `domain` wins over it. It is source-compatible with the old prop but deliberately **not** behaviour-compatible: there is no special tail clamp, the whole ribbon reads `[0, 1 + headroom]` as its coordinate system, so the old reserved tail becomes selectable axis and the axis end — not content 100% — is the reset state. New code should pass `domain`.

`minimal` suppresses the minimap lane rows and the whole detail layer while keeping the bare bar in the overview container. `segments` and `selectedId` are ignored in that mode — there is no segment DOM to select from — and the grips paint only for a non-null window, so a controlled "everything selected" reading wants `window={[0, 1]}` on the default domain.

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## Accessibility

- The strip is `role="slider"` with `aria-orientation="horizontal"`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow` and an `aria-valuetext` naming both window ends ("35% – 67%"), named by `aria-label` ("Observation range") and described by a hint element that carries the drag instruction. With `windowEnabled={false}` it becomes `aria-disabled="true"` and its tabindex drops to `-1`.
- Both edge handles are `role="slider"` of their own, named "Window start" and "Window end", each with its own min / max / now so the pair cannot be moved past each other silently.
- Segments are `role="button"` and take focus: Enter and Space emit `select`, and hovering or focusing a segment floats its tip card as `role="tooltip"`. The tip is decoration — the segment's own label is the accessible name.
- Escape is handed back to the host when the ribbon has no window and no live drag, so a dialog above the ribbon still closes on the first Escape. Home only resets while the range surface itself holds focus, which keeps a focused segment's native Home behaviour intact.
- The label column is JS-measured and published as a root CSS variable, so both layers start at the same inline x; a host that styles over the labels keeps the alignment as long as it does not hide them.

## Related components

- [TrendChart](./trend-chart.md) — the same window idea as a chart, when the reader needs the shape of the values rather than the structure of the sequence.
