---
title: Logo (Rust)
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo (Rust)

`Logo` is a Rust-crate-native component (the pre-mirror original): the Rust crate's first logo, a plain `<img class="hk-logo">` with a fixed height, a maximum width and `object-fit: contain`. It takes the image URL as its one required prop and puts a `contain` box around it so a wide wordmark and a square icon both fit the same slot. It keeps existing Rust pages building; new code should prefer the mirror of the Vue mark, `theme::logo::Logo`, documented on [Logo](./logo.md).

- The two are **not** mirrors of each other, despite the shared name. This component owns the crate root's `Logo` name and renders one `<img>`; the instrumented logo is `theme::logo::Logo`, which renders an image *or* a placeholder face inside an anchor or a div, with named sizes, a click event and a placeholder glyph. The same name in two modules means two different components — and, unusually for this crate, the *old* one is the one that got the short name.
- Reach for it while migrating a Rust page that already renders this shape, and switch to `theme::logo::Logo` when that page needs the header/splash mark: named sizes, the initials or glyph face, and the `href` link.
- A logo in a Vue face is [HkLogo](./logo.md) — this component has no Vue form of its own.

## Import

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

The Rust form is a plain function, `Logo(LogoProps { … })`. Two things about that import block are load-bearing, and both were established by compiling the fences:

- `use hikari_components::*;` already brings this `Logo` in. But a fence also glob-imports the prelude, and the *theme* mirror's `LogoProps` arrives through the prelude's theme re-export, so a plain `Logo { … }` block reports `` error[E0659]: `LogoProps` is ambiguous ``. The explicit `LogoProps as LegacyLogoProps` import settles it.
- The rsx macro composes the props name from the component's tag spelling (`LegacyLogo` → `LegacyLogoProps`) and does not follow an alias back to the original, so the samples alias **both** names together and write `LegacyLogo { … }`.

## Height and maximum width

`height` is the box height in pixels (default 40) and `max_width` its ceiling (default 160); the image is set to `width: auto` with `object-fit: contain`, so a wide wordmark is capped by the width and a tall mark by the height. Both are numbers, not CSS lengths — a host that needs a 2rem box asks for `32`.

Both fields are written into the inline style unconditionally, so a block that omits them gets a 40×0 box (`max-width: 0`) that paints nothing, not a natural-size image. In the sample below each block names the two values it needs.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

The samples use inline `data:` images so the page needs no external asset, which is also why the fences are self-describing: the same URL literal appears in each block.

## Alt text and host classes

`alt` is written to the image verbatim. Its `#[props(default = "Logo")]` never reaches a call site: the `#[component]` macro rewrites `String` parameters into `Option<String>` fields, so an omitted `alt` renders `alt=""` and the mark is announced as nothing — an image with an empty alt is decorative. Pass a name explicitly whenever the mark means something. `class` is appended after the component's own class, which is the escape hatch for a one-off margin or a host hook; the styles are inline, so a host cannot retint the box with a class of its own.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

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

**Delta between the two `Logo` names.** This table is the crate-root component, which is the one a page's `component.rust: Logo` resolves to. The theme mirror has a different field set — `src: Option<String>`, `alt`, `size: LogoSize`, `href`, `onclick` — listed on [Logo](./logo.md).

## Notes

- `height` and `max_width` are `u32` pixels, not `Option`, so there is no way to say "natural size": the smallest useful value is whatever fits the context's row height. Passing `0` is legal and collapses the box.
- `src` is required and is not scheme-checked — unlike the theme mirror, which runs its `href` through the library's allowlist. A `src` value from a server payload is the host's to validate.
- The box is inline-styled (`height`, `max-width`, `width:auto`, `object-fit:contain`), so a host stylesheet that wants a different fit mode has to override inline styles rather than a rule.
- The Vue mark [HkLogo](./logo.md) is the preferred spelling for new surfaces: named sizes rather than pixels, a placeholder face when the image is missing, an `href` link with an allowlist, and a `click` event.
- The theme mirror is reachable as [`theme::logo::Logo`](./logo.md); it is the component to pick when the mark must look like the Vue library's.

## Accessibility

- The mark is a single `<img>` whose name is `alt`. The declared default `"Logo"` does not survive the component macro (see the note on `alt` above), so an omitted `alt` renders an empty one and the mark drops out of the accessibility tree. Pass the product name whenever the logo is the only thing naming what the user is looking at.
- An image whose URL fails to load shows the browser's broken-image affordance at the box size; nothing here supplies a fallback face, which is one of the reasons the theme mirror exists.
- The element is not focusable and carries no role beyond the image's own, which is correct for a decorative brand mark but means a clickable logo has to be wrapped in a real link or button by the host.

## Related components

- [Logo](./logo.md) — the mirror of the Vue mark; the preferred logo for new pages, reachable as `theme::logo::Logo`.
- [HkIcon](./icon.md) — a single glyph by name, for marks that are not the brand.
- [HkAvatar](./avatar.md) — the image slot that does have a placeholder face.
