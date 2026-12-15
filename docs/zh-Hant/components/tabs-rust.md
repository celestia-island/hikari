---
title: 標籤頁（Rust 版）
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs 標籤頁（Rust 版）

`Tabs` 是 Rust crate 較舊的標籤容器：一個 `.hk-tabs` 盒，其 `.hk-tabs-nav` 持有觸發器與墨條，而其 `.hk-tabs-content` 持有面板。`TabPane` 是提供一個觸發器與一個面板的子節點。本頁記載一個**Rust crate 原生元件（鏡像之前的原件）**——它讓既有 Rust 頁面繼續建得起來；新表面應該用 Vue 條，[HkTabs](./tabs.md)。

`TabPane` 沒有自己的頁面：它在這裡與驅動它的容器一同記載。

- 共用的名字正是陷阱。[HkTabs](./tabs.md) 與它的 Rust 鏡像 `SegmentedTabs` 是當前那一對（`tablist` / `tabpanel` 語意、滑動藥丸指示器、方向鍵導覽）。這個 `Tabs` 是不相關的較舊 Rust 元件，而 **Vue 裡沒有任何東西鏡像它**：沒有 `HkTabs` 變體渲染這個形狀。
- 宣告卻空的 `TabPosition` 變體（`Right` / `Bottom` / `Left`）只改類別名，而 `on_change` 從不被呼叫——這個表面是靜態容器，不是可用的切換。依賴任一者之前請先讀第二與第三節。
- 遷移已經渲染這種形狀的 Rust 頁面時用它；新的一對是 Vue 一側的 [HkTabs](./tabs.md)，其 Rust 鏡像 `SegmentedTabs` 只涵蓋分段變體。

## 匯入

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

兩者都是普通函式，`Tabs(TabsProps { … })` 與 `TabPane(TabPaneProps { … })`。`TabsProps` 與 `TabPaneProps` 在 prelude 裡；`TabPosition` 不在。在 `rsx!` 裡每個 prop 都可以省略：`default_active` 預設 `""`、`tab_position` 預設 `TabPosition::Top`、`animated` 預設 `true`，而 `class` / `children` 預設空字串 / 空 vnode。兩個元素插槽實務上是必填的——`Tabs` 的 `children` 沒有 `#[default]`，所以請給它 `rsx!` 子區塊，**裸寫**（`children: rsx! { … }`），不要包 `Some(…)`。

**這個元件的 Rust 範例無法通過文件閘門。** `Tabs` 把 `props.children` 渲染**兩次**（一次在 `.hk-tabs-nav-list` 裡，一次在 `.hk-tabs-content` 裡），而每個 `TabPane` 從 `Tabs` 所提供的 context 讀它的作用中旗標。圍欄包在一個元件內容體後接單一 `render_to_html()`，而圍欄裡構造的那個 `TabPane` 在 `Tabs` 提供 context 之前就已經構造完成——`#[component]` 在 VNode 構造時就執行函式體——所以它會 panic：

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
那份報告裡的 `:134:54` 是 rustc 自己的輸出：欄指向 `expect(` 呼叫的起點，不是訊息字串。


兩半各自都能渲染——空 child 的 `Tabs`，以及配著 `provide_context(Signal::new(…))` 的 `TabPane`——但圍欄要把兩者嵌套，只能在子節點構造之前手工先 seed 那個 signal——而元件自身的呼叫流程從不產生這種形態。因此本頁對這個 crate 原生元件**不帶圍欄**：呼叫形狀與產生的標記在下方以散文與行內代碼描述。

## 容器渲染什麼

`Tabs` 在根上寫一個類別清單——`hk-tabs`、位置類別（`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`）、`animated` 為真時的 `hk-tabs-animated`，然後是 `class`——而其他一切都沒有從 props 推導。

裡面是固定順序的兩個子節點：

- `.hk-tabs-nav` 持有 `.hk-tabs-nav-list[role="tablist"]`（其子節點**又是** `props.children`）與 `.hk-tabs-ink-bar`。墨條帶字面的 `transform: translateX(...)`——佔位字串原樣傳過，所以它不放任何東西；Rust 裡沒有量測趟。
- `.hk-tabs-content` 帶 `role="tabpanel"` 與 `props.children` 再一次。

因為內容區與導覽是同一份子節點清單，以 `TabPane` 為面板的 `Tabs` 在**兩個**區域裡都有每個面板的觸發器對與每個面板的內容體。容器裡沒有逐面板可見性規則：決定面板開啟狀態的唯一東西是 `TabPane` 自己的 `aria-hidden` / 作用中類別，而內容區渲染 `children` 所產生的任何東西。需要正好一個面板可見時，請自己版面這兩個區域。

## `TabPane`，以及它需要的 context

