---
title: VirtualTree 虛擬樹（舊件）
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# VirtualTree 虛擬樹（舊件）

`VirtualTree` 是一個舊版遷移表面：僅限 Rust 的捲動視窗區，用於大型、已展開的樹。它把整個 `data` 樹攤成一份 `(node, depth)` 對清單，把間隔物尺寸設為 `rows × item_height`，並只渲染捲動視窗內的列加上上下 `overscan` 額外列——各以 `top: index × item_height` 與 `padding-left: depth × 24px` 釘住。`packages/vue/src` 不附可比的東西；最接近的 Vue 清單虛擬化器是另一個元件家族。

- **它不折疊。** 每個節點永遠展開——`flatten` 無條件遞迴進每個子節點，而元件不擁有開啟集合、沒有雪佛龍、沒有 `on_toggle`。它是視窗化裝置，不是樹控制項。
- 要帶折疊、選取與鍵盤游標的真樹請用 [Tree](./tree.md)；JSON 負載請用 [JsonTree](./json-tree.md)；舊版逐節點標記請用 [TreeNode](./tree-node.md)。

## 匯入

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` 是普通函式 `VirtualTree(VirtualTreeProps { … })`。`VirtualTreeNodeData`（資料型別）**不在** prelude——請從 crate 根取。在 `rsx!` 裡除了 `data` 每個 prop 都可以省略：`height` 預設 `"400px"`、`item_height` 預設 `32`、`overscan` 預設 `5`、`on_scroll` 預設 `None`。

## 視窗，以及它如何移動

`height` 是 CSS 字串而不是數字：元件為視窗區逐字保留它，同時也以 `parse::<f64>()` 解析它來算放得下幾列（`container_height / item_height`，向上取整）。只有**無單位**字串解析得了，所以 `"400px"`——預設值——回落到 `400.0`，而寫 `"60vh"` 或 `"24rem"` 的宿主默默得到同樣的 400px 視窗高度，而 `"240px"` 的視窗仍相信自己 400px 高。間隔物由攤平後的列數定尺寸，所以捲動條反映整棵樹，即使 DOM 裡只有一窗的列。

捲動是有趣的部分：位置是 `use_signal(0.0)`，而寫它的 `onscroll` 處理器**只為 `wasm32` 編譯**（`#[cfg(target_arch = "wasm32")]`），因為它經平台輔助項 `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` 讀捲動偏移。任何其他目標上處理器內容體是空的——signal 永不移動、視窗永不前進，而快照永遠展示第一個補了 `overscan` 的視窗。`on_scroll` 攜帶 `f64` 且只在 wasm 路徑觸發。

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

快照是靜止圖：沒有 wasm 捲動事件，視窗停在偏移 0，而可見槽下方兩列根本沒建。

## 列、深度與不匹配的樣式表

一列是帶**與根相同**類別（`hk-virtual-tree`，`VirtualScrollClass::VirtualTree` token）的 `div`，加上行內絕對定位與持節點 id 的 `data-key` 屬性；裡面 `span.hk-tree-node-content` 持標題。所以根與列共用一個類別名，只能靠根的行內 `overflow: hidden; height: …` 與根上沒有 `data-key` 分辨。深度只到達行內 `padding-left`，所以嵌套是視覺的。`disabled` 加上 `hk-tree-node-disabled`——一個樣式表不認識的類別名（見下）——而**不**阻止該列渲染：列上根本沒有點擊處理器，所以停用節點與啟用節點除了那個無作用的類別之外無法分辨。

在大樹面前用這個之前，列查找值得知道：每個可見列，元件都在整個攤平清單裡搜該節點的 id（`position(|(n, _)| n.id == item.id)`）以還原它的索引——每次渲染每個可見列一次 O(n) 掃描，所以成本隨樹長大，那正是這個元件該避免的事。

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

**樣式表不匹配（原始碼缺陷，在快照裡看得見）：** 這個元件所附的樣式表（`styles/components/virtual-scroll.scss`，由 `styles/index.scss` 匯入）為 `.hk-virtual-scroll`、`.hk-virtual-scroll-item` 與 `.hk-virtual-scroll-content` 設定樣式——那是*另一個*元件所用的名字——而這個元件渲染 `hk-virtual-tree` / `hk-virtual-tree-viewport`。樣式表沒有一條規則命中，而根的 `hk-virtual-tree` 類別名也落在每個列上；間隔物、絕對定位與所有列幾何只來自行內樣式。請把渲染當成最終狀態標記而不是上面的樣式表。

## 呼叫方該規劃的行為

- **每個節點都可見。** 沒有方式篩選、折疊或隱藏分支；要顯示部分樹，請交進剪過的 `data`。
- **視窗在資料已知之前就定尺寸。** `container_height` 從 `height` 算一次，在 memos 之外，所以執行期改 `height` 不會重新推導可見數量。
- **捲動 signal 依目標閘控。** 非 wasm 宿主（含伺服器渲染的文件快照）永遠渲染視窗零——那就是為什麼本頁沒有互動範例：在瀏覽器之外沒有東西可互動。
- **偏移是逐節點的，不是逐視窗的。** 可見列從它們在攤平清單裡的絕對索引渲染，所以切片是**所有**列的視窗、從捲動偏移附近開始——起始之上的 `overscan` 列每次渲染都包含，那是重點，但它也意味著比視窗短的樹完整渲染（那就是這裡每個快照所展示的）。
- **沒有載入或空狀態。** 空 `data` 渲染帶零高間隔物的外殼；樣式表的 `.hk-virtual-scroll-empty` / `-loading` 規則是給另一個類別名的，永不出現。

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `VirtualTree`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## 無障礙

- **根不是具名區域。** 根是沒有 `role="tree"`、沒有 `aria-label`、沒有 `aria-multiselectable` 的純 `div.hk-virtual-tree`；列同樣不帶 `role="treeitem"` 也沒有 `aria-level`。螢幕閱讀器得到的是含文字的 `div` 串，嵌套只由內距表達——而列共用根的類別名，所以連宿主側選擇器也無法在沒有 `data-key` 之下分辨兩者。
- **視窗區不是它能進入的捲動區域。** 捲動器是 `overflow-y: auto` 而沒有 `tabindex` 的 `div.hk-virtual-tree-viewport`，所以它不是焦點停靠點；鍵盤使用者無法用方向鍵捲它除非瀏覽器決定如此，而視窗還沒渲染的列根本不在無障礙樹裡——被播報的內容隨指標使用者捲動而變。
- **沒有列可聚焦，也沒有東西被選取或展開。** 任何地方都沒有 `aria-selected`、`aria-expanded` 或 `aria-disabled`，而 `disabled` 由無作用的類別名承載，所以停用節點被播報得與啟用節點一模一樣。
- 間隔物（`position:absolute; height: rows × item_height; pointer-events: none`）是空 `div`；它對讀者無害，但它是唯一告訴頁面清單有多長的元素，而它不被暴露。
- 因為 DOM 裡只有可見視窗存在，**頁內尋找與螢幕閱讀器的「全部讀出」只看到清單的一小部分**。可存取的大清單，宿主需要自己的控制項（篩選、分頁器）而不是純虛擬化器。

## 相關元件

- [Tree](./tree.md) —— 支援的樹，帶折疊、選取與鍵盤游標。
- [TreeNode](./tree-node.md) —— 這個元件所攤平的舊版節點標記。
- [JsonTree](./json-tree.md) —— JSON 檢視器，帶真的 `role="tree"` 根。
- [DragDropTree](./drag-drop-tree.md) —— 同一套樹資料想法上的舊版重排表面。
