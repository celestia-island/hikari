---
title: CountdownNumber
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber

`HkCountdownNumber` renders an already-formatted numeric string — `147`, `1.2k`, `9.8s`, `15`, `12,345` — as a row of flip cells: every digit gets its own `1ch` odometer cell, and every other character (`k`, `.`, `s`, `,`, `:`, `%`, a space) stays static text. A number value is stringified as-is; the component does no formatting of its own.

- A change flips only the digit cells whose character changed, with the same `hk-flip-out` / `hk-flip-in` keyframes [HkCountdownDigit](./countdown-digit.md) uses (the old digit leaves upward, the new one enters from below, 300 ms). Each re-flip re-keys the cell so the keyframes start again from 0%.
- A change in string length rebuilds the whole row — digits are never aligned positionally across lengths, so `99` to `100` is a fresh row rather than a mismatch of old digits.
- Weight and size are inherited from the surrounding text: no bold override and no fixed em size ride the component. Digit cells use tabular numerals, `1ch` cells, `1em` line height and clipped overflow.
- `[D]` Vue-only: there is no Rust mirror for this component.

## Import

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## Static steps

The first render is one cell per digit plus one static span per separator, with nothing flipping. The example below ticks once every 800 ms — a formatted decimal value — and only the digit that changed rolls.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## One frame of a roll

A flip frame is a pair inside the changed digit cell: the outgoing digit (`hk-flip-out`, animated up and out) and the incoming digit (`hk-flip-in`, absolute inside the `1ch` window and animated from below). Unchanged digit cells keep their DOM node and do not animate; a repeated value is a no-op. When the string length changes, every cell is rebuilt at rest instead.

The example below steps through equal-length formatted durations a task-log strip carries, so only the digits that change flip while the separators and the trailing unit stay fixed. A string-length change would rebuild the whole row instead.

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["9.1s", "9.2s", "9.3s", "9.4s"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## Accessibility

- The root is a `span` with `role="img"` and an accessible name: `label` when passed, otherwise the current value's own text (`12,345`).
- Every digit cell is `aria-hidden="true"`: during a flip it holds the old and new digits at once, and assistive technology should read the one name on the root instead of both digits.
- Pass `label` when the raw formatted string needs context — `147 rows processed` instead of `147` — because the label alone is what a screen reader announces.
- A readout that changes every 200 ms to 1 s should not be wrapped in a live region. Announce milestones or the sentence around it and leave the rolling number as silent visual feedback.
- The flip is animation only. When animations are paused (`prefers-reduced-motion` or `html[data-css-animations="0"]`), a per-cell cronBus fallback settles the flip on the new digit 350 ms after the change, so the old digit cannot linger.

## Related components

- [HkCountdownDigit](./countdown-digit.md) — a single rolling countdown cell with a trailing unit.
- [HkRollingNumber](./rolling-number.md) — a per-character readout with a 100 ms slide roll.
- [HkStatusPill](./status-pill.md) — a compact readout beside the number when a live service state matters.
