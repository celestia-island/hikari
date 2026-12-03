---
title: Slider Field
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# Slider Field

`HkSliderField` is the boxed form slider: an [HkSlider](./slider.md) riding a single bordered row between a leading and a trailing slot. Either slot takes arbitrary content — a value editor, a dropdown, a badge — and the slider takes all the room they leave, so the row reads as one control instead of a bare rail.

- Reach for it when a slider needs context in the row: a `−` / `+` pair flanking it, a numeric read-out pinned to the end, a live badge on the left.
- It is purely generic: it has no idea what the value means and none of the slider's own behaviour changes. Everything about the rail — the snap grid, dragging, the arrow keys — is documented in [HkSlider](./slider.md).
- A value that needs a stepped ladder is driven by the host in index space (`min 0`, `max stops - 1`) with the trailing slot carrying the human label.
- For a plain unboxed rail use [HkSlider](./slider.md); for a number typed or nudged with buttons use [HkNumberInput](./number-input.md).

## Import

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `SliderField(SliderFieldProps { … })`. Every prop may be omitted inside `rsx!`. Two naming differences from Vue: the value is `value` on the mirror (`modelValue` is required in Vue, while Rust props must be `Default`-constructible, so `value` defaults to `0.0`), and `update:modelValue` becomes `on_input`, forwarded from the inner slider exactly like Vue forwards its emit.

## The row and its two slots

`#leading` and `#trailing` render as `.hk-slider-field-slot` boxes with `data-side="leading"` / `"trailing"`; when a slot is absent its box is absent too (not an empty one), and the slider simply takes more room. The box owns the border and padding; the slider's root class list becomes `hk-slider hk-slider-field-slider`, so the sheet can size the rail inside the row without touching the slider's own rules.

`size` is the slider's two-step scale — `sm` or `md` (the default) — and lands as `data-size` on the inner rail. `showTicks` draws one dot per stop, `formatValue` becomes the rail's `aria-valuetext`, and `disabled` marks the group (`is-disabled`) and the rail (`aria-disabled`, `tabindex="-1"`).

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

The Rust card is a still frame: the thumb sits at `42%` and at `3/5`, the ticks are drawn, and no handler runs. In the second row the trailing box holds static text — the live version above keeps a `ref` and writes the read-out from it.

## Values, steps and the disabled state

`min` / `max` bound the range (0 and 100 by default) and `step` is the snap grid: emitted values are `min + n * step`, a non-positive step falls back to `1`, and a value outside the range is clamped before it is drawn. The field itself owns no value math — it forwards every prop to the slider and re-emits what comes back unchanged — so an off-grid `modelValue` is drawn on the nearest stop rather than where it was given.

`disabled` reaches both the group and the inner rail. A disabled field is dimmed, the rail leaves the Tab order, and the slots stay visible (a read-out next to a locked value is usually the point) — put `disabled` on the controls you place inside the slots yourself.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

## Interaction

The row is controlled in Vue: `update:modelValue` comes from the inner slider unchanged, so the host does all the writing. The card below pairs a trailing read-out with the value it is reading — pressing, dragging or arrowing on the rail moves both.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```

The Rust side of the same loop is `on_input`: it fires continuously while dragging, exactly like Vue, and a still frame never runs it. A Rust host keeps `value` in its own state and writes the reported number back.

## Accessibility

- The row is a `role="group"` and takes its name from `ariaLabel`. `[D]` The mirror keeps Vue's double emission: the name lands on the group and is forwarded to the rail, so the slider itself is announced as "Output volume, slider" inside a group of the same name. Vue does exactly the same, so this is one name heard twice rather than a lost one.
- The rail is the focusable control (`role="slider"`, `tabindex="0"`) with `aria-valuemin` / `aria-valuemax` / `aria-valuenow` from the forwarded props — one Tab stop, and the arrows / Page Up / Page Down / Home / End work as documented on [HkSlider](./slider.md).
- `formatValue` is the way to give the value meaning to a screen reader: it becomes `aria-valuetext`, so `"Level 3"` or `"80 %"` replaces a bare number.
- `disabled` sets `aria-disabled="true"` and takes the rail out of the Tab order (`tabindex="-1"`); the group keeps its name so the row still announces what it is.
- Content you place in the slots is your own markup — a bare `<span>42%</span>` is read once, right after the slider, and an input inside a slot needs its own label.

## Related components

- [HkSlider](./slider.md) — the unboxed rail this field wraps, with the full keyboard and step contract.
- [HkNumberInput](./number-input.md) — a numeric field with a stepper column, for a value typed rather than dragged.
- [HkFormField](./form-field.md) — the caption-and-message wrapper around a single control.
- [HkFilePickerField](./file-picker-field.md) — another field that pairs a control with a trailing action.
- [HkImagePreview](./image-preview.md) — the fields family's other stateful tile: the slot content can be a preview.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Props** — `SliderField`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->
- [HkFileField](./file-field.md) — a sibling page in the fields family with the same two-sided surface.
- [HkFileBrowserDialog](./file-browser-dialog.md) — a sibling page in the fields family with the same two-sided surface.

