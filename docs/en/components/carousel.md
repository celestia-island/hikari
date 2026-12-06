---
title: Carousel (legacy)
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel (legacy)

`Carousel` is the Rust crate's image/content slider: a horizontally scrolling track of the children you pass, a pair of arrow buttons, indicator dots or a line, and an optional autoplay timer with a pause toggle. It is the crate's only slide-show component.

This page documents a **legacy migration surface**. `Carousel` settled in the Rust crate before the component pages existed and it has **no Vue twin** — `packages/vue/src` ships no `HkCarousel`, so nothing in the Vue barrel exports one. The component is documented so a Rust host can keep using it and so a replacement has an explicit contract to migrate from; treat its shape as frozen rather than as the house pattern for new slide shows.

- The slide model is "children of the track, one per slide": `total` is the number of children in the fragment, and a child that is not an element (a text node, a nested fragment) breaks the count. That makes it the wrong base for a data-driven gallery — a host with an array of images is better off rendering the strip itself.
- A single still image that has to survive a slow or broken load is [ImagePreview](./image-preview.md); a single still opened full screen over the page is [ImageLightbox](./image-lightbox.md). A strip of cards laid out in lanes is [Kanban](./kanban.md).
- The audio and video halves of the same legacy media family are [AudioPlayer (legacy)](./audio-player.md) and [VideoPlayer (legacy)](./video-player.md).

## Import

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel` is a plain function, `Carousel(CarouselProps { … })`; inside `rsx!` the element form is `Carousel { … }`. Its children are the slides — the default slot — so the number of children you pass *is* the slide count.

## Slides and the track

The root is `div.hk-carousel` (relative, `overflow: hidden`, a small radius, a container background); inside it `div.hk-carousel-track` is a flex row whose inline style is a `translateX` of `-100% × currentIndex`. Every child of the track is therefore one slide wide **if the child itself fills the track** — the component sets no width on a slide, which is the trap that turns a naive `<div>` list into a stack of full-width blocks rather than a row of cards. Give each child an explicit width or `flex: 0 0 100%`.

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

With `autoplay: 0` the timer never arms, so the pause button is not rendered either (`show_pause && autoplay > 0 && total > 1`).

## Arrows, indicators and the pause toggle

`show_arrows` (default `true`) renders two absolutely positioned round buttons, `‹` and `›`, 40px across, sitting 16px in from each side and vertically centred. Both are `disabled` when there is at most one slide. `indicator_type` picks `Dots` (a centred row of 8px dots 16px up from the bottom), `Line` (a 4px full-width bar) or `Hidden`; `indicator_position` nominates `Bottom` / `Top` / `Left` / `Right`, but only bottom and top actually reach the sheet — left and right collapse the indicator to hidden, because the indicator classes are the dot row or the bottom line and the position switch has no CSS for the vertical cases.

Dots are real button elements carrying `aria-label="Slide {n}"`, `disabled` when there is at most one slide, and the active one gets `hk-carousel-dot-active`. Each dot's press writes the index directly.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## Autoplay, `infinite` and `initial_paused`

`autoplay` is a **millisecond interval** (`5000` by default; `0` disables it). The timer is a one-shot `set_timeout` re-armed through a `use_effect`: each tick fires `autoplay` milliseconds later and the effect re-runs only when the interval, the paused flag or the slide count changes — it does **not** re-run when the index changes, so the timer is armed once and the slide it advances is whatever the index is at that moment.

`infinite` decides what happens at the end: with `infinite` the next index wraps, and without it the movement stops at the last slide — but the timer keeps re-arming, so an autoplaying, non-infinite carousel occupies the clock forever after it reaches the end. Set `autoplay: 0` for a non-looping gallery.

`initial_paused` seeds the paused flag; the pause button (shown only with `show_pause && autoplay > 0 && total > 1`) toggles it and swaps between a play and a pause glyph with `aria-label` "Play" / "Pause".

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

The snapshot shows the paused state: the pause button carries the play glyph and the label "Play". A snapshot never runs the timer, so the slide it is parked on is the first one no matter what the interval says.

## Source notes: what a migration must not inherit

- **A slide has no width.** The track is a flex row of your children, and the component assigns none of them a slide width; a child that does not fill the track drifts out of alignment with the `translateX` maths. This is the single biggest reason to build a gallery rather than wrap one.
- **`indicator_position` is partly inert.** `Top` and `Bottom` both map to the same dot-row class list, and `Left` / `Right` collapse the indicator to `hk-carousel-indicators-hidden` because the sheet has no vertical indicator rule.
- **`show_slider`-style extras do not exist here** — but the equivalent gap does: there is no `class` or `style` prop on the carousel, so a host cannot size or theme the root without an ancestor selector.
- **The timer re-arms regardless of the end.** Without `infinite`, the index stops advancing at the last slide while the timeout keeps being scheduled.

<!-- api:start -->
## API

### Rust

**Props** — `Carousel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## Accessibility

- The arrows carry only a glyph (`‹` / `›`) and no `aria-label`, so a screen reader announces them as "button" twice. The dots do have names ("Slide 1", "Slide 2"), which is what makes the dot row the more usable control.
- There is no `role="region"`, no `aria-roledescription="carousel"` and no live region: changing slides announces nothing, and a user who has not been looking at the strip will not know it moved.
- Autoplay is a motion and content-change source with no respect for the reduced-motion preference and no automatic pause on hover or focus. Passing `initial_paused: true` (or `autoplay: 0`) is the only safe default until a host wires a pause of its own.
- Each slide is whatever you rendered: if it is an image, give it real alt text; the carousel adds none.
- Slide content is in the DOM whether or not it is on screen (the track is translated, not filtered), so a screen reader reads every slide and a tab order walks through all of them.

## Related components

- [ImagePreview](./image-preview.md) — the single-image tile with load, error and retry states, for one picture rather than a strip.
