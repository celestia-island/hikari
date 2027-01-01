---
title: 树形
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree 树形

`HkTree` 是本库的嵌套行视图：你交给它一个节点数组（`{ id, label, children }` 外加四个绘制字段），它为每个可见节点渲染一个 `div.hk-tree-row`，并且只递归展开处于打开状态的节点。每一行由一个折叠箭头开关、一个可选的引导图标和一个标签构成——或者，在给出 `tag` / `tagLabel` 时，在那个标签旁边、或代替标签，放一颗带色调的芯片。**同一份样式表**在两侧发布（`HkTree.scss` 被 vendored 进 Rust crate 并有漂移守卫），所以两种形态绘制得一模一样。

- 内容是 **JSON** 的节点——带类型提示、点击即复制地展示一个对象或数组——是 [JsonTree](./json-tree.md)；本页是通用的行树。
- 旧件的树形表面（[TreeNode](./tree-node.md)、[VirtualTree](./virtual-tree.md)、[DragDropTree](./drag-drop-tree.md)）是各有自己数据类型的独立组件，如今每一种都以旧件对齐的镜子形态在**两半**出货（`HkTreeNode` / `TreeNode`、`HkVirtualTree` / `VirtualTree`、`HkDragDropTree` / `DragDropTree`）——存在的意义是让 Rust 页面与 Vue 页面画出同样的行，而不是新表面的首选。
- 行语法与 [NavItem](./nav-item.md) 给侧栏链接用的那套相同——折叠格、由 `data-size` 阶梯决定尺寸的图标格（14/16/18px）、省略号的标签——只是导航行去导航，树行去打开。

## 导入

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

Rust 形态是普通函数 `Tree(TreeProps { … })`，而且它是**受控**组件：Vue 把它的展开集合保存在本地 `ref<Set>` 里，镜像把它取作 `expanded_keys` prop，并通过 `on_toggle` 上报每一次转变。`TreeItem`（行数据）与 `tree_*` 辅助函数只由 crate 根导出——它们**不在** prelude 里，所以上面那个导入块是必要的一步。在 `rsx!` 里每个 prop 都可以省略，包括 `nodes`；空树只渲染根，别的什么都不画。

## 展开与折叠

在 Vue 里展开集合是私有的：`expanded` 是 setup 时创建的 `ref<Set<string>>`，按下折叠箭头会翻转它，并以节点载荷发出 `toggle`，除 `defaultExpandAll` 之外没有任何 prop 能读取或注入它——而 `defaultExpandAll` 只播种**每一个父节点**一次：这段遍历在挂载时跑一遍，此后每当 `nodes` 变化再跑一遍，但 `ensureExpanded` 一旦发现集合非空就立刻退出（`if (expanded.value.size > 0) return;`）。手工把一切折叠起来之后，下一次 `nodes` 更新会把整棵树重新展开；而就地改动那个数组时，`watch` 根本不会触发。

镜像也无法保住这份集合（`use_signal` 每次渲染都会分配一个新信号），所以状态是 `expanded_keys`，`on_toggle` 把被按下那一行的 **id** 交给你。折叠本身是**原生**的（W289）：可展开节点渲染为 `<details class="hk-tree-node" [open]>`，整行落在 `<summary class="hk-tree-row">` 上，子节点在 `div.hk-tree-children` 里，所以静态 `render_to_html()` 内嵌——文档页也在内——无需运行时即可折叠，含键盘。`summary` 自带的 `onclick` 与原生折叠并存、从不阻止它：运行时宿主仍收到该行的 `on_select` + `on_active_change`，并且在 `expand_on_click` 下收到折叠（或惰性 `on_load`）请求，然后重渲染它的受控帧；静态内嵌丢掉处理器、让浏览器去折。与 Vue 逐状态树的一个有意 DOM 差异：关闭节点的子节点**始终在 DOM 里**（关闭的 `<details>` 原生隐藏它们）——这正是静态页面可折叠的前提。Vue 的 `defaultExpandAll` 没有对应的 prop——受控组件无法给自己播种——所以先调用一次 `tree_expandable_keys(&nodes)`，把结果作为 `expanded_keys` 传进去；它与 Vue 跑的是同一次文档顺序遍历，并且会包含一个还没有加载任何内容的惰性父节点。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

上面的快照是静止的一帧：Rust 形态只画出交给它的展开状态，不运行任何*处理器*。因为折叠是原生 `<details>`，在浏览器里按下容器的 summary 确实会打开它；两种状态仍作为两帧展示，好让静态读者都看到。

## 点击行为与选择

按下一行会以节点载荷发出 `select`；开启 `expandOnClick` 时它**还会**切换一个父节点，所以同一次按下既选择又展开。折叠箭头的按下是独立的，并且阻止冒泡（行的处理器永远看不到它），所以按折叠箭头只切换、不选择。

镜像保留这两个名字，但把载荷换成行的 **id**（`on_select` / `on_toggle`，都是 `EventHandler<String>`），并新增了 Vue 没有的选择状态：Vue 只发出事件，什么都不画，也不保存集合。`selected_keys` 是受控 prop，被选中的行上报 `data-selected` 与 `aria-selected="true"`，父节点则通过 `tree_selection_state` 把它的子树汇总到 `data-selection="all|partial"` 上。两个标记对绘制都是惰性的——标准样式表里没有选中行规则，也没有复选框规则——所以行上没有复选框标记；要画这个状态，请取子类自己上色。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## 状态、芯片与尺寸

