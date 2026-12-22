---
title: CountdownDigit
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit

`HkCountdownDigit` is a single rolling countdown cell — `5s`, `4s`, `3s` — that flips the outgoing digit up and away while the incoming one slides in from below. Each change re-creates the flip pair, which restarts both keyframes from zero, so the roll reads as a tick rather than a re-render. It is self-contained: the two keyframes ride the component's own inline `<style>` element, so the digit works anywhere without importing a stylesheet.

- It is one *cell*, not a clock: a full `HH:MM:SS` countdown is a row of these cells, one per figure, each driven by its own value. Pass `unit={null}` to every cell except the last so the row reads as one duration instead of repeating the unit.
- The trailing `s` unit is painted at 0.75em and 60% opacity, so the cell reads as a duration without competing with the digit.
- When the remaining time must be read exactly rather than felt, put a plain text readout next to it — the roll is decoration over a number the host already knows.

## Import

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## Static steps

The cell renders `String(value)` — an integer, a plain decimal, `0`. The Vue example below is live: it counts down from 5 once a second and rolls on every change. The Rust fence renders the same values as a still row, because the snapshot captures one frame and cannot carry the 0.3 s flip; each cell in it shows its resting digit.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## One frame of a roll

A frame is a pair: the outgoing slice (`hk-flip-out`, animated up and out) and the incoming one (`hk-flip-in`, absolute inside the `1ch` window and animated from below). The first render pairs the value with itself, so nothing moves; a change carries the previous label out and bumps the slot generation; a repeated value is a no-op. The Rust mirror keys the slot by that generation, which is Vue's `:key` bump expressed through the keyed child diff.

In Rust the flip memory lives in a per-thread registry keyed by `instance_key`, because the mirror has no per-instance component state — two digits on one screen need two distinct keys. The Vue example below is live (a press restarts the roll by changing the value); the Rust fence renders the value with a distinct key and, since the gate renders it once, shows the resting frame.

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**Props** — `CountdownDigit`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## Accessibility

- The cell is a `span` of text: the digit and the `s` unit are both read, in that order. Nothing is hidden from assistive technology and nothing is announced politely — the cell does not declare a live region.
- A countdown that ticks every second will flood a screen reader if you wrap it in a live region. Announce the *deadline* (a sentence outside the cell) or a coarse milestone instead, and leave the rolling cell as silent visual feedback.
- The flip is animation only; a reader that stops animations (`prefers-reduced-motion`) still sees the resting digit, which is the same value the motion ends on.
- The mirror keeps its flip memory for the lifetime of the thread with no unmount hook, so a remounted instance re-uses its slot rather than starting from a fresh one. That is invisible to a reader, but it is why two cells on one screen must not share an `instance_key`.

## Related components

- [HkDateTag](./date-tag.md) — a fixed instant, formatted for the active locale, rather than a duration that moves.
- [HkStatusPill](./status-pill.md) — the compact readout next to a countdown when a service state matters more than the seconds.
- [HkSpinner](./spinner.md) — the indefinite-wait indicator, for when there is no number to count down.
