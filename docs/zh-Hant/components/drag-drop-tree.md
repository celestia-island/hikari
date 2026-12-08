---
title: 拖拽排序樹
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree`（Vue）與 `DragDropTree`（Rust）是 crate 邊界兩側同一個舊版樹重排表面：一個由列組成的 `div.hk-drag-drop-tree`（`div.hk-drag-node`，每列一個 `⋮⋮` 把手、一個標題，以及更深一層巢狀的子節點），加上一次跨列的按壓與放開，被變成一筆 `DropEvent`。兩半跑的是**同一台滑鼠驅動的狀態機**——按壓在 `mousedown` 時被記錄，越過 5px 閾值後進入待命，在指標下方逐列高亮，並在放開時提交——哪一半都不用原生的 HTML5 拖曳。prop 表面是同樣的七個欄位（`data`、`draggable`、`dropAllowed` / `drop_allowed`、`class`，以及三個手勢回呼 `allowDrag` / `allow_drag`、`allowDrop` / `allow_drop`、`onDrop` / `on_drop`），而且兩半圍繞它匯出同一套詞彙（`DropTarget`、`DropEvent`、`DropPosition`、`DRAG_ARM_PX`，以及純規則 `dragPressArmed` / `drag_press_armed`、`dragLeaveAction` / `drag_leave_action`、`dragDropMoves` / `drag_drop_moves`）。

- **這是滑鼠手勢，不是原生 HTML5 拖曳。** 兩半的列都不帶 `draggable` 屬性；重排綁在 `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` 上（見「手勢」）。原生拖曳互通、瀏覽器的拖曳影像與觸控重排都不可用——這是 Rust 半 L88 重綁定已記錄的後果，由鏡像忠實保留。
- 這棵樹是**視圖外加一次重排通知**，不是資料修改器：它從不改寫 `data`。移動由宿主執行並重新渲染。
- 不重排的普通樹請用 [Tree](./tree.md)；舊版的節點標記請用 [TreeNode](./tree-node.md)；同一套列語法的扁平清單請用 [HkDraggableList](./draggable-list.md)——`DRAG_ARM_PX` 遵循的正是它的待命距離規則。

## 匯入

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

Rust 形態是普通函式 `DragDropTree(DragDropTreeProps { … })`。在 `rsx!` 裡除 `data` 之外的每個 prop 都可以省略：`draggable` 與 `drop_allowed` 預設為 `true`，三個回呼預設為 `None`。`DragTreeNodeData` 是一個 `#[define_props]` 結構，預設值全為空，所以只需要 `item_key` 和 `title` 時 `..Default::default()` 就能用。遞迴的列渲染器在 Rust 半裡是私有的（`RenderDragNode`，不在公開表面上）；Vue 半同樣透過一個內部閉包渲染列，所以哪一半都不要求宿主自己搭列。

## 手勢

一次重排是**兩步**手勢，兩半跑的是同樣的兩道閘：

1. **待命**——列上的 `mousedown` 只*記錄*這次按壓（鍵、`clientX`、`clientY`）；指標移過 `DRAG_ARM_PX`（5px，嚴格大於 5——`dragPressArmed` / `drag_press_armed` 就是這條規則，與 `HkDraggableList` 跑的 `Math.hypot(...) <= ARM_PX` 提前返回相同）之前，拖曳不會被發布。待命從該列的 `mousemove` **或** `mouseenter` 觸發，因為一次快速甩動可能在 move 事件落到來源列之前就離開了它；來源鍵永遠來自懸而未決的按壓，從不來自指標進入的那一列。只有到那一刻，鬼影才升起，被拖的鍵才被寫入，`allowDrag` 才帶著 `(key, true)` 觸發一次——是通知，不是否決。
2. **提交**——在按壓開始的那一列上放開是 CLICK，不是重排（`dragDropMoves` / `drag_drop_moves` 拒絕 `from == to`，與頁首選擇器的重排規則所做的拒絕相同），並且**不**發出事件就把手勢退掉。在另一列上放開則先觸發 `allowDrop`，再帶著一筆 `DropEvent` 觸發 `onDrop`，無論哪種結果都把手勢退掉。

列上的 `mouseenter` 會把它高亮（`hk-drag-node-drag-over`），並在 `drop_allowed` 打開時在它下面畫出 `div.hk-drop-line`；`mouseleave` 清除高亮。只有主按鈕能提交，而且該列會阻止冒泡，所以巢狀的列無法提交第二次放置。

離開表面走的是 `window pointerup` 替代路徑（`dragLeaveAction` / `drag_leave_action`）：懸而未決的按壓被直接退掉（什麼都沒待命過），已待命的拖曳也被退掉，除非有一個 drag-over 目標在退出中倖存——這正是清除那種在 OS 介面外框上放開所留下的鬼影的機制。根上的 `mouseup` 把落在樹內距上的放開退掉。

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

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

