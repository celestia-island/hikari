---
title: MediaControlBar
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar

- Mount it when the host already owns the media element and wants the family's chrome; mount [MediaPlayer](./media-player.md) when the host does not want to own anything.
- The seek and volume tracks are both [MediaSlider](./media-slider.md) — this bar is the only place the library composes them itself.
- A bar with no player under it is still useful: a scrubber over a server-side stream cursor, a preview of a "muted by default" policy, a read-only progress display.

## Import

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

The Rust form is a plain function, `MediaControlBar(MediaControlBarProps { … })`, and the Vue helper `formatMediaTime` is exported as `format_media_time` — both format `mm:ss` with an unpadded minute and an always-two-digit second, and both format a non-finite or negative input as `0:00`.

## The transport row

The row is one flex line: the play button (named "Play" or "Pause" depending on `playing`), the seek track with `progress / 100` as its ratio and `bufferedPct / 100` as its secondary fill, the `current / duration` readout, the volume group (mute button plus a small track at `muted ? 0 : volume`), the speed button whose visible text is `{rate}x`, and — only when `showFullscreen` — the fullscreen toggle. Every control is a native `<button>` with a localized `aria-label`; the glyphs are decoration.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```

`[D]` The two forms draw the same `.hk-btn*` / `.hk-media-*` markup and, since the glyph-data swap, the same lucide geometry: Vue uses `lucide-vue-next` nodes and the mirror uses the crate's typed `MdiIcon` set — whose packed bodies carry lucide geometry — inside a bare `span.hk-icon` whose `<svg>` carries explicit `width`/`height`, so the button order, the classes, the glyph shapes and the sizes all match. `format_media_time` in Rust reproduces `formatMediaTime` exactly, including the `0:00` floor.

## Disabled, muted and the seek floor

The seek track disables itself when `disabled` is set **or** the duration is `<= 0` — an unloaded stream cannot be scrubbed, and a live stream with no known length must not pretend it can. The volume track never disables, but it shows zero while `muted` is on, so muting pins the visible level without destroying the remembered volume. The speaker glyph follows `muted || volume === 0`.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```

The second bar is Vue's own "zero volume is muted" rule arriving from the other side: the player pins `muted` when the volume hits zero, so `volume: 0` and `muted: true` travel together and the crossed-out speaker is what the user sees.

## Wiring the intents

Every control emits and does nothing else. `togglePlay`, `seek(ratio)`, `setVolume(v)`, `toggleMute`, `cycleRate` and `toggleFullscreen` are one-way intents — the host applies them to its own element and feeds the new state back through the props on the next render. That is what makes the bar usable over a controller the bar has never heard of.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```

Each Rust handler is a `move` closure of its own, handed over as `Some(event_handler(…))`; inside the bar the same `Callback` is cloned per listener before it is stored, which is why the mirrored player can forward one intent into both the bar and its own element state without the first consumer consuming it.

**Snapshot limit.** The Rust fence renders one still frame from the props it was given; no handler runs, so the `seek` callback above never fires in the snapshot. A bar rendered with `duration: 0` shows a disabled seek track, which is the honest resting state rather than a bug in the preview.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**Props** — `MediaControlBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## Accessibility

- Each button is a native `<button type="button">` whose accessible name is its localized `aria-label` — "Play" / "Pause", "Mute" / "Unmute", "Playback speed", "Fullscreen" / "Exit fullscreen" — and the glyph inside is `aria-hidden`.
- Both tracks are `role="slider"` with `aria-valuemin="0"`, `aria-valuemax="100"` and an `aria-valuenow` computed from the ratio, named "Seek" and "Volume". They carry `tabindex="-1"`, so they are reachable by pointer but **not** by Tab; a keyboard user can press the buttons but cannot scrub.
- The speed button's visible text (`1.25x`) is not its accessible name: the label is the localized "Playback speed", so the action is announced rather than the value. A screen reader user learns the value from the readout on the next render.
- The elapsed/total text is a plain span, not a live region — it changes every second during playback and announcing each tick would make the bar unusable with a screen reader.
- `disabled` is applied per control: the seek track disables itself on an unknown duration, so the button row above it stays live — an unloaded stream still has a play button.
- The fullscreen button appears only when `showFullscreen` is set, which the player does for video only; an audio bar therefore has no fullscreen affordance to confuse a keyboard walk.

## Related components

- [MediaPlayer](./media-player.md) — the shell that owns the element and renders this bar under both of its modes.
