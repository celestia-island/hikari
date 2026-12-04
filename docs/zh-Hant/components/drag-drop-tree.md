---
title: DragDropTree 拖拽排序樹（舊版）
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree 拖拽排序樹（舊版）

`DragDropTree` 是一個舊版遷移表面：Rust crate 以滑鼠驅動的樹重排表面。它渲染 `div.hk-drag-drop-tree` 的列（`div.hk-drag-node`，每列一個 `⋮⋮` 把手、一個標題，以及更深一層的巢狀子節點），並把跨列的按下與放開變成一筆放置事件。`packages/vue/src` 沒有對應物；Vue 函式庫的重排表面是扁平的拖拽清單，不是樹。

`RenderDragNode`，那個遞迴的節點列，才是按壓、鬼影與放置線所在之處——但它是私有的 `#[component] fn`，不是公開表面的一部分：它的 props 結構 `RenderDragNodeProps` 被再匯出且在 prelude 裡，而函式本身只能從 crate 內部指名，所以宿主既不能呼叫它，也不能包裝它。

- **這是滑鼠手勢，不是原生 HTML5 拖曳。** 列不再帶 `draggable`；重排綁在 `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` 上（見「手勢」）。原生拖曳互通、瀏覽器的拖曳影像與觸控重排都隨之消失——那是已記載的後果，不是缺了接線。
- 這棵樹是**檢視加一個重排通知**，不是資料改動器：它從不改寫 `data`。宿主套用移動並重新渲染。
- 要沒有重排的普通樹，用 [Tree](./tree.md)；要舊版節點標記，用 [TreeNode](./tree-node.md)。

## 匯入

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` 是普通函式 `DragDropTree(DragDropTreeProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，除了 `data`：`draggable` 與 `drop_allowed` 預設 `true`，三個回呼預設 `None`。`DragTreeNodeData` 是 `#[define_props]` 結構，預設值全為空，所以只需要 `item_key` 與 `title` 時 `..Default::default()` 可行。

## 手勢

一次重排是**兩步**手勢。在某一列上 `mousedown` 只是在模組層級的 `thread_local` 裡*記錄*按壓（`item_key`、`client_x`、`client_y`）；拖曳要等到指標移動超過 `DRAG_ARM_PX`（5px，嚴格大於 5）才發布——`drag_press_armed` 就是那條規則，而它由列的 `mousemove`*或* `mouseenter` 觸發，因為快速一甩可能在移動事件落到來源列之前就離開它。只有那一刻，鬼影才出現、被拖的 key 才被寫入，而 `allow_drag` 以 `(key, true)` 觸發。

在另一列上的 `mouseenter` 會把它高亮（`hk-drag-node-drag-over`）並在它下方畫 `div.hk-drop-line`；`mouseleave` 清除高亮。`mouseup` 提交：該列停止傳播、忽略主鍵以外的任何按鈕，並呼叫 `drag_commit_drop`——只要目標是**不同的**列（`drag_drop_moves` 拒絕 `from == to`，所以在來源列上放開是點擊，不是重排）——它就先觸發 `allow_drop`，再以 `DropEvent` 觸發 `on_drop`，而兩種情況都會退掉手勢。

在樹的內距上或樹外放開，由根的 `mouseup` / `mouseleave` 退掉，那是元件所擁有的、最接近 Vue 文件層級 `pointerup` 的邊緣；`drag_leave_action` 是離開路徑背後的規則。

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

快照是靜止的：列與它們的把手會畫出來，而沒有任何手勢狀態，因為沒有處理器執行過。

## 放置位置，以及一次放置實際回報什麼

`DropPosition` 有三個值（`Before`、`After`、`Inside`，第一個是預設），而 `DropTarget` 帶 `{ target_key, position }`——但提交路徑對它發出的每一筆放置**硬寫 `DropPosition::Inside`**。列舉的另外兩個變體從不由這個元件產生，所以宿主無法只從 `on_drop` 建出「插在上面／下面」；回報的位置永遠說「在目標裡面」。`allow_drop` 先觸發（一個通知——它的處理器回傳 unit，所以無法否決），然後 `on_drop`。

`allow_drag` 形狀相同：它是上膛時的通知，不是許可檢查。不得開始拖曳的列，由樹上的 `draggable: false` 或節點上的 `disabled` 拒絕（按壓處理器在記錄任何東西之前兩者都檢查），而不是從回呼回傳。

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

快照是靜止的：它顯示同樣的列，手勢停用。`draggable: false` 時每個把手上的 `⋮⋮` 字形都不見了（它由 `draggable` 且節點未停用閘控），而列與子節點仍繼續渲染——所以第二棵樹讀起來像普通清單，那正是這個旗標的用途。

## 列、把手與深度

每個節點是 `div.hk-drag-node`（加上 `hk-drag-node-dragging` / `-drag-over` / `-disabled`），內含 `div.hk-drag-handle` → `⋮⋮` 字形（只在 `draggable` 且未 `disabled` 時）→ 帶標題的 `div.hk-node-content`，以及拖曳中的 `div.hk-drag-ghost`。子節點進入 `div.hk-node-children`，由樣式表的 `--hi-drag-indent`（24px）內縮。

巢狀由 `depth` 攜帶，但沒有任何可見的東西消費它：樣式表透過巢狀的 `.hk-node-children` 包裝內縮，而 `depth` 本身只在遞迴中往下傳（它不被寫進標記）。`disabled` 節點變暗、得到 `cursor: not-allowed`，並依樣式表的規則 `pointer-events: none`，那會把它的整棵子樹——不只是節點——帶出指標可及的範圍。

這棵樹既不平坦化也不可折疊：每個節點無條件渲染它的子節點，所以大的樹會整棵渲染，且無法收合。

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `DragDropTree`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- **整個表面是純指標的。** 列是 `div`：沒有 `tabindex`、沒有角色、沒有按鍵綁定，也沒有「往上／往下移動」的等價物。鍵盤或螢幕閱讀器使用者無法重排任何東西，甚至無法得知有重排這件事。
- **沒有樹的語意。** 根 `div.hk-drag-drop-tree` 沒有 `role="tree"`，列沒有 `role="treeitem"`、也沒有 `aria-level`，而沒有 `aria-grabbed` / `aria-dropeffect`（兩者都已棄用，這裡也本來就沒有）。巢狀什麼都不播報。
- **手勢沒有即時播報。** 鬼影、放置線與高亮是只帶類別的 `div`——沒有文字、沒有 `aria-live` 區域——所以即使列可聚焦，放置目標的變更對螢幕閱讀器也是不可見的。
- `⋮⋮` 把手是 `span` 裡沒有標籤的純文字：它讀起來是兩個垂直省略號，沒有任何說明，而它是唯一說「這一列會移動」的可負擔性。
- `disabled` 節點變暗且對指標無作用，但沒有東西宣告這個狀態；`hk-drag-node-disabled` 類別是唯一的載體。
- 手勢還有一個無法避免的**純指標開口**：上膛需要超過 5px 的 `mousemove`，而觸控螢幕完全不產生 `mousemove`，所以觸控裝置上重排不可用。

## 相關元件

- [Tree](./tree.md) —— 受支援的樹，帶折疊、選取與鍵盤游標。
- [TreeNode](./tree-node.md) —— 舊版節點標記，不含重排手勢。
- [VirtualTree](./virtual-tree.md) —— 大樹用的舊版平坦化視窗區。
- `HkDraggableList` —— Vue 的重排表面，用於扁平清單；`DRAG_ARM_PX` 遵循的就是它的上膛距離規則。
