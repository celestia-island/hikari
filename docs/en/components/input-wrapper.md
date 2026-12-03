---
title: InputWrapper
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper

`InputWrapper` is a legacy migration surface: a bordered field shell that lays out a caller's own input element between a left and a right cluster of icon affordances. It does not own a value, a label or a validation state — it only draws the box, the two side clusters, and the highlight that follows bus state. They are legacy migration surfaces kept for existing pages; new code should prefer [Input](./input.md), whose box, caption, hint, error line and affix slots cover the same ground with the current sheet.

- Reach for it while migrating a page that already composes its field this way: the wrapper takes an arbitrary `input` element and any mix of icon buttons and plain glyphs on either side.
- For a field you would build today, use [Input](./input.md); for a number field, use [NumberInput](./number-input.md), which carries the same trailing step column.
- The highlight is a preset bundle, not a state machine: `glow`, `glow_blur`, `glow_intensity` and `glow_color` are fixed at render.

## Import

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

The Rust form is a plain function, `InputWrapper(InputWrapperProps { … })`. Inside `rsx!` every prop may be omitted — an omitted prop takes its default. The examples below omit the imports the page has just shown.

## Sizes and state

`size` sets the box step (`InputWrapperSize::Small`, `Medium` — the default — and `Large`) and, with it, the glyph buttons' box: 24, 32 and 40 pixels. `disabled` adds the wrapper's disabled marker, dims it, and disables every glyph button inside.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## Side clusters

`left` and `right` are lists of `InputWrapperItem`. Each entry is one of:

- `InputWrapperItem::icon(icon)` — a plain glyph display, always rendered as a disabled icon button with the default highlight.
- `InputWrapperItem::button(icon, on_click)` — a live icon button; `button_with_color` adds an ink, `button_disabled` renders it dead.
- `InputWrapperItem::custom(element)` — any node of your own, such as a text prefix or a badge.

Entries keep their order, and a cluster renders only when it has something in it.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## Highlight

By default the box carries the host's default highlight (`glow: true`). Setting `glow: false` drops it and leaves the plain bordered box; otherwise `glow_blur`, `glow_intensity` and `glow_color` pick the preset. `class` and `style` land on the box itself, after the fixed class family.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `InputWrapper`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## Notes

- The wrapper is a shell, not a field: it holds no value, emits no change, and validates nothing. Whatever state your field shows has to live in the element you pass as `input`.
- Every item is rendered as an icon button, including `icon` entries, which are always disabled so they read as display-only glyphs.
- `disabled` propagates: the wrapper marks itself and disables each glyph button it renders; the `input` element you pass is yours to disable.
- `custom` entries are inserted as-is and take no part in the wrapper's button semantics or sizing.
- The examples pass their own unstyled `<input>`: the wrapper does not style the element you hand it.

## Accessibility

- The wrapper adds no semantics of its own; the accessible name of the field has to come from the element you pass or from a caption outside the wrapper.
- Icon buttons need a name: this surface renders its glyph buttons without an `aria-label`, so a host that relies on screen readers should wrap its actions in `custom` entries with explicit labels, or move to [Input](./input.md)'s affix slots.
- `icon` entries are disabled buttons — they are decoration with a button role, so keep them out of meaning: prefer a `custom` element for a truly non-interactive glyph.
- `disabled` on the wrapper dims the box but only reaches the glyph buttons; a passed `input` keeps its own enabled state unless you disable it.

## Related components

- [Input](./input.md) — the current text field: box, caption, hint, error line and affix slots.
- [NumberInput](./number-input.md) — the number field with the trailing step column.
- [SearchInput](./search-input.md) — the bare search field.
