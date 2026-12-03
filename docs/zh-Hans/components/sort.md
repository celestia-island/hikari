---
title: Sort 列排序
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort 列排序

`Sort` 是一处旧件迁移面：Rust crate 的排序条——`columns` 列表里每个可排序列一颗 `<button>`，各自打印列标题与一个方向字形，外加一颗只在设置了方向时才出现的「Clear」按钮。它画控件并上报下一个排序状态；它从不自己排序任何东西，也不渲染表格。

新代码应当经由 `HkTable` 排序：它让列头本身成为排序控件：表格上或单列上的 `sortable` 开启它，列头按升序 → 降序 → 关闭循环，行在组件里被重新排序。

- 迁移一个表格是手搓、又需要旁边那根条的 Rust 页面时用它；新表格请用 `HkTable` 的 `sortable`。
- `Sort` 是一根列条；`HkTable` 的排序住在列头里。两者从不出现在同一张表里。
- 对记录做排序*筛选*而不是列条，是 [FilterBar](./filter-bar.md)；单个选择器是 `HkSelect`。

## 导入

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` 是普通函数 `Sort(SortProps { … })`。在 `rsx!` 里 `column` 默认 `""`，`direction` 默认 `SortDirection::None`，`columns` 默认空列表，`class` 默认 `""`，`on_sort_change` 默认 `None`——所以一根没有列的条是合法的，渲染出一个空的 `div.hk-sort`。`SortProps` 在 prelude 里；`SortDirection`、`SortConfig` 与 `ColumnDef` 不在，所以要指名它们的宿主须从 `hikari_components` 取（在 `rsx!` 里写的枚举值不需要导入）。

## 这根条

容器是 `div.hk-sort`（一个可换行的 flex 行，8px 间隙），`class` 追加在它之后。只有 `sortable` 标志打开的列才得到按钮——`hk-sort-button`，当该列是生效列且方向不是 `None` 时再加 `hk-sort-active`。每颗按钮装着 `span.hk-sort-title`（列的 `title`）与 `span.hk-sort-indicator`，即那个字形。

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## 方向与 Clear 按钮

方向以一个字符显示，而不是一个图标：不排序时是 `⇅`，升序是 `↑`，降序是 `↓`——生效列的指示符得到箭头，其余每列保持 `⇅`。当 `direction` 不是 `None` 时，尾部追加一颗 `button.hk-sort-clear`，装着「Clear」文字与一个小叉 SVG；它上报空列与 `SortDirection::None`。

`SortDirection::toggle` 走 `None → Ascending → Descending → None`，`SortDirection::icon` 就是产出那三个字形的东西。已废弃的 `SortDirection::class` 仍为源码兼容而存在，但它返回 `hk-sort-asc` / `hk-sort-desc`，没有任何组件发出、也没有任何样式表为其造型。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## 一次按下上报什么

`on_sort_change` 是一个 `EventHandler<SortConfig>`，其中 `SortConfig` 携带 `column` 与 `direction`。按生效列会调用 `SortDirection::toggle`；按另一个列总是以 `SortDirection::Ascending` 开始。Clear 按钮以空列与 `SortDirection::None` 调用它。宿主施加顺序并把新的 `column` / `direction` 喂回来；组件不保留自己的状态，快照也从不运行处理器。

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Sort`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 每个控件都是真正的 `<button>`，所以它在 Tab 顺序里，Enter 与 Space 能激活它，屏幕阅读器会播报一颗以文本命名的按钮（「Name」、「Qty」、「Clear」）。
- 方向由一个字形（`⇅` / `↑` / `↓`）承载，屏幕阅读器可能把它读成一个符号，或直接跳过；任何地方都没有写 `aria-sort`，生效按钮也没有 `aria-pressed`。看不见字形的用户得不到关于哪一列被排序、朝哪个方向的任何播报。
- 生效状态是一个类（`hk-sort-active`），用于指示符的颜色；非生效列的指示符与标题除此之外没有区别，所以两种状态只靠颜色与箭头相异。
- Clear 按钮的名称就是它的可见文本「Clear」，没有更多语境——在一根列条里，它不说自己清除的是哪个排序。当含义不明显时，请用宿主自己的文字把它放在条旁边。
- 没有标记为 `sortable` 的列完全不产生按钮，所以这种缺席不被任何东西播报。

## 相关组件

- `HkTable`——列头即排序控件的 Vue 表格，排序已替你施加。
- [Cell](./cell.md)——这根条所排序的数据单元格。
- [Selection](./selection.md)——通常放在被排序列旁边的选择列。
- [FilterBar](./filter-bar.md)——收窄列表，而不是给列表排序。
- [Table](./table.md)——这根条当初为其编写的 Rust 表格的组件页。
