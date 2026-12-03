---
title: Radio
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio

`HkRadio` is the single-choice group: it takes an `options` array, draws one row per option, and reports the chosen value through `update:modelValue`. Only one row can be selected, and `null` means nothing yet — the shape a form needs before the user has answered. The group owns the rows, so there is no standalone radio to place yourself.

- For a choice that does not exclude its siblings — any number may be on — use [HkCheckbox](./checkbox.md).
- For a setting that takes effect at once, with no form submit, use [HkSwitch](./switch.md).
- For a long list of mutually exclusive values, a select or an autocomplete is friendlier than a wall of radio rows; see the text-entry pages starting at [HkInput](./input.md).

## Import

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

The Rust form is a plain function, and its name does not match the Vue one: `RadioGroup(RadioGroupProps { … })`. Vue calls the selection `modelValue` (`null` when nothing is chosen); the Rust mirror calls it `value: Option<String>`, so `None` is that same "nothing chosen" state.

## Options and the selected value

`options` is required and ordered: each entry carries a `value`, a `label` and an optional own `disabled`. `modelValue` names the selected option by value, and a row that is already selected emits nothing when it is clicked — the native radio only fires a change when it becomes checked. The snapshot below shows two groups, one with a choice and one still unanswered.

The Vue example is live: click a row to move the selection.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## Direction and size

`direction` is `horizontal` (the default) or `vertical`; it only sets the group's flex direction and wrapping, so a wide option list wraps instead of overflowing. `size` — `sm` / `md` (the default) / `lg` — scales the gap, the box and the caption from the same step.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## Disabling rows and the whole group

`disabled` takes the whole group out of play; an option's own `disabled` disables just that row, and the two are OR-ed, so a group-level flag wins over a row that would otherwise be selectable. A disabled row is dimmed, skipped by the keyboard and emits nothing.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**Props** — `RadioGroup`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- Each option is a `<label>` wrapping its native `<input type="radio">`, so the caption text names the row and clicking anywhere on the row selects it.
- The rows share no `name` attribute, so the browser does not group them natively; the component's own `modelValue` is what makes the set exclusive. Keep the value in your state machine rather than relying on the form's native grouping.
- The native input owns the role and the checked state, and the component adds no `aria-*` of its own.
- `options` has no group name; give the surrounding group an accessible name from your own markup (a `fieldset` with a `legend`, or a labelled container) when the choice matters.
- A disabled row uses the native attribute, so it leaves the keyboard order and is announced as unavailable.

## Related components

- [HkCheckbox](./checkbox.md) — the independent on/off choice that can be selected alongside its siblings.
- [HkSwitch](./switch.md) — the immediate on/off setting.
- [HkSlider](./slider.md) — a choice along a numeric range.
- [HkFormField](./form-field.md) — the caption and message shell for a group that needs a label line.
