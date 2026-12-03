---
title: NumberSteppers
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers

`NumberSteppers` is the shared two-button step column that hikari's number fields render at their trailing edge: an up chevron and a down chevron in one stack, sized with the field. It is stateless — the host owns the value — and its only output is a step intent.

- Mount it yourself when you build a number field and want the same affordance the crate's own number field uses.
- Both buttons stay out of the tab order (`tabindex="-1"`): keyboard users step through the field's native arrow keys, the column is the pointer affordance.
- The Vue source of this component ships unexported from the package barrel, so this page documents the Rust form only.

## Import

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `NumberSteppers(NumberSteppersProps { … })`. Inside `rsx!` every prop may be omitted — an omitted prop takes its default.

## Sizes

`size` rides the stack root as a modifier and matches the number field's own steps: `NumberInputSize::Small`, `Medium` (the default) and `Large`. The chevrons always paint at 14px; the sheet's per-size rules set the buttons' box.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## Bounds

`can_up` and `can_down` (both `true` by default) say whether a direction still has room. A direction whose bound is off renders its button disabled, and a press on it emits nothing; `disabled` on the column greys out both. Each direction reads only its own bound.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## Stepping and hold cadence

`on_step` fires with a `NumberStepperDirection` — `Up` or `Down` — once per click. Press and hold past a 300 ms arming delay and the column repeats every 50 ms; a hold that reached the repeat phase swallows its release click, so a held run delivers the same number of steps it ticked, no extra one. A hold also dies the moment its direction's bound goes dead mid-hold. Only the primary button arms a hold, and leaving the button cancels it.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `NumberSteppers`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## Notes

- The column is controlled: it never holds a value and never clamps one. The host numbers the value, decides whether a direction still has room (that is what `can_up` / `can_down` are), and re-renders.
- The two buttons name themselves in the Rust mirror (`aria-label="Increase"` / `"Decrease"`); the glyphs stay `aria-hidden`. This is a documented improvement over the Vue form, whose two buttons are unlabeled (the lucide svg is `aria-hidden`), so a screen reader announces two nameless buttons there.
- One hold lives at a time, because a pointer holds one button. The repeated-step flag is shared by both directions, the way the Vue form's per-instance flag is.
- A host without timer ops simply gets no cadence — a click still steps once, so the affordance degrades to click-only instead of hanging.
- The Vue source of this component ships unexported from the package barrel, so this page has no Vue tab.

## Accessibility

- The buttons are `<button type="button">` with explicit accessible names, so a screen reader announces a purpose instead of two nameless buttons.
- Both buttons carry `tabindex="-1"`: the keyboard path is the field's own Up/Down arrows, which every host keeps as real number semantics.
- A direction at its bound renders the native `disabled` attribute, so assistive technology reads the dead end instead of the press being silently dropped.

## Related components

- [NumberInput](./number-input.md) — the boxed number field, with the step column already mounted.
- [Input](./input.md) — the general text field and the number mode.
- [PasswordSurface](./password-surface.md) — the other field surface with a trailing affordance.
