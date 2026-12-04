---
title: Cell 儲存格
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell 儲存格

`Cell` 是一個舊版遷移表面：Rust crate 的單一表格儲存格。它發出 `<td>`，其類別清單讀自宿主傳入的 `ColumnDef`（`hk-cell` 加上該欄的對齊），把列與欄的索引作為 `data-*` 屬性蓋上去，並把 `value` 印出來，或交給宿主提供的渲染器。它不畫欄標題、不畫列、不畫表格，也不畫 `thead`——那些由宿主拼起來。

新程式碼不該用 `Cell` 拼出內容體。Vue 表面提供 `HkTable`，它擁有整張表：取一個 `columns` 陣列與一個 `rows` 陣列，自己渲染 `<thead>` / `<tbody>` / `<caption>`，並加上用零散儲存格拼出來的頁面必須自己重新發明的尺寸、斑馬紋、懸停、排序、選取、列動作與複製可負擔性。

- 只在遷移已經渲染這種形狀的 Rust 頁面時用它。在新表面上請用 `HkTable`——那裡的儲存格是列物件裡的一個值，不是一個元件。
- `HkTable` 也給每個表頭儲存格 `scope="col"`，並讓欄可以被標為可排序；`Cell` 在它的欄上提供 `sortable` 旗標，但儲存格本身從不畫排序可負擔性（做這件事的是另一條獨立的 `Sort` 條——見 [Sort](./sort.md)）。
- 單一的開頭核取方塊欄，而不是資料儲存格，是 [Selection](./selection.md) 或 [RowSelection](./row-selection.md)；儲存格之上的列是 [ListRow](./list-row.md)。

## 匯入

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` 是普通函式 `Cell(CellProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，除了 `column`，那唯一的必填欄位（`ColumnDef` 實作 `Default`，所以 `column: ColumnDef::default()` 能編譯——它只是渲染一個空 `data-key`、左對齊的儲存格）。`CellProps` 與 `ColumnProps` 在 prelude 裡；`ColumnDef`、`ColumnAlign`、`CellRenderer` 與 `create_cell_renderer` 不在，所以指名它們的宿主從 `hikari_components` 取，如上方的匯入行所示。`render` 閉包由自由函式 `create_cell_renderer` 包裝，那是該型別唯一的公開建構子。

## 單一儲存格

類別清單是從欄建出的，不是從儲存格：`hk-cell`，然後 `ColumnDef::align` 的 `hk-align-left` / `hk-align-center` / `hk-align-right`，然後每個實例都有的 `hk-cell-hover`，然後 `editable` 開啟時的 `hk-cell-editable`，最後是宿主加的 `class`。`<td>` 永遠帶 `data-row-index`、`data-col-index`（未給時都是 `"0"`）與 `data-key`（欄的 `column_key`），而且——只在預設路徑上——帶 `data-editable`。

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

## 自訂渲染器

`render` 取一個 `CellRenderer`，即 `Rc<dyn Fn(&str, usize, usize) -> Element>`；`create_cell_renderer` 從一個收到 `value` 與兩個索引的閉包建出它。有渲染器時元件在跑預設路徑**之前**回傳 `td`，所以 `data-editable` 不會被蓋上，而 `editable` 只到達類別清單。儲存格仍不印自己的包裝：閉包回傳什麼，就直接落在 `<td>` 裡。

渲染器不是 `CellProps` 上 `PartialEq` 的一部分（只比較 `value`、`column`、兩個索引、`class` 與 `editable`），所以換上一個值相同、閉包不同的渲染器不會導致重新渲染。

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

## 形狀備註

- `ColumnDef` 上的 `title`**不**由 `Cell` 渲染：它是另一個元件所放置的表頭文字（`HkTable` 的 `<th>`，或 `Column`）。用有標題的欄建出的儲存格仍只顯示 `value`。
- `width`、`min_width`、`max_width`、`fixed`、`sortable`、`filterable`、`resizable` 與欄自己的 `class` 在 `Cell` 裡沒有人讀；類別清單只來自 `align` 與宿主的 `class`。
- `class` 接在調色板類別之後，沒有自己的分隔空格，所以以 `..Default::default()` 為基礎的欄加上空 `class` 會保留調色板 builder 留下的尾端空格——在標記裡是外觀問題，在 CSS 裡無害。

<!-- api:start -->
## API

### Rust

**屬性** — `Cell`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## 無障礙

- 元件發出真正的 `<td>`，所以它繼承宿主包在它外面的任何表格的語意——但它不寫 `scope`、不寫表頭關聯、也不寫 `role`。`HkTable` 為每個表頭發出 `<th scope="col">`；手建的表格必須自己提供表頭列與它的 `scope`。
- `data-*` 索引是給宿主 CSS 與測試用的鉤子，不是給輔助技術的：列與欄的位置永遠不會從它們被播報。
- `editable` 只是一個類別，（在預設路徑上）也只是一個 `data-editable` 屬性。沒有 `<input>`、沒有 `contenteditable`、沒有 `aria-readonly`，所以標為可編輯的儲存格仍是純文字——編輯可負擔性是宿主自己要建的。
- 文字是儲存格內容；自訂渲染器的輸出原樣插在 `<td>` 裡，因此名稱與角色由宿主負責。

## 相關元件

- `HkTable` —— 取代手拼儲存格內容體的 Vue 表格：欄定義、排序、選取與列動作都在一個元件裡。
- [Sort](./sort.md) —— 屬於一組欄的排序條，而不是單一儲存格上的可負擔性。
- [Selection](./selection.md) 與 [RowSelection](./row-selection.md) —— 開頭的選取欄與逐列核取方塊。
- [ListRow](./list-row.md) —— 清單的列形狀，當資料不是網格時。
- [Table](./table.md) —— 這個儲存格當初所為的 Rust 表格之元件頁。
