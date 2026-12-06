---
title: Splash
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash

`HkSplash` is the full-viewport branding splash: a logo, a title, an optional subtitle and description, a status badge, an action row and a footer band. It is the surface a product shows when the app itself is the message — a maintenance notice, a "coming soon" page, an offline screen, a release announcement.

- The component is a **static composition**: the stylesheet carries no `@keyframes` and no `transition` at all, so nothing animates and nothing is hidden behind a JS timeline. What you render is what a snapshot shows.
- The status badge is the one piece of state: `status` is one of `online` / `offline` / `loading` / `coming-soon` (`coming-soon` by default) and maps to a fixed badge variant.
- An error page with a retry path is `HkErrorLanding`; a decorative theme widget is [ThemeDecor](./theme-decor.md).

## Import

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

The Rust `Splash` lives in **`theme::`**, so the bare name is not in the crate glob. The tree was compiled four ways to pin this down:

| Spelling | Result |
| --- | --- |
| `rsx! { Splash { … } }` with only the crate/prelude globs | **fails** — `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **fails** — `error: unexpected token` |
| `use hikari_components::theme::Splash;` then `rsx! { Splash { … } }` | **compiles** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` then the bare tag | **compiles** |

`SplashProps` **is** in the prelude (the theme props structs are re-exported there), so only the function and the status enum need a named import.

## Logo, title, subtitle and the description slot

`logo` is an image URL; `title` is the heading and also the logo's `alt`. The heading is the one element that **always** renders — with `title` unset it falls back to the `title` slot, and with neither it is an empty `h1`, which is why a splash without a title still has correct heading structure (and an empty heading to fill).

`subtitle` is one line under the heading. Anything longer belongs in the `description` slot, which renders under the subtitle as free content. `logo`, `subtitle` and `title` are truthiness-checked on **both** sides: an empty string renders nothing, so a data-driven splash can pass `""` for "no logo" without branching in the host.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## The status badge and the two label channels

`status` picks the badge variant through a fixed table: `online` → success, `offline` → error, `loading` → warning, `coming-soon` → primary. Anything unrecognized also lands on primary, because the table is consulted with a `|| "primary"` guard — a typo in a Vue `status` string shows a primary badge rather than throwing. The Rust `SplashStatus` enum only has the four real tokens, so that guard is exercised through `splash_badge_variant(raw)` rather than through the prop.

The **visible text** is `statusLabel` when set, and the raw token otherwise (`online`, `offline`, `loading`, `coming-soon`). That is the one place the API is user-facing on both sides: a product that shows "coming-soon" with a hyphen instead of "Coming soon" is showing the token, not a mistake.

`statusLabel` is on both sides; `status` is the enum on the Rust side (`SplashStatus::Offline`) and the string union on the Vue side.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

Each of these four splashes claims the whole viewport, because the root is a full-height page composition rather than a box. Stacking two of them in one example is therefore a documentation-only shape — on a real page there is exactly one splash.

## The footer band and the heading fallbacks

`footer` is a slot that renders a `<footer>` band at the bottom of the composition, outside the centered `<main>`. It is the place for the build number, a legal line or a link row — content that belongs to the page furniture rather than to the message. `actions` is a row inside `<main>`, under the status badge, and takes any node: a button, a link, a small form.

`title` (the prop) beats the `title` slot. The slot exists so a host can render a styled wordmark without giving up the prop's `alt` behaviour on the logo; when the prop is set the slot is ignored entirely, on both sides.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**Props** — `Splash`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## Accessibility

- The heading is a real `h1` and it is the one element that always exists, so the page always has a top-level heading — an empty one when neither `title` nor the slot is filled. Never leave it empty on a real page.
- The logo's `alt` is the title, falling back to the localized "Logo" (`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`) when there is no title. A logo image that repeats the adjacent `h1` text is announced twice; pass a title and let the alt repeat it, or accept the duplication — the component does not mark the image decorative.
- The status badge is visual: the badge variant carries the color, and the text is `statusLabel` or the raw token. There is no `role="status"` and no live region, so a status change is not announced — a splash that flips from "loading" to "online" needs the host to move focus or announce it.
- The footer renders as a `<footer>` element, which is `contentinfo` only when the splash is the page's top level. Nested inside another article or section it becomes a scoped footer.
- Nothing in the composition takes focus on mount, and the actions row is ordinary content: put a real control in it rather than relying on the splash to be keyboard-navigable by itself.

## Related components

- [ThemeDecor](./theme-decor.md) — for themes that want to place a decorative widget on a page, rather than replace the page with a message.
