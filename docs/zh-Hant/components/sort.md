---
title: Sort 排序
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort 排序

`Sort` 是一個舊版遷移表面：Rust crate 的排序條——從 `columns` 清單為每個可排序列一顆 `<button>`，各自印出列標題與方向字形，加上一個只在設了方向時出現的「Clear」按鈕。它畫控制項並回報下一個排序狀態；它自己永不排序任何東西，也不渲染表格。

新程式碼應該經由 `HkTable` 排序，它讓列頁首本身成為排序控制項：表格上或單列上的 `sortable` 上膛它，頁首循環遞增 → 遞減 → 關閉，而列在元件裡被重排。

- 遷移手繪表格、需要條放在旁邊的 Rust 頁面時用 `Sort`；新表格請用 `HkTable` 的 `sortable`。
- `Sort` 是一條列的條；`HkTable` 的排序住在頁首裡。兩者永不在同一個表格共存。
- 對記錄的排序*篩選*而不是列條是 [FilterBar](./filter-bar.md)；單一選擇器是 `HkSelect`。

## 匯入

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` 是普通函式 `Sort(SortProps { … })`。在 `rsx!` 裡 `column` 預設 `""`、`direction` 預設 `SortDirection::None`、`columns` 預設空清單、`class` 預設 `""`、`on_sort_change` 預設 `None`——所以沒有列的條是合法的並渲染空的 `div.hk-sort`。`SortProps` 在 prelude 裡；`SortDirection`、`SortConfig` 與 `ColumnDef` 不在，所以指名它們的宿主從 `hikari_components` 取（寫在 `rsx!` 裡的列舉值不需要匯入）。

## 條

容器是 `div.hk-sort`（8px 間距的換行 flex 列），而 `class` 接在它之後。只有 `sortable` 旗標開著的列得到按鈕——`hk-sort-button`，當那一列是作用中且方向不是 `None` 時加上 `hk-sort-active`。每顆按鈕持有 `span.hk-sort-title`（列的 `title`）與 `span.hk-sort-indicator`，也就是字形。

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

## 方向與清除按鈕

方向顯示成字元而不是圖示：什麼都沒排序時 `⇅`、遞增 `↑`、遞減 `↓`——作用中列的指示器得到箭頭，其他每列維持 `⇅`。`direction` 不是 `None` 時尾端附加 `button.hk-sort-clear`，持文字「Clear」與小十字 SVG；它回報空列配 `SortDirection::None`。

`SortDirection::toggle` 走 `None → Ascending → Descending → None`，而 `SortDirection::icon` 是產生三個字形的那個。已棄用的 `SortDirection::class` 仍存在以維持原始碼相容，但回傳 `hk-sort-asc` / `hk-sort-desc`，那是沒有元件發出、也沒有樣式表上樣式的東西。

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

## 按壓回報什麼

`on_sort_change` 是 `EventHandler<SortConfig>`，其中 `SortConfig` 攜帶 `column` 與 `direction`。按作用中列呼叫 `SortDirection::toggle`；按不同列永遠從 `SortDirection::Ascending` 開始。清除按鈕以空列與 `SortDirection::None` 呼叫它。宿主套用順序並把新的 `column` / `direction` 傳回；元件不持有自己的狀態，而快照永不執行處理器。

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

**屬性** — `Sort`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 每個控制項都是真 `<button>`，所以它在 Tab 順序裡、Enter 與 Space 啟動它，而螢幕閱讀器播報由其文字命名的按鈕（「Name」、「Qty」、「Clear」）。
- 方向由字形（`⇅` / `↑` / `↓`）承載，螢幕閱讀器可能讀成符號或跳過；沒有在任何地方寫 `aria-sort`，而作用中按鈕得不到 `aria-pressed`。看不到字形的使用者得不到哪一列被排序或哪個方向的播報。
- 作用中狀態是類別（`hk-sort-active`）用於指示器的顏色；非作用中列的字形與標題在其他方面相同，所以兩個狀態只差顏色與箭頭。
- 清除按鈕的名稱是它的可見文字「Clear」，沒有進一步 context——在一條列的條裡它不說清的是哪個排序。意義不明顯時請用宿主自己的文字把它放在條旁邊。
- 沒標 `sortable` 的列完全不產生按鈕，所以那個缺席什麼都不播報。

## 相關元件

- `HkTable` —— 列頁首就是排序控制的 Vue 表格，替你套用排序。
- [Cell](./cell.md) —— 條所排序的資料格。
- [Selection](./selection.md) —— 通常放在被排序列旁的選擇欄。
- [FilterBar](./filter-bar.md) —— 縮小清單而不是排序它。
- [Table](./table.md) —— 這條條所為而寫的 Rust 表格之元件頁。
