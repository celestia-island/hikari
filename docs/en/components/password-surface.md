---
title: PasswordSurface
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface

`PasswordSurface` is the boxed password field of the Rust crate: a lock berth, a dot matrix, three overlay lanes (placeholder / entered hint / all-selected hint), the masked `<input>`, an optional strength dot or reveal eye, and a hint pair under the box for caps-lock and full-width feedback. It is the rendering engine behind the password field, and every bit of state it shows is a prop the host owns.

- Reach for it when a form collects a secret and the host can hold the field state itself: `value`, `visible` and the `PasswordFeedback` bundle.
- The field's own wrapper, label, error line and hint line are not part of this surface — a host that needs those composes its own chrome around it.
- The pure helpers that ship beside it (`password_level`, `password_validation`, `password_candidates`) are useful on their own, for a checklist or a suggestion list, with no surface rendered.

The Vue source of this component ships unexported from the package barrel, so the page documents the Rust form only.

## Import

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

The Rust form is a plain function, `PasswordSurface(PasswordSurfaceProps { … })`. Inside `rsx!` every prop may be omitted — an omitted prop takes its default. The examples below omit the imports the page has just shown.

## Sizes, states and hints

`size` picks one of three box heights (`PasswordSize::Sm`, `Md` — the default — and `Lg`), `error` paints the error ink, `disabled` and `readonly` reach the native element, and `required` marks it. The overlay lanes follow the `feedback` bundle: a focused field shows its focused placeholder, a filled field that is not focused shows the entered hint, and `caps_lock` / `full_width` raise the two hint lines below the box.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## Trailing affordances and reveal

`trailing` decides what sits at the right edge: `PasswordTrailing::Eye` (the default) renders the reveal eye, `PasswordTrailing::Strength` renders the traffic-light dot with a tooltip, `PasswordTrailing::None` renders neither. The dot only appears while the field has a value, and its level comes from the host's `host_strength` when given, else from the built-in `password_level`.

The surface never flips the reveal itself: a press publishes the requested state through `on_visibility_change`, the host stores it in `visible`, and while `visible` the eye turns into the crossed-out glyph and paints `data-revealing`. `reveal_trigger` says whether that press is a hold (`PasswordRevealTrigger::Hold`, the default) or a toggle. The revealed glyphs are host content (`reveal_content`), rendered only while `visible`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## Slots and the value contract

The caller's slots keep the precedence of the Vue form: `prefix` wins over `prefix_icon`, and either one replaces the built-in lock; `suffix` wins over `suffix_icon`, and either one stands the built-in eye or dot down. `class` and `style` land on the box itself.

The value is sanitized on the way out. `on_value_change` receives what the field should hold after the edit: while `pending_clear` is set, the stored password is only a placeholder and typing past it keeps just the new tail; a full-width character (one at a time, as in the source) is dropped and `on_feedback_change` reports it as `full_width`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `PasswordSurface`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## Notes

- The surface stores nothing. Every transient flag lives in the `PasswordFeedback` bundle (`focused`, `caps_lock`, `full_width`, `all_selected`, `pending_clear`): the component derives the input, focus and blur transitions and publishes them through `on_feedback_change`, and the host passes the bundle straight back in.
- Caps-lock and all-selected feedback are host-observed: the crates' keyboard events carry no modifier state and there is no selection API, so those two flags arrive through `feedback`.
- The dot matrix is a static SVG rather than a canvas, so there is no ripple, no breathing animation and no per-frame jitter. It paints in `currentColor`.
- The revealed glyphs are the host's `reveal_content`; the element itself never switches the native `input` to `type="text"`.
- There are no document-level listeners: a hold reveal also ends on the box's own release and leave edges, so dragging off the box ends it early — never stuck on, never visible longer than asked.
- Enter submission is `submit_on_enter` and only fires on a modifier-free Enter outside an IME composition.
- The pure helpers beside the surface are worth calling directly: `password_level` (`Weak` / `Fair` / `Strong`), `password_rule_table` / `password_validation` (the first failing rule of a password / confirm pair) and `password_candidates` (a deterministic suggestion generator — the same seed yields the same list).
- The Vue source of this component ships unexported from the package barrel, so this page has no Vue tab.

## Accessibility

- The box is a real `<input type="password">` with `autocomplete` (default `"off"`), `data-1p-ignore` and `data-lpignore` so password managers stay out of the way while the host owns the flow.
- The eye is a `<button type="button">` with a localized `aria-label` that follows the trigger mode: "Show password" / "Hide password" for a toggle, "Hold to show password" for a hold. It is operable from the keyboard with Space or Enter, and held-key auto-repeat is ignored.
- The strength dot carries `role="img"` and an `aria-label` of the form "Password strength: Fair"; the dot matrix itself is `aria-hidden` decoration.
- `placeholder` falls back to the catalog's "Enter your password"; a placeholder is a hint, not a name — give the field a visible or programmatic label of its own.

## Related components

- [Input](./input.md) — the general text field: caption, hint, error line, textarea and number modes.
- [SearchInput](./search-input.md) — the bare search field, with its own leading glyph and clear affordance.
- [NumberInput](./number-input.md) — the boxed number field, with the step column.
