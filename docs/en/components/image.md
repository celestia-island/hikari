---
title: Image
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image

`Image` is the Rust-only picture atom: an `<img>` grown by `fit` and by a width/height pair, wrapped in a relatively-positioned box that carries the loading placeholder until the picture's own load event lands. It is the plain picture, not a viewer: no zoom, no lightbox, no camera.

This page documents a **legacy migration surface**. `Image` is one of the components that settled in the Rust crate before the component pages existed, and the design system has no Vue twin for it — `packages/vue/src` ships no `HkImage`, so nothing in the Vue barrel exports one and the shared stylesheet mirror that the other pages describe has no counterpart here. The component is documented so that a Rust host can keep using it and so that the eventual replacement has an explicit contract to migrate from; treat its shape as frozen, not as the house pattern for new pictures.

- The closest replacement is a native `<img>` element: `img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` is the whole of what this component draws once a size is given.
- The placeholder is the one thing the element does not give you: the shimmering box and the icon block are this component's own, mounted whenever the picture has not reported a load — which, because a snapshot never fires `load`, is what a server-rendered `Image` looks like until the browser hydrates it.
- A picture that needs a lightbox, a failure retry or a caption is a different job, and this atom ships none of them.

## Import

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` is a plain function, `Image(ImageProps { … })`; inside `rsx!` the element form is `Image { … }`. **Both `src` and `alt` are required**: neither has a default, and the `#[props(default = …)]` above `alt` is inert in this kernel, so the generated props struct holds them as `Option<String>` and the component unwraps each one. Pass `src: Some("…".to_string())` and `alt: "…".to_string()` — exactly those two shapes — or the first render panics with "`src` is required but was not provided". A bare string literal (`src: "x"`) is a compile error, not a runtime default.

## Fit and size

`fit` defaults to `Cover` and is written straight into `object-fit`, so the enum's five variants are the five CSS keywords (`contain`, `cover`, `fill`, `none`, `scale-down`); `width`, `height` and `max_width` are pixel numbers turned into the inline style, and the box mirrors `width`/`height` so the placeholder covers the same area as the picture. `responsive` overrides them with `width: 100%` and `height: auto`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## The loading placeholder

`placeholder` picks what is drawn over the picture while it is not loaded: `Skeleton` (the default, a shimmering box), `Icon` (a surface block with a 48px picture glyph) or `None`. `show_loading` gates both of the drawn ones — with `show_loading: false` there is no placeholder at all, whatever `placeholder` says. The placeholder stays mounted after a load *error* as well, so a broken URL shows the shimmer rather than a broken-image glyph.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## Responsive and the escape hatch

`responsive` sets `width: 100%; height: auto` on both the box and the picture, which is the way to make a picture fill its column; `max_width` still applies, so the pair together is a capped, fluid picture. `class` is appended after `hk-image` and has no other effect — the box class is fixed.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `Image`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- `alt` is required, which is the good half of the contract; what it is *set to* is the caller's decision. An empty `alt` marks the picture as decorative, and the component has no way to tell an author that the attribute is carrying no meaning.
- The placeholder is not hidden from assistive technology: the icon block draws a glyph with no label, and the shimmer is an empty box, so a reader encounters them as unknown content while the picture is loading. Pass `show_loading: false` where that matters.
- A missing or broken source keeps the placeholder rather than announcing an error: nothing tells a reader that the picture will never arrive.
- Nothing in the block is interactive or focusable, so it adds no stop to the Tab order; a clickable picture is the host's wrapper.
- The picture is rendered at whatever `width` and `height` say, with no `loading` attribute: a long page of pictures fetches them all at once, and the block reserves its box so the layout does not jump when they arrive.

## Related components

- [Typography](./typography.md) — the text atom, for the caption a picture needs beside it.
- [Link](./link.md) — the anchor atom, when a picture is the target of a link the host wraps it in.
- [HkQuote](./quote.md) — the quoted-prose block, when a picture cannot load and the host says why.
