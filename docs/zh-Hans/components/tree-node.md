---
title: 树节点
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode 树节点

`TreeNode` 是一个旧件的迁移表面：Rust crate 里**手工拼装出来的树行**。一次调用会渲染出一个 `<li class="hk-tree-node">`——一个箭头格、一条缩进的内容行、一个标签——并且在打开时再渲染出一个嵌套的 `<ul class="hk-tree-node-children">`，里面是用它自己的数据类型构建的子 `TreeNode`。它的三个内部部件同样是独立组件：`TreeNodeArrow` 是开合折叠箭头，`TreeNodeContent` 是缩进的可点击条带，`TreeNodeLabel` 是图标加文字的成对组合。

`packages/vue/src` 里没有对应物——最接近的 Vue 写法是 [HkTree](./tree.md)，它用数据数组而不是嵌套的组件调用来承载同一套嵌套行思路。新的 Rust 代码应当使用 [Tree](./tree.md)；本页保留是为了让既有页面继续构建，并记录这四个部件实际做了什么。

- **它不是 `Tree` 的镜像。** `TreeNode` 自带数据类型（`TreeNodeData`：`key` / `label` / `children` / `disabled`），自己持有打开状态，没有选择状态、没有状态着色、没有图标类型，也不支持键盘。`Tree` 才是受控的、镜像 Vue 的替代品——差异见 [Tree](./tree.md)。
- 三个内部部件没有各自的页面；它们在这里与负责排布它们的组件一同记录。
- 把一个 JSON 载荷渲染成树的是 [JsonTree](./json-tree.md)；先扁平再嵌套的超大列表是 [VirtualTree](./virtual-tree.md)；用指针重排行的是 [DragDropTree](./drag-drop-tree.md)。

## 导入

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

每一个都是接受自己 props 结构体的普通函数：`TreeNode(TreeNodeProps { … })`、`TreeNodeArrow(TreeNodeArrowProps { … })`、`TreeNodeContent(TreeNodeContentProps { … })`、`TreeNodeLabel(TreeNodeLabelProps { … })`。四个 props 结构体都在 prelude 里；数据类型 `TreeNodeData` **不在**，所以要构建它的宿主得从 crate 根导入。`TreeNodeProps` 的每个字段都有默认值，只有 `node_key` 和 `label` 例外，所以在 `rsx!` 里这两个是仅有的必填 prop。

## 行本身，以及它自己保存的状态

`TreeNode` 渲染的 `li` 带 `role="treeitem"`、`data-node-key`、`data-level`（永远是 `"0"`——见下面的缺陷说明），以及三个写成属性的 ARIA 字符串——渲染器会**用下划线**而不是连字符输出它们：`aria_expanded`（打开标记，叶子节点为 `"false"`）、`aria_selected` 和 `aria_disabled`，因此没有任何辅助技术会把它们当作 ARIA（见下面的缺陷说明）。在拿到 `node_children` 时它还会加上 `hk-tree-node-parent`，并根据标记加上 `hk-tree-node-selected` / `hk-tree-node-disabled`。

**两处源码缺陷，在快照里原样保留：** 这三个属性是用**下划线**写的。`rsx!` 的属性位置不会把 snake_case 的键转换成连字符形式，所以标记里实际带的是 `aria_expanded` / `aria_selected` / `aria_disabled`，辅助技术不会读取它们——这个组件因此根本不播报任何状态。`TreeNodeArrow` 的 `aria_hidden` 曾有同样的问题，已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 中**修复**。另外，`data-level` 是从 `usize` 经 `"data-level": level` 写出的，属性写入器对每个值都输出成**字符串下标**，即 `"0"`；真实深度仍然能到达缩进，因为 `level` 同时也以整数形式传给了 `TreeNodeContent`。这两点都不是本页能承诺的行为——请把两者都当作要在组件里修的 bug，而不是契约。

打开标记是**内部**的：`expanded` 只是给一个信号播种（`use_signal(() => props.expanded)`），折叠箭头和内容行各自翻转同一个信号——所以宿主能设置初始状态却读不回来，也没有任何事件会上报一次翻转。`level` 只被写进 `data-level`；缩进是内层 `TreeNodeContent` 的事，它把 `level` 乘以 24px。

子节点由 `node_children`（一个 `Vec<TreeNodeData>`）在 `level + 1` 上构建——用子节点的 `key`、`label`、`children` 和 `disabled` 发起一次递归调用。注意这次递归**不会**携带什么：父节点的 `icon`、`expanded`、`selected` 和 `onclick` 都被丢弃，所以嵌套行在被点击之前永远是关闭的，也永远不会继承父节点的按下处理器。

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

快照是静止的一帧：`expanded: true` 画出打开状态，按下处理器从不运行。

## 三个内部部件

`TreeNodeArrow` 是折叠箭头格。启用时它渲染 `span.hk-tree-node-arrow`（打开时再带 `hk-tree-node-arrow-expanded`），里面是一个 14px 的 `Arrow`——crate 自己的箭头字形，打开时朝**下**、关闭时朝**右**——在该 span 上设置 `"aria-hidden": "true"`（已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 中修复），并在调用自己的 `onclick` 之前阻止冒泡，因此行处理器永远看不到折叠箭头的按下。禁用时它改为渲染一个空的 `span.hk-tree-node-arrow-placeholder`，完全不上处理器，这就是禁用行没有折叠箭头可点的原因。

