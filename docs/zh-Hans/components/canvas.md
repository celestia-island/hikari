---
title: 画布
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas`（Vue）与 `Canvas`（Rust）是跨 crate 边界的同一个组件：crate 里最薄的一层表面——一个 canvas 元素，带 `width` 与 `height` 属性，以及可选的 class 与 style。它什么都不画、不拥有上下文、不跑循环；它是宿主可以在其上调用 `getContext("2d")` 的一个盒子。它是一面旧件对齐的镜子：存在是为了让 Rust 页面与 Vue 页面能画出同一个空盒子，而不是为了让新表面选它。

- 新表面若需要在内容之上有一台相机，应当用 [NodeCanvas](./node-canvas.md)，它的 `canvas.hk-node-canvas-canvas` 层就是同一个想法，只是相机、连线层与浮层都已经接好。
- 文件名承诺的比它交付的多：`basic/canvas.rs` 的标题写着「Canvas component with requestAnimationFrame integration」，但 prop 与渲染都从不提 `requestAnimationFrame`——两半都是如此。没有帧回调、没有模式开关、没有 resize 观察者——只有那个元素。
- Rust 文件*确实*定义、却从未使用的是 `CanvasMode` 枚举（`Once` / `Loop`，默认 `Once`）。没有 prop 携带它，也没有任何代码路径读它，所以它是一个对渲染树毫无影响的导出类型；Vue 半边根本不带这个死枚举。
- 如果目标是渲染器可以测量、宿主可以干净释放的满幅挂载点，那是 [BlankCanvas](./blank-canvas.md)；如果目标是内容之上的相机，那是 [NodeCanvas](./node-canvas.md)。

## 导入

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

两半接收同样四个字段。Rust 形态在 crate 的组件里颇为特殊：它**内联**声明参数，而不是通过属性结构体，所以没有 `CanvasProps` 可导入，而是 `#[props(default)]` 标记赋予 `class` 与 `style` 空字符串默认值。Vue 形态把同样几个字段拼作 `width`、`height`、`class` 与 `style`，其中 `width` 与 `height` 同样必填。

## 元素与两个必填尺寸

`width` 与 `height` 写成 canvas 的 `width` / `height` **属性**——设备像素里的绘图缓冲区尺寸，不是 CSS 盒子。没有 CSS 尺寸的 prop，所以在 640px 宽容器里以 320×180 属性渲染的 canvas 按属性尺寸显示（样式表只设 `display: block`、一个小圆角和透明背景）。想让两个尺寸不一致的宿主把 CSS 尺寸写进 `style`，把属性设成它真正要绘制的缓冲区分辨率。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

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

`class` 不是简单追加：为空时元素得到字面量 `hk-canvas`，不为空时两者以空格连接（`hk-canvas host-canvas`）。这对 CSS 次序有影响——你的类永远排在库的类**之后**，等特异性下你的规则胜出，不需要任何 `!important`。两半应用同一条规则（Vue 里是 `props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"`，Rust 里是同一个 `format!`）。

`style` 非空时逐字写到元素上，为空时省略——宿主就是这样加背景、边框或显式 CSS 尺寸的。样式表自己的规则——两半都从同一份 vendored `HkCanvas.scss` 镜像编译——只贡献 `display: block`、`border-radius: var(--radius-sm, 4px)` 与 `background-color: transparent`。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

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

## 定尺寸容器里，以及打印时

元素只从 `style` 拿盒子，所以宿主最常想要的两件事——填满卡片的 canvas，和固定绘图面的 canvas——是两种不同的样式。前者设 `width:100%` 加一个 `height`（绘图缓冲区不跟随 CSS 盒子，缓冲区保持在属性尺寸，浏览器做缩放）；后者两者都设，属性即缓冲区分辨率。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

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

第一块 canvas 拉伸到容器宽度而缓冲区保持 320×160，所以按 320×160 绘制的宿主得到的是轻微发虚的放大而不是清晰重绘。第二块是一个朴素的 64×64 色块。两种情况都不会触发组件内部的任何代码——两半皆然：没有 resize 监听者，尺寸变化时的重绘归宿主管。

## 它为什么还在这里，以及该用什么替代

- **没有上下文，没有生命周期。** 两半都不调用 `getContext`、不处理 `devicePixelRatio`、不对 resize 做反应。往里画的宿主自己拥有这一切——包括元素 CSS 尺寸变化时清空缓冲区，因为绘图缓冲区不跟随 CSS 盒子。
- **没有无障碍设施。** 裸 canvas 被播报为没有名字、没有后备内容的图片；没有 `aria-label` prop，也没有可以放后备文本的 children。
- **`CanvasMode` 是死的。** `Once` / `Loop` 的区分暗示了一个这个组件并不存在的帧循环；不要在它上面构建。

超出「一个空 canvas 元素」的需求，请选 [NodeCanvas](./node-canvas.md)（相机、连线、浮层、小地图与有据可查的 LOD 模型，canvas 层已就位）或 [BlankCanvas](./blank-canvas.md)（带就绪闸门的测量式满幅挂载点，渲染器不会对着 0 × 0 的盒子初始化）。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- 元素是一块裸 canvas：没有 role、没有可访问名称、没有后备内容，屏幕阅读器用户只被告知这里有一个 canvas，别无其他。组件不提供加名字的途径——宿主必须包一层并在包装上标注。
- 内部没有任何可聚焦的东西，也没有键盘路径，因为根本不存在交互模型。
- 画进缓冲区的任何信息图形对辅助技术都不可见：文本替代由宿主负责，放在包装内部或旁边。
- 位图 canvas 依赖分辨率：属性定义固有尺寸，容器拉伸它会在高 DPI 屏上产生模糊的图像，除非宿主自己按设备像素尺寸渲染缓冲区。

## 相关组件

- [NodeCanvas](./node-canvas.md) — 内容之上的相机式表面，带 canvas 层，用于超出空元素的一切。
- [BlankCanvas](./blank-canvas.md) — 带就绪闸门的测量式满幅挂载点。
