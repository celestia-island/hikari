---
title: AuthCard
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard

`HkAuthCard` is the shell every Celestia sign-in surface is drawn in: a centred header (an optional logo, the title, an optional subtitle) over a column form body, and an optional footer strip for the rows that sit under a form — remember-me, a protocol consent, a "create an account" link. It owns the card frame and the smooth height transition, never a field.

`AuthCard` is the Rust mirror of that shell, in `hikari_components::auth` (reachable from the crate root, unlike the `theme::` mirrors).

- Reach for it when the surface *is* a form: login, register, first-run setup. A screen with no form — a relay splash, a callback exchange, a terminal success page — is [AuthHandoff](./auth-handoff.md), which paints the same `.s-auth-card` grammar inside [AuthScreen](./auth-screen.md).
- The card is a frame, not a form system: the fields, the validation banners and the submit button are the host's markup, and the card's slot layout is the whole contract (header / body / footer, described below).
- The card ships **no stylesheet of its own**. Its geometry is the `s-*` auth vocabulary in `packages/vue/src/styles/admin-tokens.scss`; a host that renders the Rust form must load the `vue-admin-tokens` chrome layer for the card to paint at all.

## Import

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

The Rust form is a plain function, `AuthCard(AuthCardProps { … })`; inside `rsx!` the element form is `AuthCard { … }`. The four slots map one-to-one: Vue's `logo` slot is `logo`, the default slot is `children` (which has a default, so it is a bare `Element` — write `children: rsx! { … }`, not `Some(…)`), and `footer` is `footer`, an `Option<Element>`, so that one takes `Some(rsx! { … })`.

## The frame, and what each slot gets

The root is a wrapper, `div.s-auth-card-height`, around `div.s-auth-card` — the wrapper exists for the height contract described in the next section, and nothing else. Inside the card the rows are fixed: `div.s-auth-header` (logo, `h1.s-auth-title`, and `p.s-auth-subtitle` only when the subtitle is non-empty), `div.s-auth-form` for the body, and `div.s-auth-footer` when a footer slot was given.

`footer` is a flex **column** sized to its widest row and centred in the card: every slot child is its own row and the rows share one left edge. A row that must read as one line has to be a single child element — two top-level children never share a line. The retired `methods` block between form and footer is gone (the method choice lives in the flow's segment group, never in rows stacked under a form).

The width cap is one custom property, `--hk-auth-card-max-width` (fallback `28rem`): set it on any ancestor to cap every auth surface at once.

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## The smooth height contract

The card's content is consumer-driven — channel tabs swap bodies, validation banners appear, a locale switch reflows labels — and its height would otherwise snap between two layouts. The wrapper owns an explicit `height` and animates toward the card's natural height:

- **mount**: the wrapper seeds its height from `offsetHeight` while the animating state is impossible, so the first paint never animates;
- a `ResizeObserver` on the card (not the wrapper) fires on a content-driven change; changes under 1px are ignored so rounding noise cannot start a cycle;
- a real change adds `s-auth-card--measuring` — the only place `overflow: hidden` is applied — then rewrites the height, and the CSS transition animates the wrapper;
- the clip is released by the wrapper's own `transitionend` (`propertyName === "height"`) and, if that never arrives, by a 450 ms backstop timer. Between animations the card carries no clip, so its shadow, focus rings and popovers are never cut off at rest;
- `prefers-reduced-motion: reduce` disables the transition, so the observer writes the height directly **without** opening a measuring window (a clip held for the backstop would cut the shadow with nothing animating to mask it).

`smoothHeight: false` opts out entirely: the wrapper still renders (the DOM shape stays stable) but no height style, no observer and no listeners are installed. The prop is read **once at mount** — runtime toggles are ignored, so remount with a changed `:key` to apply a new value. Without `ResizeObserver` the component degrades the same way.

`[D]` The Rust `AuthCard` accepts `smooth_height` and it is **inert**: the mirror has no per-element ref-plus-observer pairing, so no height is seeded and height changes snap. The `.s-auth-card-height` wrapper still renders, so host selectors that name `.s-auth-card` as a direct child keep working, and the sheet's transition and reduced-motion opt-out stay harmless without it.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## Width caps: one property, three presets

Vue publishes the cap **only** as the custom property. The Rust form adds `max_width`, which takes `sm` (22rem), `md` (the canonical `28rem`) or `lg` (36rem), or any CSS `max-width` value passed through verbatim; the mirror resolves the preset and publishes the very same `--hk-auth-card-max-width` inline on the wrapper, so the wrapper and the card stay on one number by construction. A blank or whitespace-only `max_width` counts as unset: no `style` attribute is emitted at all and the sheet's `28rem` fallback governs — the same shape as Vue setting the property to nothing.

`class` is an explicit Rust prop appended to the wrapper (Vue falls `attrs.class` through to the same place); the retired raw `style` passthrough is replaced by `max_width`.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**Props** — `AuthCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Accessibility

- The header is the card's heading: `title` becomes an `h1`, so a page with one auth card has exactly one top-level heading. A surface that already owns an `h1` (a shell with its own page title) gets a second one — the card has no heading-level knob.
- `subtitle` is a `<p>`, not a heading, and is skipped entirely when empty, so an empty string never leaves an empty paragraph in the accessible tree.
- The card adds no landmark and no ARIA role of its own: the naming and the grouping come from what the host puts inside. Wrap the body in a real `<form>` to get form semantics; the footer is a plain `div` whose rows are whatever the host wrote.
- The logo slot renders **before** the `h1` in the same header, so a text logo is read before the title. An `<img>` logo needs its own `alt`; a decorative mark should take `alt=""` so it is skipped.
- `--hk-auth-card-max-width` only changes the painted width; it adds no reflow contract, and the card never scrolls internally — a long footer makes the card taller, not scrollable.
- The smooth-height wrapper is a plain `div` with a transition. Its measuring clip lasts at most a transition (or 450 ms), and never applies at rest, so it cannot hide a focused element from the accessibility tree or from the pointer for longer than the animation.

## Related components

- [AuthScreen](./auth-screen.md) — the full-page shell that centres this card between a header strip and a compliance footer.
- [AuthHandoff](./auth-handoff.md) — the form-less sign-in screens (redirect, completing, success, failed, expired).
- [AuthSubmitButton](./auth-submit-button.md) — the submit control that belongs in the card's body.
