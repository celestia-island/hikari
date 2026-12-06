---
title: 缩放控制
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  rust: ZoomControls
---

# ZoomControls (legacy)

`ZoomControls` 是 Rust crate 里更旧的缩放簇：一个缩小按钮、一处可选的百分比读数、一个放大按钮和一个重置按钮，排在一行行内。与现行的 [ZoomToolbar](./zoom-toolbar.md) 不同，它**自己**持有缩放级别——放在一个由 `zoom` prop 播种的信号里。

本页记录的是一处**旧件迁移面**。`ZoomControls` 在组件页面出现之前就已在 Rust crate 里定型，它**没有 Vue 孪生**——`packages/vue/src` 不提供 `HkZoomControls`，所以 Vue 的 barrel 里没有任何东西导出它。记录这个组件，是为了让 Rust 宿主能继续使用它，也为了让替代方案显得有据可依；新表面应当改用 [ZoomToolbar](./zoom-toolbar.md)，它是规范 Vue 组件的一一对应镜像，用的是现行 token 族与类名。

- 两者**不是**同一个组件换一层皮。`ZoomToolbar` 无状态：每个意图都是一个事件，相机归宿主。`ZoomControls` 有状态：它改写自己的 `use_signal`，自己限制结果，并通过 `on_zoom_change` 报告新级别。同时挂载 `ZoomControls` 和一个也持有相机的查看器，你就有了两个互相竞争的真相来源。
- token 族也不同。本组件的样式表用 `--hi-*` 写（`--hi-color-bg-elevated`、`--hi-text-secondary`、`--hi-surface`），而工具栏镜像的是 Vue 样式表的 `--color-*` / `--space-*` 族。只给其中一个族做主题的宿主，会让另一个没有样式。
- 自带相机的平移缩放表面是 [ImagePreview](./image-preview.md) 或 [NodeCanvas](./node-canvas.md)。

## 导入

`ZoomControls` 是普通函数 `ZoomControls(ZoomControlsProps { … })`；在 `rsx!` 里元素写法是 `ZoomControls { … }`，每个 prop 都可以省略。

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

## 级别、步长与夹持

`zoom` 是**整数百分比**（`100` 是静止级别，也是默认值）。`step`（`25`）在放大时加上、缩小时减去，结果再被夹住：放大取 `min(max_zoom)`，缩小取 `saturating_sub(step)` 之后再 `max(min_zoom)`，所以两个方向都不会下溢。`min_zoom` 默认 `25`，`max_zoom` 默认 `400`。

按钮的禁用状态由**当前信号值**决定，而不是由 prop 决定：`can_zoom_in` 是 `zoom.get() < max_zoom`，`can_zoom_out` 是 `zoom.get() > min_zoom`。重置按钮从不禁用——它总是渲染，而且按下它无条件写入 `100`，所以把 `min_zoom` 设到 `100` 以上的宿主，会得到一个落在自己下限之下的重置。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

## 读数与滑动条标志

`show_percentage`（`true`）渲染 `div.hk-zoom-controls-percentage`，里面是当前值——裸整数加一个 `%`。它是等宽数字、居中，并给了 50px 最小宽度，好让簇在位数变化时不抖动。

`show_slider` **声明了但没有渲染**。样式表里有 `.hk-zoom-controls-slider` 规则，`ZoomControlsProps` 也暴露了这个标志，但渲染函数根本不发出任何滑动条元素，所以把它设成 `true` 在 DOM 里什么都不改变。把它当成死重：想要滑动条的宿主在簇旁边自己画一个。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## 报告变化，以及 `class`

`on_zoom_change` 是 `Option<EventHandler<u32>>`，在信号写入**之后**触发，带夹住后的新值。它由三个处理器共同调用，这正是宿主能把级别镜像进自己模型的原因。组件仍然保留自己的一份副本——prop 只是种子，不是受控值——所以往 `zoom` 里回写的宿主，应预期在组件重新挂载之前内部信号会胜出。

`class` 追加在容器类名列表里 `hk-zoom-controls` 之后。没有 `style` prop。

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

## 源码头注记：迁移时不该继承的东西

- **一个没有回写路径的种子 prop。** `zoom` 只播种 `use_signal` 一次；prop 变化时没有任何东西重新同步它。持有相机的宿主无法让本组件跟随它——这正是替代方案被写成无状态的结构性原因。
- **重置无视上下限。** `handle_reset` 无条件写入 `100`，即使 `min_zoom > 100` 或 `max_zoom < 100`，所以重置可能落在两个步进按钮所强制执行的区间之外。
- **`show_slider` 什么都不做**，如上所述。

这些都不是新代码要去绕过的 bug；它们是应当优先选 [ZoomToolbar](./zoom-toolbar.md) 的理由。

<!-- api:start -->
## API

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

- 三个按钮都是原生 button 元素。缩小与放大按钮**没有无障碍名称**——它们只含一个图标，而重置按钮上唯一的文字是它的 `title="Reset to 100%"`，浏览器把它当作回退名称。屏幕阅读器用户听到的是「button, button, Reset to 100%」，所以请在簇的包装器上加一个 `aria-label`，或者用你自己带标签的控件包住每个按钮。
- 图标是 18px 的 `Icon { icon: MdiIcon::Minus | MagnifyPlus | Magnify }`。它们没有被标成 `aria-hidden`，所以屏幕阅读器可能停在那段行内 SVG 上；图标集本身不添加任何标题文字。
- 读数静默地变化。没有 `role="status"`，也没有 live region，所以按两次放大的键盘用户什么也听不到——新级别只是可见。
- `disabled` 是原生的，所以到达上限会把按钮从 Tab 顺序里移除，而不是就地变灰。

## 相关组件

- [ZoomToolbar](./zoom-toolbar.md)——规范 Vue 缩放簇的无状态镜像；新表面上的本组件替代品。
