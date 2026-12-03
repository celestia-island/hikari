---
title: Image 图片
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image 图片

`Image` 是仅 Rust 一侧的图片原子：一个 `<img>`，由 `fit` 与宽高数值决定尺寸，外面套一个相对定位的盒子，在图片自身的加载事件落定之前承载加载占位。它是普通图片，不是查看器：没有缩放、没有灯箱、没有相机。

本页记录的是一处**旧件迁移面（legacy migration surface）**。`Image` 属于在组件文档体系出现之前就落在 Rust crate 里的那一批组件，设计系统中并没有它的 Vue 对应物——`packages/vue/src` 里没有 `HkImage`，Vue barrel 也就不导出任何同名项，其他页面所描述的共享样式镜像在这里没有对应物。把它写进文档，是为了让 Rust 宿主可以继续使用它，也让将来的替代者有一份明确的契约可以迁移；请把它的形态视为冻结，而不是新图片 UI 的家族范式。

- 最接近的替代是原生 `<img>` 元素：`img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` 就包含了本组件在给定尺寸之后画出的全部内容。
- 元素给不了的是占位：闪动块与图标块是组件自己的东西，只要图片没有报告加载成功就会挂上——而快照永远不会触发 `load`，所以在浏览器完成水合之前，服务端渲染出的 `Image` 就是这个样子。
- 需要灯箱、失败重试或说明文字的图片是另一类活儿，这个原子一概不提供。

## 导入

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` 是普通函数 `Image(ImageProps { … })`；在 `rsx!` 里元素写法是 `Image { … }`。**`src` 与 `alt` 都是必填**：两者都没有生效的默认值，`alt` 上方的 `#[props(default = …)]` 在本内核中不生效，于是生成的 props 结构体把它们存成 `Option<String>`，由组件自己 unwrap。请写成 `src: Some("…".to_string())` 与 `alt: "…".to_string()`——就这两种形状——否则首帧会以「`src` is required but was not provided」panic。直接写字面量字符串（`src: "x"`）是编译错误，不是运行期默认值。

## fit 与尺寸

`fit` 默认是 `Cover`，直接写进 `object-fit`，所以枚举的五个取值就是五个 CSS 关键字（`contain`、`cover`、`fill`、`none`、`scale-down`）；`width`、`height`、`max_width` 是像素数，被写进行内样式，外盒复制 `width`/`height`，让占位盖住与图片相同的区域。`responsive` 会把它们覆盖成 `width: 100%` 与 `height: auto`。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## 加载占位

`placeholder` 决定图片未加载时盖在上面的东西：`Skeleton`（默认，闪动的块）、`Icon`（带 48px 图片字形的表面块）或 `None`。`show_loading` 是这两个可见占位的总开关——设成 `false` 时无论 `placeholder` 说什么都没有占位。加载**出错**之后占位同样继续存在，所以坏 URL 显示的是闪动块，而不是浏览器的碎图标。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## 自适应与应急出口

`responsive` 会给外盒与图片都设上 `width: 100%; height: auto`，这是让图片铺满所在列的做法；`max_width` 仍然生效，所以两者配起来就是一张有上限的流式图片。`class` 追加在 `hk-image` 之后，没有别的效果——外盒的 class 是固定的。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Image`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- `alt` 是必填项，这是契约里好的那一半；它**写了什么**由调用方决定。空 `alt` 表示图片是装饰性的，而组件没有办法告诉作者这个属性没有承载任何含义。
- 占位没有对辅助技术隐藏：图标块画着没有标签的字形，闪动块是个空盒子，所以加载期间读屏会遇到两段不明内容。在意这一点的场合请传 `show_loading: false`。
- 源缺失或损坏时占位会一直留着，而不是播报错误：没有任何东西告诉读屏「这张图永远不会来了」。
- 块内没有可交互、可聚焦的元素，因此不增加 Tab 停靠点；可点击的图片由宿主自己包一层。
- 图片按 `width` 与 `height` 给出的尺寸渲染，且没有 `loading` 属性：一页长图会一次性全部请求；外盒会预留位置，所以它们到达时布局不会跳动。

## 相关组件

- [Typography](./typography.md) —— 文本原子，用于图片旁边需要的说明文字。
- [Link](./link.md) —— 锚点原子，用于宿主把图片包成链接目标时。
- [HkQuote](./quote.md) —— 引用文字块，用于图片加载不了、需要说明原因时。
