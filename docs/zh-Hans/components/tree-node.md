---
title: 树节点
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

`HkTreeNode`（Vue）与 `TreeNode`（Rust）是同一行旧件树行在 crate 边界两侧的样子：一个手工拼装的 `<li class="hk-tree-node">`——一个箭头格、一条缩进的内容条带、一个标签——加上，开着时，一个嵌套的 `<ul class="hk-tree-node-children">`，里面是用它自己的数据类型建出的子行。两半的 prop 表面是同样十个字段（`nodeKey` / `node_key`、`label`、`nodeChildren` / `node_children`、`icon`、`disabled`、`expanded`、`selected`、`level`、`class`，以及点击上报：Vue 的 `click` emit 对着 Rust 的 `onclick`），而且打开标记在两半都是内部的——`expanded` 只播种一次，之后的 prop 变化不会被读回。它是一面旧件对齐的镜子：存在是为了让 Rust 页面与 Vue 页面能画出同样的行，而不是为了让新表面选它。

- 新表面应当去拿的树是 [Tree](./tree.md)：一个受控的、数据驱动的组件，带 `role="tree"`、折叠、选择与一个键盘光标。`TreeNode` 那套机制一样都不带。
- 渲染成树的 JSON 载荷是 [JsonTree](./json-tree.md)；先扁平再嵌套的超大列表是 [VirtualTree](./virtual-tree.md)；用指针重排行的是 [DragDropTree](./drag-drop-tree.md)。

## 导入

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Rust 的形态是四个普通函数——`TreeNode(TreeNodeProps { … })` 加上三个内部部件，各自取自己的 props 结构体；四个结构体都在 prelude 里，而数据类型 `TreeNodeData` 不在，所以要构建它的宿主从 crate 根导入它。`TreeNodeProps` 的每个字段都有默认值，`node_key` 和 `label` 除外，所以在 `rsx!` 里这两个是仅有的必填 prop。Vue 的形态是一个组件，同样的字段用 Vue 的拼法，其中 `nodeChildren` 取 `TreeNodeData[] | null`——`null` 就是 Rust 的 `None`，而一个*空数组*仍然构成一个父行。

## 行本身，以及它自己保存的状态

两半渲染同一个骨架：行是一个 `li`（Vue）/ `li`（Rust），带 `role="treeitem"`、`data-node-key`、`data-level`，以及在被交给 `node_children` 时加上的 `hk-tree-node-parent`，再加上来自标记的 `hk-tree-node-selected` / `hk-tree-node-disabled`。它里面的内容条带（`div.hk-tree-node-content`）掌握按下：在父行上它翻转打开信号并上报点击（`click` / `onclick`）；它里面的箭头格用 `stop_propagation` 翻转同一个信号，所以折叠箭头的按下永远不是行的按下。禁用行把两者都吞掉，它的箭头渲染成一个空的 `span.hk-tree-node-arrow-placeholder`。

状态属性是两半至今仍看得见差异的地方——一个 Rust 半携带而 Vue 半不重现的缺陷：Rust 通过保持 **snake_case** 的 `rsx!` 键写这三个属性，所以标记里带的是 `aria_expanded` / `aria_selected` / `aria_disabled`，辅助技术不读它们。折叠箭头的 `aria_hidden` 曾有同样的问题，已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) 修复，所以折叠箭头现在和 Vue 那半一样对辅助技术隐藏。`data-level` 从来不是缺陷的一部分：属性写入器走整数路径，把 `usize` 逐字写成**真实**深度——子行带的是 `data-level="1"`——和 Vue 半写进 `data-level` 的真实深度完全一致（已对渲染快照核实）。因此深度通道与缩进是两半共享的：`data-level` 加上内容条带的内联 `padding-left: level * 24px`。把这三个下划线拼法当作那个组件里要修的 bug，而不是契约。

打开标记是**内部的**：`expanded` 给它播种（Rust 里是 `use_signal(|| props.expanded)`，Vue 里是 `ref(props.expanded)`），箭头与内容条带各自翻转同一个格子——所以宿主能设初始状态却读不回来，也没有任何事件上报一次折叠。子行从 `node_children` 在 `level + 1` 上构建，而递归只携带数据字段：父行的 `icon`、`expanded`、`selected` 与点击上报都被丢弃，所以嵌套行在被点击之前永远是关着的。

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

快照是静止的一帧：`expanded: true` 画出打开状态，没有任何按下发生。

## 图标、标签与三个内部部件

