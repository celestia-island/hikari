---
title: ColorPicker
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker

`HkColorPicker` is a colour swatch for a value that is already a colour: the trigger shows the colour and its name, and pressing it opens a small panel with one slider per RGB channel, a hex field and — when the surface declares safe bands — the arc of hues the host will accept. It reports a colour; it does not own one, so the panel is a view onto `r` / `g` / `b` that your state keeps.

- A colour that arrives as one of a fixed palette is better as a row of [HkRadio](./radio.md)s or a swatch grid of your own — the picker is for free colour, not for named choices.
- For a value on one continuous track (opacity, a zoom level), use [HkSlider](./slider.md).
- A form field with a caption and a validation line, wrapping this trigger, is an [HkFormField](./form-field.md).

## Import

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

The Rust form is a plain function, `ColorPicker(ColorPickerProps { … })`. Every prop may be omitted inside `rsx!`, and an omitted prop takes its default. The Vue form takes the three channels as required props (`r`, `g`, `b`) and emits `change`; the Rust form is a still, so its examples pass the colour the field holds.

## Colour and trigger layout

A colour is three channels, each `0..=255`, plus the `label` under (or beside) the swatch. `layout` decides how the trigger reads: `stack` (the default) puts the swatch above a centred name, which suits a dialog with a handful of colours; `row` puts an 18px swatch on the left and the name on a single line to its right, clipped with an ellipsis — the shape a dense grid needs when the full names must still be readable.

The panel is a disclosure: the trigger alone is what a snapshot shows. The next section shows the panel open.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };
const row: CSSProperties = { display: "grid", gap: "8px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={18} g={52} b={86} label="Ink" />
    <HkColorPicker r={209} g={56} b={56} label="Signal" />
    <div style={row}>
      <HkColorPicker r={46} g={160} b={67} label="Surface accent" layout="row" />
      <HkColorPicker r={255} g={255} b={255} label="Paper" layout="row" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 18, g: 52, b: 86, label: "Ink".to_string() }
        ColorPicker { r: 209, g: 56, b: 56, label: "Signal".to_string() }
        ColorPicker { r: 46, g: 160, b: 67, label: "Surface accent".to_string(), layout: ColorPickerLayout::Row }
        ColorPicker { r: 255, g: 255, b: 255, label: "Paper".to_string(), layout: ColorPickerLayout::Row }
    }
}
```

## The panel

The opened panel is a body of four parts. The three channel rows each carry the letter (`R` / `G` / `B`), a track whose gradient previews that channel at its two extremes, and the current byte; dragging the track sets the channel and every emitted value is clamped into `0..=255`. The hex row is the shared [Input](./input.md) with a `#` affix: type six hex digits and the panel emits the colour, anything shorter waiting until the sixth digit lands. The bands — a hue arc and a caption such as `S 20–80% · L 30–90%` — appear when the host passes `hueClamp` / `sRange` / `lRange`.

In Vue the panel is a popover anchored under the trigger (a bottom sheet on phones); it closes on Escape, on a press outside, and on the overlay's own `closeAll()`. In Rust the panel is an inline block with `open` as a prop, so a host that wants it open in a still passes `open: true` — that is how the example below shows it.

```hikari tsx
import { defineComponent, ref, type VNode } from "vue";
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "260px" };

export default defineComponent({
  setup() {
    const ink = ref({ r: 18, g: 52, b: 86 });

    // The trigger is the only disclosure control the component exposes, so a
    // still takes its opened state by pressing that button after mount.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-color-picker-swatch-btn");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkColorPicker
          r={ink.value.r}
          g={ink.value.g}
          b={ink.value.b}
          label="Line colour"
          onChange={(next: { r: number; g: number; b: number }) => {
            ink.value = next;
          }}
          onVnodeMounted={openOnMount}
        />
      </div>
    );
  },
});
```

```hikari rust
// `open` is a prop here, so the panel shows without a press.
let ink = use_signal(|| ColorRgb { r: 18, g: 52, b: 86 });
let ink_open = use_signal(|| true);
let ink_sink = ink.clone();
let ink_open_sink = ink_open.clone();
rsx! {
    ColorPicker {
        r: ink.read().r,
        g: ink.read().g,
        b: ink.read().b,
        label: "Line colour".to_string(),
        open: ink_open.read(),
        on_open_change: Some(event_handler(move |open: bool| ink_open_sink.set(open))),
        // Every value the panel produces, already band-clamped: the host
        // stores it and hands it back through r / g / b.
        on_change: Some(event_handler(move |next: ColorRgb| ink_sink.set(next))),
    }
}
```