`TabPane` 不自足。它呼叫 `use_context::<Signal<String>>()` 並在沒有東西提供它時 **panic**：

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

只有 `Tabs` 提供那個 context，而且只在 `Tabs` 自己渲染期間——所以預期的呼叫形狀是 `TabPane` 作為渲染中 `Tabs` 的直接子節點，永不是單獨的 `TabPane`，也永不是在容器自己渲染之前求值的 `TabPane`。`Tabs` 從 `default_active` 種下 signal 且永不再寫它，所以作用中面板是**掛載時的常數**：沒有辦法從外部改變可見標籤，也沒有事件回報變更。

面板把兩個節點渲染進一個片段：

- 一個 `div.hk-tabs-tab[role="tab"]`，`data-key` = `item_key`、`aria-selected` = active、`aria-disabled` = `disabled`、適時加上 `hk-tab-active` / `hk-tab-disabled` 類別、包住 `icon` 的選填 `span.hk-tabs-tab-icon`，以及持 `tab` 的 `span.hk-tabs-tab-label`；
- 一個 `div.hk-tabs-tabpane[role="tabpanel"]`，帶 `data-key`、非作用中時的 `aria-hidden` = `"true"`、`hk-tabpane-active` / `hk-tabpane-inactive` 類別，而其 `children` **只在作用中時**渲染（非作用中面板的內容體是元素內的空 vnode）。

`item_key` 以純字串與容器的 `default_active` 比較——它也是面板唯一的身分：共用 key 的兩個面板會同時作用中。

預期的呼叫形狀是容器帶它的 props（`default_active`、`tab_position`、`animated`、`class`、`on_change`）與一個**裸** `children` 區塊持有面板，每個面板帶 `item_key`、`tab`、`disabled`、`icon`、裸 `children` 區塊與 `class`。

## 不動的 props

`TabPosition::Right` / `Bottom` / `Left` 只改根的位置類別。導覽是樣式表對位置類別所做的任何東西，墨條永遠空，而內容區永遠跟著導覽——所以三個變體差在類別名，不在版面。

`animated` 同樣只加上或丟掉 `hk-tabs-animated`；這裡沒有 Rust 程式碼讀墨條或量測面板。`on_change` 有宣告卻從不被調用：兩個元件都沒有把它接到任何東西，而選取反正也無法改變（見上）。

`TabPane::icon` 是自由格式 `Element`，原樣包進大約 16px 的圖示格；請以你想要的尺寸渲染字形。`disabled` 到達 `aria-disabled` 與一個類別，但不是真正的 `disabled` 屬性——觸發器是 `div`，所以它仍可聚焦、看起來仍可點，而沒有東西壓下按壓。

<!-- api:start -->
## API

### Rust

**屬性** — `Tabs`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**屬性** — `TabPane`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 兩個角色是這個表面的好部分：導覽帶 `role="tablist"`，每個 `TabPane` 貢獻帶 `data-key` 與 `aria-selected` 的 `role="tab"`，而其內容體是非作用中時帶 `aria-hidden` 的 `role="tabpanel"`。所以螢幕閱讀器得到那個樣式，即使視覺狀態不是由容器驅動。
- **名稱缺失。** tablist 沒有 `aria-label`，每個 tab 沒有 `id` / `aria-controls`；面板沒有 `aria-labelledby`。兩側都沒有把 tab 連到它的面板，所以輔助技術無法連接那個樣式的兩半，而有好幾條條的頁面給出好幾個無名 `tablist`。
- **停用不是停用。** `disabled` 在 `div[role="tab"]` 上寫 `aria-disabled`；沒有原生 `disabled`、沒有 `tabindex` 管理、沒有處理器，所以狀態被播報但不被強制。
- **什麼都無法用鍵盤操作。** 帶角色的 `div` 不帶原生啟動；沒有方向鍵走訪、沒有漫遊 `tabindex`、沒有焦點管理。除非宿主加行為，這條條是無作用的，而宿主在沒有可用的選取模型之下也加不了——這個元件沒有那個。
- **重複內容。** 因為同樣的子節點在兩個區域都被畫，容器按設計使用時面板在文件裡出現兩次。以它建頁面之前請數 DOM 裡的標籤與面板。

## 相關元件

- [HkTabs](./tabs.md) —— 當前的條，Vue 一側，以及其 Rust 鏡像 `SegmentedTabs`（分段變體）。
- [Menu 選單（Rust 版）](./menu-rust.md) —— 同一個家族裡的兄弟 crate 原生容器：同一時代，同樣偏離它的 Vue 綽號。
- [AdaptiveTabs](./adaptive-tabs.md) —— 必須在窄螢幕保持選項可達的標籤列所用的當前答案。
