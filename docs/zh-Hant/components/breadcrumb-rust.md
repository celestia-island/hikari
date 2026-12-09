---
title: 麵包屑（Rust 版）
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb 麵包屑（Rust 版）

`Breadcrumb` 是一個Rust crate 原生元件（鏡像之前的原件）：Rust crate 的路徑軌跡——一個 `<nav aria-label="Breadcrumb">`，裝著 `BreadcrumbItem`，每個都是一個錨點（或純 span）後面接一個雪佛龍分隔符。`BreadcrumbSeparator` 是同一個雪佛龍作為獨立元素。它讓既有的 Rust 頁面繼續建得起來；新程式碼應該偏好 Vue 的軌跡 [HkBreadcrumb](./breadcrumb.md)。

這三件沒有自己的頁面——`BreadcrumbItem` 與 `BreadcrumbSeparator` 在這裡與安排它們的容器一同記載。

- 儘管同名，兩者**不是**彼此的鏡像。`HkBreadcrumb` 是僅限 Vue 的元件，取一個 `items` 陣列（`{ label, to }`）並渲染它自己產生的 `<ol>` 項目；這個 `Breadcrumb` 是 Rust 容器，子節點由宿主寫，而連結／span 的選擇是依每個項目的 `href` 與 `onclick` 決定，它既不渲染清單元素，也沒有自己的 `separator`。兩種語言裡的同一個名字意味著兩個不同的元件。
- 遷移一個已經渲染這種形狀的 Rust 頁面時用它；在新表面上請用 [HkBreadcrumb](./breadcrumb.md)，它擁有清單語意與尺寸級距。
- 側軌中的各節軌跡是 [Sidebar (Rust)](./sidebar-rust.md)——Rust 的導覽區塊，當各節住在固定的旁側欄而不是頁面頂端時。單一「回到清單」連結是 `Link`。

## 匯入

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

每一個都是取自己 props 結構的普通函式：`Breadcrumb(BreadcrumbProps { … })`、`BreadcrumbItem(BreadcrumbItemProps { … })`、`BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`。有欄位的兩個 props 結構——`BreadcrumbProps` 與 `BreadcrumbItemProps`——在 prelude 裡；`BreadcrumbSeparator` 行內宣告它唯一的參數，所以它的結構不在。三者每個欄位都有預設值，所以在 `rsx!` 裡每個 prop 都可以省略——包括 `item_key`，它便渲染成空字串。有兩種寫法**不**可行，兩者都來自那條滑動的必填插槽規則：`Breadcrumb` 尾端的 `children` 必須裸寫（`children: rsx! { … }`），而項目的 `children` 也一樣（`children: rsx! { span { "Home" } }`——注意尾端的逗號）；在任一個外面包 `Some(…)` 是型別錯誤。

## 軌跡與它的項目

`Breadcrumb` 從調色板組出它的類別清單（`hk-breadcrumb` 加上 flex-row 與 0.5rem 間距），接上 `class`，並把 `aria-label="Breadcrumb"` 寫到 `<nav>` 上。它的子節點就是依序排列的項目，別的沒有——元件不加葉節，也不加尾端分隔符。

`BreadcrumbItem` 取三種形狀，由它的兩個欄位決定：有 `href` 時渲染 `<a class="hk-breadcrumb-link">`；沒有 `href` 但有 `onclick` 時渲染仍帶處理器的 `<span class="hk-breadcrumb-link">`；兩者都沒有時渲染 `<span class="hk-breadcrumb-current">`。每種形狀裡，一個裝著雪佛龍的 `span.hk-breadcrumb-separator` 都接在標籤**之後**，所以三個項目的軌跡畫出三個雪佛龍，最後一個拖在當前頁之後。`item_key` 預設為空字串，而標記完全不讀它。

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## 按壓而不是連結，以及 `class`

有 `onclick`、沒有 `href` 的項目是宿主自己路由的情況：這個 span 不可聚焦，也不帶角色，但處理器已接上，而樣式表的 `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` 規則會讓最後一項的文字讀作當前頁，並拿掉它的指標事件——所以點擊處理器應該放在最後一項**之前**的項目上。

容器上的 `class` 接在調色板類別之後，項目上的 `class` 接在該項目自己的類別之後；兩者都是為單一軌跡調整間距的逃生口。

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## 獨立分隔符

`BreadcrumbSeparator` 渲染 `span.hk-breadcrumb-separator`，取單一 `separator` 字串，預設為空。空的意思是 16px 的雪佛龍 SVG；任何非空值就改寫成文字，所以 `separator: "›".to_string()` 給出字元分隔符。注意這**不是** `BreadcrumbProps` 上的 `separator`——那一個宣告在容器上，預設 `"/"`，而沒有任何程式路徑讀它，所以它永遠到不了任何項目或頁面。

項目本身已經接了雪佛龍，所以放在項目之間的分隔符會讓分隔加倍：請把獨立元素用在你已抑制雪佛龍的項目旁，或用於手寫軌跡裡的分隔符。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Breadcrumb`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**屬性** — `BreadcrumbItem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**屬性** — `BreadcrumbSeparator`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 容器是真的 `<nav>`，名稱是「Breadcrumb」，所以螢幕閱讀器使用者得到一個可以跳過去的 `navigation` 地標。一頁上的兩條軌跡會產生兩個同名地標；請拆分它們，或在宿主標記裡為其中一個改名。
- 這裡**沒有清單**：項目是連結與 span 的 `div`，所以層級數與「當前頁」都不會被播報。`aria-current="page"` 兩個元件都不寫——當前項目只靠 `hk-breadcrumb-current` 類別與樣式表的最後子規則標示。
- 雪佛龍分隔符是沒有 `aria-hidden`、沒有標題的行內 SVG，所以螢幕閱讀器可能停在它上面卻什麼都不唸。最後一項尾端那個雪佛龍是常見的麻煩；Vue 的軌跡 [HkBreadcrumb](./breadcrumb.md) 在最後一項之後省略分隔符。
- 以 `onclick`、沒有 `href` 變成可點擊的項目是 `<span>`：它不可聚焦、沒有角色，所以動作是純指標的。每當軌跡必須能用鍵盤操作，請給宿主真正的連結（`href`）。
- 最後一項的指標事件由樣式表移除，那對「你在這裡」是正確的形狀，對選單則是錯誤的位置。

## 相關元件

- [HkBreadcrumb](./breadcrumb.md) —— 同名的 Vue 軌跡；新表面偏好的拼法，且不是這個元件的鏡像。
- [Sidebar (Rust)](./sidebar-rust.md) —— Rust 的區塊樹，當軌跡是側軌而不是路徑時。
- [Stepper](./stepper.md) —— 帶編號的序列條，當流程中的位置比階層中的位置更要緊時。
