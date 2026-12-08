---
title: 拖拽排序树
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree`（Vue）与 `DragDropTree`（Rust）是 crate 边界两侧同一个旧件树重排表面：一个由行组成的 `div.hk-drag-drop-tree`（`div.hk-drag-node`，每行带一个 `⋮⋮` 抓手、一个标题，以及更深一层嵌套的子节点），加上一次跨行的按下与松开，被变成一个 `DropEvent`。两半跑的是**同一台鼠标驱动的状态机**——按下在 `mousedown` 时被记录，越过 5px 阈值后进入待命，在指针下方逐行高亮，并在松开时提交——哪一半都不用原生的 HTML5 拖拽。prop 面是同样的七个字段（`data`、`draggable`、`dropAllowed` / `drop_allowed`、`class`，以及三个手势回调 `allowDrag` / `allow_drag`、`allowDrop` / `allow_drop`、`onDrop` / `on_drop`），而且两半围绕它导出同一套词汇（`DropTarget`、`DropEvent`、`DropPosition`、`DRAG_ARM_PX`，以及纯规则 `dragPressArmed` / `drag_press_armed`、`dragLeaveAction` / `drag_leave_action`、`dragDropMoves` / `drag_drop_moves`）。

- **这是鼠标手势，不是原生 HTML5 拖拽。** 两半的行都不带 `draggable` 属性；重排绑定在 `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` 上（见「手势」）。原生拖拽互操作、浏览器的拖拽图像与触屏重排都不可用——这是 Rust 半 L88 重绑定已记录的后果，由镜像忠实保留。
- 这棵树是**视图外加一次重排通知**，不是数据修改器：它从不改写 `data`。移动由宿主执行并重新渲染。
- 不要重排的普通树请用 [Tree](./tree.md)；旧件的节点标记请用 [TreeNode](./tree-node.md)；同一套行语法的扁平列表请用 [HkDraggableList](./draggable-list.md)——`DRAG_ARM_PX` 遵循的正是它的待命距离规则。

## 导入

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

Rust 形态是普通函数 `DragDropTree(DragDropTreeProps { … })`。在 `rsx!` 里除 `data` 之外的每个 prop 都可以省略：`draggable` 与 `drop_allowed` 默认为 `true`，三个回调默认为 `None`。`DragTreeNodeData` 是一个 `#[define_props]` 结构体，默认值全为空，所以只需要 `item_key` 和 `title` 时 `..Default::default()` 就能用。递归的行渲染器在 Rust 半里是私有的（`RenderDragNode`，不在公开表面上）；Vue 半同样通过一个内部闭包渲染行，所以哪一半都不要求宿主自己搭行。

## 手势

一次重排是**两步**手势，两半跑的是同样的两道闸：

1. **待命**——行上的 `mousedown` 只*记录*这次按下（键、`clientX`、`clientY`）；指针移过 `DRAG_ARM_PX`（5px，严格大于 5——`dragPressArmed` / `drag_press_armed` 就是这条规则，与 `HkDraggableList` 跑的 `Math.hypot(...) <= ARM_PX` 提前返回相同）之前，拖拽不会被发布。待命从该行的 `mousemove` **或** `mouseenter` 触发，因为一次快速甩动可能在 move 事件落到源行之前就离开了它；源键永远来自悬而未决的按下，从不来自指针进入的那一行。只有到那一刻，残影才升起，被拖的键才被写入，`allowDrag` 才带着 `(key, true)` 触发一次——是通知，不是否决。
2. **提交**——在按下开始的那一行上松开是 CLICK，不是重排（`dragDropMoves` / `drag_drop_moves` 拒绝 `from == to`，与头部选择器的重排规则所做的拒绝相同），并且**不**发出事件就把手势退掉。在另一行上松开则先触发 `allowDrop`，再带着一个 `DropEvent` 触发 `onDrop`，无论哪种结果都把手势退掉。

行上的 `mouseenter` 会把它高亮（`hk-drag-node-drag-over`），并在 `drop_allowed` 打开时在它下面画出 `div.hk-drop-line`；`mouseleave` 清除高亮。只有主按钮能提交，而且该行会阻止冒泡，所以嵌套的行无法提交第二次放置。

离开表面走的是 `window pointerup` 替代路径（`dragLeaveAction` / `drag_leave_action`）：悬而未决的按下被直接退掉（什么都没待命过），已待命的拖拽也被退掉，除非有一个 drag-over 目标在退出中幸存——这正是清除那种在 OS 界面外框上松开所留下的残影的机制。根上的 `mouseup` 把落在树内边距上的松开退掉。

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

