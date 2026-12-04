---
title: Grid 柵格
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid 柵格

`Grid` 是僅限 Rust 的欄系統：`columns` 個等寬軌道的 CSS 網格，其子節點是 `Col`，各自聲稱一個跨距（以及選填的偏移）。`Row` 是同一家族裡的 flex 對應物——一條帶間距、對齊與校準的換行 flex 列——兩者在這裡一起記載，因為沒有它的網格，`Col` 沒有意義。

本頁記載的是一個**舊版遷移表面**。這個家族在元件頁存在之前就落腳在 Rust crate 裡，而 `packages/vue/src` 沒有 `HkGrid` / `HkRow` / `HkCol`，所以沒有 Vue 對應件，也沒有共用樣式表鏡像。對新工作而言，宿主自己標記上的純 CSS Grid 或 flexbox 就取代它——這個元件真正的表面只有一個行內 `grid-template-columns` 加上每欄一個行內 `grid-column`，那是 CSS 直接做的事——或者需要的是響應式 max-width 包裝而不是欄時，用 `Container`。

- 整頁骨架是宿主的事；舊版框架是 [Layout](./layout.md)。
- 區塊之間的垂直節奏與間距是 `Space`；區塊之間的線是 [Divider](./divider.md)。
- 恰好包含一個網格的具名內容區塊是 `Section`。

## 匯入

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

每一個都是普通函式：`Grid(GridProps { … })`、`Col(ColProps { … })`、`Row(RowProps { … })`。三者都有 `children` 作為必填欄位，而三個 props 結構沒有一個被 prelude 再匯出——需要指名它們的宿主，從 `hikari_components` 本身取。在 `rsx!` 裡除了必填插槽欄位，每個 prop 都可以省略——而那個欄位在這個家族裡必須被指名（見下），所以每個範例都明確傳它。

## Grid 與 Col

`Grid` 行內寫 `grid-template-columns: repeat({columns}, minmax(0, 1fr))`，`columns` 預設 12；`gap` 從封閉集合挑一個級距——`sm`（0.5rem）、`md`（1rem，預設）與 `lg`（1.5rem）——其他任何值回落到 `md`。長內容不會把軌道撐爆，因為 `minmax(0, 1fr)` 讓軌道能縮到內容寬度以下。

`Col` 從 `span` 行內寫 `grid-column: span N`，而設了 `offset` 時寫 `grid-column: {offset + 1} / span N`——偏移是要跳過的軌道數，而樣式表的 `.hk-col` 只加 `min-width: 0`。`span` 省略時預設 12，所以裸 `Col` 佔滿整列。

## 命名子節點插槽

在這個家族裡子節點經由一個字面上叫 `children` 的欄位到達，三個元件上都寫成 `children: Some(rsx! { … })`——`Grid`、`Col` 與 `Row` 形狀相同。裸的 `Grid { Col { … } }` 編譯不過：巨集把區塊的節點當成純節點交給插槽，而插槽期待 `Option<VNode>`（`E0308: expected Option<VNode>, found VNode`）。整個省略該欄位會在渲染時以 `` `children` is required but was not provided `` panic。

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

## 偏移與 Row

`offset` 在欄開始之前跳過軌道，那是把一欄推到尾端而不必加空填充欄的方式：十二軌網格裡的 `span: 4, offset: 4` 從第五軌開始並跨四軌。

`Row` 是 flex 手足：`gap` 讀同樣的 `sm` / `md` / `lg` 級距（預設 `md`），`wrap` 預設 `true`，`justify` 取 `start`（預設）、`center`、`end`、`between` 或 `around`，而 `align` 取 `start`、`end`、`stretch` 或 `center`（預設）。`rtl` 為該實例覆寫主題的排版方向，把這一列翻成 `row-reverse`。元件寫的行內樣式在前，`style` prop 接在最後，所以宿主可以覆寫它不喜歡的宣告。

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

## 響應式跨距

`span_md` 與 `span_lg` 填入 `md:col-span-*` / `lg:col-span-*` 工具類別，而斷點是樣式表自己的：`md` 從 768px，`lg` 從 1024px。`span_sm` 有宣告卻沒有樣式表對應——沒有 `sm:col-span-*` 規則，也沒有任何東西讀它，所以略過它在畫面上什麼都不改。基礎類別背後**沒有**斷點——`.col-responsive` 是 `grid-column: span 12`，而元件也行內寫 `grid-column: span N`，所以在 768px 以下的視窗區，欄仍跨它的基礎跨距，不是十二。需要真正行動優先堆疊的宿主，自己設定行內宣告，或用自己的類別。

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

**屬性** — `Grid`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**屬性** — `Row`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**屬性** — `Col`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- `Grid`、`Col` 與 `Row` 渲染沒有角色、沒有地標、沒有名稱的純 `div`；閱讀與 Tab 順序是宿主所寫的 DOM 順序，而經由 `offset` 或反向 `Row` 的視覺重排不改變它——請為鍵盤與螢幕閱讀器使用者保持 DOM 順序有意義。
- 換行（`Row.wrap`，預設）在窄視窗區可能視覺上重排項目；沒有東西宣告重排，所以避免把標籤與它的控制項分在換行兩側。
- 這裡沒有焦點管理或鍵盤處理；焦點停靠點來自內容。
- `Grid` 行內寫軌道清單，所以宿主樣式表若不覆寫該行內宣告，就無法給它加斷點。

## 相關元件

- [Layout](./layout.md) —— 舊版頁面框架，其內容列持有 aside 與主區。
- `Container` —— 頁面內容的響應式 max-width 包裝。
- `Space` —— 網格列之間垂直節奏所用的堆疊／間距原語。
- [Divider](./divider.md) —— 規則線，當區域需要可見的邊而不是空隙時。
