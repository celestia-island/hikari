---
title: Cell 单元格
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell 单元格

`Cell` 是一处旧件迁移面：Rust crate 的单个表格单元格。它发出一个 `<td>`，其类名列表从宿主传入的 `ColumnDef` 上读出（`hk-cell` 加上该列的对齐方式），把行索引与列索引以 `data-*` 属性打上去，然后要么打印它的 `value`，要么把它交给宿主提供的渲染器。它不画列头、不画行、不画表格、也不画 `thead`——那些由宿主拼装。

新代码不该用 `Cell` 拼表体。Vue 一侧提供 `HkTable`，它掌管整张表：接受一个 `columns` 数组与一个 `rows` 数组，自己渲染 `<thead>` / `<tbody>` / `<caption>`，并加上尺寸、斑马纹、悬停、排序、选择、行操作与复制这些能力，而用零散单元格拼出来的页面则不得不重新发明一遍。

- 只在迁移一个已经这样渲染的 Rust 页面时用它。新表面请用 `HkTable`——那里的单元格是行对象里的一个值，而不是组件。
- `HkTable` 还给每个表头单元格 `scope="col"`，并允许把某一列标记为可排序；`Cell` 在其列上携带 `sortable` 标志，但单元格本身从不画排序能力（`Sort` 才是那根单独的条——见 [Sort](./sort.md)）。
- 单独一列前置复选框而不是数据单元格，是 [Selection](./selection.md) 或 [RowSelection](./row-selection.md)；把单元格排成行是 [ListRow](./list-row.md)。

## 导入

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` 是普通函数 `Cell(CellProps { … })`。在 `rsx!` 里除 `column` 外每个 prop 都可以省略，它是唯一必填字段（`ColumnDef` 实现了 `Default`，所以 `column: ColumnDef::default()` 能编译——只是渲染出一个 `data-key` 为空、左对齐的单元格）。`CellProps` 与 `ColumnProps` 在 prelude 里；`ColumnDef`、`ColumnAlign`、`CellRenderer` 与 `create_cell_renderer` 不在，所以要指名它们的宿主须从 `hikari_components` 取，正如上面的导入行所示。`render` 闭包由自由函数 `create_cell_renderer` 包装，那是该类型唯一的公开构造器。

## 一个单元格

类名列表是从列构建的，不是从单元格：先是 `hk-cell`，然后由 `ColumnDef::align` 得出 `hk-align-left` / `hk-align-center` / `hk-align-right`，然后每个实例都带 `hk-cell-hover`，`editable` 打开时再加 `hk-cell-editable`，最后是宿主添加的 `class`。`<td>` 总是携带 `data-row-index`、`data-col-index`（未指定时都是 `"0"`）与 `data-key`（列的 `column_key`），并且——只在默认路径上——携带 `data-editable`。

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

## 自定义渲染器

`render` 接受一个 `CellRenderer`，即 `Rc<dyn Fn(&str, usize, usize) -> Element>`；`create_cell_renderer` 由一个接收 `value` 与两个索引的闭包构造它。带渲染器时，组件在跑默认路径**之前**就返回 `td`，所以 `data-editable` 不会被打上，`editable` 只抵达类名列表。单元格仍然不打印自己的任何包装：闭包返回什么，就直接落进 `<td>` 里。

渲染器不属于 `CellProps` 的 `PartialEq`（只比较 `value`、`column`、两个索引、`class` 与 `editable`），所以换入一个值相同但不同的闭包不会引发重渲染。

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```

## 关于形状的说明

- `ColumnDef` 上的 `title` **不会**被 `Cell` 渲染：它是另一个组件放置的表头文字（`HkTable` 的 `<th>`，或 `Column`）。用带标题的列构建的单元格仍然只显示 `value`。
- `width`、`min_width`、`max_width`、`fixed`、`sortable`、`filterable`、`resizable` 以及列自己的 `class` 在 `Cell` 内部无人读取；类名列表只来自 `align` 与宿主的 `class`。
- `class` 追加在调色板类之后，自身不带分隔空格，所以用 `..Default::default()` 构建的列加上空 `class` 会保留调色板构建器留下的尾随空格——在标记里是外观问题，在 CSS 里无害。

<!-- api:start -->
## API

### Rust

**属性** — `Cell`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## 无障碍

- 组件发出真正的 `<td>`，所以它继承宿主包在外面的那张表的语义——但它不写 `scope`、不写表头关联、不写 `role`。`HkTable` 为每个表头发出 `<th scope="col">`；手搓的表格必须自己提供表头行及其 `scope`。
- `data-*` 索引是给宿主 CSS 与测试用的钩子，不是给辅助技术的：行与列的位置绝不从它们播报。
- `editable` 只是一个类，以及（在默认路径上）一个 `data-editable` 属性。没有 `<input>`、没有 `contenteditable`、没有 `aria-readonly`，所以标记为可编辑的单元格仍然是纯文本——编辑能力由宿主构建。
- 文本是单元格的表体；自定义渲染器的输出被原样插入 `<td>` 内部，所以它的名字与角色是宿主的责任。

## 相关组件

- `HkTable`——取代手工拼装单元格表体的 Vue 表格：列定义、排序、选择与行操作都在一个组件里。
- [Sort](./sort.md)——属于一组列的排序条，而不是某个单元格上的能力。
- [Selection](./selection.md) 与 [RowSelection](./row-selection.md)——前置的选择列与逐行复选框。
- [ListRow](./list-row.md)——数据不是网格时的列表行形状。
- [Table](./table.md)——这个单元格当初为其编写的 Rust 表格的组件页。
