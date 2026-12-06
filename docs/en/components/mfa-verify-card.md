---
title: MfaVerifyCard
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard

- Mount it alone when the surface owns its own frame, or pass `bare` when a host frame already exists; [LoginFlow](./login-flow.md) uses the bare form so the card around it never dissolves.
- The card drives the second factors a backend announces; the first one is [SignInCard](./sign-in-card.md)'s business, and a list of alternative sign-in destinations is [AuthChannelList](./auth-channel-list.md).
- Distinct from the account card: it proves a factor, never a name and a password, and it keeps no backend knowledge of its own.

## Import

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

The Rust form is a plain function, `MfaVerifyCard(MfaVerifyCardProps { … })`. `factors` is a list of announced kinds; `HkMfaFactor` is the union `"passkey" | "totp" | "sms" | "password"`, and on the Rust side the same slots are `MfaStep::{Otp, Recovery}`.

## The factor picker and the proof field

`factors` is the announced ladder. Unknown kinds are filtered out, and the card picks its starting factor in ladder order — passkey, then TOTP, then SMS, then password — so a phishing-resistant factor always leads when one exists. An empty list renders a card with no picker rather than a dead card, and `showFactorPicker={false}` is the right call when the deployment announces exactly one factor: a one-option chooser above the field is decoration.

`passkey` proves with an empty string (the WebAuthn ceremony is the host's, and it stays consumer-side); `totp` and `sms` are six-cell code rows, and `sms` additionally gets the separated 3+3 shape and the resend action; `password` is a text field, deliberately last — the fallback choice, never the highlighted default when something stronger exists. The submit is blocked until the trimmed proof reaches six characters, and the guard also blocks while `loading` or `disabled`.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

The mirror's picker offers its two steps under their own localized labels (`Verification code` / `Recovery code`), with `ClockOutline` and `FileEdit` glyphs standing in for Vue's `KeyRound` and `FilePenLine`; `sms` on the Rust card carries the separator and the resend row exactly like Vue's `sms` arm. The skeleton below shows how the Vue card derives its own header copy — and why the factor-picker wording is part of the contract:

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

The `title` / `subtitle` overrides win verbatim over the derived copy, and on the Rust side an override that is present is used as-is even when it is an empty string. The mirror's header row is `AuthCard`'s, the same one [SignInCard](./sign-in-card.md) renders.

## Errors, resend and the two-proof flow

The card has **no error prop of its own**: on the Vue side the only advisory surface is `passkeyRetryHint`, a warning alert under the passkey action (a failed scoped ceremony nudging toward the picker's other entries). A rejected code is the host's to render — write the message above the card or into the host's own banner, then call the card's exposed `clearProof()` so the next attempt starts from an empty field. `resending` swaps the resend label (SMS arm only) for the busy verb.

Two-proof accounts pass `proven`: the proven kind wears the success marker, cannot be re-selected, and the card's derived title and subtitle switch to the "one more verification" wording.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` The two forms differ in where a rejection is rendered. The mirror owns an error band: host text through `error` (it wins) or a server code through `error_code`, mapped forgivingly — `invalid_code`, `invalid-code` and `INVALID_CODE` all name the same failure — onto invalid code, expired, rate limited, locked, network and a catch-all, so a rejection is never silent. Vue has no such band; its only alert is the passkey advisory above.

`[D]` They also differ in what the second card can say. Vue pins the already-proven factor with `proven`; the mirror models the same idea as a two-step machine — the recovery code *is* the fallback proof — so it has no `proven` prop, no step-two wording and no success marker. The resend cooldown is host-driven on the Rust side: there is no timer in a state-free component, so the card takes `resend_remaining` as a controlled number and only formats it (`Resend in 30s`), and the host decrements it.

The card keeps **no** internal state on the Rust side, which is the other half of the trade. Vue owns the selected factor and both proof fields and exposes `clearProof()` / `focusPassword()` / `selectedFactor()` through the component ref; the mirror takes `step`, `code` and `recovery_code` as props and reports every change (`on_step_change`, `on_code_change`, `on_recovery_change`), so clearing a rejected proof is a prop write rather than a ref call, and `autofocus` is dropped for lack of a focus operation.

## A bare body inside a host frame

`bare` renders only the step-up body — picker, error band, proof field, submit and back — with no card frame and no header. [LoginFlow](./login-flow.md) is the consumer that needs it: its account → verify move is a swap inside one card, so the header copy comes from the host and the frame stays put. The body renders as a fragment so the host's `.s-auth-form` block keeps owning the column rhythm, and `bare` is read once at setup — toggle it by remounting.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` There is no `bare` switch in the mirror: it always composes `AuthCard`, so the Rust card in this pair brings its own header inside the host's box while the Vue body does not. The Rust callback above is attached to show the wiring shape — `on_back` receives a unit event — and the snapshot it produces never executes it.

`autofocus` focuses the factor **on stage** when the card mounts and whenever the selection changes: the proof field for the code and password arms, the passkey action for an arm with no field at all. That exists because a card that only focused its text fields left the caret on `<body>` for a passkey-only account, and a host swapping this card in for another body then had nowhere to hand focus to.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**Props** — `MfaVerifyCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## Accessibility

- The picker is a slider-mode icon group: `role="radiogroup"` with `aria-label` taken from the card title, and each entry is a `role="radio"` button carrying `aria-checked`, `data-key` and its localized `aria-label` — the glyph is `aria-hidden` decoration, so the label is the whole name.
- The code row is a `role="group"` named "Verification code" whose cells are individually labelled "Digit 1" … "Digit 6", and the hint under the row is wired through `aria-describedby` — a screen reader hears the row, the position and the instruction, in that order.
- The error band is `role="alert"`, so a rejected proof is announced without moving focus; the glyph inside it is decorative.
- `disabled` and the in-flight state reach the proof field and the submit; the picker stays live while loading, in both forms, so a user who picked the wrong factor can still switch.
- `autofocus` exists for the keyboard path: after a step swap the entering body claims the caret (field, or passkey action) instead of leaving it on `<body>`.
- The passkey arm renders the action without a text field; its accessible name comes from the localized factor label, not from the glyph.

## Related components

- [LoginFlow](./login-flow.md) — the panel this card is the step-up body of; it derives the header copy and hands the ladder down.
