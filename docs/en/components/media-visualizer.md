---
title: MediaVisualizer
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer

- Point it at a media element ref and it wires itself: the WebAudio source is created lazily, once per element, and the draw loop rides hikari's shared frame bus rather than a private `requestAnimationFrame`.
- The player is the intended host; mount it alone when a host owns the `<audio>` element and wants the visual without the transport — [MediaControlBar](./media-control-bar.md) is the separate chrome for that case.
- A still waveform image is not this component: this one is a live analyser, and it has nothing to say when nothing is playing.

## Import

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue requires one prop, `mediaRef` — a `Ref<HTMLMediaElement | null>`, not an element. The Rust form is a plain function, `MediaVisualizer(MediaVisualizerProps { … })` whose only data prop is `levels: Vec<u8>`, one byte per frequency bin.

## The canvas and the analyser

In Vue the component renders a single `<canvas class="hk-media-visualizer">`. On the element's `play` event it creates (or reuses) an `AudioContext`, an `AnalyserNode` with `fftSize = 128`, and a `MediaElementAudioSourceNode` from the given element, resumes a suspended context, sizes the backing store to `clientWidth * 2`, and paints with `fillRect`: one bar per bin, height `v * h * 0.85`, hue swept from `200` to `280`, a one-device-pixel gutter between bars. On `pause` and `ended` it stops the loop; on unmount it disconnects the source and analyser and closes the context.

Any failure in that chain — no `AudioContext`, a context that refuses to resume, the analyser creation throwing — is swallowed and the component simply draws nothing. A visual is never allowed to break playback.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` The Rust mirror cannot reproduce the canvas: there is no `AudioContext`, no analyser and no 2D context in the host stack, and a component there cannot own a frame subscription. So the analyser and the loop stay host-side and the mirror takes the **byte frame** as a controlled prop — exactly what `getByteFrequencyData` would have handed the draw loop. Each bin becomes an absolutely positioned `div[data-el="bar"]` carrying the same geometry `fillRect` used, inside a box that gains `position: relative; overflow: hidden` inline so the sheet's rounded corners still clip the bars.

## Frames, bins and the stopped state

`levels` is `frequencyBinCount` bytes — 64 for the default `fftSize` of 128, which `media_visualizer_bin_count(128)` returns and `MEDIA_VISUALIZER_FFT_SIZE` names. A level of 255 is a full-height bar at 85% of the box; 0 is a flat bar at the baseline; the hue depends only on the bin's index, so the sweep has the same shape on every frame.

An empty `levels` is the stopped state: the box renders with no bars, which is what a cleared canvas shows in Vue.

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

The first box is a frame shaped like a real spectrum — rising, flat-top, falling — and the second is the stopped state beside it. Neither executes anything; the numbers are the whole input.

## Sizing and the frame loop

Vue owns the canvas's own geometry: it measures `clientWidth` on each start and doubles it for the backing store, which keeps the bars crisp on HiDPI screens. It also shares the animation bus's lifecycle: when the bus idles out, this draw loop goes with it, so a paused or scrolled-away player costs nothing. The Rust box has no backing store and no loop — `fft_size` survives only as the public constants and the bin-count helper.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
        }
    }
}
```

Two visualizers, each bound to its own element in Vue and each fed its own frame in Rust: the source node is created once **per element**, so a page never re-parents one element's audio into a second analyser. A loud frame over a quiet one is a host's own sampling, and the mirror is a pure function of the frame — the host owns the sampling rate as much as the values. **Snapshot limit.** A Rust fence draws the still frame of one frame; there is no animation, no analyser behind it, and nothing in the snapshot executes a handler — that is the contract, not a missing feature.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**Props** — `MediaVisualizer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## Accessibility

- The visual is decorative in both forms: Vue's `<canvas>` has no text alternative, no role and no `aria-label`, and the mirror's bar box is a plain `div` of empty children. Nothing about the spectrum is announced, because nothing about it changes what the user can do.
- It carries no interactive part: no focus, no Tab stop, no pointer target. A user who cannot see the bars loses styling, not information — the elapsed time and the play state live in [MediaControlBar](./media-control-bar.md).
- Bars are spaced by a `calc(… - 1px)` gutter rather than by a visual gap only, so the chart stays legible at forced-colours settings and at high zoom, where the hue sweep is flattened to one colour per bin.
- Reduced-motion preferences are respected by the drawn content only: when nothing plays, the box is empty; a host that samples a static frame should avoid re-rendering it at frame rate, because a constantly repainting decorative chart is noise for motion-sensitive users.

## Related components

- [MediaPlayer](./media-player.md) — the shell that binds this visual to its own media element for audio playback.
