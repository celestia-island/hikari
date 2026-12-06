---
title: AudioPlayer (legacy)
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer (legacy)

`AudioPlayer` is a Rust-only media card: an optional cover image beside an optional title and artist, over a native HTML5 audio element with the browser's own controls. It is the smallest thing that shows "here is a track" on a Rust page.

This page documents a **legacy migration surface**. `AudioPlayer` settled in the Rust crate before the component pages existed and it has **no Vue twin** — `packages/vue/src` ships no `HkAudioPlayer`, so nothing in the Vue barrel exports one and the shared mirrored sheet that other pages describe has no counterpart here. The component is documented so a Rust host can keep using it and so a replacement has an explicit contract to migrate from; treat its shape as frozen rather than as the house pattern for new audio UI.

- The whole player is one audio element: transport, seek, volume and elapsed time are the browser's, not the library's. If a page needs a custom transport bar (a scrubber, a waveform, a volume ladder) that is host markup around a bare audio element, not a prop of this component.
- A track rendered as an entry in a list — a row with a cover, a title and a duration — is a list row, not this card. For the Vue-side still-image family, see [ImagePreview](./image-preview.md) (the tile with load and error states) and [ImageLightbox](./image-lightbox.md) (the full-window view).
- The bare canvas element this crate also still carries is [Canvas (legacy)](./canvas.md); the two share the same "wraps a native element" posture.

## Import

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` is a plain function, `AudioPlayer(AudioPlayerProps { … })`; inside `rsx!` the element form is `AudioPlayer { … }`. Every field has a default except `src` and `size` — `AudioPlayerProps` is a props struct, so an omitted required field is a build error rather than a runtime surprise. `src` is the media URL and `size` is one of `AudioPlayerSize::Small` / `::Medium` / `::Large`.

## Cover, title and artist

The header row is always rendered; its two halves are each conditional. `cover` is an image URL and becomes an image element inside a fixed square box, with alt text taken from `title` and falling back to the literal `"Audio cover"`. `title` and `artist` are two text rows in the info column; each renders only when present, so a player with neither shows an empty header band above the transport rather than no header at all.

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

`size` picks the third of the class list that changes the card's `max-width` and the header's metrics: `Small` is 280px wide with a 48px cover and a 12px header inset, `Medium` 360px with a 64px cover and 16px, `Large` 480px with an 80px cover and 20px. The title and artist type steps up with it. The width is a `max-width` on the container, so the card still shrinks inside a narrow column.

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

The four playback flags map onto the native attributes: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) and `loop_` (`false`, spelled with a trailing underscore because `loop` is a Rust keyword — the attribute it writes is `loop`). Turning `controls` off leaves a player with **no user-reachable transport at all**: nothing in the component paints a play button, so only a host that drives the element from outside can start it.

`class` is appended after the size class and `style` is written onto the container, so a host can theme or size one instance without forking the sheet. The sheet reads the `--hi-*` variable family, with `--hi-color-bg-container` / `--hi-surface` on the card and `--hi-text-primary` / `--hi-text-secondary` on the two text rows.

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

- **`loop_` does not reach the attribute cleanly.** The render writes `r#loop: props.loop_`, i.e. a raw identifier `r#loop` immediately followed by the props field `loop_`, and the sheet never reads either back. Treat `loop_: true` as unproven until a snapshot shows the attribute; a host that must loop should own the audio element itself.
- **`size` only changes the class list, and the sheet's size rules are scoped to the container's own class.** `Sm` / `Md` / `Lg` change `max-width` and the header metrics through descendant rules on `.hk-audio-player-sm` and friends, so a host that overrides `class` on the container keeps the size class and the override together — but a host that only changes `style` gets the size's metrics and none of the width.
- **`style` is a container attribute only.** There is no per-part style hook; the cover box and the two text rows are sized by the sheet alone.

<!-- api:start -->
## API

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
- The cover image takes its alt text from `title`, falling back to the generic `"Audio cover"`. Decorative covers therefore get announced as the track name — pass no `cover` when the image is pure decoration, or accept the duplicate name.
- `title` and `artist` are plain `div`s, not headings, so the card adds no outline entries to the page.
- `autoplay` combined with `muted: false` is blocked by every modern browser's autoplay policy; the common working combination is `autoplay` plus `muted`, with the user unmuting through the native controls.

## Related components

- [Canvas (legacy)](./canvas.md) — the crate's other legacy wrapper around a single native element.
