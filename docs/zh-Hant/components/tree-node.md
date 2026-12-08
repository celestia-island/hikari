---
title: 樹節點（舊件）
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode 樹節點（舊件）

`TreeNode` 是一個舊版遷移表面：Rust crate **手工組裝的樹列**。一次呼叫渲染 `<li class="hk-tree-node">`——一個箭頭格、一個內縮內容列、一個標籤——加上開著時由它自己的資料型別建出的巢狀 `<ul class="hk-tree-node-children">` 子 `TreeNode`。它的三個內部零件也是獨立元件：`TreeNodeArrow` 是開關雪佛龍、`TreeNodeContent` 是內縮可點擊條、`TreeNodeLabel` 是圖示加文字對。

`packages/vue/src` 不附對應件——最接近的 Vue 拼法是 [HkTree](./tree.md)，它用資料陣列而不是巢狀元件呼叫來擁有同樣的巢狀列想法。新 Rust 程式碼應該用 [Tree](./tree.md)；本頁讓既有頁面繼續建得起來，並記載四個零件實際做什麼。

- **不是 `Tree` 的鏡像。** `TreeNode` 帶自己的資料型別（`TreeNodeData`：`key` / `label` / `children` / `disabled`）、擁有自己的開啟狀態、沒有選取狀態、沒有狀態繪製、沒有圖示型別、也沒有鍵盤支援。`Tree` 是受控、鏡像 Vue 的替代品——差異見 [Tree](./tree.md)。
- 三個內部零件沒有自己的頁面；它們在這裡與安排它們的元件一同記載。
- 渲染成樹的 JSON 負載是 [JsonTree](./json-tree.md)；非常大的先平後巢清單是 [VirtualTree](./virtual-tree.md)；以指標重排列是 [DragDropTree](./drag-drop-tree.md)。

## 匯入

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

每一個都是取自己 props 結構的普通函式：`TreeNode(TreeNodeProps { … })`、`TreeNodeArrow(TreeNodeArrowProps { … })`、`TreeNodeContent(TreeNodeContentProps { … })`、`TreeNodeLabel(TreeNodeLabelProps { … })`。四個 props 結構都在 prelude 裡；資料型別 `TreeNodeData`**不在**，所以建它的宿主從 crate 根匯入。`TreeNodeProps` 除了 `node_key` 與 `label` 每個欄位都有預設值，所以在 `rsx!` 裡那兩個是唯一必填的 props。

## 那一列，以及它自己保持的狀態

`TreeNode` 渲染 `li`，帶 `role="treeitem"`、`data-node-key`、`data-level`（永遠 `"0"`——見下方缺陷備註），以及三個寫成渲染器以**底線**而不是連字號發出的屬性的 ARIA 字串：`aria_expanded`（開啟旗標，葉節點是 `"false"`）、`aria_selected` 與 `aria_disabled`——所以沒有輔助技術把它們看成 ARIA（見下方缺陷備註）。它也在被交給 `node_children` 時加上 `hk-tree-node-parent`，並從旗標加上 `hk-tree-node-selected` / `hk-tree-node-disabled`。

**兩個原始碼缺陷，在快照裡重現：** 那三個屬性以**底線**寫出。`rsx!` 屬性位置不把 snake_case key 轉成帶連字號的，所以標記帶 `aria_expanded` / `aria_selected` / `aria_disabled`，而輔助技術不讀它們——元件完全不播報狀態。`TreeNodeArrow` 對 `aria_hidden` 曾有同樣問題，已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 中**修復**。另外，`data-level` 從 `usize` 經 `"data-level": level` 寫出，而屬性寫入器對每個值都發出**字串索引** `"0"`；真實深度仍到達內縮，因為 `level` 也以整數傳給 `TreeNodeContent`。兩者都不是本頁能承諾的行為——請把兩者當成元件裡要修的缺陷，而不是契約。

開啟旗標是**內部的**：`expanded` 種下 signal（`use_signal(() => props.expanded)`），而箭頭與內容列各翻轉同一個 signal——所以宿主能設初始狀態但讀不回來，也沒有事件回報翻轉。`level` 只寫到 `data-level`；內縮是內部 `TreeNodeContent` 的工作，它把 `level` 乘 24px。

子節點從 `node_children`（`Vec<TreeNodeData>`）以 `level + 1` 建出——遞迴呼叫帶子節點的 `key`、`label`、`children` 與 `disabled`。注意遞迴**不**帶什麼：父層的 `icon`、`expanded`、`selected` 與 `onclick` 都被丟掉，所以巢狀列永遠是關的直到有人點它，也永不繼承父層的按壓處理器。

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

快照是靜止圖：`expanded: true` 畫出開啟狀態，而按壓處理器永不執行。

## 三個內部零件

