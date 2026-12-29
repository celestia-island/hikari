---
title: LoginFlow
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow

- the credentials body is [HkSignInCard](./sign-in-card.md), mounted in `bare` mode so the frame, the header and the tabs never dissolve when only the body changes;
- the step-up body is [HkMfaVerifyCard](./mfa-verify-card.md), also in `bare` mode, carrying the announced factor ladder;
- both the single-provider and the multi-provider `sso` channels render [HkAuthChannelList](./auth-channel-list.md) — one full-width row per destination, never rows stacked under a form.

- Reach for it when a deployment signs users in through more than one entrance (a cloud account, an organization funnel, an OAuth provider) and wants the family-wide card instead of a per-app login screen.
- The component owns **everything visual and nothing about the backend**: no endpoint, no URL building, no factor policy. The host keeps its own auth client and drives the panel through props and events.
- If the card stands alone — a settings dialog re-asking for a password, an invite acceptance form — mount [HkSignInCard](./sign-in-card.md) by itself; the flow's extra machinery only pays for itself when there are channels or a second factor to sequence.

## Import

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` is Vue-only: `packages/components/src` ships no `LoginFlow` mirror, so the Rust side has no counterpart in this wave (see the note at the end of the page). `HkLoginChannel` is a discriminated union on `mode`: `"credentials"` takes the card-shaped fields, `"sso"` takes the row-shaped ones plus an optional `providers` list.

## Channels and the segment group

A channel list with one entry renders a plain card with no segment group — a lone segment reads as a broken switch. Two or more entries render the pill group above the body, and the group is the **only** switcher: every non-primary entrance is its own channel, never a row under the form. Selection is controlled by `modelValue`; a press emits `update:modelValue` with the pressed key and the flow never changes it itself. A key that matches no channel falls back to the first one rather than rendering nothing.

The segment label always comes from the panel's own vocabulary, never from a server-provided display name: an explicit `label`, else the `hikari::loginFlow.channelCloud` / `channelOrg` locale for the conventional `cloud` / `org` keys, else the raw key.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

A `credentials` channel maps onto [HkSignInCard](./sign-in-card.md) field by field: `usernameType`, `usernamePlaceholder`, `usernameAutocomplete`, `submitLabel`, `passwordField` and `disabled` are forwarded, and `account-submit` carries `(channel, username, password)`. `passwordField` defaults to **false** — account-first is the family posture, so the opening card collects the account name and the password is proven on the step-up as one factor among the announced ones.

An `sso` channel renders one row through [HkAuthChannelList](./auth-channel-list.md) and emits `sso-click(channel)`; with `providers`, it renders one row per provider instead and emits `provider-select(channel, provider)`. A row with an `href` is a real link: the event fires first and the navigation is not prevented.

## Steps and the step-up body

`step` is the host's ladder state: `"account"` shows the channel body, `"verify"` swaps the card's own contents over to [HkMfaVerifyCard](./mfa-verify-card.md). The swap is keyed on the step, so the whole panel — header copy and body — crossfades inside a frame that never remounts, and the header copy switches to the step-up vocabulary (`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`). `verifyTitle` / `verifySubtitle` re-brand that header when the account-step `title` / `subtitle` would read as a stuck sign-in page.

A `credentials` channel always has a second step. An `sso` channel has none by construction — `step="verify"` renders the account body as a fail-safe **unless** the host passes a factor table, which is how an SSO-only deployment handles a `mfa_pending` hand-off. Before the ladder answers, pass an empty `verifyFactors`; once it does, the same card renders the real step-up on any channel.

`verifyFactors` is the announced ladder, `verifyProven` pins an already-proven factor for a two-proof account, `verifyLoading` / `verifyResending` are the in-flight flags, and `passkeyRetryHint` / `verifyShowFactorPicker` are forwarded verbatim. The events come back up one level: `verify(kind, proof)`, `verify-resend`, `verify-back`. `logoSrc` feeds the header's logo box.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

The two examples above are the flow's two generations. The second one is what the user sees after their account name was accepted: the same frame, the same card, a different header ("Verify account") and the factor picker where the credential form used to be.

## An in-flight submit

`loading` is the credentials submit's in-flight state and it travels down into [HkSignInCard](./sign-in-card.md), which disables both fields and drives the submit button's busy look — the flow itself renders no extra spinner. `initialUsername` is the seed for the credentials body and it survives the account → verify → back round trip: the body remounts when the user walks back, so the typed name travels through a prop rather than dying with the body. A per-channel `initialUsername` overrides the flow-level seed, which lets an org funnel start empty while the cloud channel keeps the remembered name.

For focus and layout reasons the flow also blurs the leaving generation before either swap: a channel swap blurs only the swapped body (the activated tab keeps focus), and a step swap blurs the whole panel, because the entering step-up body claims the caret itself with `autofocus`.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## A complete sign-in

The interaction example is the whole contract in one place: the host keeps the channel, the step and the in-flight flag; the panel reports the intents. `account-submit` is where the host calls its own auth endpoint; `verify` is where it proves the factor and decides whether to move on. Nothing in the flow knows what a backend is.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo` is a slot (the header's mark), `top` and `below` render outside the card's own frame — a notice above it, a legal line below it — and `usernameIcon` / `footer` are forwarded to the credentials body only when the host passes them, because an unconditional forward would shadow the body's own fallbacks.

An outer surface that already owns the frame — a host dialog mounting the flow as its body — passes `framed={false}`: the card keeps its width cap, its centering and its inner spacing, and drops only its own background, border, radius, shadow and entrance keyframes.

**Vue-only.** `HkLoginFlow` has no Rust twin: `packages/components/src` carries no `login_flow.rs` and no `pub fn LoginFlow`, so a Rust host composes the same screen out of [SignInCard](./sign-in-card.md) and [MfaVerifyCard](./mfa-verify-card.md) itself — the two mirrors that do exist. Every Rust example pair on this page is therefore absent by fact, not by omission, and the behaviour above describes the Vue implementation only.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## Accessibility

- The segment group is HkTabs' pill strip: a `tablist` with arrow-key navigation, and the activated tab keeps focus across a channel swap because the swap blurs only the body.
- The card is one `<div>` frame with no `role` of its own. A screen reader meets the header (`h1.s-auth-title`) and then the form or the ladder — there is no landmark grouping the panel, so a host that needs one wraps the flow in its own labelled region.
- The step swap blurs whatever inside the panel held focus, then the entering step-up body claims the caret. A passkey-only account has no text field, so the flow focuses the passkey action instead of leaving focus on `<body>`.
- Header copy is derived, never inherited across steps: a sign-in title frozen over a step-up body is what the verify-step vocabulary exists to prevent. Hosts that brand the panel should pass `verifyTitle` / `verifySubtitle` too, so both generations read as one product.
- The channel rows are real `<a>` elements when the channel carries an `href`, so middle-click, ctrl-click and crawlers work; a disabled row loses its `href` and keeps `aria-disabled="true"`, because an anchor cannot be natively disabled.

## Related components

- [SignInCard](./sign-in-card.md) — the credentials body behind every `credentials` channel, and the card this panel mounts in `bare` mode.