快照是一幀靜止畫面：列與它們的把手都畫出來了，而沒有任何手勢狀態存在，因為沒有任何處理器執行。

## 放置位置，以及一次放置實際回報了什麼

`DropPosition` 有三個值（`Before`、`After`、`Inside`），`DropTarget` 攜帶 `{ targetKey, position }` / `{ target_key, position }`——但兩半的提交路徑對它發出的每一次放置都**硬編碼 `Inside`**。列舉的另外兩個變體從不被產生，所以宿主無法只憑 `onDrop` 搭出「插到上面 / 下面」；回報的位置永遠說「在目標內部」。`allowDrop` 先觸發（也是通知——它的處理器不能否決），然後才是 `onDrop`。

`allowDrag` 是同樣的形狀：它是待命時刻的通知，不是權限檢查。不允許發起拖曳的列由樹上的 `draggable: false` 或節點上的 `disabled: true` 拒絕（按壓處理器在記錄任何東西之前兩處都檢查），而不是由回呼的返回值拒絕。`drop_allowed: false` / `dropAllowed: false` 只把**高亮與放置線**關掉——放開照樣提交。

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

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

`draggable: false` 時，每個把手上的 `⋮⋮` 字形都消失了（它以 `draggable` 且節點未停用為閘控），而列與子節點照常渲染——所以第二棵樹看起來就是一個普通清單，這正是這個旗標要服務的形狀。

## 列、把手與深度

每個節點都是一個 `div.hk-drag-node`（外加 `hk-drag-node-dragging` / `-drag-over` / `-disabled`），裡面裝著 `div.hk-drag-handle` → `⋮⋮` 字形（僅當 `draggable` 且未 `disabled`）→ 帶標題的 `div.hk-node-content`，拖曳進行中還有 `div.hk-drag-ghost`。子節點進入 `div.hk-node-children`，由樣式表的 `--hi-drag-indent`（24px）縮排。兩半為這層外觀出貨的是同一份樣式表——Rust 半直接編譯 vendored 鏡像樣式表本身（`vue-mirror/components/HkDragDropTree.scss`；舊的 `styles/components/drag.scss` 已隨鏡像波退役），Vue 半引入的正是它所鏡像的那份——所以鬼影、放置線與停用的隔離牆畫得一模一樣。

巢狀由 `depth` 攜帶，但沒有任何可見的東西消費它：樣式表透過巢狀的 `.hk-node-children` 包裝層縮排，`depth` 本身只沿著遞迴往下傳。`disabled` 節點變暗，得到 `cursor: not-allowed`，並且——按樣式表的規則——`pointer-events: none`，這把它的整棵子樹都移出了指標可及範圍，而不只是這個節點。

這棵樹既不扁平化也不可摺疊：每個節點都無條件渲染它的子節點，所以大樹會整個渲染，無法收合。

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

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

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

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

- **整個表面在兩半裡都只認指標。** 列是 `div`：沒有 `tabindex`、沒有角色、沒有按鍵綁定，也沒有「上移 / 下移」的對應物。鍵盤或螢幕閱讀器使用者無法重排任何東西，甚至無法得知重排存在。
- **沒有樹語義。** 根 `div.hk-drag-drop-tree` 沒有 `role="tree"`，列沒有 `role="treeitem"` 與 `aria-level`，也沒有 `aria-grabbed` / `aria-dropeffect`（兩者都已棄用，而且這裡本來就沒有）。巢狀被播報為空。
- **手勢沒有任何即時播報。** 鬼影、放置線與高亮都只是帶類別的 `div`——沒有文字，沒有 `aria-live` 區域——所以即使列可聚焦，放置目標的變化對螢幕閱讀器也是不可見的。
- `⋮⋮` 把手是 `span` 裡沒有標籤的純文字：它讀起來是兩個豎直刪節號，毫無解釋，而它是唯一暗示「這一列可以移動」的線索。
- `disabled` 節點變暗且對指標惰性，但沒有任何東西播報這個狀態；`hk-drag-node-disabled` 類別是唯一的載體。
- 這個手勢還有一個無法避免的**只認指標的開局**：待命需要移過 5px 的 `mousemove`，而觸控螢幕根本不產生 `mousemove`，所以觸控裝置上無法重排。需要觸控重排的宿主需要另一個表面。

## 相關元件

- [Tree](./tree.md)——受支援的樹，帶摺疊、選擇與鍵盤游標。
- [TreeNode](./tree-node.md)——舊版的節點標記，沒有重排手勢。
- [VirtualTree](./virtual-tree.md)——舊版的扁平化視口，用於大樹。
- [HkDraggableList](./draggable-list.md)——面向扁平清單的 Vue 重排表面；`DRAG_ARM_PX` 遵循的正是它的待命距離規則。