`TreeNodeArrow` 是雪佛龍格。啟用時它渲染 `span.hk-tree-node-arrow`（開著時加上 `hk-tree-node-arrow-expanded`）持有 14px `Arrow`——crate 自己的箭頭字形，開著時朝**下**、關著時朝**右**——在 span 上設 `"aria-hidden": "true"`（已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 中修復），並在呼叫它的 `onclick` 之前停止傳播，所以列處理器永看不到雪佛龍按壓。停用時它改渲染空的 `span.hk-tree-node-arrow-placeholder` 且完全不接處理器，那就是為什麼停用的列沒有雪佛龍可點。

`TreeNodeContent` 是列條：`div.hk-tree-node-content`、`padding-left: {level * 24}px`、停用時的 `hi-tree-node-disabled`（`hi-` 前綴是原始碼自己的拼法，不是這裡的錯字），而它的 `onclick` 由同一個旗標閘控。`TreeNodeLabel` 是兩個 span 的**片段**——`span.hk-tree-node-icon`（只在傳了 `icon` 元素時）與帶文字的 `span.hk-tree-node-label`——所以它不貢獻自己的包裝。

三個一起讀就解釋了 `TreeNode` 上的 prop 接線：外層節點交給 `TreeNodeContent` 一個 `onclick`，它切換開啟 signal（只對父層）然後呼叫宿主的 `onclick`；而它交給 `TreeNodeArrow` 自己的處理器，切換並停止傳播。所以停用節點兩者都吞掉——內容列在呼叫任何東西之前檢查 `!disabled`，而箭頭渲染成佔位。

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## 單獨使用零件

三個內部元件是公開且可自行建出的——crate 不禁止，而想要不同列文法（更重的內縮、沒有雪佛龍的標籤）的宿主可以自己組 `TreeNodeContent` + `TreeNodeLabel`。做之前要知道兩件事：

- `TreeNodeContent.onclick` 與 `TreeNodeArrow.onclick`**不是選填**：沒有 `Option` 的 `EventHandler<MouseEvent>`，所以 `rsx!` 呼叫必須**裸**傳處理器——`onclick: noop.clone()`，不是 `Some(…)`，那正是 `TreeNode` 自己交給它們的形狀。每個型別也都有手寫 `Default` 安裝空處理器，所以 `..Default::default()` 填它們，而處理器值可複製，所以一個閉包能服務好幾個呼叫（下面範例就這麼做）。
- `TreeNodeContent.children` 是選填的，而 `TreeNodeLabel.label` 是**必填**的——不帶它建出的標籤列編譯不過。

結果不再是 `TreeNode`：父類別、`data-node-key`、`data-level` 與三個 ARIA 屬性都來自外層 `<li>`，所以手建的列失去它們全部，也失去元件本來有的那一點語意。

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `TreeNode`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**屬性** — `TreeNodeArrow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**屬性** — `TreeNodeContent`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**屬性** — `TreeNodeLabel`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- `li` 是 `role="treeitem"` 但它的容器是宿主的標記：元件不發出自己的 `role="tree"`，而子節點 `ul` 只在開著時是 `role="group"`。沒有 `role="tree"` 祖先地巢狀節點的宿主會產生孤兒 item 角色——請包住頂層（並在那個包裝上放 `aria-label`，因為 `TreeNode` 裡沒有東西命名這棵樹）。
- **狀態屬性不被輔助技術讀取。** `aria-expanded` / `aria-selected` / `aria-disabled` 以 `aria_expanded` / `aria_selected` / `aria_disabled` 到達 DOM（已在渲染快照驗證）；雪佛龍上的 `aria-hidden` 已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 中**修復**。所以螢幕閱讀器看到沒有展開、選取或停用狀態的 `treeitem`，而雪佛龍字形作為無標籤行內元素暴露。修屬性 key 是元件變更，不是宿主設定。
- 完全沒有寫 `aria-level`，而它的替代 `data-level` 在每列都渲染成 `"0"`（見上方缺陷備註），所以被播報的結構與資料屬性都不帶深度。只有嵌套與每層 24px 內距說出列在哪裡。
- `data-node-key` 是宿主對一列的唯一穩定手柄，因為元件不寫 `id`；出於同樣理由 `aria-activedescendant` 式接線不可能。
- **沒有鍵盤路徑。** `li` 不可聚焦而內容列是帶點擊處理器的純 `div`：沒有 `tabindex`、沒有鍵綁定、沒有漫遊游標。`TreeNode` 樹只能用指標打開。`Tree` 正好加上這些（`role="tree"`、`tabindex="0"`、`aria-activedescendant`、方向鍵）；遷移是取得鍵盤存取的方式。
- 停用哪裡都不播報（`aria-disabled` 屬性活不過底線），而列在 DOM 意義上仍可點——處理器檢查旗標而不是瀏覽器：沒有 `disabled` 屬性，也沒有移出 Tab 順序（反正那裡也沒有東西）。

## 相關元件

- [Tree](./tree.md) —— 支援的雙語樹；這個元件的遷移目標。
- [JsonTree](./json-tree.md) —— JSON 負載作為可展開的樹。
- [VirtualTree](./virtual-tree.md) —— 大型資料集的舊版扁平化樹。
- [DragDropTree](./drag-drop-tree.md) —— 樹列的舊版指標重排表面。
