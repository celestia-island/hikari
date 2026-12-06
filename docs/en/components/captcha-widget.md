---
title: CaptchaWidget
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget

`HkCaptchaWidget` is the provider-agnostic silent-captcha box: `provider` picks the protocol (Cloudflare Turnstile or Google reCAPTCHA), `siteKey` is the site key, and the component loads the provider's CDN script lazily — once per URL — renders the challenge into its own host element and emits the verification token when the challenge succeeds.

`CaptchaWidget` is the Rust mirror of the same box, but it is a **pure renderer**: no script, no iframe, no provider. The challenge is supplied by the host.

- Reach for it whenever a form must be gated by a captcha, and prefer the modal host [CaptchaModal](./captcha-modal.md) when the check should appear at submit time rather than inline in the form.
- The empty-`siteKey` (or `disabled`) mode is a real deployment shape, not a degenerate case: with no key the widget renders a dashed placeholder that says verification is not configured, and emits nothing. A deployment can therefore ship without a captcha provider and turn one on later.
- The Rust form is the shape to pick when the check must run without a provider CDN — an embedded host, an offline console, or a waku that has no DOM.

## Import

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` is a plain function, `CaptchaWidget(CaptchaWidgetProps { … })`; inside `rsx!` the element form is `CaptchaWidget { … }` and every prop may be omitted. The Rust default `site_key` is `""`, which is Vue's placeholder mode — so an empty `CaptchaWidget {  }` renders the notice, exactly like `<HkCaptchaWidget siteKey="" />`.

## Placeholder mode, and the two provider protocols

In Vue, `siteKey: ""` **or** `disabled: true` puts the widget into no-op placeholder mode: `div.s-captcha-widget.s-captcha-widget-placeholder` holding a shield-alert glyph and the notice "Verification is not configured for this deployment (no site key provided)". Nothing is loaded and nothing is emitted.

In provider mode the component:

1. resolves the script URL — `scriptUrl` when given, otherwise the provider's official CDN URL (`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, `recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`);
2. appends a `<script async defer>` for it, sharing one promise per URL across every instance on the page;
3. renders the widget into `div.s-captcha-widget-host` and routes the provider's token callback to `verify`;
4. on unmount, removes the provider widget it rendered.

An unknown `provider` value — a typo in config — throws before the script is touched, and the message reaches `error` ("no script URL for captcha provider \"…\""). That is deliberate: assigning an `undefined` URL would make the browser fetch `<origin>/undefined` and report a bogus load failure instead.

The Rust form carries `provider` as **data only**: it lands on `data-provider` and never selects anything, because no script is loaded at all.

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

Both cards paint the same dashed notice — the first Vue instance because it has no site key, the second because it is disabled — and the Rust pair because `disabled: true` overrides the key there too.

## The Rust form: a host-supplied challenge

Where Vue mounts the provider's iframe, the Rust mirror paints a challenge the host supplies:

- `challenges` is a list of `CaptchaChallenge { glyphs, seed, width, height }`. The entry selected by `attempt` (index `attempt % len`) is rendered as a **self-contained SVG**: a tinted ground, four seeded noise strokes, twenty-four seeded specks, and one `<text>` per glyph with a seeded position, size and rotation. The same seed always paints the same frame, so the widget needs no DOM to be tested.
- `challenge_content` is a slot that wins over `challenges` when the host wants its own markup in the host box.
- `attempt` **rotates** the challenge instead of calling a provider reset. Bumping it advances the index — the same "force a fresh challenge after a failed submit" intent, expressed as data.
- `state` is the controlled visual state — `idle` / `loading` / `verified` / `error` — published as `data-state` on the root. `loading` additionally paints `p.s-captcha-widget-loading`.

The box is clamped to between 32 and 4096 CSS pixels on each side, so a stray `0` collapses nothing and a huge value does not blow up the layout. Defaults are 200×60.

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

The second instance shows the other rotation and the loading line; its `attempt: 1` selects the second challenge.

## Tokens, resets and what the two sides leave to the host

Vue's tokens are single-use: after a failed submit the host bumps `attempt`, which calls the provider's `reset()` with the widget id it rendered. Changing `attempt` while no widget exists does nothing — there is nothing to reset.

The form still starts out in placeholder mode, because an empty `site_key` is the placeholder test on both sides — a Rust host injects a challenge only together with a non-empty key (any stable string; the mirror never sends it anywhere).

The Rust form has no token at all. `[D]` The `verify` and `error` events have no in-widget source in Rust, because nothing inside the widget can run a challenge; they are the host's own submission path. In practice a Rust host asks the operator for the answer in its own field, checks it against `challenges[attempt % len]`, and publishes the outcome back through `state` (and its own messaging) while bumping `attempt` for a retry. `scriptUrl` is not part of the Rust surface, and `disabled` on the Rust side means only "render the placeholder" — Vue's `disabled` also stops the provider from rendering when a key is present.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

The trailing instance shows the host class landing on the placeholder box itself, after the modifier.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Props** — `CaptchaWidget`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## Accessibility

- The placeholder box is plain text beside a decorative glyph: the notice states why verification is absent, so a screen-reader user is not left wondering whether the form is complete.
- The Rust challenge SVG is `role="img"` with a generic accessible name ("Verification challenge"). The answer is never written into an attribute — the painted glyphs are the challenge — so assistive technology cannot read the solution out of the markup.
- The loading line is static text inside the widget, not a live region: a slow script load announces nothing unless the host renders its own status.
- A provider widget renders inside its own iframe, so its internal keyboard path and its accessible name belong to the provider. The library neither traps focus inside it nor labels it.
- The Rust widget adds no focusable element of its own: the answer input is the host's, and so is the submit control and their focus order.
- `state` drives `data-state` only — the visual tone — and adds no ARIA state. A host that must announce "verified" / "failed" does so in its own live region.

## Related components

- [CaptchaModal](./captcha-modal.md) — the modal host for this widget, opened at submit time.
- [AuthSubmitButton](./auth-submit-button.md) — the submit control that acquires a captcha token as part of the auth challenge lifecycle.
