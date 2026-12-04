---
title: Pagination 分頁
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination 分頁

`Pagination` 是一個舊版遷移表面：Rust crate 的頁碼條——前一頁箭頭、頁碼（七頁以內是連續一段，超過則是帶省略號按鈕的視窗）、後一頁箭頭，以及選填的「x–y of n」讀數與頁面大小選擇器。它不渲染任何列，也不抓取任何東西：宿主說明有多少項目，這條條回報被要求的是哪一頁。

`PaginationButton` 是這條條所由組成的單頁按鈕，它沒有自己的頁面；本頁與安排它的條一同記載。它渲染箭頭、數字或省略號，並把結果包進給這條條按壓高亮的發光裡——而它是這個家族裡**任何拼法都無法從 `rsx!` 到達**的那一個成員（見下方「PaginationButton」）。

新程式碼應該經由 `HkCardList` 分頁，它擁有整個清單表面——列、總數、空狀態與自己的分頁器——而不是在手工繪製的表格或清單旁掛一條頁碼條。

- 遷移把列與分頁器分開的 Rust 頁面時用 `Pagination`；新清單請用 `HkCardList`。
- 這條條自己的頁碼在這個元件之外只是純文字；每一頁*包含*什麼是宿主的事。
- 讀數是捲動位置而不是頁碼的是 `ScrollProgressDock`；「載入更多」尾巴是 [LoadMore](./load-more.md)。

## 匯入

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination` 是普通函式 `Pagination(PaginationProps { … })`。在 `rsx!` 裡 `current` 預設 `1`、`page_size` 預設 `10`、`show_size_changer` 與 `show_total` 預設 `false`、`page_size_options` 預設 `[10, 20, 50, 100]`、`class` 預設 `""`、兩個處理器預設 `None`、`instance_id` 預設 `None`；`total` 是唯一沒有宣告預設值的欄位（由巨集填入）。`PaginationProps` 與 `PaginationButtonProps` 都在 prelude 裡；`PaginationButtonContent` 不在，所以指名該列舉的宿主從 `hikari_components` 取它。

## 頁碼與視窗

頁數由 `total` 與 `page_size` 推導——`(total - 1) / page_size + 1`，`0` 個項目算作一頁。七頁以內這條條把每個數字印成 `button.hk-pagination-item`，當前那個另帶 `hk-pagination-active`；超過七頁它印 `1`、視窗向右移動時的跳頁省略號、当前頁與它兩個鄰居、右邊仍有頁時的第二个省略號，以及最後一個數字。

`current` 種下這條條；之後這條條保有自己的頁碼 signal。前一頁箭頭在第 1 頁時 `disabled`，後一頁在最後一頁時如此，而兩者都是同一個按鈕外殼裡的 `Arrow` 字形；每顆按鈕——包括箭頭——都包進 `Glow`，所以主色聚光燈跟隨按壓。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## 總計、頁面大小與省略號

`show_total` 在前面加上 `div.hk-pagination-total`，以文字持有當前視窗；`show_size_changer` 在前面加上 `div.hk-pagination-size-selector`，持有 `select.hk-pagination-size-select`，其選項來自 `page_size_options`。改變大小會重算頁數，並在現在超出的情況下夾限頁碼，然後經由 `on_size_change` 回報。

**鏡像把其中兩項印成字面文字。** `div.hk-pagination-total` 渲染字串 `{_start}-{_end} of {total_items}`，而每個大小選項渲染 `{size} / page`——混合字串原樣傳過去而不是插值，所以讀者看到大括號。跳頁彈出層的 `Page 1 to {total_pages}` 行同樣如此，而那一行另外只存在於開啟的省略號分支裡，所以永不出現在快照中。

省略號按鈕不是死文字：它開啟一個帶數字欄位、箭頭按鈕與「Page 1 to n」行的小彈出層，並在確認時跳頁。兩個省略號錨點共用每個實例一個跳頁狀態，那就是 `instance_id` 存在的原因：兩條同（預設）id 的條會寫同樣兩個 DOM id 並開啟同一個層——請給每條條自己的。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## 一次按壓回報什麼

`on_change` 是 `EventHandler<u32>`，以按壓所要求的頁碼觸發（箭頭、數字或跳頁）；`on_size_change` 是 `EventHandler<u32>`，以新的頁面大小觸發。這條條先推進自己的 signal，所以忽略回呼的宿主仍看到本地頁碼移動——只在資料到達時把 `current` 餵回去。快照是宣告式的：樣本裡的標記只來自 `current`。

## PaginationButton

`PaginationButton` 是這條條各控制項共用的按鈕外殼：`div.hk-pagination-item`（`active` 時加上 `hk-pagination-active`），固定 28px 行內盒，持有來自 `PaginationButtonContent` 的 `Arrow`、`Text` 或字面的「...」，除 `disabled` 外都包進 `Glow`。它的 `glow_blur` / `glow_color` / `glow_intensity` 調整那個發光。

它這裡沒有標記範例，因為 **`rsx!` 區塊根本建不出它**：巨集發出的逐欄位形式需要 props 結構上有 `Default`，而 `PaginationButtonProps` 只衍生 `Clone, PartialEq, Props`，所以 `PaginationButton { … }` 失敗。本倉自己的文件工作區裡對 `cargo build` 試過的三種拼法，以及各自回報什麼：

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```

