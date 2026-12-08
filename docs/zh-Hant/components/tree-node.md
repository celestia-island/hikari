---
title: 樹節點
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

`HkTreeNode`（Vue）與 `TreeNode`（Rust）是同一列舊版樹列在 crate 邊界兩側的樣子：一個手工組裝的 `<li class="hk-tree-node">`——一個箭頭格、一條內縮的內容條、一個標籤——加上，開著時，一個巢狀的 `<ul class="hk-tree-node-children">`，裡面是用它自己的資料型別建出的子列。兩半的 prop 表面是同樣十個欄位（`nodeKey` / `node_key`、`label`、`nodeChildren` / `node_children`、`icon`、`disabled`、`expanded`、`selected`、`level`、`class`，以及點擊回報：Vue 的 `click` emit 對著 Rust 的 `onclick`），而且開啟旗標在兩半都是內部的——`expanded` 只種下一次，之後的 prop 變化不會被讀回。它是舊版對等的鏡像：存在是為了讓 Rust 頁面與 Vue 頁面能畫出同樣的列，而不是給新表面挑的。

- 新表面應當去拿的樹是 [Tree](./tree.md)：一個受控、資料驅動的元件，帶 `role="tree"`、摺疊、選取與一個鍵盤游標。`TreeNode` 那套機制一樣都不帶。
- 渲染成樹的 JSON 負載是 [JsonTree](./json-tree.md)；非常大的先平後巢清單是 [VirtualTree](./virtual-tree.md)；以指標重排列的是 [DragDropTree](./drag-drop-tree.md)。

## 匯入

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Rust 的形態是四個普通函式——`TreeNode(TreeNodeProps { … })` 加上三個內部零件，各自取自己的 props 結構；四個結構都在 prelude 裡，而資料型別 `TreeNodeData` 不在，所以要建它的宿主從 crate 根匯入。`TreeNodeProps` 除了 `node_key` 與 `label`，每個欄位都有預設值，所以在 `rsx!` 裡那兩個是僅有的必填 props。Vue 的形態是一個元件，同樣的欄位用 Vue 的拼法，其中 `nodeChildren` 取 `TreeNodeData[] | null`——`null` 就是 Rust 的 `None`，而一個*空陣列*仍然構成一個父列。

## 那一列，以及它自己保持的狀態

兩半渲染同一個骨架：列是一個 `li`（Vue）/ `li`（Rust），帶 `role="treeitem"`、`data-node-key`、`data-level`，以及在被交給 `node_children` 時加上的 `hk-tree-node-parent`，再加上來自旗標的 `hk-tree-node-selected` / `hk-tree-node-disabled`。它裡面的內容條（`div.hk-tree-node-content`）掌握按壓：在父列上它翻轉開啟 signal 並回報點擊（`click` / `onclick`）；它裡面的箭頭格用 `stop_propagation` 翻轉同一個 signal，所以雪佛龍的按壓永遠不是列的按壓。停用列把兩者都吞掉，它的箭頭渲染成一個空的 `span.hk-tree-node-arrow-placeholder`。

狀態屬性是兩半至今仍看得出差異的地方——一個 Rust 半帶著而 Vue 半不重現的缺陷：Rust 透過保持 **snake_case** 的 `rsx!` key 寫這三個屬性，所以標記帶的是 `aria_expanded` / `aria_selected` / `aria_disabled`，輔助技術不讀它們。雪佛龍的 `aria_hidden` 曾有同樣的問題，已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 修復，所以雪佛龍現在跟 Vue 那半一樣對輔助技術隱藏。`data-level` 從來不是缺陷的一部分：屬性寫入器走整數路徑，把 `usize` 逐字寫成**真實**深度——子列帶的是 `data-level="1"`——和 Vue 半寫進 `data-level` 的真實深度完全一致（已對渲染快照核實）。因此深度通道與內縮是兩半共享的：`data-level` 加上內容條的內聯 `padding-left: level * 24px`。把這三個底線拼法當成那個元件裡要修的缺陷，而不是契約。

開啟旗標是**內部的**：`expanded` 種下它（Rust 裡是 `use_signal(|| props.expanded)`，Vue 裡是 `ref(props.expanded)`），箭頭與內容條各自翻轉同一個格子——所以宿主能設初始狀態卻讀不回來，也沒有事件回報一次摺疊。子列從 `node_children` 在 `level + 1` 上建出，而遞迴只帶資料欄位：父列的 `icon`、`expanded`、`selected` 與點擊回報都被丟掉，所以巢狀列在被點之前永遠是關的。

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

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

