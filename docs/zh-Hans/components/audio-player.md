---
title: 音频播放器
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer

Vue 侧的 `HkAudioPlayer` 与 Rust 侧的 `AudioPlayer` 是 crate 边界两侧的同一个组件：一张可选封面图挨着可选标题与艺术家的媒体卡片，压在一个带浏览器原生控件的 HTML5 `<audio>` 元素上。它是页面上展示「这里有一首曲子」的最小组件。两侧的 prop 表面是同样的十一个字段（`src`、`title`、`artist`、`cover`、`autoplay`、`controls`、`loop_`、`muted`、`size`、`class`、`style`），而且哪一侧都不拥有传输控件：播放、跳转、音量与已过时间都是浏览器的，不是库的。

- 整个播放器就是一个 audio 元素：播放控制、跳转、音量与已播时间是浏览器的，不是本库的。若某个页面需要自定义播放条（一个拖动条、一段波形、一排音量阶梯），那是围绕着裸 audio 元素的宿主标记，而不是本组件的某个 prop。
- 在列表里作为一个条目渲染的音轨——一行带封面、标题和时长——是列表行，不是这张卡片。Vue 侧的静图家族见 [ImagePreview](./image-preview.md)（带加载与错误状态的图片格）与 [ImageLightbox](./image-lightbox.md)（整窗查看）。
- 两半都出货的裸 canvas 元素是 [Canvas](./canvas.md)；两者的姿态相同，都是「包住一个原生元素」。

## 导入

`AudioPlayer` 是普通函数 `AudioPlayer(AudioPlayerProps { … })`；在 `rsx!` 里元素写法是 `AudioPlayer { … }`。`#[define_props]` 给每个字段都提供了默认值——`src` 默认空字符串、`size` 默认 `AudioPlayerSize::Medium`，与下方 API 表所印一致——严格说没有必填字段；实际使用中宿主总会显式传 `src`（空字符串什么都播不了），通常也传 `size`。`src` 是媒体 URL，`size` 是 `AudioPlayerSize::Small` / `::Medium` / `::Large` 之一。

Rust 形态是普通函数 `AudioPlayer(AudioPlayerProps { … })`，`#[define_props]` 让每个字段都有默认值（`src` 默认空字符串、`size` 默认 `AudioPlayerSize::Medium`），没有严格意义的必填字段——宿主通常会显式传入 `src` 和 `size`。Vue 形态用 Vue 的拼写接收同样的字段：`title`、`artist`、`cover` 是 Rust 读 `Option<String>` 之处的普通字符串（空字符串就是两侧的「缺省」），`size` 是小写的档位名（`"small"` / `"medium"` / `"large"`，Rust 枚举是 `AudioPlayerSize::Small` / `::Medium` / `::Large`），而 `loop_` 在两侧都保留尾部下划线——`loop` 在 Rust 是关键字，Vue 携带同样的拼写，让两个 prop 名保持同一个。

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

## 封面、标题与艺术家

页头行总是渲染；它的两半各自按条件渲染。`cover` 是一个图片 URL，会在一个固定方形盒子里变成图片元素，alt 文字取自 `title`，回退到字面量 `"Audio cover"`。`title` 与 `artist` 是信息列里的两行文字；各自只在存在时渲染，所以两者都没有的播放器会在播放条上方显示一条空的页头带，而不是完全没有页头。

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

## 尺寸

`size` 选择类名列表里改变卡片 `max-width` 与页头度量的那三分之一：`Small` 宽 280px、封面 48px、页头内边距 12px，`Medium` 宽 360px、封面 64px、内边距 16px，`Large` 宽 480px、封面 80px、内边距 20px。标题与艺术家的字号也随之抬升。宽度是容器上的 `max-width`，所以卡片在窄列里仍会收缩。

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

## 播放标志、`loop_` 与 class/style 逃生口

四个播放标志映射到原生属性：`autoplay`（`false`）、`controls`（`true`）、`muted`（`false`）与 `loop_`（`false`，因为 `loop` 是 Rust 关键字而带了下划线后缀——它写出的属性是 `loop`）。把 `controls` 关掉会留下一个**完全没有用户可达播放条**的播放器：组件里没有任何东西画播放按钮，所以只有从外部驱动该元素的宿主才能让它开始。

`class` 追加在尺寸类之后，`style` 写到容器上，所以宿主可以为某一个实例改主题或改尺寸而不必分叉样式表。样式表读取 `--hi-*` 变量族，卡片上是 `--hi-color-bg-container` / `--hi-surface`，两行文字上是 `--hi-text-primary` / `--hi-text-secondary`。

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

## 需要知道的源码缺陷

这里有三个问题出在组件本身。列出来是为了让迁移能把它们钉死，而不是当成该照抄的行为：

- **[RESOLVED 2026-12-17] Rust 侧的 `loop_` 到不了属性上。** Rust 渲染写的是 `r#loop: props.loop_`——裸标识符 `r#loop` 紧跟 prop 字段 `loop_`——而样式表两者都不回读。在快照真正显示该属性之前，把 Rust 半侧的 `loop_: true` 当作未证实；需要循环的宿主应当自己持有 audio 元素。Vue 半侧用宿主的方式绑定同一个开关，所以 loop 属性只在那一侧得到证实。 **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

**属性** — `AudioPlayer`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 封面图的 alt 文本取自 `title`，缺省时落到通用封面文案（Vue 半侧是 `hikari::audioPlayer.coverAlt`，Rust 半侧是英文字面量）。因此纯装饰性的封面会被读成曲名——图像只是装饰时就不要传 `cover`，或者接受这个重复的名字。

## 相关组件

- [视频播放器](./video-player.md) —— 同一对媒体组合的视频半件，以同样的方式构建。

- [Canvas](./canvas.md)——另一个包住单个原生元素的包装器，在两半上镜像（`HkCanvas` / `Canvas`）。