`status` 是一个自由形式的绘制令牌，以 `data-status` 落到行上；样式表认识其中六个——`completed`（变暗、标签加删除线）、`failed`（危险色文字）、`in_progress` / `running`（中等字重）、`warning`（警告色文字）与 `muted`（变暗）——其他任何字符串都是惰性的。`tag` 把标签本身变成芯片，`tagLabel` 保留纯标签并在前面加一颗芯片；两者都设置时 `tagLabel` 胜出。`size` 是 `xs` / `sm` / `md`，两侧都默认 **`sm`**（行高 22 / 28 / 34px，标签 0.75 / 0.75 / 0.875rem）。

在 Rust 一侧，不同的是类型而不是行为：`icon` 是有类型的 `MdiIcon`，以 Vue 的 `size: 13` 绘制，而不是组件；`TreeItem` 的子节点是 `Vec<TreeItem>`，而不是可选数组；旧件的 `TreeNodeData::disabled` 字段已经消失——Vue 用 `status` 表达「未激活」，而样式表确实会把这个状态画出来。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## 交互：折叠箭头，以及镜像新增的光标

Vue 完全没有键盘支持：树根不接收焦点，行是普通的 `div`，打开一个节点的唯一方式是它的折叠箭头。镜像在可聚焦的根上加了标准的树光标（`role="tree"`、`tabindex="0"`、指向带宿主前缀的行 id 的 `aria-activedescendant`）：ArrowDown / ArrowUp 在扁平列表里行走且不循环，ArrowRight 打开一个已关闭的父节点、否则进入一个已打开的父节点，ArrowLeft 关闭一个已打开的父节点、否则退到它上面，Home / End 跳到两端，Enter 或空格选择。这个判定住在 `tree_keydown_action` 里，并通过 `on_active_change` 上报；同一页有多棵树时，`id_prefix` 让行 id 保持唯一。

点击一行也会上报活动行，所以光标跟随指针，宿主不必分别接这两条线。Rust 形态里这两条上报（`on_select`，再 `on_active_change`）对容器行挂在 summary 的 `onclick` 上、对叶子行挂在行 `div` 的 `onclick` 上；在 `expand_on_click` 下，容器点击还会请求折叠（`on_toggle`），或对尚未加载任何内容的父节点请求惰性加载（`on_load`）。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

Rust 形态只是声明式的——快照不运行任何处理器——所以同样的状态靠传入宿主本会保存的那些 prop 到达。原生 `<details>` 折叠是静态快照在浏览器里*确实*会回应的唯一交互；其余一切（选中、激活、受控折叠）都需要运行时宿主。

## 惰性加载与可见列表

惰性加载是镜像的扩展：Vue 总是收到整棵树。用 `.expandable()` 构建的节点被声明为一个还没加载任何内容的父节点，渲染出父节点的折叠箭头，并且在 `lazy` 开启时对它的一次**展开请求**会发出一次 `on_load`——这是唯一的取数触发器。`loading_keys` 把正在取数的行标为 `data-loading`，这对绘制是惰性的（样式表里没有加载指示器）。组件内部不分配、也不记住任何东西：宿主填好 `children` 并丢掉那个键。`tree_ancestor_path` 给出一个节点的祖先，宿主据此可以打开通往它的整条链；`tree_subtree_keys` 给出一个节点的整棵子树，也就是选择汇总所消费的东西。

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**属性** — `Tree`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## 无障碍

- 根是 `role="tree"`，带 `tabindex="0"`，而且没有自己的可访问名——没有 `aria-label` prop，所以这棵树会被播报为一棵无名树。请用周围的标题为它命名，或把标签放进宿主自己标记里位于它上方的元素。
- 每一行是 `role="treeitem"`，带 `aria-level`。已打开节点的子项住在一个 `div.hk-tree-children` 里，并且**包进了 `role="group"`**（ARIA 树形结构 `treeitem > group > treeitem`），所以辅助技术既能拿到层级数字，也能拿到一个声明的分组边界；引导线是装饰性 CSS。
- 折叠箭头的 `span` 在两种形态下都没有 `aria-expanded`，也没有标签：打开状态是 `data-open` 属性和一个旋转的字形，纯属视觉。**Rust 里容器行是原生 `<summary aria-expanded>`**：可聚焦、可用 Enter / Space 折叠、从 `<details>` 元素自身的语义播报（静态内嵌在用户折叠时不会重新同步 `aria-expanded` 属性——原生 disclosure 的播报才是权威的），此外还有树光标（ArrowRight / ArrowLeft）。Vue 里行是普通 `div`、完全没有键盘路径——Rust 镜像在这一点上领先于 Vue 半边。
- 在 Vue 里树中没有任何东西可聚焦——根不占 Tab 停靠点，行也不是控件——所以 Vue 的树只能指针操作。镜像的可聚焦根、`aria-activedescendant` 与光标才是可访问路径，而 `aria-selected` / `data-selected` 是唯一被播报的选择事实。
- 图标格是一个没有标签的装饰字形，带状态的行也只以它的标签文字被播报：`completed` / `failed` / `muted` 永远不会变成词，所以需要把状态读出来的宿主，必须把它放进标签或一个相邻文本里。

## 相关组件

- [JsonTree](./json-tree.md)——同一套行语法用在 JSON 载荷上：容器、类型提示与点击复制。
- [NavItem](./nav-item.md)——侧栏那一行，用链接与手风琴分支代替树的语义。
- [TreeNode](./tree-node.md)——旧版节点，带它自己的箭头 / 内容 / 标签部件，在两半上镜像（`HkTreeNode` / `TreeNode`）。
- [DragDropTree](./drag-drop-tree.md)——旧版重排表面，在两半上镜像（`HkDragDropTree` / `DragDropTree`），用于行既要能打开也要能移动的场合。
