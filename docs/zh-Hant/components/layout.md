---
title: Layout 佈局
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout 佈局

`Layout` 是僅限 Rust 的應用骨架：固定背景、滿寬頁首、一個持有 aside 與可捲動主區的內容列，以及滿寬頁腳。它放置的四件——`Header`、`Aside`、`Content`、`Footer`——沒有自己的頁面；本頁與安排它們的框架一同記載。

本頁記載的是一個**舊版遷移表面**。`Layout` 在元件頁存在之前就落腳在 Rust crate 裡，而 `packages/vue/src` 沒有 `HkLayout`，所以沒有 Vue 對應件，也沒有共用樣式表鏡像。請把它的形狀當成已凍結，而不是既定樣式。對新工作而言，宿主自己的頁面骨架（圍住頁面各真實區域的 CSS 網格或 flex 外殼）取代 `Layout`：這個元件硬寫一個 `100vh` 的盒子、一個在 64px 頁首下仍用 `calc(100vh - 60px)` 的內容體，還把一個 `Background` 層灌進每棵樹，那會與已經自擁版面的頁面相爭——而 `Header` / `Aside` / `Footer` 在這樣的外殼裡仍可各自使用。

- 頁面或畫布上方的浮動條是 [DockBar](./dock-bar.md)；頁面骨架是宿主自己的標記。
- 框架之後，內容是普通區段：具名區塊用 `Section`，間隙用 `Space`，規則線用 [Divider](./divider.md)。
- 響應式欄系統是 [Grid](./grid.md)。

## 匯入

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

 每一個都是直接取 props 的普通函式：`Layout(LayoutProps { … })`、`Header(HeaderProps { … })`。`Layout` / `Header` / `Content` / `Aside` 以行內參數清單宣告，所以它們的 `*Props` 結構沒有被 prelude 再匯出——宿主需要指名型別時請明確匯入。`Footer` 是唯一宣告 `FooterProps` 的，而它在 prelude 裡；`Grid` / `Row` / `Col` 遵循同樣的分割（見 [Grid](./grid.md)）。在 `rsx!` 裡除了必填的 `children` 插槽，每個 prop 都可以省略，而那個插槽在五個元件上都沒有預設值。略過它時，它會以 `` `children` is required but was not provided `` 這個訊息 panic，In these examples `children` is written as `children: Some(rsx! { … })` on `Layout`, `Header` and `Aside` — the shape the macro accepts here — and as the bare `children: rsx! { … }` the `Footer` and `Content` blocks take; `header`, `aside` and `right_content` are `Option` slots written as `Some(rsx! { … })`

## 框架（Layout、Header、Aside、Footer）

`Layout` 有三個插槽 props 與一個預設插槽：`header` 在頂端滿寬渲染、`aside` 變成側欄並開啟 `hk-layout-has-sidebar` 類別（主區旁一條 260px 的固定欄）、`footer` 在底部滿寬渲染，而子節點填滿 `<main class="hk-layout-content">`，那是框架唯一的捲動區。`glassmorphism` 與 `background_color` 有宣告但樣式表兩者都忽略：根是 `transparent`，而 `hk-layout-light` 覆寫自己的背景，所以框架背後唯一被畫的東西，就是元件永遠最先發出的 `Background` 元素。

框架是 `height: 100vh` 配 `overflow: hidden`，所以它不論掛在哪裡都聲稱整個視窗區；因此在文件範例裡它填滿舞台，而不是被舞台裝框。

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header 與 Aside

`Header` 是貼頂條：64px 高，`top: 0` 的 `position: sticky`、`z-index: 100`，底部有框線，直到 `bordered: false` 把它切到透明變體。它的子節點是前導簇；`right_content` 是釘在對邊的尾端元素。`show_menu_toggle` 加上漢堡選單，它在 768px 以上是 `display: none`，只在窄視窗區可達，而 `on_menu_toggle` 是宿主給它的處理器。

`Aside` 是側欄：`width` 是 `sm` / `md` / `lg` 之一（依樣式表自己的值是 200 / 260 / 320px——`Layout` 為它安排的欄硬寫 260px），`variant` 是 `light` 或其他任何值（代表 `dark`），而 `header` / `footer` 是框住捲動內容區的選填元素插槽。`rtl` 為這個實例覆寫主題的排版方向。兩個 props 有宣告卻無作用：`collapsible` 與 `initial_open` 種下一個本機 `use_signal`，而樣式表裡沒有規則讀它，所以抽屜從不真的繞著面板收合——需要收合的宿主自己那一側維持它。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content 與 Footer

`Content` 是主區包裝：`background_color` 預設 `var(--hi-background, #f5f5f5)`，`padding` 預設字串 `"p-6 lg:p-10"`——元件把它原樣寫進 `style="padding: …"`，所以那個預設只在它是合法 CSS 值時才作為內距宣告生效，想要原本那個內縮的宿主得傳真正的長度。`scrollable`（預設）加上 `overflow-y-auto`。

`Footer` 是一條置中、24px 內距、帶上框線的條；它的子節點是唯一的內容。`Header` 與 `Aside` 都坐在框架的內容列裡，而 `Content` 是主區不是框架自己 `<main>` 時你會去找的包裝。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Layout`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**屬性** — `Aside`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**屬性** — `Content`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**屬性** — `Header`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**屬性** — `Footer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 框架渲染真正的 `header`、`main` 與 `footer` 元素，所以輔助技術從標籤名得到 `banner` 與 `contentinfo` 地標——但只在框架是頁面頂層版面時；把它嵌在另一個 article/section 裡會讓那些變成作用域地標。
- `Aside` 渲染裸 `<aside>`，只有具名時才是 complementary 地標；請給它的頁首插槽真正的標題（`h2`），好讓該欄能被地標或標題跳轉跳過。
- 捲動區是 `<main class="hk-layout-content">`；鍵盤使用者只有在它被聚焦時才把它當成可聚焦捲動盒到達，所以請讓被聚焦的內容留在它裡面，而不是依賴該區域本身作為停靠點。
- `Header` 能渲染的選單切換器有硬寫的 `aria-label="Toggle menu"`，並在 768px 以上由 CSS 隱藏；把 `on_menu_toggle` 指向抽屜，只在該抽屜存在時才讓按鈕誠實。
- `Layout` 把 `Background` 元素畫進每棵樹且不給它文字；它是裝飾，不帶名稱。

## 相關元件

- [DockBar](./dock-bar.md) —— 活在頁面或畫布上方而不是框架裡的停靠所用浮動條。
- [Grid](./grid.md) —— 宿主可用來建自己骨架的欄系統。
- `Section` —— 具名內容區塊，間隙用 `Spacer`。
- `Container` —— 頁面內容的響應式 max-width 包裝。
- [Divider](./divider.md) —— 手建骨架各區之間的規則線。