快照是一帧静止画面：行与它们的抓手都画出来了，而没有任何手势状态存在，因为没有任何处理器运行。

## 放置位置，以及一次放置实际报告了什么

`DropPosition` 有三个值（`Before`、`After`、`Inside`），`DropTarget` 携带 `{ targetKey, position }` / `{ target_key, position }`——但两半的提交路径对它发出的每一次放置都**硬编码 `Inside`**。枚举的另外两个变体从不被产生，所以宿主无法只凭 `onDrop` 搭出「插到上面 / 下面」；报告的位置永远说「在目标内部」。`allowDrop` 先触发（也是通知——它的处理器不能否决），然后才是 `onDrop`。

`allowDrag` 是同样的形状：它是待命时刻的通知，不是权限检查。不允许发起拖拽的行由树上的 `draggable: false` 或节点上的 `disabled: true` 拒绝（按下处理器在记录任何东西之前两处都检查），而不是由回调的返回值拒绝。`drop_allowed: false` / `dropAllowed: false` 只把**高亮与放置线**关掉——松开照样提交。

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

`draggable: false` 时，每个抓手上的 `⋮⋮` 字形都消失了（它以 `draggable` 且节点未禁用为门控），而行与子节点照常渲染——所以第二棵树看起来就是一个普通列表，这正是这个标志要服务的形状。

## 行、抓手与深度

每个节点都是一个 `div.hk-drag-node`（外加 `hk-drag-node-dragging` / `-drag-over` / `-disabled`），里面装着 `div.hk-drag-handle` → `⋮⋮` 字形（仅当 `draggable` 且未 `disabled`）→ 带标题的 `div.hk-node-content`，拖拽进行中还有 `div.hk-drag-ghost`。子节点进入 `div.hk-node-children`，由样式表的 `--hi-drag-indent`（24px）缩进。两半为这层外观发布的是同一份样式表——Rust 半直接编译 vendored 镜像样式表本身（`vue-mirror/components/HkDragDropTree.scss`；旧的 `styles/components/drag.scss` 已随镜像波退役），Vue 半引入的正是它所镜像的那份——所以残影、放置线与禁用的隔离墙画得一模一样。

嵌套由 `depth` 携带，但没有任何可见的东西消费它：样式表通过嵌套的 `.hk-node-children` 包装层缩进，`depth` 本身只沿着递归往下传。`disabled` 节点变暗，得到 `cursor: not-allowed`，并且——按样式表的规则——`pointer-events: none`，这把它的整棵子树都移出了指针可达范围，而不只是这个节点。

这棵树既不扁平化也不可折叠：每个节点都无条件渲染它的子节点，所以大树会整个渲染，无法折叠。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

### Rust

**属性** — `DragDropTree`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- **整个表面在两半里都只认指针。** 行是 `div`：没有 `tabindex`、没有角色、没有按键绑定，也没有「上移 / 下移」的对应物。键盘或屏幕阅读器用户无法重排任何东西，甚至无法得知重排存在。
- **没有树语义。** 根 `div.hk-drag-drop-tree` 没有 `role="tree"`，行没有 `role="treeitem"` 与 `aria-level`，也没有 `aria-grabbed` / `aria-dropeffect`（两者都已弃用，而且这里本来就没有）。嵌套被播报为空。
- **手势没有任何实时播报。** 残影、放置线与高亮都只是带类名的 `div`——没有文字，没有 `aria-live` 区域——所以即使行可聚焦，放置目标的变化对屏幕阅读器也是不可见的。
- `⋮⋮` 抓手是 `span` 里没有标签的纯文本：它读起来是两个竖直省略号，毫无解释，而它是唯一暗示「这一行可以移动」的线索。
- `disabled` 节点变暗且对指针惰性，但没有任何东西播报这个状态；`hk-drag-node-disabled` 类是唯一的载体。
- 这个手势还有一个无法避免的**只认指针的开局**：待命需要移过 5px 的 `mousemove`，而触屏根本不产生 `mousemove`，所以触屏设备上无法重排。需要触屏重排的宿主需要另一个表面。

## 相关组件

- [Tree](./tree.md)——受支持的树，带折叠、选择与键盘光标。
- [TreeNode](./tree-node.md)——旧件的节点标记，没有重排手势。
- [VirtualTree](./virtual-tree.md)——旧件的扁平化视口，用于大树。
- [HkDraggableList](./draggable-list.md)——面向扁平列表的 Vue 重排表面；`DRAG_ARM_PX` 遵循的正是它的待命距离规则。
