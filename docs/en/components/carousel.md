---
title: Carousel
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel` in Vue and `Carousel` in Rust are the same component on two sides of the crate boundary: an image/content slider — a horizontally translated track of the children you pass, a pair of round arrow buttons, indicator dots or a line, and an autoplay timer with a pause toggle. It is the crate's only slide-show component, and it is a legacy-parity mirror: it exists so a Rust page and a Vue page can draw the same strip, not so new surfaces should pick it.

- The slide model is "children of the track, one per slide": the slide count is the number of children you pass, and the component sets no width on a slide — a child that does not fill the track breaks the `translateX` maths. That makes it the wrong base for a data-driven gallery — a host with an array of images is better off rendering the strip itself.
- A single still image that has to survive a slow or broken load is [ImagePreview](./image-preview.md); a single still opened full screen over the page is [ImageLightbox](./image-lightbox.md). A strip of cards laid out in lanes is [Kanban](./kanban.md).
- The audio and video halves of the same legacy media family are [AudioPlayer (legacy)](./audio-player.md) and [VideoPlayer (legacy)](./video-player.md).

## Import

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

Both halves take the same eight-field surface. The Rust form is `Carousel(CarouselProps { … })` — inside `rsx!` the element form is `Carousel { … }` — and its children are the slides: the default slot, so the number of children you pass *is* the slide count. The Vue form spells the same fields `autoplay`, `showArrows`, `indicatorPosition`, `indicatorType`, `showPause`, `infinite` and `initialPaused`, with the slides in the default slot.

**[D]** One deliberate mirror departure: the Rust half counts the children of a `VNode::Fragment`, so a single non-fragment child (a bare element or a text node) counts as zero slides; the Vue half counts the default slot's children — every child is one slide, whatever its node kind. Feed both halves an element list and they agree.

## Slides and the track

The root is `div.hk-carousel` (relative, `overflow: hidden`, a small radius, a container background); inside it `div.hk-carousel-track` is a flex row whose inline style is a `translateX` of `-100% × currentIndex`. Every child of the track is therefore one slide wide **if the child itself fills the track** — the component sets no width on a slide, which is the trap that turns a naive `<div>` list into a stack of full-width blocks rather than a row of cards. Give each child an explicit width or `flex: 0 0 100%`.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

`show_arrows` (default `true`) renders two absolutely positioned round buttons, `‹` and `›`, 40px across, sitting 16px in from each side and vertically centred. Both are `disabled` when there is at most one slide. `indicator_type` picks `Dots` (a centred row of 8px buttons 16px up from the bottom), `Line` (a 4px full-width bar — which still carries the dot row inside it, because the strip container is built once and the dots are spread into it on both halves) or `Hidden`; `indicator_position` nominates `Bottom` / `Top` / `Left` / `Right`, but only bottom and top actually reach the sheet — left and right collapse the strip to `hk-carousel-indicators-hidden`, because the indicator classes are the dot row or the bottom line and the position switch has no CSS for the vertical cases.

Dots are real button elements carrying `aria-label="Slide {n}"`, `disabled` when there is at most one slide, and the active one gets `hk-carousel-dot-active`. Each dot's press writes the index directly. One localization split: the Vue half reads the strip's copy from the catalogue (`hikari::carousel.slideLabel`, `hikari::carousel.play`, `hikari::carousel.pause`), so the names follow the page's locale; the Rust half writes the English literals. The arrow glyphs are bare `‹` / `›` text with no accessible name on both halves.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay` is a **millisecond interval** (`5000` by default; `0` disables the timer and, with it, the pause button). The timer is a **one-shot** on both halves: each arm fires `autoplay` milliseconds later, advances **one** slide, and never re-arms by itself — a pause/unpause cycle re-arms it once. In Rust the arming effect auto-tracks only the paused flag (the interval and the slide count are captured copies there); the Vue mirror watches all three, so a changed interval or count re-arms its timer too — a documented divergence between the halves. Pausing does **not** cancel an armed tick: the Rust effect has no cleanup (the timeout handle is discarded), so a fire armed before the pause still lands afterwards, advancing one more slide before the carousel goes quiet. The Vue mirror keeps that quirk deliberately; its other re-arm points (a new interval, a new count, unpausing) do drop a leftover timer first, so at most one fire is ever in flight.

`infinite` decides what a fire does at the end: with `infinite` the next index wraps, and without it the movement stops at the last slide — but the armed tick still fires, so re-arming repeatedly costs nothing more than no-ops. Set `autoplay: 0` for a non-looping gallery. The arrow buttons wrap at both ends on both halves regardless of `infinite`.

`initial_paused` seeds the paused flag; the pause button (shown only with `show_pause && autoplay > 0 && total > 1`) toggles it and swaps between a play and a pause glyph with the `aria-label` "Play" / "Pause" (the catalogue keys above in Vue, the literals in Rust).

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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
- **`indicator_position` is partly inert.** `Top` and `Bottom` both map to the same dot-row class list, and `Left` / `Right` collapse the strip to `hk-carousel-indicators-hidden` because the sheet has no vertical indicator rule.
- **One tick per arm.** The autoplay timer advances exactly one slide per arm and only re-arms through a pause toggle — it is not an interval loop — and pausing does not cancel an armed tick: a fire armed before the pause still lands one slide late. A page that wants continuous autoplay owns a real timer and drives the index (this mirror's arrows and dots are the write path).
- **No `class` or `style` prop on the carousel**: a host cannot size or theme the root without an ancestor selector.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- The arrows carry only a glyph (`‹` / `›`) and no `aria-label` on either half, so a screen reader announces them as "button" twice. The dots do have names ("Slide 1", "Slide 2" — localized in Vue, literal English in Rust), which is what makes the dot row the more usable control.
- There is no `role="region"`, no `aria-roledescription="carousel"` and no live region: changing slides announces nothing, and a user who has not been looking at the strip will not know it moved.
- Autoplay is a motion and content-change source with no respect for the reduced-motion preference and no automatic pause on hover or focus. Passing `initial_paused: true` (or `autoplay: 0`) is the only safe default until a host wires a pause of its own — and the one-tick-per-arm timer means continuous motion requires a host-driven loop in any case.
- Each slide is whatever you rendered: if it is an image, give it real alt text; the carousel adds none.
- Slide content is in the DOM whether or not it is on screen (the track is translated, not filtered), so a screen reader reads every slide and a tab order walks through all of them.

## Related components

- [ImagePreview](./image-preview.md) — the single-image tile with load, error and retry states, for one picture rather than a strip.
- [ImageLightbox](./image-lightbox.md) — the full-screen viewer for one picture opened over the page.
