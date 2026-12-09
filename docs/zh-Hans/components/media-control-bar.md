---
title: 媒体控制栏
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar 媒体控制栏

- 宿主已经拥有媒体元素、只想要家族的装饰时挂载它；宿主什么都不想拥有时挂载 [MediaPlayer](./media-player.md)。
- 跳转轨道与音量轨道都是 [MediaSlider](./media-slider.md)——这条栏是本库唯一自己组合它们的地方。
- 底下没有播放器的栏仍然有用：一条跑在服务端流游标上的刮擦条、一次"默认静音"策略的预览、一份只读的进度显示。

## 导入

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

Rust 形态是一个普通函数 `MediaControlBar(MediaControlBarProps { … })`，而 Vue 的辅助函数 `formatMediaTime` 以 `format_media_time` 导出——两者都格式化成 `mm:ss`，分钟不补零、秒总是两位，非有限或负的输入都格式化成 `0:00`。

## 传输行

这一行是一条 flex 线：播放按钮（根据 `playing` 名为 "Play" 或 "Pause"）、以 `progress / 100` 为比例、以 `bufferedPct / 100` 为次级填充的跳转轨道、`current / duration` 读数、音量组（静音按钮加一条取值 `muted ? 0 : volume` 的小轨）、可见文本为 `{rate}x` 的倍速按钮，以及——只在 `showFullscreen` 时——全屏开关。每个控件都是带本地化 `aria-label` 的原生 `<button>`；字形是装饰。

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

`[D]` 两种形态画的是同样的 `.hk-btn*` / `.hk-media-*` 标记，且自字形数据交换起画的是同样的 lucide 几何：Vue 用 `lucide-vue-next` 节点，镜像用 crate 的类型化 `MdiIcon` 集（其打包本体携带 lucide 几何），装在裸 `span.hk-icon` 里、`<svg>` 带显式 `width`/`height`，所以按钮顺序、类、字形形状与尺寸全部一致。Rust 里的 `format_media_time` 精确复现 `formatMediaTime`，包括 `0:00` 下限。

## 禁用、静音与跳转下限

跳转轨道在 `disabled` 被设或时长为 `<= 0` 时自我禁用——未加载的流无法被刮擦，而没有已知长度的直播流绝不能假装可以。音量轨道从不禁用，但在 `muted` 打开时显示为零，所以静音把可见音量钉住而不摧毁记住的音量。喇叭字形跟随 `muted || volume === 0`。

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

第二条栏是 Vue 自己的"零音量即静音"规则从另一侧抵达：播放器在音量归零时把 `muted` 钉住，所以 `volume: 0` 与 `muted: true` 一起传播，用户看到的正是被划掉的喇叭。

## 接上意图

每个控件只发事件，别的什么都不做。`togglePlay`、`seek(ratio)`、`setVolume(v)`、`toggleMute`、`cycleRate` 与 `toggleFullscreen` 都是单向意图——宿主把它们应用到自己元素上，并在下一次渲染时通过 props 把新状态喂回来。这就是这条栏能用在一条它从未听说过的控制器之上的原因。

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

每个 Rust 处理函数都是它自己的 `move` 闭包，以 `Some(event_handler(…))` 交出；在栏内部，同一个 `Callback` 在存储之前会为每个监听器克隆一次，这就是镜像播放器能把一个意图同时转发进栏与它自己的元素状态、而第一个消费者不会把意图消耗掉的原因。

**快照限制。** Rust 围栏从给它的 props 渲染一帧静止画面；没有任何处理函数运行，所以上面的 `seek` 回调在快照里永不触发。以 `duration: 0` 渲染的栏显示禁用的跳转轨道，那是诚实的静止状态，而不是预览里的 bug。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

**事件**

| 事件 | 载荷 |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**属性** — `MediaControlBar`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 每个按钮都是原生 `<button type="button">`，无障碍名称是它本地化的 `aria-label`——"Play" / "Pause"、"Mute" / "Unmute"、"Playback speed"、"Fullscreen" / "Exit fullscreen"——里面的字形带 `aria-hidden`。
- 两条轨道都是 `role="slider"`，带 `aria-valuemin="0"`、`aria-valuemax="100"` 与由比例算出的 `aria-valuenow`，名为 "Seek" 与 "Volume"。它们带 `tabindex="-1"`，所以指针能触及，但**不能**用 Tab 触及；键盘用户可以按按钮，却无法刮擦。
- 倍速按钮的可见文本（`1.25x`）不是它的无障碍名称：标签是本地化的 "Playback speed"，所以被宣告的是动作而不是取值。读屏用户从下一次渲染的读数里得知取值。
- 已播放/总时长文本是普通 span，不是实时区域——它在播放中每秒都变，宣告每一次滴答会让这条栏在读屏下无法使用。
- `disabled` 是逐控件应用的：跳转轨道在时长未知时自我禁用，所以它上方的按钮行仍然可用——未加载的流仍然有播放按钮。
- 全屏按钮只在设了 `showFullscreen` 时出现，播放器只对视频设它；所以音频栏上没有会令键盘行走困惑的全屏可供性。

## 相关组件

- [MediaPlayer](./media-player.md) — 拥有元素、并在两种模式下都渲染这条栏的外壳。
