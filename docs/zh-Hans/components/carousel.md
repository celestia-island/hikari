---
title: 轮播
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel`（Vue）与 `Carousel`（Rust）是跨 crate 边界的同一个组件：一个图片/内容滑块——一段水平平移的轨道，装着你传入的 children，一对圆形箭头按钮，指示点或指示线，以及带暂停开关的自动播放计时器。它是 crate 里唯一的幻灯片组件，而且是一面旧件对齐的镜子：存在是为了让 Rust 页面与 Vue 页面能画出同一条轨道，而不是为了让新表面选它。

- 幻灯片模型是「轨道的 children，一个 child 一张」：张数就是你传入的 child 数，而组件不给幻灯片设任何宽度——不填满轨道的 child 会破坏 `translateX` 的数学。这使它成为数据驱动画廊的错误底座——手里有一组图片的宿主最好自己渲染这条轨道。
- 一张必须扛过慢加载或加载失败的静态图是 [ImagePreview](./image-preview.md)；在页面上全屏打开的单张静态图是 [ImageLightbox](./image-lightbox.md)。按泳道铺开的一条卡片带是 [Kanban](./kanban.md)。
- 同一旧件媒体族的音频与视频两半是 [AudioPlayer (legacy)](./audio-player.md) 与 [VideoPlayer (legacy)](./video-player.md)。

## 导入

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

两半接收同样八字段的表面。Rust 形态是 `Carousel(CarouselProps { … })`——在 `rsx!` 里是元素形态 `Carousel { … }`——它的 children 就是幻灯片：默认槽，你传入的 child 数量*就是*张数。Vue 形态把同样几个字段拼作 `autoplay`、`showArrows`、`indicatorPosition`、`indicatorType`、`showPause`、`infinite` 与 `initialPaused`，幻灯片放默认槽里。

**[D]** 一处刻意的镜像分岔：Rust 半边数的是 `VNode::Fragment` 的 children，单个非 fragment 的 child（裸元素或文本节点）会数成零张；Vue 半边数的是默认槽的 children——每个 child 都是一张，无论节点种类。给两半喂元素列表，它们就一致。

## 幻灯片与轨道

根是 `div.hk-carousel`（relative、`overflow: hidden`、小圆角、容器背景）；其内 `div.hk-carousel-track` 是一行 flex，内联样式是 `-100% × currentIndex` 的 `translateX`。于是轨道的每个 child 都是一张幻灯片宽，**前提是 child 自己填满轨道**——组件不给幻灯片设宽度，这正是把一串朴素的 `<div>` 变成一叠全宽块而非一排卡片的陷阱。给每个 child 显式宽度或 `flex: 0 0 100%`。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

设 `autoplay: 0` 后计时器永不武装，暂停按钮也不渲染（`show_pause && autoplay > 0 && total > 1`）。

## 箭头、指示器与暂停开关

`show_arrows`（默认 `true`）渲染两个绝对定位的圆形按钮，`‹` 与 `›`，40px 见方，距两侧 16px、垂直居中。至多一张幻灯片时两者都 `disabled`。`indicator_type` 选 `Dots`（底部上方 16px 处的一排居中 8px 按钮）、`Line`（4px 全宽横条——它里面仍装着那排点，因为条带容器只建一次、点被铺进其中，两半皆然）或 `Hidden`；`indicator_position` 提名 `Bottom` / `Top` / `Left` / `Right`，但只有 bottom 与 top 真正到达样式表——left 与 right 把条带折叠成 `hk-carousel-indicators-hidden`，因为指示器类就是点排或底线，位置开关没有竖排情形的 CSS。

点是真实的 button 元素，带 `aria-label="Slide {n}"`，至多一张幻灯片时 `disabled`，激活的一枚带 `hk-carousel-dot-active`。每枚点的按压直接写索引。一处本地化分岔：Vue 半边从目录读条带文案（`hikari::carousel.slideLabel`、`hikari::carousel.play`、`hikari::carousel.pause`），名字跟随页面语言；Rust 半边写英文文字量。箭头字形是裸的 `‹` / `›` 文本，两半都没有可访问名称。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay` 是**毫秒区间**（默认 `5000`；`0` 会连计时器带暂停按钮一起禁掉）。计时器在两半都是**一次性**的：每次武装在 `autoplay` 毫秒后触发、前进**一张**、然后绝不自行重新武装——一次暂停/恢复循环会把它再武装一次。Rust 侧武装它的 effect 只自动追踪暂停标志（区间与张数在那边是被捕获的副本）；Vue 镜像三者都监听，所以区间或张数变化也会让它重新武装——两半之间一条成文的差异。暂停**不会**取消已武装的触发：Rust effect 没有清理（timeout 句柄被弃置），暂停前武装的触发仍会在暂停后落地、多前进一张，然后轮播归于安静。Vue 镜像有意保留这个 quirk；它其余的重新武装点（新区间、新张数、恢复）会先丢掉残留的计时器，所以在飞的触发永远至多一个。