直接呼叫可行，在 `rsx!` 之外——`PaginationButton(PaginationButtonProps { … })` 回傳元素——但圍欄必須終於 `rsx!` 根，所以文件範例展示不了它。手動遷移這段程式碼時，那次呼叫有兩件事值得知道：`onclick` 是裸 `EventHandler<MouseEvent>`（不是 `Option<…>`，與這個家族其他每個處理器不同），所以寫成 `onclick: event_handler(|_event: MouseEvent| ())`；而這條條自己**不**用這個元件——`Pagination` 建自己的 `button.hk-pagination-item` 元素，這就是為什麼條的控制項是真按鈕而這個的盒子是 `div`。

<!-- api:start -->
## API

### Rust

**屬性** — `Pagination`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**屬性** — `PaginationButton`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

## 無障礙

- 條的頁碼控制項是真正的 `<button>` 元素，所以它們在 Tab 順序裡且 Enter / Space 啟動它們；停用的箭頭是真的停用，那把它們移出 Tab 順序並告訴螢幕閱讀器不可用。（獨立的 `PaginationButton`，若宿主真的用它，改為發出帶點擊處理器的 `div`——沒有角色，沒有 Tab 停靠點。）
- 沒有任何東西向輔助技術標示當前頁：`hk-pagination-active` 是類別，也沒有寫 `aria-current="page"`（或 `aria-pressed`），所以被選的頁碼與其他每個數字一樣被播報。
- 這條條沒有地標、沒有清單、沒有群組角色，而箭頭沒有無障礙名稱：按鈕唯一的內容是沒有 `aria-label` 也沒有 `title` 的 SVG 字形，所以螢幕閱讀器為上一頁與下一頁遇到無名按鈕。
- 省略號按鈕是持有點點圖示的 `<button>`，同樣無名；它們開啟的彈出層內容（數字欄位、送出箭頭、範圍行）坐在按鈕名稱之外。
- 大小選擇器是原生 `<select>`，選項拼作「`<n>` / page」；它沒有關聯的 `<label>`，所以控制項被播報時除了選項文字沒有目的。
- 總計讀數是沒有標籤的純文字，所以「51-100 of 250」被讀成一段數字而不是一個總量中的範圍。

## 相關元件

- `HkCardList` —— 擁有列、總數、空狀態與自己分頁器的 Vue 清單；散列列旁所掛頁碼條的替代品。
- [LoadMore](./load-more.md) 與 [InfiniteTail](./infinite-tail.md) —— 就地長大清單而不是分頁。
- [Cell](./cell.md) 與 [Table](./table.md) —— 分頁器所驅動的列，以及它們所為而寫的 Rust 表格。
- `ScrollProgressDock` —— 你在長清單的哪裡，而不是你在哪一頁。
