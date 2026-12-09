---
title: 側欄（Rust 版）
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar 側欄（Rust 版）

`Sidebar` 是一個Rust crate 原生元件（鏡像之前的原件）：Rust crate 的多層導覽樹——一個 `<nav aria-label="Sidebar navigation">`，其子節點是 `SidebarSection`、`SidebarItem` 與 `SidebarLeaf`，每層折疊自己的子節點。它讓既有 Rust 頁面繼續建得起來；新程式碼應該偏好 Vue 面板 [HkSidebar](./sidebar.md)。

三個列元件沒有自己的頁面，所以本頁與提供它們選取 context 的容器一同記載它們。

- 兩者儘管同名，**不是**彼此的鏡像。`HkSidebar` 是僅限 Vue 的面板：帶 `header` / `footer` 插槽的 `<aside>`、帶懸停窺視的可收合圖示軌道，而它完全不渲染列——宿主把選單放進去。這個 `Sidebar` 是 Rust 的 `<nav>`，出貨自己的區段、項目與葉節點樹。兩種語言裡同一個名字意味著兩個不同元件。
- 遷移已經渲染這種形狀的 Rust 頁面時用它；新表面請用 [HkSidebar](./sidebar.md)，它擁有框架並把導覽留給它所包住的選單。
- 路徑軌跡而不是樹是 [Breadcrumb (Rust)](./breadcrumb-rust.md)；同一份文件上的頁內軌道是 `Anchor`。

## 匯入

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

每一個都是取自己 props 結構的普通函式：`Sidebar(SidebarProps { … })`、`SidebarSection(SidebarSectionProps { … })`，另外兩個同理。四個 props 結構都在 prelude 裡，而四者每個欄位都有預設值——沒有 `id` 也沒有標題的列是合法的並渲染成空。唯一必須刻意寫出的是嵌套插槽：`SidebarSection` 與 `SidebarLeaf` 上的 `children` 欄位裸寫（`children: rsx! { … }`），而 `SidebarItem` 上是寫成 `Some(rsx! { … })` 的 `items: Option<Element>` 插槽；`SidebarItem` 的 `content` 插槽同樣是 `Some(…)`。

## 容器與選取 context

`Sidebar` 渲染 `<nav class="hk-sidebar">`，帶 `role="navigation"` 與硬寫的 `aria-label="Sidebar navigation"`，接上 `class`，而——讓列能運作的那部分——對它底下的一切提供 `SidebarContext`：當前 `active_id` 與一個 `on_select` 回呼。`SidebarLeaf` 讀那個 context，把自己的 `id` 與 `active_id` 比較，相符時標自己 `data-active="true"`，並在點擊時以自己的 `id` 呼叫 `on_select`。

所以形狀是 `Sidebar { active_id, on_select, … rows … }` 而宿主擁有狀態：按葉節點回報 id，宿主把新的 `active_id` 傳回。因為不是 context 項目，`SidebarItem` 永不回報按壓。

樣式表給面板 `width: 100%` 與 `height: 100%`，所以它填滿宿主給它的任何盒子；沒有帶尺寸的父層時它在文件流裡收合到內容。

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## 區段、項目與葉節點

`SidebarSection` 是頂層群組：一個可點擊頁首（`div.hk-sidebar-section-header`，持有標題、選填 `secondary_title` 與雪佛龍），切換子節點容器上的 `data-expanded` 屬性，而容器的 `aria-hidden` 跟隨同一狀態。`default_expanded` 是初始值，也是快照所顯示的值；`class` 接在區段自己的類別之後，是區段唯一的樣式鉤子。

`SidebarItem` 是中間層：永遠可見的頁首、選填 `content` 元素（宿主的 `a`、徽章、該列該顯示而非標籤的任何東西）與選填 `items` 元素——嵌套列。只有帶 `items` 的項目才得到雪佛龍，也只有那時頁首才切換：沒有子節點的項目可點擊但無作用。

`SidebarLeaf` 是終端列：帶 `role="button"`、`tabindex="0"`、`data-id`、`data-active` 與其子節點（加上選填 `secondary_label`）的 `div`。它是回報選取的列。

嵌套是任意的：每個額外 `.hk-sidebar-item-children` 層為頁首內距加上 0.5rem 縮排，直到第四層的規則。

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## 列裡的宿主內容，以及宿主類別

`SidebarItem` 的 `content` 插槽整批取代標籤標記；樣式表讓後代 `a` 填滿整個頁首列，方式是對列的內距定位它，所以宿主的連結得到全寬命中區。`SidebarLeaf` 沒有 content 插槽——它的子節點就是列的身體——所以那裡的連結是宿主自己放在子節點裡的 `<a>`，而指標落在的是錨點，不是 `div`。

四個元件都取 `class`；在列上是接在列自己的類別之後，那是這個家族唯一的樣式鉤子——整個家族沒有任何地方有 `style` prop。

`on_select` 是 `Callback<String>`：樣本給它一個把 id 寫進宿主 signal 的，那是活頁面所用的接線。快照永不執行它——樣本裡的標記只來自 `active_id`。

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Sidebar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**屬性** — `SidebarSection`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**屬性** — `SidebarItem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**屬性** — `SidebarLeaf`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## 無障礙

- 容器是真 `<nav>` 配 `aria-label`，而該區域所播報的摘要就是硬寫的「Sidebar navigation」——頁面上每個實例都有同一個名稱，宿主無法改名。
- 只有葉節點在 Tab 順序裡（`role="button"`、`tabindex="0"`）；區段與項目是帶 `onclick` 的純 `div`，所以折疊僅限指標。葉節點上也沒有鍵處理：Enter 與 Space 什麼都不做，因為沒有東西把鍵按壓轉成點擊。
- 葉節點把自己播報為按鈕，名稱是列的文字，但沒有東西說哪一列是當前的：`data-active` 是樣式表為淡染所讀的屬性，而沒有寫 `aria-current` 或 `aria-pressed`。
- 收合區段的子節點是 `display: none` 加 `aria-hidden="true"`，所以它們一起離開閱讀順序與 Tab 順序——一致，但頁首自己不向螢幕閱讀器暴露展開狀態（`aria-expanded` 放在頁首 `div` 上，而它沒有按鈕角色可承載它）。
- 雪佛龍是圖示集裡沒有 `aria-hidden` 的裝飾 SVG；它們不給任何列加名稱。
- Vue 面板 [HkSidebar](./sidebar.md) 解決框架（帶頁首與頁腳插槽的 `<aside>`、軌道、手機抽屜）；它的導覽列來自宿主放進去的選單。

## 相關元件

- [HkSidebar](./sidebar.md) —— 同名的 Vue 面板；新表面的框架，而不是這個元件的鏡像。
- [Breadcrumb (Rust)](./breadcrumb-rust.md) —— Rust 路徑軌跡，當位置是路徑而不是樹時。
- `Anchor` —— 同一份文件上的頁內軌道。
- [Layout](./layout.md) —— 舊版頁面框架，其 `Aside` 是這個面板通常被放進的欄。
