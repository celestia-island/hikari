---
title: Logo
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo

`HkLogo` is the brand mark: a square, rounded slot that shows either an image (`src`) or a placeholder face — the initial of `alt`, or a tone-filled tile carrying the crate's layers glyph when `alt` is empty. Its size is a named step (`xs` … `xl`), never a pixel number, so a header, a splash screen and a footer can share one mark at three scales without three image assets.

- The fifth glyph in a toolbar or a menu is [HkIcon](./icon.md); the logo is the one mark that stands for the product itself.
- A logo that navigates home is `href`: the root becomes an `<a>` and keeps the same box.
- Rust pages have **two** components named `Logo`. This page is the mirror of the Vue mark, reachable as `theme::logo::Logo` — the sample below spells that out with a named import. The crate-root `Logo` is an older, unrelated image component, documented on [Logo (legacy)](./logo-legacy.md); the two are **not** mirrors of each other.

## Import

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

The Rust mirror is `theme::logo::Logo`, and reaching it from the doc wrapper needs one named import. The reason: the wrapper glob-imports the crate root *and* the prelude, and both carry a `LogoProps` — the crate root's belongs to [Logo (legacy)](./logo-legacy.md) (`basic::image`), the prelude's to the mirror. A bare `Logo { … }` over those globs therefore reports `` error[E0659]: `LogoProps` is ambiguous ``; `theme::Logo { … }` inside rsx fails differently, because the macro only accepts a bare identifier.

The fix is a named import, which settles the ambiguity and satisfies the macro (it composes `<Tag>Props` from the tag's spelling — `Logo` → `LogoProps` — and finds the named one):

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Every Rust example below opens with that line. An application that imports names instead of globs never sees the collision.

For an application that does not glob-import the crate root, the component is:

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

The Rust form is a plain function, `Logo(LogoProps { … })`; `LogoSize` carries the five steps and is not in the prelude.

## Sizes

Five steps map onto the `sizeMap` record: `xs` = 1.25rem, `sm` = 1.625rem, `md` = 2rem (the default), `lg` = 3.5rem and `xl` = 5rem. The step sets the width *and* the height of the inner box; the placeholder keeps the same square, so a template that swaps an image for the initials face never reflows.

Vue's resolve step is `sizeMap[size] ?? sizeMap.md`, so an unknown token (including the empty string) resolves to `md` rather than to a missing length. The Rust mirror carries the same record as `LOGO_SIZE_MAP` and the same `??` guard in `logo_size_from_str`, plus a typed `LogoSize` enum (`Xs`, `Sm`, `Md`, `Lg`, `Xl`) for callers that prefer the compile-time form.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## Image or placeholder

With `src` the mark is an `<img class="hk-logo-img">` sized by `size`, with `alt` written through verbatim. Without it — and an empty `src` counts as absent, exactly like Vue's truthiness check — the mark is a `<div class="hk-logo-placeholder">` filled with the palette's primary colour: it shows the first character of `alt`, upper-cased, or the layers glyph when there is no `alt`.

The Rust mirror reproduces that branch byte for byte (`has_src` is `src` non-empty, so `None` and `Some("")` both take the placeholder face), including the inline JSX glyph, which it emits through `dangerous_inner_html` on a `display:contents` host so the SVG gets no extra box.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

The sample uses an inline `data:` image so the page needs no external asset. The last two show the branch that carries the name: the initial is the first character upper-cased (`"celestia"` → `C`), and with no `alt` at all the placeholder falls back to the localized word "Logo" as its accessible name.

## A link

`href` makes the outer element an `<a class="hk-logo">` instead of a `<div class="hk-logo">`; the box, the mark and the click event are identical either way, which keeps a header logo that links home a one-line change. The `href` runs through the same scheme allowlist as the rest of the library (`safeHref`): `http(s)`, `mailto`, `tel`, a root-relative path, a fragment and `./` / `../` pass through unchanged, and anything else — notably `javascript:` — is neutralized to `#`, so the anchor stays clickable but inert. The Rust mirror reuses the audited port of the same allowlist (`layout::nav_item::safe_href`) rather than a second copy of the rules.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## Interaction

The mark emits `click` on a press anywhere on the box, whether or not it links. With `href` the press also follows the anchor, so a host that intercepts it must call `preventDefault` on the event it emits. The Rust mirror reports the same press through `onclick` and keeps no state of its own.

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

The sample suppresses the navigation so the count stays on the page: pressing the mark increments it instead of leaving the document. This section has no Rust fence by design — the counter is an interaction, and a static snapshot cannot run it.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Props** — `Logo`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**Delta between the two forms.** Read this before trusting the Rust table above. `Logo` is the one name in the crate that is shared, and `component_api` resolves the page's `component.rust: Logo` to the crate-root component in `basic/image.rs` — the older [Logo (legacy)](./logo-legacy.md). So the table lists that component's fields (`src: String`, `alt`, `height`, `max_width`, `class`), not the mirror's.

The `theme::logo` mirror this page documents takes a different struct:

| Prop | Type | Default |
| --- | --- | --- |
| `src` | `Option<String>` | `None` — `None` or an empty string renders the placeholder face |
| `alt` | `String` | `""` — image `alt`, placeholder label and initial source |
| `size` | `LogoSize` | `LogoSize::Md` — `Xs`, `Sm`, `Md`, `Lg`, `Xl` |
| `href` | `Option<String>` | `None` — runs through `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` — re-emits the host's press |

Those five fields are the ones the mirror's own header documents and the ones its unit tests build; this page's fences cannot exercise them (see [Import](#import)), so the table is quoted from `packages/components/src/theme/logo.rs` rather than generated. [Logo (legacy)](./logo-legacy.md) is the page that owns the generated field list above.

## Accessibility

- With an image, the mark's name is its `alt`. Keep it short — the product or the site name, not a sentence — because the anchor around it inherits that text as its link name.
- Without an image, the placeholder carries `role="img"` and an `aria-label` that is `alt` when it is given and the localized "Logo" fallback otherwise. An empty `alt` therefore still names the mark; it does not make it decorative. To hide a template mark from the accessibility tree, do not render the logo at all.
- The initial face shows one upper-cased character while the name stays the whole `alt` — a screen reader reads "Celestia", never "C".
- The linking form is an `<a>`, so it is in the tab order and the sheet gives it a two-ring `:focus-visible` outline. The `<div>` form is not focusable; a non-linking logo should not be clickable furniture, so do not put a `click` handler on it as if it were a button. If the mark must be a button, wrap it in a real `<button>` and label that button.
- A `href` value fails closed to `#` — a hostile or mistyped scheme turns the mark into an inert anchor that goes nowhere, which is the intended failure for a value the component cannot trust.

## Related components

- [Logo (legacy)](./logo-legacy.md) — the crate-root `Logo`: an older image component that shares this page's Rust name and is not a mirror of it.
- [HkIcon](./icon.md) — the glyph primitive for every mark that is not the brand.
- [HkAvatar](./avatar.md) — the identity image with the same placeholder idea, sized for a person.
- [EmptyState](./empty-state.md) — where a mark usually sits above the invitation.
