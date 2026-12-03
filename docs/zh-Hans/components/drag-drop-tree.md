---
title: DragDropTree 拖拽排序树
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree 拖拽排序树

`DragDropTree` 是一个旧件的迁移表面：Rust crate 里用鼠标驱动的树重排表面。它渲染出一个 `div.hk-drag-drop-tree`，里面是若干行（`div.hk-drag-node`，每行带一个 `⋮⋮` 抓手、一个标题，以及更深一层嵌套的子节点），并把跨行的按下与松开变成一次放置事件。`packages/vue/src` 里没有对应物；Vue 库的重排表面是一个扁平的拖拽列表，不是树。

`RenderDragNode` 是那个递归的节点行，按下、残影和放置线都住在里面——但它是私有的 `#[component] fn`，不在公开表面上：它的 props 结构体 `RenderDragNodeProps` 被重新导出并在 prelude 里，而函数本身只能在 crate 内部被指名，所以宿主既不能调用它，也不能包装它。

- **这是一套鼠标手势，不是原生 HTML5 拖拽。** 行上不再带 `draggable`；重排绑定在 `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` 上（见「手势」）。原生拖拽互操作、浏览器的拖拽图像和触屏重排都随之消失了——这是已经记录在案的后果，不是漏掉的接线。
- 这棵树是**视图加一次重排通知**，不是数据修改器：它从不改写 `data`。由宿主执行移动并重新渲染。
- 需要一棵不带重排的普通树，请用 [Tree](./tree.md)；需要旧件的节点标记，请用 [TreeNode](./tree-node.md)。

## 导入

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` 是一个普通函数，`DragDropTree(DragDropTreeProps { … })`。在 `rsx!` 里除 `data` 之外每个 prop 都可以省略：`draggable` 与 `drop_allowed` 默认 `true`，三个回调默认 `None`。`DragTreeNodeData` 是一个 `#[define_props]` 结构体，其默认值全为空，所以当你只需要 `item_key` 和 `title` 时，`..Default::default()` 就能用。

## 手势

一次重排是**两步**手势。在行上 `mousedown` 只是把这次按下（`item_key`、`client_x`、`client_y`）**记录**到模块级的 `thread_local` 里；在指针移动超过 `DRAG_ARM_PX`（5px，严格大于 5）之前，拖拽并不会被公开——`drag_press_armed` 是这条规则，它由行的 `mousemove` *或* `mouseenter` 触发，因为一次快速甩动可能在移动事件落到源行之前就已经离开了源行。只有到那一刻残影才出现、被拖的键才被写入、`allow_drag` 才带着 `(key, true)` 触发。

在另一行上的 `mouseenter` 会高亮它（`hk-drag-node-drag-over`）并在它下面画一条 `div.hk-drop-line`；`mouseleave` 清除高亮。`mouseup` 提交：该行阻止冒泡，忽略除主键之外的任何按键，并调用 `drag_commit_drop`——只要目标是一个**不同的**行（`drag_drop_moves` 拒绝 `from == to`，所以在源行上松开只是一次点击，不是重排）——它会先触发 `allow_drop`，再用一个 `DropEvent` 触发 `on_drop`，并且无论哪条路径都会收掉这次手势。

在树的留白上或树外松开，由根的 `mouseup` / `mouseleave` 收掉，那是组件所拥有的、最接近 Vue 文档级 `pointerup` 的边界；`drag_leave_action` 是离开路径背后的规则。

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

快照是静止的一帧：行和它们的抓手照常绘制，而没有处理器运行，因此不存在任何手势状态。

## 放置位置，以及一次放置实际上报什么

`DropPosition` 有三个值（`Before`、`After`、`Inside`，前者是默认值），`DropTarget` 携带 `{ target_key, position }`——但提交路径**对它发出的每一次放置都写死 `DropPosition::Inside`**。这个枚举的另外两个变体永远不会被这个组件产出，所以宿主无法只靠 `on_drop` 构建出「插到上面 / 下面」；上报出来的位置永远说「在目标内部」。`allow_drop` 先触发（只是一条通知——它的处理器返回 unit，所以无法否决），然后才是 `on_drop`。

`allow_drag` 也是同样的形状：它是武装时刻的通知，不是权限检查。一行不允许开始拖拽，是靠树上的 `draggable: false` 或节点上的 `disabled` 拒绝的（按下处理器在记录任何东西之前会检查这两者），而不是靠从回调里返回什么。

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

快照是静止的一帧：它展示了同样这些行，只是手势被禁用。设置 `draggable: false` 后，`⋮⋮` 字形从每个抓手上消失了（它由 `draggable` 和节点未被禁用共同把关），而行与子节点继续渲染——所以第二棵树读起来就像一个普通列表，而这正是这个标记存在的目的。

## 行、抓手与深度

每个节点是一个 `div.hk-drag-node`（另外可带 `hk-drag-node-dragging` / `-drag-over` / `-disabled`），里面是 `div.hk-drag-handle` → `⋮⋮` 字形（仅在 `draggable` 且未 `disabled` 时）→ 带标题的 `div.hk-node-content`，并且在拖拽时还有一个 `div.hk-drag-ghost`。子节点进入 `div.hk-node-children`，按样式表的 `--hi-drag-indent`（24px）缩进。

嵌套由 `depth` 携带，但没有任何可见的东西消费它：样式表通过嵌套的 `.hk-node-children` 包裹元素来缩进，而 `depth` 本身只是沿着递归往下传（它不会被写进标记）。`disabled` 节点会变暗、得到 `cursor: not-allowed`，并且——按样式表的规则——得到 `pointer-events: none`，这会让它的整棵子树都脱离指针可达范围，而不只是这个节点。

这棵树不扁平化，也不能折叠：每个节点都无条件渲染自己的子节点，所以大树会完整渲染，无法收起。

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

- **整个表面只能指针操作。** 行都是 `div`：没有 `tabindex`、没有角色、没有按键绑定，也没有「上移 / 下移」的对应物。键盘或屏幕阅读器用户无法重排任何东西，甚至无从得知存在重排。
- **没有树的语义。** 根 `div.hk-drag-drop-tree` 没有 `role="tree"`，行没有 `role="treeitem"`、也没有 `aria-level`，同样没有 `aria-grabbed` / `aria-dropeffect`（两者都已废弃，而且这里本来也没有）。嵌套关系什么也播报不出来。
- **手势没有任何实时播报。** 残影、放置线和高亮都是只有类名的 `div`——没有文字、没有 `aria-live` 区域——所以即使行本可聚焦，放置目标的变化对屏幕阅读器也是不可见的。
- `⋮⋮` 抓手上是一个没有标签的普通 `span` 文字：它只会被读成两个竖排省略号，没有任何解释，而它是唯一表示「这一行可以移动」的提示。
- `disabled` 节点会变暗且对指针无响应，但没有任何东西播报这个状态；`hk-drag-node-disabled` 类名是唯一的载体。
- 这套手势还有一个无法回避的**只能指针打开的**问题：武装需要超过 5px 的 `mousemove`，而触摸屏根本不产生 `mousemove`，所以触屏设备上无法重排。

## 相关组件

- [Tree](./tree.md)——受支持的树，带折叠、选择与键盘光标。
- [TreeNode](./tree-node.md)——旧件的节点标记，不带重排手势。
- [VirtualTree](./virtual-tree.md)——面向大树的旧件扁平化视口。
- `HkDraggableList`——Vue 的重排表面，用于扁平列表；它的武装距离规则正是 `DRAG_ARM_PX` 所沿用的那条。
