---
title: SecretRevealModal
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal

`HkSecretRevealModal` is the show-once secret panel: an API key, a token or a generated password is displayed exactly once, with a "shown only once" notice and a copy verb, because the service will never show it again. The value is a prop — the caller decides where it came from and when it is discarded (usually on close).

- Reach for it at the end of a creation flow, when the created credential must be copied before it is gone: a new API key, a signing secret, an invite link.
- Reach for [MessageBox](./message-box.md) when the value is an input the user *types*; this panel always shows a value the user does not own yet.
- The Rust mirror adds a hold-to-reveal gate the Vue form does not have (see the second section) — read that difference before promising "the value is on screen" in a flow that runs on both sides.

## Import

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Two import facts matter on the Rust side. First, **the mirror sits in the `theme` module**, next to the settings and theme dialogs, and the crate root's `pub use theme::*` is shadowed by its explicit `pub use theme::{…}` list (which names the provider, palettes and hooks, not the dialogs) — so the crate-root glob does not bring `SecretRevealModal` in, and the named path is required. Second, `rsx!` component blocks take a plain identifier: a block-level `use hikari_components::theme::SecretRevealModal;` is what makes `SecretRevealModal { … }` resolve inside the macro. Three forms were tried against the fence gate, and all three outcomes below are real:

- `use hikari_components::theme::SecretRevealModal;` (block-level) + `SecretRevealModal { … }` — **compiles**, and is what the fences here use (with `SecretRevealModalProps` from the prelude).
- `rsx! { theme::SecretRevealModal { … } }` — **fails**: ``error: unexpected token`` with the caret under the `::` of the tag. A component block takes a bare identifier.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` as an ordinary function call, its vnode rendered as `{node}` — **compiles**: the fully qualified path is fine in Rust, just not inside a component block. `use hikari_components::theme::*;` also works, at the cost of pulling the whole theme module's names into the fence.

`SecretRevealModalProps` *is* in the prelude (it is re-exported with the other theme props), so the second line is enough for the type — the named `use` on the first line is only about the component function itself.

## The panel: notice, value box and copy verb

The frame is a 34rem [Modal](./modal.md) whose title is composed as `"{label} — {title}"`, where `title` defaults to the localized "Secret" and `label` is the caller's name for the secret ("API Key", "Webhook signing secret"). An explicit `title` wins over the composition entirely — including an empty string, which is Vue's nullish `??` and the mirror's `Some("")`.

The body is three parts. A notice row (warning glyph plus `notice`, defaulting to "Shown only once") — the one sentence that keeps the user from closing the dialog too early. A `code.s-secret-modal-value` box holding the secret with `data-revealed` as its state hook. And an actions row with the copy verb, which is a raw `button` with its own sheet class rather than a library `Button`, and which is gated on a non-empty `value` exactly as Vue gates it — whitespace counts as a secret.

The footer is a single secondary "Close" verb that emits `update:modelValue(false)`. Copying does **not** close the panel: a mis-pasted value still needs a second copy.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

Both cards paint the panel. The TSX card shows the secret in the clear, because Vue renders it in the clear; the Rust card passes `revealed: true` explicitly to paint the same state, since a snapshot never runs a hold. Drop that one field and the Rust card masks the value — the next section explains why.

## The Rust gate: hold to reveal, and a fixed mask

**[D]** The Rust form gates the value behind a controlled reveal that Vue does not have. `revealed` (default `false`) decides what the `code` box contains: when it is true, the secret; when it is false, a **fixed eight-bullet mask** that carries neither the secret nor its length. While masked the box also carries `aria-label` "Hold to show", and `data-revealed="false"` for host styling.

The gesture is the mouse family: `mousedown` (primary button only, and it calls `preventDefault` so a hold never selects text) publishes `true` through `on_reveal_request`; `mouseup` and `mouseleave` publish `false`. There is no document-level pointer-up in this stack, so a `mousemove` reporting `buttons == 0` acts as the fallback — that is the release that happened somewhere the element never heard about. A held move (any button down) is a no-op. An empty secret publishes nothing, so a hold on an empty box cannot reveal anything that is not there.

Two consequences a host must plan for. A touch press does not drive the reveal on its own — there is no `touch*` binding, only whatever mouse compatibility events the host's platform synthesizes for a tap. And the state is a prop, so nothing reveals until the host writes `revealed: true`; that is also why the fences on this page pass the flag explicitly, since a snapshot has no pointer to hold.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

The default state: the box shows `••••••••` regardless of the secret's real length, the copy verb is live (the value is non-empty), and the accessible name tells the user the value is hidden on purpose. That is the honest default for a Rust host that has not wired `on_reveal_request` yet — the panel degrades to "there is a secret here, press to see it" instead of leaking it on a screenshot.

## Copy, and who performs it

Vue's copy verb runs the clipboard service and confirms with a localized toast; `copied` fires only when the write succeeded, so a denied clipboard permission is silent rather than a false success. The gate is the same on both sides: an empty `value` disables the button, and the handler re-checks it, so a disabled button cannot be fired by a stray synthetic click.

`[D]` wasip2 has no clipboard and this release has no toast host, so the Rust mirror reports the press through `on_copied` and **the host** performs the write (and any confirmation of it). The button stays gated on content — the panel never offers a copy that cannot work — but a Rust host that does nothing on `on_copied` ships a button that visibly does nothing.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

The empty state: `value` is `""`, so the copy verb renders with the native `disabled` attribute and only Close is actionable. This is the state a page lands in when the creation call failed after the panel opened — and it is why the disabled flag is a real attribute, not a visual style.

## Interaction

The interactive example keeps both the open flag and the copy acknowledgement in the host, which is also the shape a Rust host uses for `revealed`. The Rust side of this card is the declarative shape above: a snapshot runs no handler and no hold.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**Props** — `SecretRevealModal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## Accessibility

- The frame is a [Modal](./modal.md) dialog: `role="dialog"`, `aria-modal="true"`, named by the composed title `"<label> — <title>"`. Pass a specific `label` — "API key" reads better as a dialog name than "Secret".
- The notice is the first thing in the reading order, because it is the instruction that matters: a screen-reader user should hear "shown only once" before reaching the value.
- The value box is a `code` element carrying plain text, so it is read character by character on demand and can be selected. There is no length-derived mask on either side that would leak the size of the secret.
- The copy verb is a real button gated on content. When it is disabled it is announced as unavailable and skipped by Tab; pair that state with a visible explanation if the user can reach it (the notice row is the right place).
- On the Rust side, while masked, the value box carries `aria-label` "Hold to show" and `data-revealed="false"`. The reveal channel is a pointer hold bound to the `code` box (`mousedown` / `mouseup` / `mouseleave` / `mousemove`), which is not a keyboard operation — a Rust surface that must be fully keyboard-operable pairs the panel with its own explicit reveal control that writes `revealed`.
- Copy confirmation is visual (a toast) on Vue and the host's responsibility on Rust. Whatever confirmation you render, render it as text somewhere a screen reader can reach — a colour change on the button alone leaves those users without the acknowledgement the toast gives sighted users.

## Related components

- [Modal](./modal.md) — the frame and the dismissal contract the panel rides on.
- [MessageBox](./message-box.md) — the imperative prompt, for a value the user provides.
- [CopyBadge](./copy-badge.md) — the inline copy affordance, when the value can live on the page.
- [ConfirmDialog](./confirm-dialog.md) — the confirmation before a secret is rotated or revoked.
