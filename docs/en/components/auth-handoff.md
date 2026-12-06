---
title: AuthHandoff
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff

`HkAuthHandoff` is the sign-in screen that is **not** a form: the relay splash before the browser leaves for a central login, the "completing" state while a callback is exchanged, and the four terminal states — success, failed, expired, forbidden. It is the auth card's grammar (logo, title, description) mounted on [AuthScreen](./auth-screen.md), driven entirely by one `status` prop.

- Reach for it whenever a sign-in step has no fields: a single-sign-on redirect, an OAuth callback handler, a page a user lands on after the token exchange has already finished.
- It is a **controlled** component: it builds no URLs and reads no token. The host passes `href` (or navigates itself on the `redirect` event) and decides what `retry` and `back` mean.
- A surface with fields is [AuthCard](./auth-card.md); this component only ever paints status.

This component is **Vue only** — the Rust crate has no `AuthHandoff` mirror.

## Import

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` is the one required prop; everything else has a default, and the defaults are what make the component self-sufficient: `title` falls back to the status copy from the `hikari::authHandoff.*` bundle, `delayMs` is `0`, and `actions` falls back to `["back"]` for `failed` / `expired` / `forbidden` and to no buttons for the other three states.

## The six statuses

`status` is `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`, and it decides three independent things:

- **the copy** — the default title comes from the bundle ("Redirecting to sign-in…", "Completing sign-in…", "Signed in", "Sign-in could not be completed", "Your session expired. Sign in to continue.", "You do not have access to this page"). Passing `title` overrides it entirely; passing `description` adds a line under it.
- **the live region** — `redirecting` and `completing` are transient: the root is `role="status"` with `aria-live="polite"` and carries the `is-transient` class, and a centred spinner paints in the body. `success`, `failed`, `expired` and `forbidden` are terminal: no spinner, and the three refusal states switch the root to `role="alert"`.
- **the body** — a spinner for the transient states; a success badge (labelled with the same bundle copy) for `success`, and only when a `title` was also passed; the action row otherwise.

The root also carries `hk-auth-handoff--<status>`, so host stylesheets can target a single state. A refused description (failed, expired, forbidden) does not render as a subtitle: it renders as an error [Alert](./alert.md) with the live region turned off, because the root already owns the announcement.

### `forbidden` — signed in, not allowed here

`forbidden` is the state for a caller who IS signed in and still may not open this surface: an admin-only page, another tenant, a feature the plan does not cover. It is deliberately the same shell and the same card grammar as `failed` (one component, no second access-denied surface), and it follows the family's error grammar: title, a readable line, a recovery action. Its default action set is `["back"]` — a retry cannot grant a permission, so a retry is the host's explicit choice (`actions={["retry", "back"]}`) for refusals that a second attempt can actually clear.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

A refusal that came back as a provider code reads better with the shared table: `description={oauthErrorLine(code, t)}` (see [login modes](./layer3/login-modes.md#sign-in-error-codes)).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

Because the shell claims `min-height: 100dvh`, each card in that column is a page-sized block; a host mounts exactly one of these at a time, and stacks them only in a document like this one.

## The redirect contract

`redirecting` is the only state that acts on its own. On mount — and again whenever `status`, `href` or `delayMs` change — the component arms a timer for `delayMs` milliseconds and then:

1. emits `redirect` with the target (`href`, or the empty string when it was not given);
2. reads what the handler returned. `emit()` cannot hand a return value back, so the raw listener is called directly from the component's vnode and **`false` is a veto** — the handler must `return false` to cancel;
3. if nothing vetoed and `href` was set, assigns `window.location`.

With no `href`, the component navigates nothing and the host does the move in its `redirect` handler. The timer is cleared on unmount, so a splash that is navigated away from does not fire later.

`[D]` `redirect`'s veto only works from a directly-returned `false`: a handler written as an arrow with a block body that returns nothing does not veto, and one registered by a wrapper that swallows the return value loses the veto too.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

The example uses a long `delayMs` so the preview does not navigate away mid-read; the veto is what keeps it on screen after the timer fires.

## Actions, slots and the retry/back verbs

`actions` is the list of built-in buttons, in render order, taken from `"retry" | "back"`. Each becomes an [Button](./button.md) labelled from the bundle ("Try again" / "Back to sign in"); the first one reads as `primary` only in the failed/expired/forbidden default shape, everything else is `secondary`.

The `actions` slot wins outright: when the host provides it, the built-in list is not rendered at all. `header` and `footer` are forwarded to the shell, which is how a brand strip or a set of links joins the hand-off page.

`retry` and `back` are plain events. What they mean is entirely the host's call — a retry usually re-runs the exchange, a back usually routes to the sign-in page.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## Accessibility

- The live region is on the root of the card, and its politeness follows the status: `polite` while transient, nothing extra on success, and `role="alert"` (implicitly assertive) for failed, expired and forbidden. The failed description deliberately does **not** open a second live region — the error alert inside it has `ownsLiveRegion={false}` — so a state flip is announced once.
- `screen={false}` keeps that very region: the card is still what changes with `status`, so a host screen adds none around it (and the component adds none of its own beyond the card's).
- `role="status"` and `role="alert"` both come from the same element across statuses, so a status change is a change of the element's role and text at once. Hosts that swap `status` on a mounted instance get one announcement per change; a host that remounts per status gets a fresh region each time.
- The logo is decorative by construction: it is an `<img>` with `alt=""` and `aria-hidden="true"`, so it never competes with the title for the accessible name of the card.
- The success badge is plain text inside the card, not a live region, so it is announced only as part of the card body when focus or reading order reaches it.
- The action buttons are ordinary buttons in reading order after the body. There is no focus management: nothing is focused on mount, and nothing is restored on unmount, so a host that navigates imperatively should consider where focus lands on the page it goes to.
- The spinner the transient states paint is a `<div>` with no role and no text: it is decoration, and the announcement comes from the card's own live region. There is no "busy" state on the card while a redirect is pending.
- The redirect timer is invisible to assistive technology — nothing announces "navigating in N seconds". A host that wants that should render its own countdown as a `description` and keep `delayMs` in step with it.

## Related components

- [AuthScreen](./auth-screen.md) — the shell this screen is built on, and the screen a `screen={false}` host supplies itself.
- [AuthCard](./auth-card.md) — the same card grammar for a surface that has fields.
- [Alert](./alert.md) — the error line a failed, expired or forbidden hand-off renders for its description.
- [login modes](./layer3/login-modes.md#sign-in-error-codes) — the RFC 6749 / OIDC error-code table and `oauthErrorText`.
- [Button](./button.md) — the button the built-in `retry` / `back` actions become.