`TreeNodeContent` 是行条带：`div.hk-tree-node-content`、`padding-left: {level * 24}px`，禁用时带 `hi-tree-node-disabled`，它的 `onclick` 也由同一个标记把关。`TreeNodeLabel` 是**两个 span 组成的片段**——`span.hk-tree-node-icon`（仅在传入 `icon` 元素时）与带文字的 `span.hk-tree-node-label`——所以它自己不提供任何包裹元素。

把这三者合起来读，就解释了 `TreeNode` 的 prop 接线：外层节点交给 `TreeNodeContent` 一个 `onclick`，它先切换打开信号（只对父节点），然后调用宿主的 `onclick`；同时交给 `TreeNodeArrow` 它自己的处理器，后者切换状态并阻止冒泡。因此禁用节点会把两者都吞掉——内容行在调用任何东西之前先检查 `!disabled`，折叠箭头则渲染成占位符。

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

## 单独使用这些部件

这三个内部组件都是公开的、可以单独构建——crate 并不禁止这样做，而且想要别的行语法（更重的缩进、没有折叠箭头的标签）的宿主，可以自己拼装 `TreeNodeContent` + `TreeNodeLabel`。动手之前要知道两件事：

- `TreeNodeContent.onclick` 与 `TreeNodeArrow.onclick` **不是可选的**：`EventHandler<MouseEvent>` 没有 `Option`，所以 `rsx!` 调用必须**裸传**一个处理器——`onclick: noop.clone()`，而不是 `Some(…)`，而后者正是 `TreeNode` 自己传它们时的形态。这两个类型还各有一个手写的 `Default`，会装上一个空处理器，所以 `..Default::default()` 能填上它们；处理器值是可克隆的，所以一个闭包可以供多次调用共用（下面的例子正是这么做的）。
- `TreeNodeContent.children` 是可选的，而 `TreeNodeLabel.label` 是**必填**的——不传它构建出来的标签行无法编译。

结果就不再是一个 `TreeNode` 了：父级类名、`data-node-key`、`data-level` 和那三个 ARIA 属性都来自外层 `<li>`，所以手工构建的行会丢掉它们全部，也就丢掉了组件本来就有的那点语义。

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

**属性** — `TreeNode`

| 属性 | 类型 | 默认值 | 说明 |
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


**属性** — `TreeNodeArrow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**属性** — `TreeNodeContent`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**属性** — `TreeNodeLabel`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- `li` 是 `role="treeitem"`，但它的容器是宿主自己的标记：组件不自己发出 `role="tree"`，子项 `ul` 也只在打开时是 `role="group"`。把节点嵌在没有 `role="tree"` 祖先的地方的宿主，会造出一个孤立条目的角色——请把顶层包起来（并在这个包裹元素上放 `aria-label`，因为 `TreeNode` 里没有任何东西给树命名）。
- **状态属性不会被辅助技术读取。** `aria-expanded` / `aria-selected` / `aria-disabled` 到达 DOM 时是 `aria_expanded` / `aria_selected` / `aria_disabled`（已在渲染出的快照中核实）；折叠箭头上的 `aria-hidden` 已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 中**修复**。所以屏幕阅读器看到的是一个没有展开、选择或禁用状态的 `treeitem`，折叠箭头字形则被暴露成一个没有标签的行内元素。修这些属性键是组件改动，不是宿主设置。
- `aria-level` 完全没有写出，而它的替身 `data-level` 在每一行上都渲染成 `"0"`（见上面的缺陷说明），所以无论是播报的结构还是那个 data 属性都不携带深度。只有嵌套关系和每层 24px 的内边距说明了一行在哪儿。
- `data-node-key` 是宿主在行上唯一的稳定抓手，因为组件不写 `id`；出于同样的原因，`aria-activedescendant` 式的接线也不可能做到。
- **不存在键盘路径。** `li` 不可聚焦，内容行是一个带点击处理器的普通 `div`：没有 `tabindex`、没有按键绑定、没有漫游光标。`TreeNode` 树只能用指针打开。`Tree` 补上的恰好就是这些（`role="tree"`、`tabindex="0"`、`aria-activedescendant`、方向键）；迁移才是获得键盘访问的途径。
- 禁用状态哪里也不播报（`aria-disabled` 属性没熬过下划线），而且这一行在 DOM 意义上仍然可点击——处理器检查的是标记而不是浏览器：既没有 `disabled` 属性，也没有把它从 Tab 顺序里移走（反正顺序里也没有任何东西）。

## 相关组件

- [Tree](./tree.md)——受支持的、两种语言都发布的树；本组件的迁移目标。
- [JsonTree](./json-tree.md)——把一段 JSON 载荷当作可展开的树。
- [VirtualTree](./virtual-tree.md)——面向大数据集的旧件扁平化树。
- [DragDropTree](./drag-drop-tree.md)——树行的旧件指针重排表面。
