---
title: Collapse 折疊面板（舊件）
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  rust: Collapse
---

# Collapse 折疊面板（舊件）

`Collapse` 是一個舊版遷移表面：僅限 Rust 的展開控制，把一塊宿主內容折在可點擊的頁首後面。一次呼叫渲染 `div.hk-collapse` → `div.hk-collapse-header`（一個文字雪佛龍與一個頁首插槽）→ `div.hk-collapse-content`，其 `max-height` 與 `opacity` 在 `0` 與 `1000px` / `0` 與 `1` 之間做動畫。`packages/vue/src` 沒有以這個名字提供的任何東西。

- **內容會出現兩次。** `children` 元素在*頁首*與內容體裡**都**被渲染——原始碼就是這樣，而這是不要在這個元件上建新表面的主要理由。使用之前請讀下面的「同樣的子節點，畫兩次」。
- 新表面用 [JsonTree](./json-tree.md) 自己的折疊（JSON 負載）、[TreeNode](./tree-node.md) 的展開列，或宿主裡單純的 `v-if` / `if`；Vue 函式庫的折疊是用宿主自己寫的 `<Transition>`。
- 一個面板裡一整串可折疊群組在這裡是宿主樣式，不是元件：這是一個群組，沒有手風琴協調、沒有圖示、沒有 `aria-expanded`。

## 匯入

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode
```

`Collapse` 是普通函式 `Collapse(CollapseProps { … })`。除了 `children`，每個 prop 都有預設值，所以在 `rsx!` 裡子節點是唯一必須傳的東西：`expanded` 預設 `false`、`duration` 預設 `200`（毫秒）、`animated` 預設 `true`、`class` 預設 `""`、`on_expand` 預設 `None`。`CollapseProps` 在 prelude 裡；`CollapseComponent`（樣式表手柄）不在，而頁面幾乎永遠不需要它。

## 頁首、雪佛龍與展開旗標

頁首是一個 `div`，帶硬寫的行內樣式讓它看起來可點（`cursor: pointer`、flex 列、8px 間距），以及一個 `onclick`，先翻轉內部開啟 signal，再經由 `on_expand: Option<EventHandler<bool>>` 回報**新**值。雪佛龍是 `span.hk-collapse-arrow` 裡的字面文字 `"›"`，關閉時以行內 `transform` 旋轉 `0deg`、開啟時 `90deg`，旋轉時長取自 `duration`。

開啟旗標是私有的：`expanded` 種下一個 signal（`use_signal(() => props.expanded)`），而沒有任何東西把它讀回去。所以宿主可以設定**初始**狀態，卻無法從外面關閉一個群組、除了經由 `on_expand` 無法知道使用者做了什麼，也無法讓幾個群組同步。

`animated: false` 移除過渡字串，但**不**移除開／關的差異：高度與不透明度仍會切換，只是瞬間切換。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

快照是靜止的：`expanded: true` 畫出開啟狀態，而按壓處理器從不被執行。

## 同樣的子節點，畫兩次

`props.children` 被複製進頁首插槽（`span.hk-collapse-header-content`）**以及**內容體（`div.hk-collapse-inner`）。只有一個文字子節點時，它碰巧讀得通——同樣的字出現一次作為頁首標題，再一次作為內容體——但任何結構化內容都會讓區塊重複：每個控制項兩份、每個標題兩份、兩組 id。元件不提供分開的頁首 prop，所以宿主無法傳「這裡一個標題、那裡一個內容體」。

與折疊合起來看，這還意味著頁首會隨內容體長大與縮小——收合的群組把它的內容當成標題顯示。若你繼承了一個使用 `Collapse` 的頁面，預期是用宿主層級的頁首加上普通的條件內容體來取代它，而不是繞著它打補丁。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

## 尺寸、時序與樣式表

`max-height` 是動畫通道，而開啟時它**硬寫在 `1000px`**——更高的內容會被裁掉，而短很多的內容會在過渡的大部分時間裡看不見，因為高度在整個 `1000px` 上做動畫，而真正做事的是不透明度的爬升。`duration` 同時驅動高度與不透明度的過渡以及雪佛龍的旋轉；沒有緩動 prop（行內樣式用 `ease-in-out`）。

有兩份樣式表，而它們的數字不同：元件自己的 `CollapseComponent::styles()` 寫的是 0.5rem 列內距與帶 `0.2s` 旋轉的小箭頭，而 crate 實際匯入的註冊表樣式表（`styles/components/collapse.scss`，經由 `styles/index.scss`）寫的是 `8px 12px` 內距、帶懸停底色的 16px 箭頭，以及同樣的 `0.2s`。類別清單說的比樣式表用的多：元件為關閉狀態發出 `hk-collapse-collapsed`、為開啟狀態發出 `hk-collapse-expanded`，但**兩份樣式表都沒有收合類別的規則**——關閉的樣子完全來自共用的 `.hk-collapse-content { max-height: 0; opacity: 0 }` 基礎規則，所以兩個狀態類別並不對稱，只有開啟那個會改變任何東西。`class` 只接在外層 `hk-collapse` 上（渲染成 `hk-collapse <class>`，即使為空也帶一個字面空格），所以宿主的皮膚必須經由後代選擇器伸進去。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, duration: 0, "Instant fold" }
        Collapse { expanded: true, animated: false, duration: 200, "No transition" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Collapse`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 無障礙

- **頁首是 `div`**，不是 `<button>` 也不是 `<summary>`：它不可聚焦、沒有角色，而且完全無法用鍵盤操作。折疊一個群組的唯一方式是按壓指標。
- 沒有任何東西宣告開啟狀態。沒有 `aria-expanded`、沒有 `aria-controls`，而雪佛龍是純 span 裡沒有標籤的文字 `›`，所以在頁面中移動的螢幕閱讀器無法分辨哪些群組是開的，而旋轉後的字形會被讀成一個孤立的標點符號。
- 關閉時內容在無障礙樹裡**沒有被隱藏**——CSS 只給它 `max-height: 0` 與 `opacity: 0`，兩者都讓它留在 DOM 裡，因而留在閱讀順序裡。收合群組的內容仍會被播報（而且依上述的重複，播報兩次），而裡面任何可聚焦控制項即使看不見，仍能被 Tab 到達。這是真正的缺陷，不是取捨。
- 因為子節點也渲染在頁首，收合的群組會把它的內容體文字當成頁首標籤播報。
- `duration: 0` 或 `animated: false` 的群組仍是純指標控制項：缺少的鍵盤路徑不是時序問題。

## 相關元件

- [TreeNode](./tree-node.md) —— 自帶箭頭的舊版節點；同樣的展開控制想法，用在列上。
- [JsonTree](./json-tree.md) —— 受支援的折疊檢視器，帶真正的 `role="tree"` 根。
- [Tree](./tree.md) —— 受支援的樹，自己擁有開與關，而不需要另外的展開元件。
- [DragDropTree](./drag-drop-tree.md) —— 這個群組裡另一個舊版樹表面。
