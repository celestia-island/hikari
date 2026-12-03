---
title: Grid 栅格
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid 栅格

`Grid` 是仅 Rust 一侧的分列系统：若干条等宽轨道组成的 CSS 栅格，子节点是 `Col`，每个 `Col` 占据一段跨度（还可以加一个偏移）。`Row` 是同一家族里的 flex 对应物——一行带间隔、对齐方式与分布方式的换行 flex——两者放在本页一起讲，因为 `Col` 离开它的栅格就没有意义。

本页记录的是一处**旧件迁移面**。这一家族在组件页面出现之前就落在 Rust crate 里，而 `packages/vue/src` 不提供 `HkGrid` / `HkRow` / `HkCol`，所以它没有 Vue 孪生，也没有共享样式表镜像。新的工作里，用宿主自己标记上的普通 CSS Grid 或 flexbox 取代它——这个组件真正的表面只有一条内联 `grid-template-columns`，加上每一列一条内联 `grid-column`，CSS 本来就直接做得到——或者，当需要的是响应式最大宽度包装而不是分列时，用 `Container`。

- 整页骨架是宿主的关切；旧件框架是 [Layout](./layout.md)。
- 块与块之间的纵向节奏与间隙用 `Space`；块与块之间的分隔线用 [Divider](./divider.md)。
- 恰好内含栅格的带标题内容块是 `Section`。

## 导入

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

每一个都是普通函数：`Grid(GridProps { … })`、`Col(ColProps { … })`、`Row(RowProps { … })`。三者都把 `children` 作为必填字段，而三个属性结构体都不由 prelude 再导出——需要写出其中哪一个的宿主，直接从 `hikari_components` 取。在 `rsx!` 里每个 prop 都可以省略，唯独必填的插槽字段不行——而在这个家族里那个字段必须写明（见下文），所以每个示例都显式传它。

## Grid 与 Col

`Grid` 内联写出 `grid-template-columns: repeat({columns}, minmax(0, 1fr))`，`columns` 默认 12；`gap` 从一个封闭集合里取档——`sm`（0.5rem）、`md`（1rem，默认）与 `lg`（1.5rem）——其他任何值都回落到 `md`。长内容撑不破轨道，因为 `minmax(0, 1fr)` 允许轨道缩到内容宽度以下。

`Col` 由 `span` 内联写出 `grid-column: span N`，设了 `offset` 时写出 `grid-column: {offset + 1} / span N`——偏移是要跳过的轨道数，而样式表里的 `.hk-col` 只加 `min-width: 0`。`span` 省略时默认 12，所以一个裸 `Col` 占满整行。

## 给子节点插槽命名

在这个家族里，子节点通过一个字面名为 `children` 的字段传入，三个组件上都写作 `children: Some(rsx! { … })`——`Grid`、`Col` 与 `Row` 形状相同。裸写 `Grid { Col { … } }` 编译不过：宏把块里的节点当作普通节点交给插槽，而插槽期待的是 `Option<VNode>`（`E0308: expected Option<VNode>, found VNode`）。完全省略该字段则在渲染时以 `` `children` is required but was not provided `` 报错。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "lg".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four of twelve" } }) }
            Col { span: Some(8), children: Some(rsx! { p { "Eight of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
        }) }
    }
}
```

## 偏移与 Row

`offset` 在列开始之前跳过若干轨道，这正是把一列推到尾端而又不需要一个空白填充列的办法：在十二轨的栅格里，`span: 4, offset: 4` 从第五轨开始、占四轨。

`Row` 是 flex 兄弟：`gap` 读同样的 `sm` / `md` / `lg` 档（默认 `md`），`wrap` 默认 `true`，`justify` 取 `start`（默认）、`center`、`end`、`between` 或 `around`，`align` 取 `start`、`end`、`stretch` 或 `center`（默认）。`rtl` 为这个实例覆盖主题的布局方向，把行翻成 `row-reverse`。组件写出的内联样式在前，`style` prop 追加在最后，所以宿主可以覆盖自己不喜欢的某条声明。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "md".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four columns" } }) }
            Col { span: Some(4), offset: Some(4), children: Some(rsx! { p { "Pushed right" } }) }
        }) }
        Row {
            gap: "sm".to_string(),
            justify: "between".to_string(),
            children: Some(rsx! {
                p { "Left" }
                p { "Right" }
            }),
        }
    }
}
```

## 响应式跨度

`span_md` 与 `span_lg` 填充 `md:col-span-*` / `lg:col-span-*` 工具类，断点是样式表自己的：`md` 从 768px 起，`lg` 从 1024px 起。`span_sm` 声明了却没有对应的样式表规则——没有 `sm:col-span-*` 规则，也没有任何东西读它，所以不传它在屏幕上没有任何变化。基础类背后**没有**断点——`.col-responsive` 是 `grid-column: span 12`，而组件还内联写出 `grid-column: span N`，所以在 768px 以下的视口里，一列仍然按它的基础跨度，而不是十二。需要真正的移动优先堆叠的宿主，请自己设内联声明，或者用自己的类。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "sm".to_string(), children: Some(rsx! {
            Col { span: Some(4), span_md: Some(6), span_lg: Some(3), children: Some(rsx! { p { "Responsive" } }) }
            Col { span: Some(4), span_md: Some(6), span_lg: Some(9), children: Some(rsx! { p { "Responsive" } }) }
        }) }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Grid`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**属性** — `Row`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**属性** — `Col`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- `Grid`、`Col` 与 `Row` 渲染普通 `div`，没有角色、没有地标、没有名字；阅读顺序与 Tab 顺序就是宿主写下的 DOM 顺序，而通过 `offset` 或反向 `Row` 做的视觉重排不会改变它——请让 DOM 顺序对键盘与屏幕阅读器用户有意义。
- 换行（`Row.wrap`，默认开启）在窄视口上会在视觉上重排条目；没有任何东西会播报这次重排，所以别让一个标签与它对应的控件在换行处分到两行。
- 这里没有任何焦点管理或键盘处理；焦点停靠点来自内容。
- `Grid` 把轨道列表内联写出，所以宿主样式表想给它加断点，只能覆盖那条内联声明。

## 相关组件

- [Layout](./layout.md)——旧件页面框架，它的正文行装着侧栏与主区。
- `Container`——页面内容的响应式最大宽度包装。
- `Space`——栅格各行之间纵向节奏所用的堆叠 / 间隙原语。
- [Divider](./divider.md)——需要可见边界而不是间隙时的分隔线。
