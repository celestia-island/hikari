---
title: VideoPlayer
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer

`HkVideoPlayer` in Vue and `VideoPlayer` in Rust are the same component on two sides of the crate boundary: a bordered, shadowed card around a native HTML5 video element, the video at full width on a black backplate with the browser's own controls underneath it. Nothing about the transport is the library's. The prop surface is the same eight fields in both halves (`src`, `poster`, `autoplay`, `controls`, `loop_`, `muted`, `class`, `style`).

- The file's own header says the same thing this page says: this wraps the native element flat and minimal, and custom controls belong in a host or a third-party player. If a page needs a scrubber with chapter marks, a picture-in-picture toggle or a quality ladder, that is host work around a bare video element.
- A still image with built-in loading and error states is [ImagePreview](./image-preview.md); a still opened full screen over the page is [ImageLightbox](./image-lightbox.md). Neither plays media.
- The audio half of the same legacy pair is [AudioPlayer](./audio-player.md).

## Import

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

The Rust form is a plain function, `VideoPlayer(VideoPlayerProps { … })`; `#[define_props]` gives every field a default — `src` the empty string, exactly as the API table below prints — so the element form compiles with any field omitted, though a host without `src` has nothing to play and always passes it explicitly. The Vue form takes the same fields with Vue's spelling: `poster` is a plain string on both halves (Rust's field is a `String`, not an option — the default empty string still writes the attribute, which most browsers read as "no poster"), and `loop_` keeps its trailing underscore on both halves — `loop` is a Rust keyword there, and Vue carries the same spelling so the two prop names stay one.

## The frame and the video

The root is a single `div.hk-video-player` with the video as its only child. The sheet — the same vendored mirror both halves compile — gives the root a container background, a 1px border, an 8px radius, `overflow: hidden` (so the video's corners are clipped to the frame) and a soft drop shadow; the video is `width: 100%`, `display: block` and paints on `#000`, which is why a clip with letterboxed sides reads as one dark band with a film strip in it. There is no aspect-ratio prop: the element takes the file's own ratio, so a 16:9 and a 4:3 clip in the same column produce different heights. Neither half renders a fallback text node inside the video element — the "no video support" note in the Rust source is a comment, not markup.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## Playback flags

The four flags land on the native attributes unchanged: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) and `loop_` (`false`). With `controls: false` the surface shows the poster or the first frame and nothing else: the component paints no play affordance of its own, so a poster-less file with controls off looks like a still image. On the rendering detail the halves differ: Vue drops the attribute when a flag is `false`, while the Rust render writes the raw-identifier spelling the defects section below records.

`muted` matters more here than it does for audio: an `autoplay` video is only admitted by a browser when it is muted (or the user has granted playback), so the practical autoplay pair is `autoplay` with `muted`, and the user unmutes through the native controls.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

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

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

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

Three things here are wrong in the component itself. They are listed so a migration can pin them down, not as behaviour to copy:

- **The "no video support" note is not text.** The render carries a `// Your browser does not support the video tag.` comment inside the video element, which renders nothing: the fallback copy a reader would see on an ancient browser is a source comment, not markup. Both halves behave the same way — if that fallback matters, the host writes it.
- **`title` is not a prop and there is no accessible name.** The component exposes no label channel at all, so a video's accessible name comes from `aria-label` on the host wrapper — the element itself is announced by the browser as an unnamed "video".
- **`poster` is a `String`, not an `Option<String>`.** With the default empty string the attribute is still written (`poster=""`), which most browsers treat as "no poster", but a host that reads the rendered markup sees an empty attribute rather than its absence. The Vue half mirrors the field as a plain string for the same reason.

These are defects, not features; do not carry them into a replacement.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- [AudioPlayer](./audio-player.md) — the audio half of the same legacy media pair, built the same way.
