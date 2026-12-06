---
title: 音频播放器
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer (legacy)

`AudioPlayer` 是仅 Rust 的媒体卡片：一张可选的封面图挨着可选的标题与艺术家，压在一个带浏览器原生控件、HTML5 `<audio>` 元素之上。它是在 Rust 页面上显示「这里有一条音轨」的最小东西。

本页记录的是一处**旧件迁移面**。`AudioPlayer` 在组件页面出现之前就已在 Rust crate 里定型，它**没有 Vue 孪生**——`packages/vue/src` 不提供 `HkAudioPlayer`，所以 Vue 的 barrel 里没有任何东西导出它，其他页面所描述的那份共享镜像样式表在这里也没有对应物。记录这个组件，是为了让 Rust 宿主能继续使用它，也为了让替代方案有一份明确的契约可以迁移；请把它的形状看作已冻结，而不是新音频 UI 的家族范式。

- 整个播放器就是一个 audio 元素：播放控制、跳转、音量与已播时间是浏览器的，不是本库的。若某个页面需要自定义播放条（一个拖动条、一段波形、一排音量阶梯），那是围绕着裸 audio 元素的宿主标记，而不是本组件的某个 prop。
- 在列表里作为一个条目渲染的音轨——一行带封面、标题和时长——是列表行，不是这张卡片。Vue 侧的静图家族见 [ImagePreview](./image-preview.md)（带加载与错误状态的图片格）与 [ImageLightbox](./image-lightbox.md)（整窗查看）。
- 本 crate 同样仍然携带的裸 canvas 元素是 [Canvas（旧件）](./canvas.md)；两者的姿态相同，都是「包住一个原生元素」。

## 导入

`AudioPlayer` 是普通函数 `AudioPlayer(AudioPlayerProps { … })`；在 `rsx!` 里元素写法是 `AudioPlayer { … }`。除 `src` 与 `size` 之外每个字段都有默认值——`AudioPlayerProps` 是属性结构体，所以省略一个必填字段是构建错误，而不是运行期的意外。`src` 是媒体 URL，`size` 是 `AudioPlayerSize::Small` / `::Medium` / `::Large` 之一。

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

## 封面、标题与艺术家

页头行总是渲染；它的两半各自按条件渲染。`cover` 是一个图片 URL，会在一个固定方形盒子里变成图片元素，alt 文字取自 `title`，回退到字面量 `"Audio cover"`。`title` 与 `artist` 是信息列里的两行文字；各自只在存在时渲染，所以两者都没有的播放器会在播放条上方显示一条空的页头带，而不是完全没有页头。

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

- **`loop_` 并不干净地到达那个属性。** 渲染写的是 `r#loop: props.loop_`，也就是原始标识符 `r#loop` 紧跟着 props 字段 `loop_`，而样式表从没把任何一个读回来。在快照证明那个属性存在之前，把 `loop_: true` 当作未经证实；必须循环的宿主应当自己持有那个 audio 元素。
- **`size` 只改变类名列表，而样式表的尺寸规则作用域限定在容器自己的类上。** `Sm` / `Md` / `Lg` 是通过 `.hk-audio-player-sm` 之类的后代规则改变 `max-width` 与页头度量的，所以一个在容器上覆盖 `class` 的宿主会同时保留尺寸类和覆盖——但一个只改 `style` 的宿主会得到该尺寸的度量，却拿不到任何宽度。
- **`style` 只是容器属性。** 没有逐部件的样式钩子；封面盒与两行文字完全由样式表定尺寸。

<!-- api:start -->
## API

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

- 播放条是浏览器自己的 `<audio controls>` 控件：它可键盘操作、由浏览器播报、由浏览器本地化，而本组件不给它加任何标签。`controls: false` 时该元素根本无法聚焦。
- 封面图的 alt 文字取自 `title`，回退到通用的 `"Audio cover"`。因此装饰性封面会被播报成音轨名——图片纯属装饰时请不要传 `cover`，或者接受这个重复的名称。
- `title` 与 `artist` 是普通 `div`，不是标题，所以卡片不给页面添加任何大纲条目。
- `autoplay` 与 `muted: false` 组合会被所有现代浏览器的自动播放策略拦截；常见的可用组合是 `autoplay` 加 `muted`，让用户经原生控件取消静音。

## 相关组件

- [Canvas（旧件）](./canvas.md)——本 crate 里另一个包住单个原生元素的旧件包装器。
