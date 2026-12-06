---
title: 轮播
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel (legacy)

`Carousel` 是 Rust crate 里的图片 / 内容滑块：一条由你传入的子节点组成的水平滚动轨道、一对箭头按钮、指示点或指示线，以及一个带暂停开关的可选自动播放计时器。它是 crate 里唯一一个幻灯片组件。

本页记录的是一处**旧件迁移面**。`Carousel` 在组件页面出现之前就已在 Rust crate 里定型，它**没有 Vue 孪生**——`packages/vue/src` 不提供 `HkCarousel`，所以 Vue 的 barrel 里没有任何东西导出它。记录这个组件，是为了让 Rust 宿主能继续使用它，也为了让替代方案有一份明确的契约可以迁移；请把它的形状看作已冻结，而不是新轮播的家族范式。

- 幻灯片模型是「轨道的子节点，一个子节点一张幻灯片」：`total` 是片段里子节点的数量，而一个不是元素的子节点（一个文本节点、一个嵌套片段）会破坏这个计数。这就使它成为数据驱动画廊的错误底座——手里有一组图片数组的宿主，最好自己渲染那条条带。
- 必须扛过缓慢或失败加载的单张静图是 [ImagePreview](./image-preview.md)；在页面上全屏打开的单张静图是 [ImageLightbox](./image-lightbox.md)。在泳道里排布的卡片条带是 [Kanban](./kanban.md)。
- 同一个旧件媒体家族里的音频与视频那一半是 [AudioPlayer（旧件）](./audio-player.md) 与 [VideoPlayer（旧件）](./video-player.md)。

## 导入

`Carousel` 是普通函数 `Carousel(CarouselProps { … })`；在 `rsx!` 里元素写法是 `Carousel { … }`。它的子节点就是幻灯片——默认插槽——所以你传入的子节点数量*就是*幻灯片数量。

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

## 幻灯片与轨道

根节点是 `div.hk-carousel`（相对定位、`overflow: hidden`、一个小圆角、一个容器背景）；里面的 `div.hk-carousel-track` 是一条 flex 行，其内联样式是 `-100% × currentIndex` 的 `translateX`。因此轨道的每个子节点都有一张幻灯片的宽度**前提是子节点自己填满轨道**——组件不给幻灯片设任何宽度，这正是那个陷阱：把朴素的一串 `<div>` 变成一堆全宽块，而不是一排卡片。请给每个子节点一个显式宽度，或 `flex: 0 0 100%`。

`autoplay: 0` 时计时器从不武装，所以暂停按钮也不会渲染（`show_pause && autoplay > 0 && total > 1`）。

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

## 箭头、指示器与暂停开关

`show_arrows`（默认 `true`）渲染两个绝对定位的圆形按钮，`‹` 与 `›`，直径 40px，距每侧各 16px 并垂直居中。幻灯片至多一张时两者都 `disabled`。`indicator_type` 选 `Dots`（一排居中、距底部 16px 的 8px 点）、`Line`（一条 4px 通栏）或 `Hidden`；`indicator_position` 提名 `Bottom` / `Top` / `Left` / `Right`，但实际只有 bottom 与 top 到达样式表——left 与 right 会把指示器折叠成隐藏，因为指示器的类是点行或底部的线，那个位置开关对垂直情形没有任何 CSS。

点是真正的 button 元素，携带 `aria-label="Slide {n}"`，幻灯片至多一张时 `disabled`，活动的那一个得到 `hk-carousel-dot-active`。每个点的按压直接写入索引。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## 自动播放、`infinite` 与 `initial_paused`

`autoplay` 是**毫秒间隔**（默认 `5000`；`0` 禁用）。计时器是一个一次性的 `set_timeout`，通过 `use_effect` 重新武装：每次滴答在 `autoplay` 毫秒之后触发，而该 effect 只在间隔、暂停标志或幻灯片数量变化时重跑——**索引变化时它不会**重跑，所以计时器只武装一次，它推进到的那张幻灯片就是那一刻索引所在的那一张。

`infinite` 决定末尾如何：有 `infinite` 时下一个索引回绕，没有时移动在最后一张幻灯片停下——但计时器会持续重新武装，所以一个自动播放、非无限的轮播在抵达末尾之后会永远占着时钟。非循环画廊请设 `autoplay: 0`。

`initial_paused` 播种暂停标志；暂停按钮（只在 `show_pause && autoplay > 0 && total > 1` 时显示）切换它，并在播放与暂停字形之间互换，`aria-label` 为 "Play" / "Pause"。

快照展示的是暂停态：暂停按钮带播放字形与 "Play" 标签。快照从不跑计时器，所以无论间隔说什么，它停着的那张都是第一张。

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## 源码头注记：迁移时不该继承的东西

- **幻灯片没有宽度。** 轨道是你子节点组成的 flex 行，而组件不给他们任何幻灯片宽度；没有填满轨道的子节点会与 `translateX` 的算法错位。这是「自己搭画廊，而不是包一个」的第一大理由。
- **`indicator_position` 部分是惰性的。** `Top` 与 `Bottom` 映射到同一份点行类名列表，而 `Left` / `Right` 把指示器折叠成 `hk-carousel-indicators-hidden`，因为样式表没有垂直指示器规则。
- **`show_slider` 那一类附加项这里没有**——但等价的缺口在：轮播上没有 `class` 或 `style` prop，所以宿主无法不用祖先选择器就给根节点定尺寸或改主题。
- **计时器无视结尾地重新武装。** 没有 `infinite` 时，索引在最后一张幻灯片停住，而超时仍在持续被安排。

<!-- api:start -->
## API

### Rust

**属性** — `Carousel`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## 无障碍

- 箭头只带一个字形（`‹` / `›`），没有 `aria-label`，所以屏幕阅读器会把它们播报两次「button」。点则有名称（"Slide 1"、"Slide 2"），这正是点行成为更可用控件的原因。
- 没有 `role="region"`、没有 `aria-roledescription="carousel"`、也没有 live region：切换幻灯片什么都不播报，而一个没在盯着那条条带的用户不会知道它动了。
- 自动播放是一处动效与内容变化来源，既不尊重减少动效偏好，也不会在悬停或聚焦时自动暂停。在宿主接上自己的暂停之前，传 `initial_paused: true`（或 `autoplay: 0`）是唯一安全的默认值。
- 每张幻灯片就是你渲染的那个东西：如果它是图片，给它真正的 alt 文字；轮播自己不加任何东西。
- 无论是否在屏幕上，幻灯片内容都在 DOM 里（轨道是被平移，而不是被过滤），所以屏幕阅读器会把每张幻灯片都读一遍，而 Tab 顺序会把它们全部走一遍。

## 相关组件

- [ImagePreview](./image-preview.md)——带加载、错误与重试状态的单图格，用于一张图片而不是一条条带。
