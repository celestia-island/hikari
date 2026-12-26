---
title: MediaSlider
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider

- Reach for it directly when a value is a position in time or a level, and the visual grammar should match the player: a scrubber over a server-side stream cursor, a preview at a fixed ratio, a read-only fill.
- For a general-purpose numeric slider with a form label and keyboard arrows, the library has its own slider; this track is tuned for media — no label row, no tick marks, and a rail geometry built around a 12px thumb.
- The bar that composes it is [MediaControlBar](./media-control-bar.md); the visualizer that sits above the audio player is [MediaVisualizer](./media-visualizer.md).

## Import

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue requires `ratio`; `ratioEnd`, `buffered`, `disabled`, `ariaLabel` and `size` are optional. The Rust form is a plain function, `MediaSlider(MediaSliderProps { … })`, where `size` is `MediaSliderSize::{Md, Sm}` (md is the default) and `ratio` defaults to `0.0` because every Rust prop must be constructible without arguments.

## The rail and the two fills

The drawable rail is inset by the thumb radius — 6px, because the thumb is 12px at every size — at each end, through the inline `--hk-media-slider-rail-inset` variable. That is what makes a thumb parked at 0 or 1 rest **on** the rail's cap instead of hanging off it, and both fills are pills with rounded caps matching the rail at both ends.

The fill and the buffered lane are drawn as `calc(F% - Npx)` and the thumb as `calc(F% ± Npx)` — a linear expansion of `inset + (100% - 2·inset)·f` that keeps the geometry exact without layout reads.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

The four tracks above are the ends and one interior point: buffered-and-played, played only, parked at the end, parked at the start. Nothing is clamped on render — Vue paints `ratio * 100`% verbatim and leaves clamping to the pointer path and to the owning player — so a ratio outside `0..1` must be fixed by the caller, not by this component.

## Size, disabled and the accessible value

`size` is `"md"` (the seek bar's height) or `"sm"` (the volume ladder's); it lands as `data-size` on the root and the sheet does the rest. `disabled` adds `is-disabled` and makes every pointer handler inert. `ariaLabel` names the track — the bar passes "Seek" or "Volume" — and the value is always exposed as a percentage: `aria-valuenow` is `Math.round(ratio * 100)` between `aria-valuemin="0"` and `aria-valuemax="100"`.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` The Rust track adds one prop Vue does not have: `instance_key` registers the drag in a module-level set, so two sliders on one page never share a drag — a seek drag sliding over the volume bar must not emit volume ratios. Vue does not need it because each instance keeps its own flag in a closure.

## Dragging, and where the pointer can go

Vue captures the pointer on press and tracks `pointermove` / `pointerup` / `pointercancel` on `window`, so a drag that leaves the track keeps emitting until release. The mirror binds the **mouse** family on the root (`mousedown` / `mousemove` / `mouseup`), because a component there cannot own window listeners; the consequences are stated rather than hidden: a drag that leaves the track stops emitting until the pointer returns, a release outside the track is recovered from the button state (`buttons == 0` ends the drag), and a touch screen produces no `mousemove` sequence, so **touch dragging is unavailable** — a tap still seeks.

The resulting ratio is computed from the measured rail, not from the ratio of the element's width: `ratioFrom(clientX)` in Vue, `media_slider_ratio_from_pointer` in Rust, both clamping into `0..1` and both answering nothing for a rail too thin to measure instead of inventing a position.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio` fires on the press itself and then continuously while dragging, so the host can scrub live. `ratio` is controlled in both forms: the slider never moves its own fill, it reports the ratio and the host writes it back — which is also why the Rust pair's `on_update_ratio` above is the whole interaction contract.

**Snapshot limit.** A Rust fence draws the still frame of the ratio it was handed and runs nothing; the `on_update_ratio` closure in the pair above is never invoked, and a snapshot cannot show a drag in progress.

## Range form: two thumbs over a span

Pass `ratioEnd` and the track becomes a range: a lighter selection band replaces the fill, and two focusable thumbs — "start" and "end" — appear at `ratio` and `ratioEnd`. Dragging a thumb never crosses the other: the start pins at the end, the end pins at the start. A press on the track grabs the nearer end. Arrow keys step the focused end by 5% (1% with Shift). Omit `ratioEnd` and the single-thumb contract above is untouched.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

This is the shape a media segment rides on (a `from–to` span with a note); the player exposes the clock the two ends are read against — see [MediaPlayer](./media-player.md).

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**Props** — `MediaSlider`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## Accessibility

- The single track's root is `role="slider"` with `aria-valuemin="0"`, `aria-valuemax="100"` and `aria-valuenow` derived from the ratio, named by `ariaLabel` when one is passed and nameless otherwise — always pass a label. In the range form the root is `role="group"` and the values live on the two thumbs.
- `tabindex` is `-1` on the single track: it is a pointer surface, **not** a Tab stop, and it has no arrow-key stepping. In the range form the two thumbs ARE Tab stops (`tabindex="0"`, `role="slider"`) and take the arrow keys — unless `disabled`, which drops both. A keyboard user otherwise reaches the same intent through the owning bar's buttons, or through the host's own controls.
- `disabled` is expressed through the `is-disabled` class plus inert handlers; a `div` has no native disabled state and the component sets no `aria-disabled`, so a screen reader hears the track as enabled — a host that disables a track should also explain why beside it.
- The buffered lane is decorative: it carries no text, no role and no accessible name, so a screen reader hears the played position only — which is the position the user controls.
- On the single track the thumb is decoration drawn by the sheet — no role, no name, no value (the track carries them); the value the user hears is the `aria-valuenow` percentage, not the pixel geometry. In the range form both thumbs are real `role="slider"` controls carrying their own names and values.

## Related components

- [MediaControlBar](./media-control-bar.md) — the transport that mounts this track twice, as the seek bar and as the volume ladder.
