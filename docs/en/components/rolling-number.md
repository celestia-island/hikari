---
title: RollingNumber
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber

`HkRollingNumber` renders a value as one cell per character, and when a digit changes the old digit slides out upward while the new one slides in — a pure CSS keyframe, no counters, no dependencies. It is the readout for figures that move while the user is looking at them: a live token count, a timer, a credit balance. Everything that is not a changed ASCII digit stays a plain character in place, so `1,234.56` keeps its separators and only the digits that actually moved roll.

- The value is cut into characters, not digits: a change in length rebuilds the cell list and nothing animates, and a changed `,`, `.` or `-` swaps in place. Only `/^[0-9]$/` rolls.
- A figure that never changes is plain text; a figure that must align digit-for-digit in a column is [HkPrice](./price.md)'s `tabular-nums`.
- The animation is decoration: under `prefers-reduced-motion` the roll is switched off and the new digit appears at rest, which is the same end state.

## Import

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

The Vue form is controlled: pass `value` (`number | string`, required) and re-render it when the figure changes. The Rust form is the same character-by-character state machine in a still — it renders the value it is handed, so the example below shows a static reading.

## Characters and cells

Every character is its own cell, so the component never guesses where the digits are. A money figure keeps its grouping comma and its decimal point as ordinary cells; a clock keeps its colons; a percentage keeps its sign. Digits are the only cells that can roll.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## What rolls

Two rules decide the animation, and both come from the character cut. If the character count changed — `9` to `10`, `99` to `100` — the cell list is rebuilt and nothing animates, because there is no position that can be said to hold "the same" digit. If the count stayed, every position whose character changed becomes a rolling slot carrying the old and the new digit, and the untouched positions stay at rest.

The roll then commits: the keyframe is declared `forwards`, so the resting DOM already shows the new digit where the committed cell would put it, and the next render emits the plain character cell. A 350 ms fallback commits a roll whose `animationend` never fires — the global animation switch parks the keyframe at 0%, so without it the old digit would stay visible forever.

Animation cannot reach a still snapshot, so the Rust example below renders committed readings; in a browser the same two figures would roll where they differ.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## Instance keys

The Rust mirror tracks the previous character of each cell outside the render, keyed by `instance_key`; without a key every unkeyed instance shares one slot, so two rolling numbers rendering different values can briefly show each other's previous digit while a roll plays. Pass a distinct key per figure when that can happen. The key is mirror-only: Vue's state is per component instance and needs no prop.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**Props** — `RollingNumber`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## Accessibility

- The root is a plain `<span>` with the digits as text, so assistive technology reads the value as one string (`1,234.56`), not one announcement per character. Nothing in the DOM is focusable and the component emits no events.
- The roll is decoration only: no state lives in the DOM that the animation exposes, and the committed cell carries the same character the roll ends on.
- `prefers-reduced-motion: reduce` switches the keyframe off; the same commit path applies, so the new digit is on screen either way.
- Give the figure a label in the surrounding text (a caption, a table header) — the component names nothing itself.

## Related components

- [HkPrice](./price.md) — the money display atom, with tabular figures and an optional reference conversion.
- [HkShareBar](./share-bar.md) — the proportion bar for an "X of Y" breakdown.
- [Comment](./comment.md) — the threaded comment block for the text around a figure.
- [HkProgressBar](./progress-bar.md) — a bounded proportion drawn as a bar rather than as digits.
- [HkSpinner](./spinner.md) — the indeterminate "still working" indicator, when a number has nothing to show yet.
