---
title: RowSelection 行多选
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection 行多选

`RowSelection` 是一处旧件迁移面：Rust crate 中单行的选择控件——一个本应被视觉隐藏的输入框（其类名目前没有任何样式表规则，详见「无障碍」）外面套一只手绘控件，由宿主的 `selected_keys` 决定勾选状态，并在按下时上报该行的键。它是选择列的逐行那一半；画每一行以及全选行的那一列是 [Selection](./selection.md)。

新代码应当使用 `HkTable` 的 `selectable` 列，它为每行渲染一颗复选框及其全选表头，并通过 `v-model:selectedRows` 上报选中的行。与行完全无关的独立复选框是 `HkCheckbox`。

- 迁移一个自己画行标记、又需要把该控件放在行首的 Rust 页面时用它；新表格请用 `HkTable` 的 `selectable`。
- 它能画的两种形状，是由 `selection_type` 选择的：带对勾字形的复选框，或带实心圆点的单选钮。
- 拥有每一行的那一列是 [Selection](./selection.md)；它旁边的数据单元格是 [Cell](./cell.md)。

## 导入

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection` 是普通函数 `RowSelection(RowSelectionProps { … })`。在 `rsx!` 里 `row_key` 可以省略（空字符串），尽管它是唯一没有默认值的字段——宏会把它填上——所以每个 prop 都有值；`selected_keys` 默认空，`selection_type` 默认 `SelectionType::Checkbox`，`class` 默认 `""`，`on_select` 默认 `None`。`RowSelectionProps` 在 prelude 里，`SelectionType` 不在（要指名它时从 `hikari_components` 取）。

## 一颗复选框

控件是 `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input`（本应被样式表藏起来的输入框——该类名目前无规则，详见「无障碍」）→ `span.hk-row-selection-custom`，当 `row_key` 在 `selected_keys` 里时它会得到 `hk-row-selection-checked`。被勾选的复选框在那个 span 里加上对勾 SVG；未勾选的让它空着。

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## 单选钮形状

`selection_type: SelectionType::Radio` 把手绘控件换成一颗圆点：被选中的单选钮渲染 `span.hk-row-selection-radio-dot` 而不是对勾，并且每个实例共享 `name="hk-selection-radio-group"`，好让浏览器保持它们互斥。

输入框发出的属性名是裸标识符 `r#type`（rsx 原样输出），因此 DOM 里根本没有 `type` 属性；可见形状与共享的 `name` 来自 `selection_type`，而「类型」并不跟随它——详见「无障碍」。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## 放在一行里，以及宿主类

这个组件不接受行内容：它就是那个控件，由宿主把它放在行自己的标记旁边（上面的示例在 flex 行里给了它一个 `span`）。`class` 落在 `hk-row-selection` 之后的外层 `div` 上，所以宿主靠它给某一行的控件换肤；没有 `style` prop。

`on_select` 是一个 `EventHandler<String>`，在输入框变化时带着 `row_key` 发出。组件不保留自己的状态——`selected_keys` 就是全部真相，所以不把新列表喂回来的宿主会看到对勾停在原处。快照从不运行处理器。

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `RowSelection`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 无障碍

- **这个输入框不是原生复选框。** 镜像把属性名写成裸标识符（`r#type`），rsx 原样输出：标记是 `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`。DOM 里没有 `type` 属性，所以不会有任何东西把它播报成复选框；而本应隐藏盒子的类名（`hk-row-selection-input`）在任何样式表里都没有规则，于是这个无类型输入还会作为一个可见、未定位的字段渲染出来。此结论由实际渲染该组件验证。
- 按手绘的盒子仍然会切换行，因为 `<label>` 同时包住输入与 span；状态本身是对的，错的只是它对外暴露的角色。
- 输入框**没有可访问名**：没有 `<label for>`，label 内部没有文本，也没有 `aria-label`。它的名称是空的，所以行的文本必须提供含义——放在控件之外，如同示例所示。
- 手绘的 span 是装饰（对勾字形或圆点），但它是一个没有 `aria-hidden` 的裸 `<span>`；没有任何东西把它标记为装饰。
- 由于根本没有活的 `type` 属性，单选钮形状的行同样不会被播报成单选钮。凡是「从这些里挑一个」的含义重要之处，请使用宿主的 `HkRadioGroup`——`Selection` 的单选模式带着同一个缺失属性，无法替代它。
- 没有任何东西在行上写 `aria-selected` 或 `aria-current`；选择状态只活在输入框里。

## 相关组件

- [Selection](./selection.md)——整个选择列，含全选行。
- `HkTable`——其 `selectable` 列是本控件内置替代品的 Vue 表格。
- `HkCheckbox`——带标签的独立复选框，当选择不是表格行时用它。
- [Cell](./cell.md)——一行所配对的数据单元格。
- [Table](./table.md)——本控件当初为其编写的 Rust 表格的组件页。
