---
title: 虚拟树
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree`（Vue）与 `VirtualTree`（Rust）是同一个旧件开窗设备立在 crate 边界两侧的两个半边：一个用于很大、已经全部展开的树的滚动视口。两半都把整棵 `data` 树扁平化成一个 `(node, depth)` 对组成的列表，按 `rows × item_height` 给一个占位块定尺寸，并且只渲染滚动窗口内的行，外加窗口上下各 `overscan` 行——每一行都钉在 `top: index × item_height` 上，带 `padding-left: depth × 24px`。prop 表面是同样的六个字段（`data`、`height`、`itemHeight` / `item_height`、`overscan`、`class`，以及滚动上报：Vue 的 `onScroll` prop 对着 Rust 的 `on_scroll`）。它是一面旧件对齐的镜子：存在是为了让 Rust 页面与 Vue 页面能画出同一个窗口，而不是为了让新表面选它。

- **它不折叠。** 每个节点永远展开——扁平化的遍历无条件递归进每个子节点，组件没有打开集合、没有折叠箭头，也没有开关。它是一个开窗设备，不是树控件。
- 需要一棵真正能折叠、能选择、带键盘光标的树，请用 [Tree](./tree.md)；JSON 载荷请用 [JsonTree](./json-tree.md)；需要旧件的逐节点标记，请用 [TreeNode](./tree-node.md)。

## 导入

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

Rust 形态是一个普通函数，`VirtualTree(VirtualTreeProps { … })`。`VirtualTreeNodeData`（数据类型）**不在** prelude 里——请从 crate 根取。在 `rsx!` 里除 `data` 之外每个 prop 都可以省略：`height` 默认 `"400px"`，`item_height` 默认 `32`，`overscan` 默认 `5`，`on_scroll` 默认 `None`。Vue 形态以 Vue 的拼法接收同样的字段，并且要求 `data`。

## 窗口，以及它怎么移动

`height` 是 CSS 字符串而不是数字：两半都把它原样留给视口的行内样式，同时也解析它来计算能放下多少行（`container_height / item_height`，向上取整）。解析用的是 Rust 形态的 `height.parse::<f64>().unwrap_or(400.0)`，Vue 半镜像了**完整的 `f64` 语法**：**不带单位**的十进制（可带指数）能解析成功，`inf` / `infinity` / `nan`（大小写不敏感、可带正负号）也能——`"NaN"` 解析成 NaN，`"inf"` 解析成 ±Infinity；其余一切——默认的 `"400px"`、所有带单位的（`"60vh"`、`"24rem"`）和空字符串——解析失败，退回到 `400.0`。之后的计算镜像 Rust 的 `as usize` 饱和转换：NaN/±Inf 算出的行数会饱和——`"NaN"` 的高度只剩 `overscan` 垫行可见，`"inf"` 的高度把窗口扩到整棵树。Vue 半执行同一套语法与同一套饱和，所以就算是这些奇异值，两个窗口也一模一样地移动。占位块按扁平化后的行数定尺寸，所以即使 DOM 里只有一个窗口那么多的行，滚动条也反映整棵树。

滚动是两半靠不同布线得到同一个数的地方：位置是一个信号/ref，写它的处理器是视口的滚动事件。Rust 的处理器**只为 `wasm32` 编译**（它通过平台辅助函数 `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` 读取偏移），所以在任何其他目标上它的窗口永远不前进；Vue 这一半绑定原生 `scroll` 事件并直接读 `scrollTop`，所以同一个回调（`onScroll` / `on_scroll`，携带偏移）在任何浏览器里都能工作，而在服务器上只是从不触发。两个窗口算术是同样的三行：`start = floor(scrollTop / item_height)`、可见行数 `ceil(window / item_height)`，以及两端各补上的 `overscan` 行。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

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

快照是静止的一帧：没有滚动，窗口就停在偏移 0，可见槽位下面的行根本不会被构建。

## 行、深度，以及终于对上的那张样式表

一行是一个 `div`，带着与根**相同**的类名——`hk-virtual-tree`——外加行内的绝对定位和一个装着节点 id 的 `data-key` 属性；它里面的 `span.hk-tree-node-content` 装着标题。因此根与行共用一个类名，只能靠根的行内 `overflow: hidden; height: …` 以及根上缺少 `data-key` 来区分。深度只到达行内的 `padding-left`，所以嵌套只是视觉上的。`disabled` 会加上 `hk-tree-node-disabled`，并且**不会**阻止这一行渲染：行上压根没有点击处理器，所以除了着色，禁用节点与启用节点无从分辨。

在把这东西摆到一棵大树前面之前，值得先知道行的查表方式：对每一个可见行，组件都会在整个扁平化列表里搜索该节点的 id 来还原它的下标——每次渲染、每个可见行都是 O(n) 扫描，所以开销随树增长，而这恰恰是这个组件本该避免的。重复的 id 在两半里都会塌到第一次出现的位置上。

**样式表的历史：** crate 自带的样式表（`styles/components/virtual-scroll.scss`）给这个组件从不发出的 `hk-virtual-scroll-*` 名字写样式——这个不匹配让 Rust 的行一直没被绘制。那份旧样式表已随镜像波退役，Rust 这一半现在直接从注册表编译 vendored 镜像样式表（`vue-mirror/components/HkVirtualTree.scss`）：匹配运行期标记的那份样式表是这个家族唯一的绘制来源，两半都从它渲染。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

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

## 调用方应当预先考虑的行为

- **每个节点都可见。** 没有办法过滤、折叠或隐藏某个分支；要显示一棵部分树，请交进一颗剪过枝的 `data`。
- **窗口在数据已知之前就定好了尺寸——高度一变两半就分道。** Rust 半把 `container_height` 一次钉死（memo 不再读 `height`），运行期改 `height` 不会重新推导可见行数；Vue 半对 `height` 反应式地重新解析（`computed`），同样的改动会移动它的窗口。
- **滚动上报有环境的门禁。** Rust 这一半只在 wasm 下上报；Vue 这一半在每一次真实滚动事件上都上报。静态快照在两半里都渲染第零个窗口——这就是本页没有交互示例的原因。
- **偏移是按节点算的，不是按窗口算的。** 可见行是按它们在扁平化列表里的绝对下标渲染的，所以这个切片是**所有**行里从滚动偏移附近开始的一个窗口——起始位置上方那 `overscan` 行每次都包含在内，而比窗口还短的树会完整渲染。
- **没有加载态或空状态。** 空的 `data` 在两半里都渲染出外壳和一个高度为零的占位块。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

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

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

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

- **根不是一个有名字的区域。** 根是一个普通的 `div.hk-virtual-tree`，没有 `role="tree"`、没有 `aria-label`；行同样不带 `role="treeitem"`，也不带 `aria-level`。屏幕阅读器拿到的是一串装着文字的 `div`，嵌套只由内边距表达——而且行共用根的类名，所以连宿主侧的选择器也只有靠 `data-key` 才能把两者分开。
- **视口不是一个键盘用户能进入的滚动区域。** 滚动容器是 `div.hk-virtual-tree-viewport`，带 `overflow-y: auto` 而没有 `tabindex`，所以它不是焦点停靠点；窗口还没渲染的行根本不在无障碍树里——播报出来的内容会随着指针用户滚动而变化。
- **没有一行可聚焦，也没有任何选择或展开状态。** 哪里都没有 `aria-selected`、`aria-expanded` 或 `aria-disabled`，而 `disabled` 是由一个不起作用的类名携带的，所以禁用节点的播报与启用节点一模一样。
- 占位块（`position:absolute; height: rows × item_height; pointer-events: none`）是一个空 `div`；它对读者无害，但它是唯一告诉页面这个列表有多长的元素，而它并没有暴露出来。
- 因为 DOM 里只存在可见窗口，**页内查找与屏幕阅读器的「全部朗读」只能看到列表的一小部分**。要一个可访问的大列表，宿主需要自己的控件（过滤器、分页器），而不是一个纯虚拟化器。

## 相关组件

- [Tree](./tree.md)——受支持的树，带折叠、选择与键盘光标。
- [TreeNode](./tree-node.md)——本组件所扁平化的旧件节点标记。
- [JsonTree](./json-tree.md)——JSON 查看器，有真正的 `role="tree"` 根。
- [DragDropTree](./drag-drop-tree.md)——基于同一套树数据思路的旧件重排表面。