快照是靜止幀：`expanded: true` 畫出開啟狀態，而沒有任何按壓執行。

## 圖示、標籤與三個內部零件

`icon` 在 Rust 裡取一個已渲染的元素（`Option<Element>`），在 Vue 裡取一個元件（`PropType<Component>`）；無論哪種它都落在標籤之前的 `span.hk-tree-node-icon` 裡。`TreeNodeLabel`——標籤那一半——是兩個 span 組成的**片段**：圖示格（只在傳了圖示時）與帶文字的 `span.hk-tree-node-label`。它不貢獻自己的包裝，兩半也都不發明一個。

`TreeNodeArrow` 是雪佛龍格：啟用時它渲染 `span.hk-tree-node-arrow`（開著時加上 `hk-tree-node-arrow-expanded`），持有 14px 的雪佛龍——開著時朝**下**、關著時朝**右**，Vue 樣式表把它畫成同一字形的旋轉——在 span 上設 `"aria-hidden": "true"`（這一處底線拼法已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) **修復**），並在翻轉之前停止傳播。停用時兩半都渲染佔位 span，完全不接處理器，那就是停用列沒有雪佛龍可點的原因。`TreeNodeContent` 是列條：`div.hk-tree-node-content`、`padding-left: {level * 24}px`，停用時帶 `hi-tree-node-disabled`（`hi-` 前綴是原始碼自己的拼法，不是這裡的錯字——Vue 鏡像在條上帶同一個字面類別）。

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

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

## 單獨使用零件（Rust 一半）

三個內部元件在 Rust 裡都是公開且可自行建出的——想要不同列文法（更重的內縮、沒有雪佛龍的標籤）的宿主可以自己組 `TreeNodeContent` + `TreeNodeLabel`。Vue 鏡像把它們內聯渲染，不匯出單獨的零件，所以這是一條只有 Rust 的路線。做之前要知道兩件事：

- `TreeNodeContent.onclick` 與 `TreeNodeArrow.onclick` **不是選填**：沒有 `Option` 的 `EventHandler<MouseEvent>`，所以 `rsx!` 呼叫必須**裸**傳處理器——`onclick: noop.clone()`，不是 `Some(…)`。每個型別也都各有手寫 `Default` 安裝空處理器，所以 `..Default::default()` 填它們。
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

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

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

- `li` 是 `role="treeitem"` 但它的容器是宿主的標記：兩半都不發出自己的 `role="tree"`，子列的 `ul` 也只在開著時是 `role="group"`。請自己包住頂層，並在那個包裝上放 `aria-label`，因為元件裡沒有東西命名這棵樹。
- **螢幕閱讀器看到的東西在兩半不同。** Vue 半寫正確的 `aria-expanded` / `aria-selected` / `aria-disabled`；Rust 半的屬性 key 退化成 `aria_expanded` / `aria_selected` / `aria_disabled`，所以沒有任何輔助技術讀到它的狀態。雪佛龍的 `aria_hidden` 已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) **修復**，這個字形不再以無標籤元素洩漏。`data-level` 在**兩半**都寫真實深度（Rust 把 `usize` 逐字渲染出來——巢套列讀作 `data-level="1"`）；`aria-level` 兩半都不寫。
- `data-node-key` 是宿主對一列的唯一穩定手柄，因為兩半都不寫 `id`；出於同樣理由，`aria-activedescendant` 式接線不可能。
- **兩半都不存在鍵盤路徑。** `li` 不可聚焦，而內容條是帶點擊處理器的純 `div`：沒有 `tabindex`、沒有鍵綁定、沒有漫遊游標。`Tree` 正好加上這些（`role="tree"`、`tabindex="0"`、`aria-activedescendant`、方向鍵）；遷移是取得鍵盤存取的方式。
- 停用哪裡都不播報：列在 DOM 意義上仍可點——處理器檢查旗標而不是瀏覽器——而 Vue 樣式表在條上的 `pointer-events: none` 是繪製，不是語意。

## 相關元件

- [Tree](./tree.md)——受支援的雙語樹；這個元件的遷移目標。
- [JsonTree](./json-tree.md)——JSON 負載作為可展開的樹。
- [VirtualTree](./virtual-tree.md)——大型資料集的舊版扁平化樹。
- [DragDropTree](./drag-drop-tree.md)——樹列的舊版指標重排表面。
