---
title: CookieConsent
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent

`HkCookieConsent` is the minimal GDPR cookie notice: a small line of text with an accept verb, shown once until the visitor accepts, after which only a tiny cookie glyph remains as the acknowledgment marker. It is the whole banner — there is no preferences dialog, no category list and no policy editor.

`CookieConsent` is the Rust mirror of that notice, but **controlled**: where Vue reads `localStorage` and guesses a timezone, the Rust form takes `visible` / `accepted` as props and reports every choice through a callback.

- Reach for it when the deployment needs a consent line and nothing more. An actual consent-management surface — categories, toggles, a persisted policy document — is the host's own dialog; the Rust form even reserves a `customize` verb for it.
- The notice is not a toast, a dialog or a banner region in the page layout: it is an inline `span`, and the host decides where it sits.
- The notice's visibility is genuinely time-dependent on the Vue side — it is decided on mount, from storage and the timezone — so read "The Europe gate" below before wiring it into a page footer.

## Import

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent` takes **no props at all** and renders from its own state. The Rust form takes the same state as props — `visible`, `accepted`, `text` and the three label overrides — plus three callbacks: `on_accept`, `on_reject` and `on_customize`.

## The Europe gate, and the storage key

Vue decides everything on mount:

1. it reads `localStorage["hikari-cookies-accepted"]` and treats the exact string `"1"` as already accepted;
2. if not accepted, it reads `Intl.DateTimeFormat().resolvedOptions().timeZone` and shows the notice only when the zone name starts with `"Europe/"`;
3. on accept it writes `"1"` back to the same key, flips the local accepted flag and hides the notice.

Outside `Europe/*` nothing renders at all, and nothing is written. The key is hikari's own namespace (`hikari-cookies-accepted`); the upstream plana-legacy original used `plana-cookies-accepted`, so a host migrating from the legacy layer starts un-accepted once.

`[D]` The Rust form does none of this: `visible` and `accepted` arrive as props, and the host owns storage, the Europe test and the policy decision. That is what makes the notice renderable without a browser. The render gate has one ordering rule worth internalising — **accepted wins over visible**: a host that leaves `visible: true` after acceptance still collapses to the marker.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

The TSX card is honest about the gate: on a machine whose timezone is not a `Europe/*` zone, and with the storage key unset, the mounted component paints nothing. The Rust card always paints — the notice and then the acknowledgment glyph — because both states were passed in.

## The three render modes

The component has exactly three outputs, chosen from the two flags:

| Mode | Flags | Output |
| --- | --- | --- |
| Hidden | `visible: false`, `accepted: false` | nothing at all |
| Notice | `visible: true`, `accepted: false` | `span.s-cookie-consent` with the text and the verbs |
| Accepted | `accepted: true` | the cookie glyph alone, at 12px, muted |

Notice mode in Vue is one text child plus one button: the bundle copy "This site uses cookies" and an accept button labelled "OK". Both are inside a single `<span>`, so the notice can sit in a footer line or a status bar without breaking the flow — it is not a positioned banner.

The accepted marker is `svg.s-cookie-consent-icon`, painted at `opacity: 0.5` in the success colour with `cursor: default`. It marks acknowledgment and does nothing when clicked.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## Accept, reject and customize

Vue ships **one verb**: accept. The Rust form ships three, because a consent banner without a refusal path is arguably not a consent banner:

- `accept` always renders;
- `reject` always renders;
- `customize` renders **only** when `on_customize` is wired — an unwired button would be dead.

All three wear the same class, `.s-cookie-consent-ok` (the sheet defines exactly one text-action voice: transparent background, primary ink, semibold), and are told apart by their `data-action` token (`accept` / `reject` / `customize`). No new class is invented for the extra verbs — an unstyled reject button would be an invisible control. Render order is reject, accept, then customize.

Every label and the notice text default to the crate's bundle and can be overridden per prop. A Rust host that wants a *preferences* flow wires `on_customize`, opens its own dialog, and — since the mirror keeps no state — writes the outcome into `accepted` / `visible` itself.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

The first two notices differ only by the customize verb; the third is the same card in Accepted mode, which is exactly what the crash-then-return path looks like (accepted beating a stale `visible: true`).

<!-- api:start -->
## API

### Vue

### Rust

**Props** — `CookieConsent`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## Accessibility

- Notice mode is text followed by real `<button type="button">` elements: the verbs are keyboard-reachable in reading order and carry their visible label as their accessible name. The Rust buttons set `type="button"` explicitly, so a notice mounted inside a `<form>` never becomes an accidental submitter.
- There is **no live region and no banner role**. The notice appears when the host mounts it, and a screen reader only reaches it by navigating to it. A host that must announce it should mount it inside its own polite live region.
- The accepted marker is an SVG glyph with `aria-hidden="true"`, so a screen-reader user loses the notice entirely once accepted — there is no "cookies accepted" text anywhere.
- The notice colour is `rgb(var(--color-muted))` at `--text-2xs` (0.625rem): the smallest step in the type scale, in muted ink. It is a legal footnote, not something the visitor is expected to read at a glance.
- The accept button's focus ring is explicit (`outline: 2px solid`, 2px offset); the reject and customize verbs share the class and therefore the ring.
- Nothing traps focus and nothing modal is created, so the notice never blocks the page — a visitor can ignore it and keep working.

## Related components

- [AuthScreen](./auth-screen.md) — the auth page shell, whose footer carries the deployment's compliance lines the same way.
- [Alert](./alert.md) — the inline message component, when a notice needs an icon and a tone.
