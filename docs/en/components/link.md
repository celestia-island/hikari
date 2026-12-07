---
title: Link
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link

`Link` is the Rust-only anchor atom: an `<a>` with the `hk-link` class, the host's `href`, an optional `target` and the children as its text — the shipped state grammar adds a hover underline and offset, a focus ring, a pressed state and a visited ink. It is the one place the crate names a link, so a Rust host that wants the house anchor reaches for it instead of writing an `<a>` by hand.

This page documents a **legacy migration surface**. `Link` is one of the components that settled in the Rust crate before the component pages existed, and the design system has no Vue twin for it — `packages/vue/src` ships no `HkLink`, so nothing in the Vue barrel exports one and the shared stylesheet mirror that the other pages describe has no counterpart here. The component is documented so that a Rust host can keep using it and so that the eventual replacement has an explicit contract to migrate from; treat its shape as frozen, not as the house pattern for new links.

- The closest replacement is a native `<a>` element: `a { href: "https://example.com", class: "hk-link", "Read the handbook" }` gets this component's look with the standard element semantics, and an `Icon` beside the text stands in for a leading mark.
- Only `href` and `target` are set from props; everything else a link commonly needs — `rel`, `hreflang`, `download`, `aria-*` — the component does not expose, so those links are the host's own `<a>`.
- The sheet's size (`hk-link-xs`…`hk-link-lg`), colour (`hk-link-secondary`, `-danger`), `-underlined`, `-ghost` and `-external` classes have no prop behind them: they are reachable only by passing the class string through `class`.

## Import

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` is a plain function, `Link(LinkProps { … })`; inside `rsx!` the element form is `Link { … }` and every prop may be omitted — an omitted `href` renders `href="#"`, the current page. The props DSL reads only the bracketed form `#[default(expr)]`; the equals spelling `#[default = "#"]` parses as a name/value pair and is dropped in silence, which is how this link spent years advertising `""` while its source said `"#"` — the source declares the default now in the form the macro reads. Pass the `String` you mean, and pass children — those are the text, and the sheet draws no placeholder.

<!-- MUT:P1 — make the props DSL honor `#[default = expr]` and this sentence plus the default it declares become false together — the rendered `href` flips to `""` and `props_default_form_tests.rs::the_link_renders_its_documented_default_href` goes red. MUT:P2 — fix the macro upstream so the equals form is a hard error and MUT:P1's premise expires; rewrite this sentence, do not delete the anchor. -->

## Href and target

`href` is written onto the anchor verbatim; the component neither normalizes nor validates it, so an empty string is a link to the current page. `target` is omitted when it is empty — an empty `target` is the same as no `target`, not `target="_blank"`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## Class hooks

`class` is appended after `hk-link`, and `style` is written onto the anchor. The sheet ships the modifier classes the component never sets itself, so a host that wants an underlined link, a quiet one or a destructive one passes the class name rather than a prop.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## Inline position

The anchor is `display: inline-flex`, so it behaves like an inline box inside prose — and like an inline-flex box, it keeps a baseline and an alignment of its own, which a lead-in sentence can push a stray line above. Keep a `Link` on its own line or inside a short flex row when the surrounding layout is tight.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `Link`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- The name comes from the children and there is no `aria-label`; a link whose text is "Open" repeated down a row reads as several identical links, so make the text say where it goes.
- `target="_blank"` is applied without a `rel`: the new tab gets no `noopener`. The component exposes no `rel`, so an external link that needs it is the host's own `<a>`.
- The sheet draws a `focus-visible` outline (`2px`, offset `2px`), so the anchor is reachable and visible from the keyboard; the pressed state also scales the anchor, which the sheet's reduced-motion block turns off.
- The visited state has its own ink (`--hi-secondary`) — useful in prose, misleading for a button-shaped link. Nothing announces the visited state to a screen reader; the colour is the only cue.
- `hk-link-underlined` exists because the default link is not underlined until hover: a link that is load-bearing in a block of text should pass it rather than rely on colour alone.

## Related components

- [Typography](./typography.md) — the text atom, for the prose a link sits in.
- [Arrow](./arrow.md) — the direction indicator, when a link needs a mark after its text.
- [HkQuote](./quote.md) — the quoted-prose block, when the link is the way out of a stated message.
