---
title: 媒体播放器
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer 媒体播放器

- 传输条是 [MediaControlBar](./media-control-bar.md)——播放、跳转、时间、静音、倍速，以及（仅视频）全屏；
- 它下面那两条轨道，在跳转位与音量位各一条，都是 [MediaSlider](./media-slider.md)；
- 音频的视觉是 [MediaVisualizer](./media-visualizer.md)，`type="audio"` 时挂在元素上方，视频则根本不挂。

- 页面要播放媒体、而你想要家族的传输条而不是浏览器自带控件时，用它。
- 如果这个面是"展示一条曲目"而不是"播放点什么"，那它是一张普通卡片而不是本组件；如果这个面是一张图，那是 [HkImageViewer](./image-viewer.md) 的地盘。
- 播放器刻意做得小：一切可交互的东西都住在条与滑块里，所以换掉其中一块并不意味着重写外壳。

## 导入

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue 侧 `src` 与 `type` 必填，`poster` 可选。`type` 是 `"video" | "audio"`，`MEDIA_RATES` 是导出的 `[0.5, 1, 1.25, 1.5, 2]` 预设列表，倍速按钮循环它。Rust 形态是一个普通函数 `MediaPlayer(MediaPlayerProps { … })`，其中的 `type` 写作 `kind: MediaPlayerKind::{Audio, Video}`。

## 两副外壳与元素

`type` 决定外壳。`"video"` 渲染 `<video>` 并带上 `poster`（点击它切换播放），同时在条里显示全屏动词；`"audio"` 在裸 `<audio>` 之上渲染可视化并隐藏全屏按钮，因为全屏是视频动词。根元素带 `hk-media-player` 加上 `--audio` / `--video` 修饰符，元素处于全屏时再加 `is-fullscreen`。

外壳订阅元素自己的 `timeupdate`、`durationchange`、`loadedmetadata`、`volumechange`、`play`、`pause` 与 `ended` 事件，并在卸载时全部解除，所以响应式状态（`playing`、`current`、`duration`、`buffered`、`volume`、`muted`）始终是元素的真相，而不是猜测。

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

`[D]` Rust 只渲染外壳——宿主栈里没有媒体元素，所以那边什么都创建不了、也驱动不了。宿主拥有元素与播放，把状态灌进来；`src` 与 `poster` 是为那个宿主元素携带的，**不会被渲染**。`kind: Video` 时，宿主通过 `stage` 插槽挂上自己的播放面，它落在 Vue 的 `<video>` 所占的同一个 `div.hk-media-player-video` 座位上。全屏同样是宿主侧的事：`is_fullscreen` 是一个 prop，`on_toggle_fullscreen` 请求宿主去执行。

## 播放状态与推导出的数字

条从不接收原始状态；它接收外壳算出的两个推导百分比：`progress = current / duration * 100` 与 `bufferedPct = buffered / duration * 100`，时长为零或未知时两者都为零。Rust 镜像把这两个 computed 导出为 `media_player_progress_pct` 与 `media_player_buffered_pct`——有一处刻意的差别：它们会夹到 `0..=100`，因为受控的 `current` 可能到达一个宿主还没重新读到的时长之外，而元素自己的 `timeupdate` 不会。

`volume` 在写入时夹到 `0..1`，而零音量**就是**静音：`setVolume` 把 `muted` 钉成 `val === 0`。`rate` 来自 `MEDIA_RATES`，`rateIdx` 从 1 开始，所以初始倍速是 `1x`；倍速按钮按列表长度取模循环。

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

上面的音频卡片是一条播到一半、已静音、1.25× 的曲目——真实的 `volumechange` + `timeupdate` 一对事件会交给它的状态。`MEDIA_PLAYER_RATES` 是同一份预设列表的 Rust 写法。

## 把意图接回去

外壳在本地执行自己的意图：它播放与暂停元素，通过写 `currentTime` 跳转，把音量与倍速应用到元素上，并在根元素上切换全屏。条的六个事件直接接到这些本地处理函数上，而播放器本身不声明任何 emit——需要响应播放的宿主，观测它通过自己的 ref 能拿到的那个元素，而不是这个组件。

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

Rust 这一对展示的是受控契约：Vue 在本地执行的每个意图，在这里都是回调（`on_toggle_play`、`on_seek`、`on_set_volume`、`on_toggle_mute`、`on_cycle_rate`、`on_toggle_fullscreen`），由宿主去做事。受控的 `current` 小于 `duration`、且 `buffered` 已经填上，才让跳转条同时显示已播放的填充与已缓冲的轨道；快照从不执行传给它的任何处理函数。

**快照限制。** Rust 围栏渲染的是一帧静止画面：传输条显示 props 携带的数字（`0:42 / 3:00`），`duration` 为零时跳转条处于禁用，背后不存在任何媒体元素。这是有意的契约——镜像只是其 props 的纯函数——而不是坏掉的预览。

## 暴露的时钟、定位与取帧

实例暴露了段落 / 帧标注所依托的能力：

- `currentTime` 与 `duration`——实时时钟，单位秒；
- `seekTo(time)`——绝对定位，夹在时长之内；
- `captureFrame()`——仅视频：把当前帧按元素固有尺寸画到 canvas，返回 PNG blob（帧标注所画的「原图」）；音频无可画之物，返回 `null`；跨源视频未带 CORS 会污染 canvas，promise 以浏览器的 SecurityError **拒绝**——请捕获。
- `media` 与 `playing`——原始媒体元素（用于家族未封装的部分）与实时播放状态。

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

帧标注因此不需要原始 `<video>`：播放器交出画面，段落区间则骑在 [MediaSlider](./media-slider.md) 的区间形态上。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**属性** — `MediaPlayer`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 每个传输控件都是原生 `<button>`：播放/暂停与静音按钮带随状态变化的本地化 `aria-label`（"Play" / "Pause"、"Mute" / "Unmute"），字形只是装饰——标签就是完整的名称。
- 两条轨道都是 `role="slider"`，带 `aria-valuemin="0"`、`aria-valuemax="100"`、由比例算出的 `aria-valuenow` 与 `aria-label`（"Seek"、"Volume"）。它们以 `tabindex="-1"` 渲染，因此**不在** Tab 顺序里：拖动是指针或触摸手势，键盘用户无法用方向键刮擦。需要键盘跳转的宿主，用自己控件驱动元素。
- 时长为零或条处于 `disabled` 时，跳转轨道会自我禁用，所以未加载的流不会被刮擦；静音按钮反映的是原生元素自己的音量与静音状态。
- 已播放时间的读数（"0:42 / 3:00"）是普通文本，不是实时区域：读屏不会每秒滴答一次被刷屏，位置在程序上的来源是滑块自己的 `aria-valuenow`。
- 音频可视化是一个 `canvas`，没有文本替代、没有 role；它不携带用户需要的信息，所以它不出现在无障碍树里是正确的。
- 全屏按钮只对 `type="video"` 存在——音频播放器没有可宣告的全屏动词。

## 相关组件

- [MediaControlBar](./media-control-bar.md) — 这副外壳在两种外壳的底部都渲染的传输条。
