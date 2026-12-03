---
title: VirtualTree 虚拟树
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# VirtualTree 虚拟树

`VirtualTree` 是一个旧件的迁移表面：仅 Rust 的滚动视口，用于一棵很大、且已经全部展开的树。它把整棵 `data` 树扁平化成一个 `(node, depth)` 对组成的列表，按 `rows × item_height` 给一个占位块定尺寸，并且只渲染滚动窗口内的行，外加窗口上下各 `overscan` 行——每一行都钉在 `top: index × item_height` 上，带 `padding-left: depth × 24px`。`packages/vue/src` 里没有类似的东西；最接近的 Vue 列表虚拟化器属于另一个组件家族。

- **它不折叠。** 每个节点永远展开——`flatten` 无条件递归进每个子节点，组件没有打开集合、没有折叠箭头，也没有 `on_toggle`。它是一个开窗设备，不是树控件。
- 需要一棵真正能折叠、能选择、带键盘光标的树，请用 [Tree](./tree.md)；JSON 载荷请用 [JsonTree](./json-tree.md)；需要旧件的逐节点标记，请用 [TreeNode](./tree-node.md)。

## 导入

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` 是一个普通函数，`VirtualTree(VirtualTreeProps { … })`。`VirtualTreeNodeData`（数据类型）**不在** prelude 里——请从 crate 根取。在 `rsx!` 里除 `data` 之外每个 prop 都可以省略：`height` 默认 `"400px"`，`item_height` 默认 `32`，`overscan` 默认 `5`，`on_scroll` 默认 `None`。

## 窗口，以及它怎么移动

`height` 是 CSS 字符串而不是数字：组件把它原样留着给视口用，同时也用 `parse::<f64>()` 解析它来计算能放下多少行（`container_height / item_height`，向上取整）。只有**不带单位**的字符串能解析成功，所以 `"400px"`——也就是默认值——会退回到 `400.0`，而写着 `"60vh"` 或 `"24rem"` 的宿主会静默地得到同样的 400px 窗口高度，一个 `"240px"` 的窗口也仍然以为自己有 400px 高。占位块按扁平化后的行数定尺寸，所以即使 DOM 里只有一个窗口那么多的行，滚动条也反映整棵树。

滚动才是有意思的部分：位置是一个 `use_signal(0.0)`，而写它的 `onscroll` 处理器**只为 `wasm32` 编译**（`#[cfg(target_arch = "wasm32")]`），因为它通过平台辅助函数 `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` 读取滚动偏移。在任何其他目标上，处理器体是空的——信号永远不动，窗口永远不前进，快照永远显示第一个带 `overscan` 填充的窗口。`on_scroll` 携带一个 `f64`，并且只在 wasm 路径上触发。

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

快照是静止的一帧：没有 wasm 滚动事件，窗口就停在偏移 0，可见槽位下面那两行根本不会被构建。

## 行、深度，以及并不匹配的那张样式表

一行是一个 `div`，带着与根**相同**的类名——`hk-virtual-tree`（`VirtualScrollClass::VirtualTree` 令牌）——外加行内的绝对定位和一个装着节点 id 的 `data-key` 属性；它里面的 `span.hk-tree-node-content` 装着标题。因此根与行共用一个类名，只能靠根的行内 `overflow: hidden; height: …` 以及根上缺少 `data-key` 来区分。深度只到达行内的 `padding-left`，所以嵌套只是视觉上的。`disabled` 会加上 `hk-tree-node-disabled`——一个样式表不认识的类名（见下文）——并且**不会**阻止这一行渲染：行上压根没有点击处理器，所以除了那个不起作用的类名，禁用节点与启用节点无从分辨。

在把这东西摆到一棵大树前面之前，值得先知道行的查表方式：对每一个可见行，组件都会在整个扁平化列表里搜索该节点的 id（`position(|(n, _)| n.id == item.id)`）来还原它的下标——每次渲染、每个可见行都是 O(n) 扫描，所以开销随树增长，而这恰恰是这个组件本该避免的。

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

