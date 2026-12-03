---
title: Selection 行选择
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection 行选择

`Selection` 是一处旧件迁移面：Rust crate 的选择列——由一组键构建的复选框形状（或单选钮形状）行列——手绘形状是真的，原生控件不是，详见「无障碍」，加上顶部一行「全选」，它由宿主自己那份「所有可选键」的列表驱动。它只渲染这一列：没有表格、没有表头、没有数据行。

新代码不该把它挂到表格旁边。`HkTable` 自带选择：`selectable` 自己加上前置复选框列与它的全选表头，选中的行通过 `v-model:selectedRows` 上报。选择作用在瓷贴网格而不是行上，是 `HkSelectionGrid` / `HkSelectionWaterfall`（尚未成页）。

- 迁移一个把这一列渲染在单元格旁边的 Rust 页面时用它；新表格请用 `HkTable` 的 `selectable`。
- 它的逐行兄弟是 [RowSelection](./row-selection.md)——一行一颗自己绘制的复选框，而 `Selection` 自己画出每一行的输入框——依赖它之前先看「无障碍」一节记录的输入框缺陷。
- 带标签的孤立复选框是 `HkCheckbox`；筛选值芯片是 [FilterChip](./filter-chip.md)。

## 导入

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection` 是普通函数 `Selection(SelectionProps { … })`。在 `rsx!` 里每个字段都可以省略：`row_keys` 与 `available_keys` 默认是空列表，`selection_type` 默认 `SelectionType::Checkbox`，`fixed_column` 默认 `false`，`class` 默认 `""`，`on_change` 默认 `None`——但 `total_rows` 也有一个手写默认值 `0`，组件从不读取它，所以行数只来自 `available_keys`。`SelectionProps` 在 prelude 里；`SelectionType` 不在，所以要指名该枚举的宿主须从 `hikari_components` 取（在 `rsx!` 里写的枚举值不需要导入）。

## 复选框与全选行

外层 `<div>` 是 `hk-row-selection hk-selection-column`，`fixed_column` 打开时再加 `hk-selection-fixed`；一个内层 `<div>` 重复 `hk-selection-column`（以及 `hk-selection-fixed`）并承载各行。每个键变成一个 `div.hk-selection-row` → `label.hk-selection-item` → `input.hk-selection-checkbox`，键作为它的文本。

复选框类型下，**在**键行之后还会追加一行：`div.hk-selection-header` → `label.hk-selection-all` → 一个没有文本、也没有自己标签的输入框。它的 `checked` 跟随「全选」信号，而这个信号由组件从 `available_keys` 推导——而不是从 `total_rows`。

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## 单选钮、预选键与固定列

`selection_type: SelectionType::Radio` 切换输入框类型，并给每个输入框共享的 `name="hk-selection-radio-group"`，于是浏览器把它们当作一组——而全选行随之消失。`row_keys` 是宿主当前的选择：它为被勾选的输入框播种，也是用户按下时组件所保留的值。`fixed_column` 只是一个类（`hk-selection-fixed`）；样式表标记固定变体，定位归表格。

`class` 在外层 `<div>` 上追加在调色板类之后，是这一列唯一的造型钩子——没有 `style` prop。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## 按下做了什么

`on_change` 是一个 `EventHandler<Vec<String>>`；它在按下之后带着新的键列表发出——被按的键若已选中则移除，若未选中则添加，对单选钮来说列表被清成只剩那个键。全选行在全部选中时写入空列表，否则写入整个 `available_keys` 列表，并调用同一个处理器。

快照是声明式的，不运行任何处理器，所以示例只展示 `row_keys` 所产生的状态。还要注意，单选钮列的按下会把**键追加到列表**；视觉上的「只有一个」来自各单选钮共享 `name`，而不是组件强制只留一个键。

<!-- api:start -->
## API

### Rust

**属性** — `Selection`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## 无障碍

- **这些输入框永远成不了原生控件。** 镜像把属性名写成裸标识符（`r#type`），rsx 会原样输出，所以渲染出来是 `<input name="" r#type="checkbox" class="hk-selection-checkbox">`——`type` 属性从未出现，浏览器把它当普通文本输入。此结论由实际渲染该组件验证：三行产出三个这样的元素。在源码改写字面 `"type"` 键之前，不要把这里描述成复选框或单选钮；真实表单请让宿主自己绘制控件。
- 也正因如此，键文本的可点击性只来自镜像同时发出的 `<label>` 包裹——点击仍会切换行状态，但辅助技术播报的是一个无类型输入，而不是复选框。
- 全选输入框**根本没有可访问名**：它坐在一个没有文本、没有 `aria-label`、没有 `title` 的 `label` 里。屏幕阅读器用户听到的是一个空挂着的「checkbox」；请给这一列一个带文本的真正表头单元格（或给表加一个说明文字），好让含义可得。
- 全选输入框上没有 `aria-checked="mixed"`：组件跟踪一个「不确定」信号，却从不把它写进 DOM，所以部分选中不会被播报。
- 没有任何东西获得组角色或名称，各行都是普通 `div`：这一列不会被播报为列表，它的行名只能一行一行地读出。
- 各行不带 `aria-selected` / `aria-current`；当这一列位于表格内部时，行的语义来自表格，而不是来自本组件。

## 相关组件

- `HkTable`——内置选择列（`selectable` + `v-model:selectedRows`）的 Vue 表格；是手工放置的 `Selection` 的替代品。
- [RowSelection](./row-selection.md)——自行绘制的单行复选框。
- [Cell](./cell.md)——坐在这列旁边的数据单元格。
- `HkSelectionGrid`——选择作用在瓷贴而不是表格行上。
- [Table](./table.md)——这一列当初为其编写的 Rust 表格的组件页。
