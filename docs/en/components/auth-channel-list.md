---
title: AuthChannelList
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList

- Reach for it wherever a destination is named rather than guessed: the row states the channel's name, where the small square icon tiles it replaced hid that name behind a hover tooltip.
- The control contract is the same as the rest of the auth kit — the list never talks to a backend. The host injects `methods` and handles `select(key)`, or gives a row an `href` and lets the row navigate itself.
- Its parent's other bodies are [SignInCard](./sign-in-card.md) for credentials and [MfaVerifyCard](./mfa-verify-card.md) for the step-up.

## Import

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` is Vue-only: `packages/components/src` ships no `AuthChannelList` mirror and no `pub fn AuthChannelList`, so the Rust side of this page has no counterpart in this wave. An entry is `{ key, label, icon?, disabled?, href? }`.

## Rows, names and marks

Each entry becomes one row. The mark is an optional prebuilt vnode — a brand SVG, an `<img>`, anything the host renders — and it is `aria-hidden`, so a missing icon leaves the slot empty and the label still carries the row. The label is both the visible name and the row's accessible name.

A row without an `href` is a `<button type="button">`: pressing it emits `select(key)` and the host navigates itself. A row with an `href` is a real `<a>` element, so middle-click, ctrl-click and crawlers work; `select(key)` fires first — synchronously, before the browser follows the link — and the default navigation is **not** prevented.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

The list is deliberately plain chrome: a bordered row per channel, token-driven and dark-mode aware, with no square framing and no hover reveal. It replaced the small icon tiles as the form of login-flow destination buttons, because a tile hides the channel's name behind a tooltip and a row states it.

## Disabled destinations

`disabled` on an entry takes the row out of action without taking it out of sight — a deployment may want to show that Feishu exists while it is still being wired up. A disabled button row carries the native `disabled` attribute; a disabled *link* row cannot (an anchor has no native disabled state), so it loses its `href` entirely and keeps `aria-disabled="true"` so the state is still announced. In both cases the press handler is inert.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## One row or many

The list is the same component in both shapes, which is why [LoginFlow](./login-flow.md) does not need a second one. A single-provider `sso` channel passes exactly one entry — the row names the destination and `sso-click` sends the host off to build its OAuth URL. A multi-provider channel maps each provider onto an entry and `provider-select` carries `(channel, provider)`.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**Vue-only.** There is no Rust twin for this component, so every example on this page is TSX-only; a Rust host that needs the same list builds the rows itself and links back to [SignInCard](./sign-in-card.md) and [MfaVerifyCard](./mfa-verify-card.md), which are the two auth mirrors that do exist.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## Accessibility

- Each row's accessible name is its `label`, set as `aria-label` on the control itself, so the visible text and the spoken name cannot drift.
- The provider mark is wrapped in an `aria-hidden` span: a brand glyph contributes nothing to the name, and a row without one reads exactly the same as a row with one.
- A row is a native control — `<button type="button">` or an `<a href>` — so it is in the Tab order, activates on Enter and Space (the button) or Enter (the link), and opens in a new tab through the browser's own link gestures.
- A disabled row is either natively `disabled` (button) or `href`-less with `aria-disabled="true"` (link); in both shapes the press is inert but the row stays readable, so the state is announced rather than meaning the row vanished.
- The list is a plain column of controls, not a `role="list"`: there is no list semantics to announce, which is correct here — the rows are alternatives, not a sequence, and a screen-reader user tabbing through them hears one destination after another.

## Related components

- [LoginFlow](./login-flow.md) — the panel that renders this list for every `sso` channel, single-provider and multi-provider alike.