**样式表不匹配（源码缺陷，快照里看得见）：** 这个组件发布的样式表（`styles/components/virtual-scroll.scss`，由 `styles/index.scss` 导入）给 `.hk-virtual-scroll`、`.hk-virtual-scroll-item` 和 `.hk-virtual-scroll-content` 写了样式——那是*另一个*组件用过的名字——而这个组件渲染的是 `hk-virtual-tree` / `hk-virtual-tree-viewport`。样式表里的规则一条也对不上，而根的 `hk-virtual-tree` 类名还落到了每一行上；占位块、绝对定位和所有行几何都只来自行内样式。请把渲染出来的东西当作最终状态的标记，而不是上面那张样式表。

## 调用方应当预先考虑的行为

- **每个节点都可见。** 没有办法过滤、折叠或隐藏某个分支；要显示一棵部分树，请交进一颗剪过枝的 `data`。
- **窗口在数据已知之前就定好了尺寸。** `container_height` 在 memo 之外、由 `height` 一次性算出，所以在运行期改 `height` 不会重新推导可见行数。
- **滚动信号受目标平台限制。** 非 wasm 宿主（包括服务端渲染的文档快照）永远渲染第零个窗口——这就是本页没有交互示例的原因：离开浏览器就没有东西可交互。
- **偏移是按节点算的，不是按窗口算的。** 可见行是按它们在扁平化列表里的绝对下标渲染的，所以这个切片是**所有**行里从滚动偏移附近开始的一个窗口——起始位置上方那 `overscan` 行每次都包含在内，这正是它的用意，但这也意味着比窗口还短的树会完整渲染（本页每个快照都是这样）。
- **没有加载态或空状态。** 空的 `data` 会渲染出外壳和一个高度为零的占位块；样式表里的 `.hk-virtual-scroll-empty` / `-loading` 规则针对的是另一套类名，永远不会出现。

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

**属性** — `VirtualTree`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## 无障碍

- **根不是一个有名字的区域。** 根是一个普通的 `div.hk-virtual-tree`，没有 `role="tree"`、没有 `aria-label`、没有 `aria-multiselectable`；行同样不带 `role="treeitem"`，也不带 `aria-level`。屏幕阅读器拿到的是一串装着文字的 `div`，嵌套只由内边距表达——而且行共用根的类名，所以连宿主侧的选择器也只有在 `data-key` 的帮助下才能把两者分开。
- **视口不是一个它能进入的滚动区域。** 滚动容器是 `div.hk-virtual-tree-viewport`，带 `overflow-y: auto` 而没有 `tabindex`，所以它不是焦点停靠点；键盘用户无法用方向键滚动它，除非浏览器自己决定这么做，而窗口还没渲染的行根本不在无障碍树里——播报出来的内容会随着指针用户滚动而变化。
- **没有一行可聚焦，也没有任何选择或展开状态。** 哪里都没有 `aria-selected`、`aria-expanded` 或 `aria-disabled`，而 `disabled` 是由一个不起作用的类名携带的，所以禁用节点的播报与启用节点一模一样。
- 占位块（`position:absolute; height: rows × item_height; pointer-events: none`）是一个空 `div`；它对读者无害，但它是唯一告诉页面这个列表有多长的元素，而它并没有暴露出来。
- 因为 DOM 里只存在可见窗口，**页内查找与屏幕阅读器的「全部朗读」只能看到列表的一小部分**。要一个可访问的大列表，宿主需要自己的控件（过滤器、分页器），而不是一个纯虚拟化器。

## 相关组件

- [Tree](./tree.md)——受支持的树，带折叠、选择与键盘光标。
- [TreeNode](./tree-node.md)——本组件所扁平化的旧件节点标记。
- [JsonTree](./json-tree.md)——JSON 查看器，有真正的 `role="tree"` 根。
- [DragDropTree](./drag-drop-tree.md)——基于同一套树数据思路的旧件重排表面。
