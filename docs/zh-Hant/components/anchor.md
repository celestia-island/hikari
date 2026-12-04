---
title: Anchor 錨點導覽
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor 錨點導覽

`Anchor` 是僅限 Rust 的頁內導覽軌：一份渲染成按鈕的 `AnchorItem` 清單，後面接宿主的子節點——也就是它們所指的各節。按壓會把該項目標成作用中，並在瀏覽器目標上把頁面滾到它所指的節。

本頁記載的是一個**舊版遷移表面**。`Anchor` 在元件頁存在之前就落腳在 Rust crate 裡，而 `packages/vue/src` 沒有 `HkAnchor`，所以沒有 Vue 對應件，也沒有共用的樣式表鏡像。它的形狀很窄——一條固定側軌，內含純文字按鈕，加上宿主的內容——而平滑滾動行為只在 crate 以 `wasm32` 編譯時存在：在其他任何目標上，按壓處理器只會移動作用中標記。對新工作而言，宿主自己的目錄標記就是替代品；卡片內的標題清單，配上滾動容器上的 `scroll-behavior: smooth`，能以同樣方式涵蓋同一範圍，而不需要固定定位與受目標限制的滾動。

- 這條軌是為長文件而建：每個 `href` 都是片段（`"#section-id"`），而每個目標都必須是同一個文件中某處帶有該 `id` 的元素。
- 在頁面之間而不是在同一頁內導覽的選單，是 `Menu` 或 [Sidebar (legacy)](./sidebar-legacy.md)。
- 顯示序列中位置、不帶連結的步驟條，是 [Stepper](./stepper.md)。

## 匯入

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor` 把 props 宣告成函式參數而不是結構欄位清單，由 `#[component]` 從它們建出結構：沒有 `#[props(default = …)]` 的參數會變成 `Option<T>` 欄位，由 builder 填上 `Some`。所以 `items` 與 `children` 在結構上是必填的，區塊必須把它們寫成 `Some(…)`——`items: Some(vec![…])` 與 `children: Some(rsx! { … })`——只有在別處文件直接呼叫該函式時，`items` 才裸寫。`position`、`offset` 與 `class` 帶有預設值，裸寫即可。`AnchorItem` 是 crate 自己的兩欄結構——`{ href: String, title: String }`——住在 `hikari_components` 裡，不在 prelude。

## 軌道與它的項目

每個項目都變成一個 `<button class="hk-anchor-link">`。這條軌的類別來自調色板工具 builder——flex 直欄、0.5rem 間距、0.75rem 內距——所以每個按鈕自己的樣式表規則（8px / 12px 內距、不換行、懸停著色）疊在那之上。作用中項目是 `href` 被按壓的那一個，帶 `hk-anchor-active`。

`position` 預設為 `"right"`，選用 `hk-anchor-right`；任何其他值都回落到 `hk-anchor-left`——字串 `"left"` 是唯一不是預設值的。兩個類別都是 `position: fixed` 且垂直置中，所以這條軌脫離內容流，從該側邊緣內縮 20px 浮在頁面上。

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## 子節點插槽與偏移

子節點就是各節，`Anchor` 把它們原樣渲染在與軌相同的包裝裡——除了 `href`，它不會多看一眼。軌是固定的，所以在該包裝裡不佔寬度：宿主讓自己的節欄留在流裡，按鈕則浮在旁邊。

`offset` 是以像素計的 `i32`，預設 `20`。在瀏覽器目標上，按壓會為目標元素算出 `rect.y - offset - scrollY`，並要求平台層以 `smooth` 行為滾過去，於是該節的頂端落在視窗原點下方 `offset` 像素處。給吸頂頁首預留空間正是這個數字存在的理由；這個常數本身不會加到別的地方。

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## 滾動從哪裡來

只有按壓處理器受目標限制。元件的 `use_scrollspy` 輔助項——那個會讓作用中標記跟著滾動位置走的鉤子——同樣宣告在 `#[cfg(target_arch = "wasm32")]` 之下，所以非瀏覽器建置既不編譯也不匯出它。按壓背後的匯出滾動輔助項（`get_element_rect_by_id`、`get_scroll_y`、`scroll_to_with_options`）是平台模組的普通函式並帶空實作，所以上面的樣本在任何目標上都能渲染與編譯；非瀏覽器目標失去的只是實際的移動。

這個分割在由靜態建置渲染這條軌時值得知道：快照顯示每一個項目，卻沒有任何一個帶標記，因為標記初始為空，只有按壓才會填上。

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Anchor`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## 無障礙

- 這條軌是一組 `<button>` 的 `div`，沒有清單語意、沒有群組名稱：螢幕閱讀器遇到的是一顆顆散落的按鈕，而不是「本頁」。當這條軌是真的地標時，請在宿主標記裡把整組包進帶 `aria-label` 的 `nav`。
- `title` 是按鈕唯一的內容，所以無障礙名稱就是項目文字；`href` 從不被渲染成連結，也從不被描述——標題讀起來像標題時這沒問題，不像時就會誤導。
- 沒有任何東西揭露哪個項目是作用中的。`hk-anchor-active` 只是帶背景變化的類別——沒有 `aria-current`，也沒有按壓狀態——所以螢幕閱讀器使用者無法從這條軌判斷自己在哪裡。
- 這些是按鈕，是真的按鈕：Tab 會依序到達它們，Enter / Space 會啟動它們。它們觸發的頁面滾動是 `smooth` 滾動，瀏覽器的動態偏好可能會抑制它。
- 這條軌是 `position: fixed` 且垂直置中：在矮的視窗區上，長的 `items` 清單可能兩端都溢出，因為樣式表沒有設定最大高度，也沒有自己的滾動。

## 相關元件

- [Sidebar (legacy)](./sidebar-legacy.md) —— Rust 的導覽樹，適用於連結指向其他頁面而不是其他標題時。
- [Stepper](./stepper.md) —— 序列條，適用於位置重要而沒有連結時。
- [Layout](./layout.md) —— 通常承載文件各節的舊版框架。