`infinite` 决定触发到尽头时怎么办：带 `infinite` 下一索引会回绕，不带则停在最后一张——但已武装的那次触发照常发生，反复重新武装也只是多几次空操作。不循环的画廊请设 `autoplay: 0`。箭头按钮在两半都无论 `infinite` 与否、两端都回绕。

`initial_paused` 播种暂停标志；暂停按钮（只在 `show_pause && autoplay > 0 && total > 1` 时出现）切换它，并在播放与暂停字形之间交换，带 `aria-label` "Play" / "Pause"（Vue 是上述目录键，Rust 是文字量）。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

快照展示的是暂停态：暂停按钮带播放字形与 "Play" 标签。快照从不运行计时器，所以无论区间是多少，它停在第一张上。

## 源码注记：迁移不得继承什么

- **幻灯片没有宽度。** 轨道是你 children 的一行 flex，组件不给他们任何一张指定宽度；不填满轨道的 child 会漂离 `translateX` 的数学。这是「自建画廊而非包一层」的头号理由。
- **`indicator_position` 部分失效。** `Top` 与 `Bottom` 都映射到同一份点排类列表，`Left` / `Right` 把条带折叠成 `hk-carousel-indicators-hidden`，因为样式表没有竖排指示器规则。
- **每次武装一次触发。** 自动播放计时器每次武装只前进一张，只能靠一次暂停开关重新武装——它不是区间循环——而且暂停不会取消已武装的触发：暂停前武装的触发会晚一张落地。想要持续自动播放的页面自己拥有真正的计时器并驱动索引（本镜像的箭头与点就是写入路径）。
- **轮播没有 `class` 与 `style` prop**：宿主无法不经祖先选择器就给根定尺寸或换主题。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- 箭头只带字形（`‹` / `›`）而没有 `aria-label`（两半皆然），屏幕阅读器会把它们播报成两声「按钮」。点有名字（"Slide 1"、"Slide 2"——Vue 里本地化，Rust 里英文文字量），这正是点排更可用的原因。
- 没有 `role="region"`、没有 `aria-roledescription="carousel"`、没有 live region：切换幻灯片什么都不播报，没盯着轨道的用户不会知道它动过。
- 自动播放是动效与内容变化源，不尊重 reduced-motion 偏好，也没有悬停/聚焦自动暂停。宿主自己接暂停之前，传 `initial_paused: true`（或 `autoplay: 0`）是唯一安全的默认——而且每次武装一次触发的计时器意味着持续运动本来就需要宿主驱动的循环。
- 每张幻灯片就是你渲染的东西：如果是图片，给它真实的 alt 文本；轮播一个都不加。
- 幻灯片内容无论在不在屏上都在 DOM 里（轨道是平移，不是过滤），屏幕阅读器会读每张，Tab 序会走遍所有。

## 相关组件

- [ImagePreview](./image-preview.md) — 带加载、错误与重试态的单图瓦片，用于一张图而非一条带。
- [ImageLightbox](./image-lightbox.md) — 在页面上打开单张图的全屏查看器。
