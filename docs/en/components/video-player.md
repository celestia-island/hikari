---
title: VideoPlayer (legacy)
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  rust: VideoPlayer
---

# VideoPlayer (legacy)

`VideoPlayer` is a Rust-only card around a native HTML5 video element: a bordered, shadowed box with the video at full width on a black backplate and the browser's own controls underneath it. Nothing about the transport is the library's.

This page documents a **legacy migration surface**. `VideoPlayer` settled in the Rust crate before the component pages existed and it has **no Vue twin** — `packages/vue/src` ships no `HkVideoPlayer`, so nothing in the Vue barrel exports one and the mirrored-sheet convention other pages describe has no counterpart here. The component is documented so a Rust host can keep using it and so a replacement has an explicit contract to migrate from; treat its shape as frozen rather than as the house pattern for new video UI.

- The file's own header says the same thing the page says: this wraps the native element flat and minimal, and custom controls belong in a host or a third-party player. If a page needs a scrubber with chapter marks, a picture-in-picture toggle or a quality ladder, that is host work around a bare video element.
- A still image with built-in loading and error states is [ImagePreview](./image-preview.md); a still opened full screen over the page is [ImageLightbox](./image-lightbox.md). Neither plays media.
- The audio half of the same legacy pair is [AudioPlayer (legacy)](./audio-player.md).

## Import

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` is a plain function, `VideoPlayer(VideoPlayerProps { … })`; inside `rsx!` the element form is `VideoPlayer { … }`. `src` is the one field without a default; every other field may be omitted in the element form and takes its `Default`.

## The frame and the video

The root is a single `div.hk-video-player` with the video as its only child. The sheet gives the root a container background, a 1px border, an 8px radius, `overflow: hidden` (so the video's corners are clipped to the frame) and a soft drop shadow; the video is `width: 100%`, `display: block` and paints on `#000`, which is why a clip with letterboxed sides reads as one dark band with a film strip in it. There is no aspect-ratio prop: the element takes the file's own ratio, so a 16:9 and a 4:3 clip in the same column produce different heights.

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## Playback flags

The four flags land on the native attributes unchanged: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) and `loop_` (`false` — the trailing underscore keeps the Rust keyword out of the identifier; the attribute it feeds is `loop`). With `controls: false` the surface shows the poster or the first frame and nothing else: the component paints no play affordance of its own, so a poster-less file with controls off looks like a still image.

`muted` matters more here than it does for audio: an `autoplay` video is only admitted by a browser when it is muted (or the user has granted playback), so the practical autoplay pair is `autoplay` with `muted`, and the user unmutes through the native controls.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## The container escape hatches, and the sheet's scope

`class` is appended after `hk-video-player`, and `style` is written onto the container, so a host can cap the width, give the frame a fixed aspect ratio through the wrapper, or add its own margin without forking the sheet. The sheet also carries two WebKit-only rules that retint the native control panel (`::-webkit-media-controls-panel`) and the two time readouts, using `--hi-color-bg-elevated` and `--hi-color-text-primary` — on Firefox and on Safari before these pseudo-elements were exposed, the controls keep the browser's own colours and the retint is simply inert.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```

## Source defects to know about

- **The "no video support" note is not text.** The render carries a `// Your browser does not support the video tag.` comment inside the video element, which renders nothing: the fallback copy a reader would see on an ancient browser is a source comment, not markup. If that fallback matters, the host writes it.
- **`title` is not a prop and there is no accessible name.** The component exposes no label channel at all, so a video's accessible name comes from `aria-label` on the host wrapper — the element itself is announced by the browser as an unnamed "video".
- **`poster` is a `String`, not an `Option<String>`.** With the default empty string the attribute is still written (`poster=""`), which most browsers treat as "no poster", but a host that reads the rendered markup sees an empty attribute rather than its absence.

These are defects, not features; do not carry them into a replacement.

<!-- api:start -->
## API

### Rust

**Props** — `VideoPlayer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## Accessibility

- The transport is the browser's: `controls` gives a keyboard-operable, announced, localized widget, and the component adds no labels, no captions track and no transcript. Captions have to be authored as `<track>` children, and this component takes no children.
- With `controls: false` the video is not focusable and there is no way to start it from the keyboard; that combination is only appropriate for a decorative, `autoplay` + `muted` loop.
- An `autoplay` + `muted` loop satisfies the "no surprise audio" expectation; an `autoplay` with sound is blocked by the browser and, where it is not, violates it. A looping animation is also motion that keeps moving — honour the user's reduced-motion preference at the host level, since the component has no switch for it.
- The frame is a plain div with no role, so it adds no landmark; a gallery of clips therefore has no grouping unless the host provides one.

## Related components

- [AudioPlayer (legacy)](./audio-player.md) — the audio half of the same legacy media pair, built the same way.
