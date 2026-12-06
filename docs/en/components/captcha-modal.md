---
title: CaptchaModal
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal

`HkCaptchaModal` is the modal host for [CaptchaWidget](./captcha-widget.md): a [Modal](./modal.md) frame that opens on demand — usually at submit time — renders the provider widget with a prompt line, forwards the verification token, and closes itself when the provider reports an error so the caller can surface its own message.

`CaptchaModal` is the Rust mirror: the same frame and the same prompt, with the challenge supplied by the host.

- Use the modal when the check should interrupt a flow at one moment (a submit, a "continue" on a form that was already filled in) instead of occupying space in the form.
- Use the inline widget when the captcha is part of the form's own layout and the visitor should see it early.
- The default width is `30rem` — one step narrower than the `32rem` frame default, so the challenge sits in a tighter card.

## Import

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` is a plain function, `CaptchaModal(CaptchaModalProps { … })`; inside `rsx!` the element form is `CaptchaModal { … }`. The frame it draws is the already-mirrored `feedback::Modal`, so its markup and the Vue frame's markup share the `hk-modal*` classes.

## Opening, closing and the prompt

`modelValue` (Vue) / `open` (Rust) is the only state, and it is controlled: the modal never opens itself. Vue renders the inner widget only while `modelValue` is true; the Rust frame returns an empty vnode entirely when `open` is false. A close is requested one way — the ✕, an overlay press or Escape — and the component stops there.

Vue re-emits that request as `update:modelValue(false)` and closes **on its own** when the widget reports an error, so a failed challenge does not leave a modal with a dead widget on screen. `[D]` The Rust form reports every close request through `on_open_change(false)` and never closes on its own: with no provider inside the widget there is no error channel to react to, so the host decides when an attempt failed and closes the frame itself.

The prompt line is fixed copy — "Complete the verification below to continue" — and is not a prop. The title is a prop, but an unset title is not the empty string: it falls back to "Security check", and Vue's lookup is nullish, so an explicitly empty title stays empty.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

With an empty site key both cards paint the widget's placeholder notice inside the frame: the modal is the frame, the widget is what the frame hosts, and the widget's own no-configuration mode shows through unchanged. The short, wrong-looking snapshot in the Rust card is a **mirror defect, not the contract**: a `connect(props, (…).map(…))` inside the `Modal` block drops the forwarding function from props and replaces it with its return value, so the child slot arrives as an `Option<Void>` and renders as the text `undefined` where the frame's content should be.

## What the frame forwards

Vue forwards four props to the widget — `siteKey`, `provider`, `scriptUrl` and `attempt` — and re-emits its `verify` event verbatim. There is no `disabled` forwarding: the modal has no way to disable the widget, so a key-less deployment goes through the placeholder mode instead.

The Rust form forwards the host-side challenge vocabulary instead: `challenges`, `attempt`, `state` and `challenge_content` all reach the widget, and `site_key` / `provider` ride along as data. `[D]` `scriptUrl` is not part of the Rust surface, and `verify` / `error` are not events here — the answer path is the host's.

`[D]` The Rust form adds a **children slot** that Vue does not have: content rendered inside `.s-captcha-modal` after the prompt and the widget. It is where the answer field and the submit button go, because Vue's answer UI lives inside the provider's iframe and needs no channel. The frame also publishes the widget's visual state as `data-state` on `.s-captcha-modal`, which Vue does not.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## Width, title and the frame underneath

`width` takes the frame's own presets (`xs` 20rem, `sm` 32rem, `md` 40rem, `lg` 56rem, `xl` 72rem) or any CSS `max-width` value; the default is `30rem`, which is why a captcha card is slightly narrower than an ordinary modal. The value is capped at `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))` by the frame, and on phones the frame docks as a bottom sheet.

`[D]` Everything the frame leaves to the host in Rust, the modal inherits: no `<Teleport>`, so the surface renders in place with `position: fixed` and must not sit inside a transformed or `contain`ed ancestor; no z-band beyond the host's stacking context; no focus trap; no leave transition, so there is no `afterLeave`.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

The second Rust instance is closed and therefore paints nothing at all — that is the frame's own empty-vnode arm, not a styled hole. Nothing in the card above is closable in a snapshot: a snapshot never runs a handler, so the ✕ and the overlay paint the request path that a live host answers.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Props** — `CaptchaModal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## Accessibility

- The frame is `role="dialog"` with `aria-modal="true"` and takes its accessible name from the title. A captcha modal with an empty title and no fallback would be unnamed — the nullish fallback to "Security check" is what keeps that from happening by accident.
- Vue runs the modal's focus trap: Tab stays inside the frame, focus moves in on open and returns to the opener on close. The Rust frame ships the ARIA attributes and `tabindex="-1"` but no trap and no focus management, so a Rust host places and restores focus itself.
- Escape reaches the frame only while `closable` (the default) is true. In Vue the key is read at the root and yields to a nested control that already called `preventDefault`; in Rust, without a trap, it is only seen while focus is inside the dialog.
- Because the providers render inside their own iframe, the challenge's internal keyboard path belongs to Cloudflare or Google. Neither the modal nor the widget adds a landmark or a label around it.
- The auto-close on error is silent: nothing announces that the modal went away. A host that needs an audible failure message renders its own live region after the close.
- The Rust children slot is where the answer field lives, and that field is the only keyboard-reachable captcha input in the Rust form — give it a real `<label>`, not a placeholder.

## Related components

- [CaptchaWidget](./captcha-widget.md) — the widget this modal hosts, and the inline alternative.
- [Modal](./modal.md) — the frame underneath, with its own width, padding and dismissal contract.
- [AuthSubmitButton](./auth-submit-button.md) — the submit control that opens this modal at submit time.
