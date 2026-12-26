---
title: MediaPlayer
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer

- the transport is [MediaControlBar](./media-control-bar.md) — play, seek, time, mute, speed and (video only) fullscreen;
- the track under it, in both the seek and the volume slot, is [MediaSlider](./media-slider.md);
- the audio visual is [MediaVisualizer](./media-visualizer.md), mounted above the element for `type="audio"` and nowhere for video.

- Reach for it when a page has to play media and you want the family's transport instead of the browser's own controls.
- If the surface is "show a track" rather than "play something", that is a plain card and not this component; if the surface is an image, it is [HkImageViewer](./image-viewer.md)'s business.
- The player is deliberately small: everything interactive lives in the bar and the slider, so swapping one piece does not mean rewriting the shell.

## Import

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue requires `src` and `type`; `poster` is optional. `type` is `"video" | "audio"`, and `MEDIA_RATES` is the exported `[0.5, 1, 1.25, 1.5, 2]` preset list the speed button cycles. The Rust form is a plain function, `MediaPlayer(MediaPlayerProps { … })`, where `type` is `kind: MediaPlayerKind::{Audio, Video}`.

## Two shells and the element

`type` decides the shell. `"video"` renders a `<video>` with the `poster` (clicking it toggles play) and shows the fullscreen verb in the bar; `"audio"` renders the visualizer over a bare `<audio>` and hides the fullscreen button, because fullscreen is a video verb. The root carries `hk-media-player` plus the `--audio` / `--video` modifier, and `is-fullscreen` while the element is in fullscreen.

The shell subscribes to the element's own `timeupdate`, `durationchange`, `loadedmetadata`, `volumechange`, `play`, `pause` and `ended` events and detaches all of them on unmount, so the reactive state (`playing`, `current`, `duration`, `buffered`, `volume`, `muted`) is always the element's truth rather than a guess.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` Rust renders the shell only — the host stack has no media element, so nothing can be created or driven there. The host owns the element and the playback and feeds the state in; `src` and `poster` are carried for that host element and are **not rendered**. For `kind: Video` the host mounts its own player surface through the `stage` slot, which lands inside the same `div.hk-media-player-video` seat Vue's `<video>` occupies. Fullscreen is likewise host-side: `is_fullscreen` is a prop and `on_toggle_fullscreen` asks the host to perform it.

## Playback state and the derived numbers

The bar never receives raw state; it receives two derived percentages the shell computes: `progress = current / duration * 100` and `bufferedPct = buffered / duration * 100`, both zero while the duration is zero or unknown. The Rust mirror exports those computeds as `media_player_progress_pct` and `media_player_buffered_pct` — with one deliberate difference: they clamp into `0..=100`, because a controlled `current` can arrive past a duration the host has not re-read yet, whereas an element's own `timeupdate` cannot.

`volume` is clamped into `0..1` on write, and a zero volume **is** muted: `setVolume` pins `muted` to `val === 0`. `rate` comes from `MEDIA_RATES`, and `rateIdx` starts at 1 so the initial rate is `1x`; the speed button cycles it modulo the list length.

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

The audio card above is a half-played, muted, 1.25× track — the state a real `volumechange` + `timeupdate` pair would hand it. `MEDIA_PLAYER_RATES` is the Rust spelling of the same preset list.

## Wiring the intents back

The shell performs its own intents locally: it plays and pauses the element, seeks by writing `currentTime`, applies volume and rate to the element, and toggles fullscreen on the root. The bar's six events are wired straight into those local handlers, and the player itself declares no emits — a host that needs to react to playback observes the element it can reach through its own ref, not this component.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```

The Rust pair shows the controlled contract: every intent Vue performs locally is a callback here (`on_toggle_play`, `on_seek`, `on_set_volume`, `on_toggle_mute`, `on_cycle_rate`, `on_toggle_fullscreen`), and the host does the work. A controlled `current` below `duration` with `buffered` filled is what makes the seek bar show a played fill and a buffered lane at once; a snapshot never executes any of the handlers it was given.

**Snapshot limit.** A Rust fence renders one still frame: the transport shows the numbers the props carry (`0:42 / 3:00`), the seek bar is disabled when `duration` is zero, and no media element exists behind it. That is the intended contract — the mirror is a pure function of its props — not a broken preview.

## The exposed clock, seek and frame grab

The instance exposes the surface a segment / frame annotation builds on:

- `currentTime` and `duration` — the live clock, in seconds;
- `seekTo(time)` — an absolute seek, clamped to the duration;
- `captureFrame()` — video only: paints the current frame onto a canvas at the element's intrinsic size and resolves a PNG blob (the "original" a frame annotation is drawn on); audio has nothing to paint and resolves `null`; a cross-origin video without CORS taints the canvas and the promise REJECTS with the browser's SecurityError — catch it.
- `media` and `playing` — the raw media element (for what the family does not wrap) and the live play state.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

A frame annotation therefore never needs the raw `<video>`: the player hands over the picture, and the segment span rides on [MediaSlider](./media-slider.md)'s range form.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**Props** — `MediaPlayer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## Accessibility

- Every transport control is a native `<button>`: the play/pause and mute buttons carry a localized `aria-label` ("Play" / "Pause", "Mute" / "Unmute") that changes with the state, and the glyphs are decoration — the label is the whole name.
- Both tracks are `role="slider"` with `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` set from the ratio and an `aria-label` ("Seek", "Volume"). They are rendered with `tabindex="-1"`, so they are **not** in the Tab order: the drag is a pointer or touch gesture, and a keyboard user cannot scrub with the arrow keys. A host that needs keyboard seeking drives the element from its own controls.
- The seek track disables itself while the duration is zero or the bar is `disabled`, so an unloaded stream cannot be scrubbed; the native element's own volume and muted state are what the mute button reflects.
- The elapsed time readout is plain text ("0:42 / 3:00"), not a live region: a screen reader is not spammed every time a second ticks, and the slider's `aria-valuenow` is the programmatic source of position.
- The audio visualizer is a `canvas` with no text alternative and no role; it carries no information the user needs, so its absence from the accessibility tree is correct.
- The fullscreen button only exists for `type="video"` — an audio player has no fullscreen verb to announce.

## Related components

- [MediaControlBar](./media-control-bar.md) — the transport this shell renders at the bottom of both of its shells.