`icon` 在 Rust 里取一个已渲染的元素（`Option<Element>`），在 Vue 里取一个组件（`PropType<Component>`）；无论哪种它都落在标签之前的 `span.hk-tree-node-icon` 里。`TreeNodeLabel`——标签那一半——是两个 span 组成的**片段**：图标格（只在传了图标时）和带文字的 `span.hk-tree-node-label`。它不贡献自己的包裹元素，两半也都不发明一个。

`TreeNodeArrow` 是折叠箭头格：启用时它渲染 `span.hk-tree-node-arrow`（开着的时段加上 `hk-tree-node-arrow-expanded`），持有一个 14px 的折叠箭头——开着时朝**下**、关着时朝**右**，Vue 样式表把它画成同一字形的旋转——在 span 上设 `"aria-hidden": "true"`（这一处下划线拼法已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) **修复**），并在翻转之前停止传播。禁用时两半都渲染占位符 span，完全不上处理器，这就是禁用行没有折叠箭头可点的原因。`TreeNodeContent` 是行条带：`div.hk-tree-node-content`、`padding-left: {level * 24}px`，禁用时带 `hi-tree-node-disabled`（`hi-` 前缀是源自己的拼法，不是这里的错字——Vue 镜像在条带上带同一个字面类）。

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

## 单独使用这些部件（Rust 一半）

三个内部组件在 Rust 里都是公开的、可以单独构建——想要不同行语法（更重的缩进、没有折叠箭头的标签）的宿主可以自己拼装 `TreeNodeContent` + `TreeNodeLabel`。Vue 镜像把它们内联渲染，不导出单独的部件，所以这是一条只有 Rust 的路线。动手之前要知道两件事：

- `TreeNodeContent.onclick` 与 `TreeNodeArrow.onclick` **不是可选的**：`EventHandler<MouseEvent>` 没有 `Option`，所以 `rsx!` 调用必须**裸**传一个处理器——`onclick: noop.clone()`，不是 `Some(…)`。每个类型还各有一个手写的 `Default`，安装一个空处理器，所以 `..Default::default()` 能填上它们。
- `TreeNodeContent.children` 是可选的，而 `TreeNodeLabel.label` 是**必填**的——不带它建出的标签行无法编译。

结果不再是一个 `TreeNode`：父级类、`data-node-key`、`data-level` 与三个 ARIA 属性都来自外层 `<li>`，所以手工构建的行把它们全部丢掉，也随它们丢掉组件本来就有的那点语义。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |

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

- `li` 是 `role="treeitem"`，但它的容器是宿主的标记：两半都不发出自己的 `role="tree"`，子行的 `ul` 也只在开着时是 `role="group"`。请自己把顶层包起来，并把 `aria-label` 放在那个包裹上，因为组件里没有任何东西给树命名。
- **屏幕阅读器看到的东西在两半不同。** Vue 半写正确的 `aria-expanded` / `aria-selected` / `aria-disabled`；Rust 半的属性键退化成 `aria_expanded` / `aria_selected` / `aria_disabled`，所以没有任何辅助技术读到它的状态。折叠箭头的 `aria_hidden` 已在 [#1833](https://github.com/celestia-island/hikari/pull/1833) **修复**，这个字形不再以无标签元素泄漏。`data-level` 在**两半**都写真实深度（Rust 把 `usize` 逐字渲染出来——嵌套行读作 `data-level="1"`）；`aria-level` 两半都不写。
- `data-node-key` 是宿主在行上唯一的稳定抓手，因为两半都不写 `id`；出于同样的原因，`aria-activedescendant` 式的接线不可能做到。
- **两半都不存在键盘路径。** `li` 不可聚焦，内容条带是一个带点击处理器的普通 `div`：没有 `tabindex`、没有按键绑定、没有漫游光标。`Tree` 补上的恰好就是这些（`role="tree"`、`tabindex="0"`、`aria-activedescendant`、方向键）；迁移才是获得键盘访问的途径。
- 禁用状态哪里都不播报：这一行在 DOM 意义上仍然可点击——处理器检查的是标记而不是浏览器——而 Vue 样式表在条带上的 `pointer-events: none` 是画出来的，不是语义。

## 相关组件

- [Tree](./tree.md)——受支持的、两种语言都发布的树；本组件的迁移目标。
- [JsonTree](./json-tree.md)——把一份 JSON 载荷画成可展开的树。
- [VirtualTree](./virtual-tree.md)——面向大数据集的旧件扁平化树。
- [DragDropTree](./drag-drop-tree.md)——树行的旧件指针重排表面。
