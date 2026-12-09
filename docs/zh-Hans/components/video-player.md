---
title: 视频播放器
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer

Vue 侧的 `HkVideoPlayer` 与 Rust 侧的 `VideoPlayer` 是 crate 边界两侧的同一个组件：一个有边框、带阴影的卡片包着原生 HTML5 video 元素，视频全宽画在黑色底板上，下面挂着浏览器自己的控件。播放条的任何一个方面都不归本库。两侧的 prop 表面是同样的八个字段（`src`、`poster`、`autoplay`、`controls`、`loop_`、`muted`、`class`、`style`）。

- 文件自己的头注释说的与本页一样：它平铺、最小化地包住原生元素，自定义控件属于宿主或第三方播放器。若某个页面需要带章节标记的拖动条、画中画开关或清晰度阶梯，那是围绕着裸 video 元素的宿主工作。
- 带内置加载与错误状态的静图是 [ImagePreview](./image-preview.md)；在页面上全屏打开的静图是 [ImageLightbox](./image-lightbox.md)。它们都不播放媒体。
- 同一对旧件里的音频那一半是 [AudioPlayer（旧件）](./audio-player.md)。

## 导入

`VideoPlayer` 是普通函数 `VideoPlayer(VideoPlayerProps { … })`；在 `rsx!` 里元素写法是 `VideoPlayer { … }`。`#[define_props]` 给每个字段都提供了默认值——`src` 默认空字符串，与下方 API 表所印一致——所以元素写法里任何字段都可以省略；只是没有 `src` 就没有可播的媒体，宿主总会显式传入它。

Rust 形态是普通函数 `VideoPlayer(VideoPlayerProps { … })`；`#[define_props]` 让每个字段都有默认值（`src` 默认空字符串），元素写法里字段都可省略——宿主总会显式传入 `src`。Vue 形态用 Vue 的拼写接收同样的字段：`poster` 在两侧都是普通字符串（Rust 的字段是 `String` 而非 Option——默认的空字符串照样写出属性，大多数浏览器把它读作「无海报」），而 `loop_` 在两侧都保留尾部下划线——`loop` 在 Rust 是关键字，Vue 携带同样的拼写，让两个 prop 名保持同一个。

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

## 框架与视频

根节点是单个 `div.hk-video-player`，视频是它唯一的孩子。样式表给根节点一个容器背景、1px 边框、8px 圆角、`overflow: hidden`（所以视频的角被裁到框架上）以及一层柔和投影；视频是 `width: 100%`、`display: block`，并画在 `#000` 上，这就是为什么两侧带黑边的片子读起来是一条暗带里嵌着一条胶片。没有宽高比 prop：元素采用文件自己的比例，所以同一列里的 16:9 与 4:3 片段会产生不同的高度。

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

## 播放标志

四个标志原样落到原生属性上：`autoplay`（`false`）、`controls`（`true`）、`muted`（`false`）与 `loop_`（`false`——下划线后缀让 Rust 关键字不进入标识符；它喂给的属性是 `loop`）。`controls: false` 时这个表面显示海报或首帧，别的什么都没有：组件不画自己的任何播放提示，所以一个没有海报、又关掉控件的文件看起来就是一张静图。

`muted` 在这里比在音频那里更重要：`autoplay` 的视频只有在静音（或用户已授予播放）时才会被浏览器接纳，所以实际可用的自动播放组合是 `autoplay` 加 `muted`，用户经原生控件取消静音。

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

## 容器逃生口与样式表的作用范围

`class` 追加在 `hk-video-player` 之后，`style` 写到容器上，所以宿主可以限制宽度、通过包装器给框架一个固定宽高比，或加上自己的外边距，而不用分叉样式表。样式表还带两条仅限 WebKit 的规则，用 `--hi-color-bg-elevated` 与 `--hi-color-text-primary` 给原生控制面板（`::-webkit-media-controls-panel`）和两处时间读数重新着色——在 Firefox 上、以及在这些伪元素被暴露之前的 Safari 上，控件保持浏览器自己的颜色，重新着色就是纯粹无效的。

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

## 需要知道的源码缺陷

- **「不支持视频」的提示不是文字。** 渲染在 video 元素内部带了一句 `// Your browser does not support the video tag.` 注释，而它什么也不渲染：老浏览器上读者会看到的那个降级文案是一句源码注释，不是标记。如果那个降级界面重要，得由宿主来写。
- **`title` 不是 prop，也不存在无障碍名称。** 组件根本不提供标签通道，所以视频的无障碍名称来自宿主包装器上的 `aria-label`——元素本身被浏览器播报为一个未命名的「video」。
- **`poster` 是 `String`，不是 `Option<String>`。** 用默认的空字符串时属性照样写出（`poster=""`），多数浏览器把这种情况当作「没有海报」，但读渲染后标记的宿主看到的是一个空属性，而不是它缺席。 两侧的行为一致——如果这行兜底文案重要，由宿主来写。 Vue 半侧出于同样的原因把该字段镜像成普通字符串。

这些是缺陷，不是特性；不要把任何一条带进替代方案。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

**属性** — `VideoPlayer`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 播放条是浏览器的：`controls` 给出一个可键盘操作、会被播报、已本地化的控件，而组件不加标签、不加字幕轨、也不加文字记录。字幕必须作为 `<track>` 子节点编写，而本组件不接受子节点。
- `controls: false` 时视频不可聚焦，也没有任何办法从键盘启动它；那种组合只适合装饰性的 `autoplay` + `muted` 循环。
- `autoplay` + `muted` 的循环符合「不惊吓」的期望；带声音的 `autoplay` 会被浏览器拦截，而在没被拦截的地方则违反这一期望。循环动画也是一种持续运动的动效——请在宿主层面尊重用户的减少动效偏好，因为组件没有对应的开关。
- 框架是一个没有角色的普通 div，所以它不添加任何地标；因此若宿主不提供分组，一组片子就没有分组。

## 相关组件

- [音频播放器](./audio-player.md) —— 同一对旧件媒体组合的音频半件，以同样的方式构建。