## Safe bands

A host that only prints a stretch of the wheel can say so: `hueClamp` locks the hue to `center ± range` degrees (circular), and `sRange` / `lRange` are saturation and lightness safe bands in `0..1`. The panel never refuses an input — it clamps every emitted colour into those bands before the host sees it, so a swipe across the sliders cannot deliver a colour the save path would have to correct. `hueClamp` also draws the allowed arc, with a thumb at the current hue's place in it, which is what makes the restriction visible instead of surprising. Only the caption is drawn when the saturation and lightness bands are given without a hue arc.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={46} g={160} b={67} label="Foliage" />
    <HkColorPicker
      r={46}
      g={160}
      b={67}
      label="Foliage, safe band"
      hueClamp={{ center: 120, range: 40 }}
      sRange={[0.2, 0.8]}
      lRange={[0.3, 0.9]}
      onChange={(next: { r: number; g: number; b: number }) => {
        console.log("safe colour", next);
      }}
    />
  </div>
);
```

```hikari rust
// The same colour with the same bands; only the emitted colour is clamped,
// the trigger keeps painting what the host passes, so the two stages below
// look alike by design.
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 46, g: 160, b: 67, label: "Foliage".to_string() }
        ColorPicker {
            r: 46,
            g: 160,
            b: 67,
            label: "Foliage, safe band".to_string(),
            hue_clamp: Some(ColorHueClamp {
                center: 120.0,
                range: 40.0,
            }),
            s_range: Some((0.2, 0.8)),
            l_range: Some((0.3, 0.9)),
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
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**Props** — `ColorPicker`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `r` | `u8` | `0` | Red channel (Vue marks it required; a Rust prop needs a `Default`). |
| `g` | `u8` | `0` | Green channel. |
| `b` | `u8` | `0` | Blue channel. |
| `label` | `String` | `""` | Trigger label (Vue: `label`, default `""`). |
| `layout` | `ColorPickerLayout` | `ColorPickerLayout::Stack` | — |
| `hue_clamp` | `Option<ColorHueClamp>` | `None` | Optional physical-color clamp: hue locked to `center ± range` degrees. |
| `s_range` | `Option<(f64, f64)>` | `None` | Optional saturation safe band, `0..=1`. |
| `l_range` | `Option<(f64, f64)>` | `None` | Optional lightness safe band, `0..=1`. |
| `open` | `bool` | `false` | The panel's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the trigger is pressed. |
| `on_change` | `Option<EventHandler<ColorRgb>>` | `None` | Vue's `change`: every value the panel produces, already band-clamped. |
| `class` | `String` | `""` | Host classes, appended to the root. |
| `style` | `String` | `""` | Host style, applied to the root. |

<!-- api:end -->

## Accessibility

- The trigger is a real `<button type="button">` and it is focusable on its own; the stylesheet restores a keyboard indicator with the house focus ring, since the button removes the outline.
- In Vue the disclosure semantics live in the popover — the panel is announced as a dialog with the trigger's `label` as its name (or the localized "Pick a color" when the label is empty). Give every picker a `label`, or two pickers on one surface are indistinguishable.
- In the Rust form the trigger itself carries `aria-haspopup="dialog"`, `aria-expanded` and an `aria-label` built from `label` plus the hex, so the current colour is announced even when the panel is closed.
- The channel sliders are pointer surfaces with a visible numeric readout, not `role="slider"` widgets — a keyboard user cannot drag them. The hex field is the accessible path to an exact colour, and it needs the full six digits before it emits.
- The safe bands are shown as an arc and a caption (`S 20–80% · L 30–90%`); the caption is plain text, so it is read out with the panel.

## Related components

- [HkRadio](./radio.md) — a named colour from a fixed set.
- [HkCheckbox](./checkbox.md) — several independent switches on one surface.
- [HkSlider](./slider.md) — one continuous value with a visible track.
- [HkInput](./input.md) — the field the hex row is built from.
- [HkFormField](./form-field.md) — caption, control and message line around a picker.
- [HkSelect](./select.md) — a value chosen from a list rather than composed.
