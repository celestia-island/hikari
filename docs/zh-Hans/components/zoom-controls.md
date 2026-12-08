---
title: 缩放控件
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls`（Vue）与 `ZoomControls`（Rust）是跨 crate 边界的同一个组件：老一辈的缩放簇——一个缩小按钮、一个可选的百分比读数、一个放大按钮和一个重置按钮，排在一行内联行上。不像现在的 [ZoomToolbar](./zoom-toolbar.md)，它自己**持有**缩放级别，从 `zoom` prop 播种一次。它是一面旧件对齐的镜子：存在是为了让 Rust 页面与 Vue 页面能画出同一个簇，而不是为了让新表面选它。

- 两者**不是**换了层皮的同一个组件。`ZoomToolbar` 无状态：每个意图都是一个事件，相机归宿主管。`ZoomControls` 有状态：它变更自己的信号、自己钳制结果，并通过 `on_zoom_change` / `onZoomChange` 汇报新级别。同时挂载 `ZoomControls` 和一个也持有相机的查看器，你会得到两个互相竞争的真相源。
- 令牌族也不同。这个簇的样式表写的是 `--hi-*`（`--hi-color-bg-elevated`、`--hi-text-secondary`、`--hi-surface`），而工具栏镜像 Vue 样式表的 `--color-*` / `--space-*` 族。只主题化其中一族的宿主会让另一个失去样式。
- 自带相机的平移缩放表面是 [ImagePreview](./image-preview.md) 或 [NodeCanvas](./node-canvas.md)。

## 导入

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

两半接收同样八字段的表面；Vue 形态拼作 `zoom`、`minZoom`、`maxZoom`、`step`、`showPercentage`、`showSlider`、`class` 与 `onZoomChange`，而且每个 prop 都有默认值，宿主可以全部省略。

## 级别、步长与钳制

`zoom` 是**整数百分比**（`100` 是静息级别，也是默认值）。`step`（`25`）在放大时加上、缩小时减去，结果被钳制：放大取 `max_zoom` 上限，缩小以 `min_zoom` 托底，两个方向都留在带内。`min_zoom` 默认 `25`，`max_zoom` 默认 `400`。

按钮的禁用态从**当前信号值**推导，而不是从 prop：级别低于 `max_zoom` 时放大可用，高于 `min_zoom` 时缩小可用——所以播种在自己带外的簇仍然渲染出正确的禁用半边。重置按钮永不禁用——它总是渲染，按下就把 `100` 写进去，不管带是什么，所以把 `min_zoom` 设到 `100` 以上的宿主会得到一个落到自己托底之下的重置。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

第一簇停在 100%，两个步进按钮都可用。第二簇钉在 `max_zoom` 上限，所以它的放大按钮渲染为禁用。第三簇在托底，禁用了缩小。禁用态既是 `disabled` 属性也是 `hk-zoom-controls-button-disabled` 类。

## 读数与滑杆标志

`show_percentage`（`true`）渲染 `div.hk-zoom-controls-percentage`，内容是当前值加一个裸整数和一个 `%`。它是表格数字、居中、带 50px 最小宽度，让簇不随位数变化而抖动。

`show_slider` 在两半都是**声明了但不渲染**。样式表带着一条 `.hk-zoom-controls-slider` 规则，prop 表面暴露这个标志，但渲染函数根本不发出滑杆元素，所以把它设成 `true` 不会改变 DOM 的任何东西。把它当死重：想要滑杆的宿主在簇旁边自己画一个。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## 汇报变化与 `class`

`on_zoom_change` 在 Rust 是 `Option<EventHandler<u32>>`，Vue 是 `onZoomChange`，它在内部值写入**之后**触发，带着钳制后的新值。三个处理器都会调用它，宿主由此把级别镜像进自己的模型。组件仍然保留自己的副本——prop 是种子，不是受控值——所以把值回写进 `zoom` 的宿主应当预期内部信号获胜，直到组件重挂。

一处本地化分岔：重置按钮的工具提示在 Vue 读目录键 `hikari::zoomControls.reset`，跟随页面语言；Rust 写文字量 `title="Reset to 100%"`。`class` 追加到容器的类列表里、排在 `hk-zoom-controls` 之后（Vue 半边遇到空字符串会直接不追加，Rust 半边连尾随空格一起追加，但两者都看不出差别）。没有 `style` prop。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## 源码注记：迁移不得继承什么

- **没有回写路径的种子 prop。** `zoom` 只播种一次内部信号；prop 变化时没有任何再同步。拥有相机的宿主无法让这个组件跟随它——这正是替代品写成无状态的结构性理由。
- **重置无视带。** 重置处理器无条件写 `100`，即便 `min_zoom > 100` 或 `max_zoom < 100`，所以重置可能落到两个步进按钮所执行的带之外。
- **`show_slider` 什么都不做**，如上所述。

这些都不是新代码里要绕的坑；它们正是选 [ZoomToolbar](./zoom-toolbar.md) 的理由。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**属性** — `ZoomControls`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 三个按钮都是原生 button 元素。缩小与放大按钮**没有可访问名称**——它们只含一个图标，重置按钮上唯一的文本是 `title="Reset to 100%"`（Vue 是目录键，Rust 是文字量），浏览器拿它当后备名称。屏幕阅读器用户听到的是「按钮、按钮、Reset to 100%」，所以把 `aria-label` 放到簇的包装上，或者用你自己的带标签控件包住每个按钮。
- 图标是 18px 的记号——减号、放大加号和一个放大镜，Rust 用 crate 的 MDI 集，Vue 用 lucide。它们没有标 `aria-hidden`，屏幕阅读器可能停在内联 SVG 上；图标集自己也不加标题文本。
- 读数静默变化。没有 `role="status"` 也没有 live region，连按两次放大的键盘用户什么也听不到——新级别只可见。
- `disabled` 是原生的，所以到达限制会把按钮移出 Tab 序，而不是原地变灰。

## 相关组件

- [ZoomToolbar](./zoom-toolbar.md) — 典范 Vue 簇的无状态镜像；新表面上取代这个组件的选择。
