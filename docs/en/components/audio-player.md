---
title: AudioPlayer
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer

`HkAudioPlayer` in Vue and `AudioPlayer` in Rust are the same component on two sides of the crate boundary: a media card with an optional cover image beside an optional title and artist, over a native HTML5 audio element with the browser's own controls. It is the smallest thing that shows "here is a track" on a page. The prop surface is the same eleven fields in both halves (`src`, `title`, `artist`, `cover`, `autoplay`, `controls`, `loop_`, `muted`, `size`, `class`, `style`), and neither half owns the transport: play, seek, volume and elapsed time are the browser's, not the library's.

- The whole player is one audio element. If a page needs a custom transport bar (a scrubber, a waveform, a volume ladder) that is host markup around a bare audio element, not a prop of this component.
- A track rendered as an entry in a list — a row with a cover, a title and a duration — is a list row, not this card. For the still-image family, see [ImagePreview](./image-preview.md) (the tile with load and error states) and [ImageLightbox](./image-lightbox.md) (the full-window view).
- The bare canvas element this crate also still carries is [Canvas (legacy)](./canvas.md); the two share the same "wraps a native element" posture.

## Import

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

The Rust form is a plain function, `AudioPlayer(AudioPlayerProps { … })`, and `#[define_props]` gives every field a default — `src` the empty string and `size` `AudioPlayerSize::Medium`, exactly as the API table below prints them — so nothing is strictly required; in practice a host passes `src` explicitly (an empty string plays nothing) and usually `size` too. The Vue form takes the same fields with Vue's spelling: `title`, `artist` and `cover` are plain strings where Rust reads `Option<String>` (the empty string is the absent case on both halves), `size` is the lowercase rung name (`"small"` / `"medium"` / `"large"`) where the Rust enum is `AudioPlayerSize::Small` / `::Medium` / `::Large`, and `loop_` keeps its trailing underscore on both halves — `loop` is a Rust keyword there, and Vue carries the same spelling so the two prop names stay one.

## Cover, title and artist

The header row is always rendered; its two halves are each conditional. `cover` is an image URL and becomes an image element inside a fixed square box, with alt text taken from `title` and falling back to the catalogue key `hikari::audioPlayer.coverAlt` (the literal `"Audio cover"` in English; Rust writes the literal without a lookup). `title` and `artist` are two text rows in the info column; each renders only when present, so a player with neither shows an empty header band above the transport rather than no header at all.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

```hikari rust
rsx! {
    AudioPlayer {
        src: "https://example.com/audio/field-recording-01.mp3".to_string(),
        title: Some("Field recording 01".to_string()),
        artist: Some("Ada".to_string()),
        cover: Some("https://example.com/covers/field-01.png".to_string()),
        size: AudioPlayerSize::Medium,
    }
}
```

## Sizes

`size` picks the third of the class list that changes the card's `max-width` and the header's metrics: `small` is 280px wide with a 48px cover and a 12px header inset, `medium` 360px with a 64px cover and 16px, `large` 480px with an 80px cover and 20px. The title and artist type steps up with it. The width is a `max-width` on the container, so the card still shrinks inside a narrow column.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        AudioPlayer {
            src: "https://example.com/audio/a.mp3".to_string(),
            title: Some("Small".to_string()),
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/b.mp3".to_string(),
            title: Some("Medium".to_string()),
            size: AudioPlayerSize::Medium,
        }
        AudioPlayer {
            src: "https://example.com/audio/c.mp3".to_string(),
            title: Some("Large".to_string()),
            size: AudioPlayerSize::Large,
        }
    }
}
```

## Playback flags, `loop_` and the class/style escape hatches

The four playback flags map onto the native attributes: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) and `loop_` (`false`). Turning `controls` off leaves a player with **no user-reachable transport at all**: nothing in the component paints a play button, so only a host that drives the element from outside can start it. The two halves differ in one rendering detail: Vue drops the attribute when a flag is `false`, while the Rust render writes `r#loop: props.loop_` — the raw-identifier spelling the defects section below records — so a `loop_: true` there needs a snapshot check, and the Vue half is the one where the loop attribute is unproven no longer.

`class` is appended after the size class and `style` is written onto the container, so a host can theme or size one instance without forking the sheet. The sheet — the same vendored mirror both halves compile — reads the `--hi-*` variable family, with `--hi-color-bg-container` / `--hi-surface` on the card and `--hi-text-primary` / `--hi-text-secondary` on the two text rows.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:380px",
        AudioPlayer {
            src: "https://example.com/audio/loop.mp3".to_string(),
            title: Some("Looping bed".to_string()),
            artist: Some("Ambience".to_string()),
            autoplay: true,
            loop_: true,
            muted: true,
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/silent.mp3".to_string(),
            title: Some("Controls off".to_string()),
            controls: false,
            class: "host-audio".to_string(),
            style: "max-width:320px".to_string(),
            size: AudioPlayerSize::Small,
        }
    }
}
```

## Source defects to know about

Three things here are wrong in the component itself. They are listed so a migration can pin them down, not as behaviour to copy:

- **The Rust `loop_` does not reach the attribute cleanly.** The Rust render writes `r#loop: props.loop_`, i.e. a raw identifier `r#loop` immediately followed by the props field `loop_`, and the sheet never reads either back. Treat `loop_: true` as unproven on the Rust half until a snapshot shows the attribute; a host that must loop there should own the audio element itself. The Vue half binds the same flag the way a host would, so the loop attribute is proven on that side only.
- **`size` only changes the class list, and the sheet's size rules are scoped to the container's own class.** `small` / `medium` / `large` change `max-width` and the header metrics through descendant rules on `.hk-audio-player-sm` and friends, so a host that overrides `class` on the container keeps the size class and the override together — but a host that only changes `style` gets the size's metrics and none of the width.
- **`style` is a container attribute only.** There is no per-part style hook; the cover box and the two text rows are sized by the sheet alone.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Props** — `AudioPlayer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `title` | `Option<String>` | `None` | — |
| `artist` | `Option<String>` | `None` | — |
| `cover` | `Option<String>` | `None` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `size` | `AudioPlayerSize` | `AudioPlayerSize::Medium` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## Accessibility

- The transport is the browser's own `<audio controls>` widget: it is keyboard-operable, announced by the browser and localized by the browser, and this component adds no labels to it. With `controls: false` the element is not focusable at all.
- The cover image takes its alt text from `title`, falling back to the generic cover text (`hikari::audioPlayer.coverAlt` on the Vue half, the English literal on the Rust half). Decorative covers therefore get announced as the track name — pass no `cover` when the image is pure decoration, or accept the duplicate name.
- `title` and `artist` are plain `div`s, not headings, so the card adds no outline entries to the page.
- `autoplay` combined with `muted: false` is blocked by every modern browser's autoplay policy; the common working combination is `autoplay` plus `muted`, with the user unmuting through the native controls.

## Related components

- [VideoPlayer](./video-player.md) — the video half of the same legacy media pair, built the same way.
- [Canvas (legacy)](./canvas.md) — the crate's other legacy wrapper around a single native element.
