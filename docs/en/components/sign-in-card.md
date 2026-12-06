---
title: SignInCard
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard

`HkSignInCard` belongs to [LoginFlow](./login-flow.md): it is the credentials body — a username field, an optional password field and a block submit — that the flow mounts inside its own card frame for every `credentials` channel. It is also a complete card on its own, so a settings dialog or an invite form can ask for a name and a password without bringing the channel machinery along.

- Mount it alone when the surface owns its own frame; pass `bare` when a host frame already exists and only the body should swap — that is exactly how [LoginFlow](./login-flow.md) uses it.
- The card collects values and emits an intent; it never talks to a backend, so each app keeps its own auth client while the visual language stays identical.
- A second factor is [MfaVerifyCard](./mfa-verify-card.md); a row-per-provider list is [AuthChannelList](./auth-channel-list.md).

## Import

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

The Rust form is a plain function, `SignInCard(SignInCardProps { … })`. Both fields are unconditionally present in the prop struct (`title` and `username_type` carry defaults), so an omitted field is a default rather than an error. The one structural difference is spelled out in the second section: Vue holds the two strings in refs, the mirror is fully controlled.

## The two-field card and the account-first card

`passwordField` (default `true`) decides whether the password field exists at all. Account-first flows pass `false`: the field is **omitted**, not hidden, so no credential manager offers to save a password the card never collects. `submit` then fires with an empty password, and the real proof happens in the host's next step.

The card refuses to submit while busy (`loading` or `disabled`), with a blank username, or — only while `passwordField` is on — with an empty password. The username is trimmed before it is emitted; the password travels raw. The submit button carries the same guard as its `disabled` expression, plus the in-flight state through its own `loading` prop.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` The two forms differ in where the strings live. Vue keeps `username` and `password` in local refs, seeds the first from `initialUsername`, and emits `submit(username, password)`. The mirror is **fully controlled**: the host owns both strings and receives every keystroke through `on_username_change` / `on_password_change`, and the intent arrives as a `SignInSubmit { username, password }` on `on_submit`. `initialUsername` therefore has no Rust counterpart — passing the value *is* the seed. A card that has never been typed into therefore renders an empty password box in both forms, which is what the pair above shows.

## Autocomplete, placeholders and the header

`usernameAutocomplete` and `passwordAutocomplete` are resolved nullishly: an explicit token wins, and an unset one goes through hikari's runtime credential policy — standard browser tokens (`username` / `current-password`) in a browser, suppression tokens in the native shell. A host that knows better passes the tokens itself.

`usernamePlaceholder`, `submitLabel` and the password placeholder fall back to the `hikari::signIn.*` locales, so a card with no copy still reads in the current language. `usernameType` switches the field to `"email"` for identifier logins. `title`, `subtitle` and `logoSrc` build the shell header; `logo` is the slot that wins over `logoSrc`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` is the host's in-flight flag: it disables **both** fields (not just the button) and drives the submit button's busy look. The second card above is that state. `[D]` The Vue password field is `HkInput variant="password"` — hikari's dot-matrix surface with the hold-to-reveal eye — while the mirror renders the plain `Input` with a native `type="password"`, because that surface has no Rust mirror; the `name` / `autocomplete` / `placeholder` contract is identical.

## A bare body inside a host frame

`bare` renders only the credential fragment — the `<form>` plus the footer block, with the same wrapper classes — and no card shell, no header and no `top` slot. That is the shape [LoginFlow](./login-flow.md) mounts inside its stable frame: switching a channel must crossfade the body, never dissolve the shell around it. `bare` is read once at setup, like a static shape: toggle it by remounting, not by flipping a ref.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` The mirror has no `bare` switch, because it always composes the full card: a Rust host that owns a frame of its own mounts the header itself and lets `SignInCard` draw the card inside it, or draws the form directly. The pair above shows the honest comparison — the Vue body sits inside the host's header, the Rust card brings its own — rather than pretending the two DOM shapes match.

The `top` slot renders between the card header and the form, **outside** the `<form>`, so a tab or SSO press inside it can never submit; `usernameIcon` overrides the user glyph in the username field, and `footer` renders below the submit button. Both are forwarded to the shell only when the host passes them, so an empty padded band never appears.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```

Both slots are `Option<Element>` on the Rust side, hence the `Some(rsx! { … })` wrapper; the mirror forwards each one only when the host passed it, so no empty padded band is ever rendered.

**Source quirk.** The Vue prop documents `title` as required (“Card title (shell mode). Unused in `bare` mode”) but declares it as `default: ""`, and the standalone card always passes it to `HkAuthCard` — so an untitled card renders an empty `<h1 class="s-auth-title"></h1>` rather than failing. That is a defect, not supported behaviour: always pass a `title` in shell mode.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `submit` | `string, string` |

### Rust

**Props** — `SignInCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

## Accessibility

- The credential fields live inside a real `<form class="s-auth-credentials">` whose submit handler cancels the default and calls the card's own guard — pressing Enter in either field and pressing the button run the same check, so the two paths cannot disagree.
- Both fields carry `name` attributes (`signin-username` / `signin-password`) and explicit `autocomplete` tokens, which is what lets a password manager fill them correctly; in account-first mode the password input does not exist at all, so a manager is never offered a field the card will not send.
- The submit button is a native `<button>` whose accessible name is its visible label; there is no separate `aria-label` that could drift from the text. `disabled` is the native attribute, so the busy state removes it from the Tab order — the in-flight state also comes through the button's own loading presentation.
- The header is an `h1` (the card's title) followed by an optional paragraph; the fields have placeholders but the shell header carries no `aria-labelledby` link to them, so a host that renders several auth cards on one page should give each a distinguishable `title`.
- In `bare` mode the fragment renders with no header at all; the accessible name of the form then depends entirely on the host's own markup, which is why [LoginFlow](./login-flow.md) renders the header above the bare body.

## Related components

- [LoginFlow](./login-flow.md) — the panel this card is the credentials body of; it mounts this card in `bare` mode and owns the channel switch and the step-up swap around it.
