---
title: 媒体可视化
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer 媒体可视化

- 把它指向一个媒体元素的 ref，它自己接好线：WebAudio 源是惰性构建的、每个元素只建一次，而绘制循环乘在 hikari 共享的帧总线上，而不是私有的 `requestAnimationFrame`。
- 播放器是预期的宿主；当宿主拥有 `<audio>` 元素、只想要视觉而不要传输条时，单独挂载它——那种情况下的装饰是 [MediaControlBar](./media-control-bar.md)。
- 一张静止的波形图不是这个组件：它是一台实时分析器，什么都不在播放时它无话可说。

## 导入

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue 需要一个 prop，`mediaRef`——一个 `Ref<HTMLMediaElement | null>`，不是元素。Rust 形态是一个普通函数 `MediaVisualizer(MediaVisualizerProps { … })`，它唯一的数据 prop 是 `levels: Vec<u8>`，每个频段一个字节。

## 画布与分析器

在 Vue 里组件渲染单个 `<canvas class="hk-media-visualizer">`。在元素的 `play` 事件上，它创建（或复用）一个 `AudioContext`、一个 `fftSize = 128` 的 `AnalyserNode`，以及一个取自给定元素的 `MediaElementAudioSourceNode`，恢复被挂起的上下文，把后备存储尺寸设成 `clientWidth * 2`，然后用 `fillRect` 绘制：每个频段一根柱，高度 `v * h * 0.85`，色相从 `200` 扫到 `280`，柱之间留一个设备像素的沟。在 `pause` 与 `ended` 上停掉循环；卸载时断开源与分析器并关闭上下文。

那条链里任何失败——没有 `AudioContext`、上下文拒绝恢复、分析器构造抛错——都被吞掉，组件只是什么都不画。视觉永不被允许打断播放。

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

`[D]` Rust 镜像无法复现画布：宿主栈里没有 `AudioContext`、没有分析器、没有 2D 上下文，而那里的组件无法持有帧订阅。所以分析器与循环留在宿主侧，镜像把**字节帧**当作受控 prop 收下——正是 `getByteFrequencyData` 会交给绘制循环的东西。每个频段变成绝对定位的 `div[data-el="bar"]`，携带与 `fillRect` 相同的几何，装在一个内联获得 `position: relative; overflow: hidden` 的盒子里，好让样式表的圆角仍然裁住这些柱。

## 帧、频段与停止态

`levels` 是 `frequencyBinCount` 个字节——对默认 `fftSize` 128 来说是 64，由 `media_visualizer_bin_count(128)` 返回，由 `MEDIA_VISUALIZER_FFT_SIZE` 命名。255 的取值是盒子高度 85% 的满高柱；0 是贴着基线的平柱；色相只取决于频段的序号，所以那一抹色扫在每一帧上形状都相同。

空的 `levels` 就是停止态：盒子渲染时没有柱，这正是 Vue 里被清空的画布所显示的。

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

第一个盒子是一帧形如真实频谱的数据——上升、平顶、下降——第二个是它旁边的停止态。两者都不执行任何东西；这些数字就是全部输入。

## 尺寸与帧循环

Vue 拥有画布自己的几何：它在每次启动时量 `clientWidth` 并为后备存储加倍，这让柱在高分屏上保持锐利。它也共享动画总线的生命周期：总线闲置下来时，这个绘制循环随之而去，所以暂停或滚出视野的播放器不花任何成本。Rust 盒子没有后备存储也没有循环——`fft_size` 只以公开常量与频段计数辅助函数的形式存活。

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

两个可视化，在 Vue 里各自绑到自己的元素，在 Rust 里各自喂入自己的帧：源节点是**每个元素**建一次，所以一页永远不会把一个元素的音频重新父接到第二个分析器上。响的一帧叠在安静的一帧之上是宿主自己的采样，而镜像只是帧的纯函数——采样率与取值一样归宿主所有。**快照限制。** Rust 围栏画一帧的静止画面；背后没有动画、没有分析器，快照里也没有任何东西执行处理函数——那是契约，不是缺失的功能。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**属性** — `MediaVisualizer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## 无障碍

- 视觉在两种形态里都是装饰性的：Vue 的 `<canvas>` 没有文本替代、没有 role、没有 `aria-label`，而镜像的柱盒是一堆空子节点的朴素的 `div`。频谱的任何东西都不被宣告，因为它的任何东西都不改变用户能做什么。
- 它不带可交互的部分：没有焦点、没有 Tab 停靠点、没有指针目标。看不到柱的用户失去的是样式，不是信息——已播放时间与播放状态住在 [MediaControlBar](./media-control-bar.md) 里。
- 柱靠 `calc(… - 1px)` 的沟分开，而不只是视觉间隙，所以图表在强制颜色设置与高倍缩放下仍然可读，那里色相扫被压成每频段一种颜色。
- 减少动效偏好只被绘制内容尊重：什么都不播放时盒子是空的；采样一帧静态画面的宿主应避免按帧率重渲染它，因为一张持续重绘的装饰图表对动效敏感的用户就是噪音。

## 相关组件

- [MediaPlayer](./media-player.md) — 在音频播放时把这个视觉绑到自己媒体元素上的外壳。
