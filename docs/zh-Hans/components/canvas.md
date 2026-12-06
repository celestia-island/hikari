---
title: 画布
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas (legacy)

`Canvas` 是 Rust crate 里最薄的一层包装：一个 canvas 元素，带 `width` 与 `height` 属性，以及可选的 class 与 style。它什么都不画、不拥有上下文、不跑循环——它是宿主可以在其上调用 `getContext("2d")` 的一个盒子。

本页记录的是一处**旧件迁移面**。`Canvas` 在组件页面出现之前就已在 Rust crate 里定型，它**没有 Vue 孪生**——`packages/vue/src` 不提供 `HkCanvas`，所以 Vue 的 barrel 里没有任何东西导出它。记录它是为了让 Rust 宿主能继续使用它；新表面若需要在内容之上有一台相机，应当用 [NodeCanvas](./node-canvas.md)，它的 `canvas.hk-node-canvas-canvas` 层就是同一个想法，只是相机、连线层与浮层都已经接好。

- 文件名承诺的比它交付的多：`basic/canvas.rs` 的标题写着「Canvas component with requestAnimationFrame integration」，但 prop 与渲染都从不提 `requestAnimationFrame`。没有帧回调、没有模式开关、没有 resize 观察者——只有那个元素。
- 文件*确实*定义、却从未使用的是 `CanvasMode` 枚举（`Once` / `Loop`，默认 `Once`）。没有 prop 携带它，也没有任何代码路径读它，所以它是一个对渲染树毫无影响的导出类型。
- 如果目标是渲染器可以测量、宿主可以干净释放的满幅挂载点，那是 [BlankCanvas](./blank-canvas.md)；如果目标是内容之上的相机，那是 [NodeCanvas](./node-canvas.md)。

## 导入

`Canvas` 在 crate 的组件里颇为特殊：它**内联**声明参数，而不是通过属性结构体，所以没有 `CanvasProps` 可导入，而是 `#[props(default)]` 标记赋予 `class` 与 `style` 空字符串默认值。在 `rsx!` 里它像任何其他元素一样被调用——`Canvas { width: 320, height: 180 }`——其中 `width` 与 `height` 必填，`class` / `style` 可选。

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

## 元素与它的两个必需尺寸

`width` 与 `height` 是 `u32`，写为 canvas 的 `width` / `height` **属性**——以设备像素计的绘图缓冲尺寸，而不是 CSS 盒子。没有控制 CSS 尺寸的 prop，所以一个在 640px 宽容器里以 320×180 属性渲染的 canvas，以它的属性尺寸显示（样式表只设了 `display: block`、一个小圆角与透明背景）。想让两个尺寸不同的宿主，把 CSS 尺寸写进 `style`，并把属性设成它实际要绘制的缓冲分辨率。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`、`style` 与类合并规则

`class` 不是简单追加：如果为空，元素拿到字面量 `hk-canvas`；如果不为空，两者用一个空格连接（`hk-canvas host-canvas`）。这对 CSS 顺序很重要——你的类**永远**排在库的之后，所以同等特异性下你的规则会胜出，且无需任何 `!important`。

`style` 非空时原样写到元素上，为空时省略，宿主就是这样加背景、边框或显式 CSS 尺寸的。样式表自己的规则只贡献 `display: block`、`border-radius: var(--radius-sm, 4px)` 与 `background-color: transparent`。

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## 在有尺寸的容器里，以及在打印中

元素只从 `style` 取得自己的盒子，所以宿主最常想要的两件事——一块填满卡片的 canvas，和一块固定绘图表面的 canvas——是两种不同的样式。第一种设 `width:100%` 加一个 `height`（绘图缓冲不跟随 CSS 盒子，所以缓冲仍停在属性尺寸，由浏览器缩放）；第二种两者都设，属性作为缓冲分辨率留着。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

## 它为什么还在，以及该用什么替代

- **没有上下文，没有生命周期。** 组件从不调用 `getContext`、从不处理 `devicePixelRatio`、也从不响应 resize。往里绘制的宿主拥有所有这一切——包括在元素的 CSS 尺寸变化时清空缓冲，因为绘图缓冲不跟随 CSS 盒子。
- **没有无障碍可供性。** 裸 canvas 被播报为一张没有名称、没有降级内容的图像；没有 `aria-label` prop，也没有子节点可以用来放降级文字。
- **`CanvasMode` 是死的。** `Once` / `Loop` 的区分暗示着一个本组件并不拥有的帧循环；不要建立在它上面。

对任何超出「一个空的 canvas 元素」的需求，优先用 [NodeCanvas](./node-canvas.md)（相机、连线、浮层、小地图与一套有文档的 LOD 模型，画布层已就位）或 [BlankCanvas](./blank-canvas.md)（一个被测量的挂载点加就绪闸门，所以渲染器永远不会对着 0 × 0 的盒子初始化）。

<!-- api:start -->
## API

### Rust

**属性** — `Canvas`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 元素是裸 canvas：它没有角色、没有无障碍名称、没有降级内容，所以屏幕阅读器用户只会被告知这里有一块画布，仅此而已。组件不提供任何添加名称的方式——宿主必须包住它并给包装器加标签。
- 里面没有任何东西可聚焦，也没有键盘路径，因为根本没有交互模型。
- 绘进缓冲的任何信息性图形对辅助技术都是不可见的：文字替代是宿主的责任，放在包装器之内或旁边。
- 位图 canvas 依赖分辨率：属性定义内在尺寸，所以拉伸它的容器会在高 DPI 显示器上产生模糊的图，除非宿主按设备像素尺寸渲染缓冲。

## 相关组件

- [NodeCanvas](./node-canvas.md)——带画布层的内容之上相机表面，用于任何超出一个空元素的需求。
