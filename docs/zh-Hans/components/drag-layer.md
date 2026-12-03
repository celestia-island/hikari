---
title: DragLayer 拖拽图层（旧件）
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer 拖拽图层（旧件）

`DragLayer` 是 Rust crate 较旧的拖拽可视化：一个固定、铺满视口的浮层，在 `is_dragging` 为真期间，在 `(x, y)` 位置渲染一张**浮动预览卡片**，外加一个可选的居中「Drop here」区域。`DragItem` 是填充该预览的形状。本页记录的是一处**旧件迁移面**——它让既有 Rust 页面继续构建；新表面应当使用 [DraggableList](./draggable-list.md) 或 [DraggableGrid](./draggable-grid.md)，它们的拖拽状态与标记契约才是当前的那一对。

- **没有 Vue 对应物，也没有镜像。** 没有 `HkDragLayer`：这是镜像化之前那版 crate 遗留的仅 Rust 组件，它在 Vue barrel 里没有任何同名之物。
- 它**不拥有任何手势**——既不是按下，也不是命中测试，也不是落下。宿主自己算出 `position` 与 `is_dragging` 并传进来；这一层只负责绘制它们。
- 当前的那一对在源表面*内部*绘制自己的拖拽反馈（变暗的行、插入边、幻影行）。除非某个页面仍然依赖一张自由浮动的预览卡片，否则请用那些。

## 导入

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer` 是普通函数 `DragLayer(DragLayerProps { … })`。在 `rsx!` 里每个 prop 都可以省略：`drag_item` 是 `None`，`position` 是 `(0, 0)`，两个布尔都是 `false`，`class` 是空字符串。

## 预览卡片与位置

除非 `is_dragging` 为真，这个浮层什么都不渲染——整个组件就是一个条件式，所以页面可以无条件挂载它，在没有拖拽进行时不付出任何代价。标志打开后，`drag_item`（一个 id、一个 `label` 与一个 `item_type`）变成一张单张卡片：标签在第一行，类型在它下方，两者都是纯文本。卡片由那对 `position` 定位，以 `left: {x}px; top: {y}px` 写进节点——转换指针坐标的是宿主，本组件从不读取指针。

`class` 由页面自己的字符串追加到根节点的类名列表上，与调色板的拖拽图层类并列——那是仍在用本组件的页面所依赖的、唯一一个宿主钩子。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

旧件预览的一帧静止画面：卡片位于 (24, 24)。浮层本身固定在视口上并画在所有东西之上，所以只预演页面的预览自然会把它显示在示例表面之上。

## 落点区域叠层

`show_drop_zones` 在同一个浮层里加上第二块：一个铺满内缩的区域容器，装着一个虚线「Drop here」盒子，由它自己的内联样式居中，带主色的虚线边框与一层浅色。它是**在场提示，不是落点**——浮层根是 `pointer-events: none`，所以无论样式表自己的 `:hover` 规则怎么说，盒子的指针都是惰性的，需要真正落点的宿主得自己实现并接线。和卡片一样，它只在 `is_dragging` 打开期间渲染。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## 从它迁移出去

当前的那一对以相反的顺序取代本组件的两半：**拖拽反馈**如今由源表面自己渲染——行或单元格上的 `data-dragging`、`data-placeholder` / `data-placeholder-row` 边、网格里的幻影行，以及宿主挂载的幽灵类——而**位置**不再是 prop，而是宿主拥有的测量（`draggable_list_placeholder_for`、`draggable_grid_row_for` / `draggable_grid_col_for` 接收的是中线，不是像素）。

更新的一对不能给迁移中的页面的，是一张脱离列表自由浮动的预览。如果某个页面确实需要，一个选择镜像幽灵类（`hk-draggable-list-ghost` 或 `hk-draggable-grid-ghost`）的宿主浮层会用与 Vue 运行时相同的样式规则绘制——那是受支持的形状；只要迁移还在进行中，就保留 `DragLayer`。

<!-- api:start -->
## API

### Rust

**属性** — `DragLayer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 这个浮层对辅助技术而言在意料之中的意义上不可见：它是一层固定摆放的普通 `div` 与文本，没有角色、没有实时区域、没有焦点。屏幕阅读器用户从它那里什么都得不到——拖拽开始时不播报，结束时也不播报。
- 「Drop here」盒子是一个 `pointer-events: none` 图层里的装饰文本。它不是按钮、不可聚焦、也无法被解释；不要靠它来传达一个有效目标。
- 如果用户导航进这一层（通常不会，因为它不可聚焦），卡片的标签与类型文本会按 DOM 顺序被读出。
- 由于手势归宿主，无障碍路径也归宿主：在你自己的实时区域里播报拖拽开始与落下结果，并且在顺序重要时提供键盘替代（移动按钮、一个重排菜单）。
- 当前的那一对（[DraggableList](./draggable-list.md)、[DraggableGrid](./draggable-grid.md)）有同样的局限——它们的抓手是装饰，重排仅限指针——所以迁移收窄了表面，却不自行解决键盘路径。

## 相关组件

- [DraggableList](./draggable-list.md)——当前的可重排列表，带表面内拖拽反馈。
- [DraggableGrid](./draggable-grid.md)——当前的可重排网格，带追加插槽与幻影行。
- 当前的那一对根本没有浮动预览：两者都就地绘制反馈，而宿主挂载的幽灵是这一层卡片最接近的替代品。
