---
title: JSON 树
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree JSON 树

`HkJsonTree` 是交互式的 **JSON 查看器**：把一段原始 JSON 字符串（`text`）或一个已解析的对象（`value`）交给它，它就会把载荷渲染成一棵可展开的树——每个键一行，值按类型（`null` / `boolean` / `number` / `string`）着色，并在旁边给出类型提示；容器在关闭时被汇总成一行裁切的文本，在打开时收拢成一颗 `{n}` / `Array(n)` 徽标。非容器输入**什么都不渲染**，所以这个组件可以不加防护地喂进任何工具输出。

- 通用的嵌套行视图——任意标签、图标与状态，而不是一份 JSON 载荷——是 [Tree](./tree.md)；两者共享折叠箭头与缩进子项这套语法，其余一无共同之处。
- JSON 树默认**只读**，并且有意*拒绝文本选择*（见「复制、选择与动效」）；载荷改由它的复制入口取出。
- Vue 的 `editable` 模式（菜单驱动的键 / 值编辑）是仅 Vue 的；镜像没有编辑路径——见「镜像没有的东西」。

## 导入

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

Rust 形态是普通函数 `JsonTree(JsonTreeProps { … })`。只有 `JsonTreeProps` 在 prelude 里；`JsonValue` 与 `JsonNode`（以及 `json_*` 解析辅助函数）来自 crate 根。Vue 的 barrel 以**两种拼写**导出这个组件——`HkJsonTree` 以及起别名的 `HJsonTree`——外加 `buildJsonTree` 与 `HJsonNode` 类型；两个名字都能编译。

## 喂给它一份载荷

Vue 先读 `value`，读不到再退回 `text`；`text` 这条路径会跑 `JSON.parse`，并且只保留对象与数组，所以裸标量或语法错误都渲染成空。`maxDepth`（默认 8）限制树**构建**的深度——更深的容器仍然会渲染，只是其下没有子项。

镜像接受 `text`（内部解析，只认容器）或一个预先解析好的 `value`（后者优先），并自己实现了一个 RFC 8259 读取器，因为 crate 不依赖 `serde_json`。这个读取器接受 `JSON.parse` 会拒绝的非严格写法（`1.` 与 `+1`）；对重复的对象键按源码顺序保留，而 `JSON.parse` 保留最后一个值并把类整数键排到最前；在 `1e999` 这类溢出上报错，而 `JSON.parse` 给出 `Infinity`；并把嵌套限制在 128 层。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## 折叠：展开集合，以及镜像的受控孪生体

Vue 用**根节点加上它的直接容器**播种展开集合，并在树重建时重置它（节点 id 是新的）；此后每次折叠都是内部状态，组件对此什么都不发出——它唯一的 emit 是 `update:value`，只有可编辑路径使用。

镜像把这个集合取作 `expanded` prop：`None` 复现 Vue 的初始集合（`json_initial_expanded`），一次切换则通过 `on_toggle` 带着节点 id 上报。id 按递归之后（后序）编号，编号方式与 Vue 完全一致，所以想预先折叠某个特定节点的宿主，必须去走 `JsonNode.children`，而不是猜一个下标。**长字符串**（超过 72 个字符，即 `JSON_STR_PREVIEW_LEN`）在折叠意义上被当作容器：关闭时显示前 72 个字符与一条 `string (n)` 提示，打开时每行显示一行。

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

上面两个快照都是静止的：Rust 形态只画出交给它的折叠状态，不运行任何东西。

## 复制、选择与动效

在 Vue 里按下**叶子**行会复制载荷，在镜像里则以原始 JSON 触发 `on_copy`（wasm 目标上没有剪贴板）。按下**父**行则是切换、永不复制——根节点的按下处理器会跳过任何 `.s-jt-row[data-parent]`。`selectable` 让宿主选择加入行文本选择；没有它时样式表会拒绝选择，这样一次本想切换或复制的点击就不会留下半截被选中的载荷，而在选择加入的树里已经开始的拖选也会被保留，而不是触发它的处理器。

镜像保留了折叠状态却没有动效：静态镜像里的折叠箭头由原生 `open` 属性旋转（Vue 的 div 组由 `data-open` 旋转），**高度折叠是仅 Vue 的**（一段由 JS 测量的过渡；tairitsu 渲染器没有过渡机制），并且 Vue 还会在两种状态下把每个节点都包进 `.s-jt-group`，好让它的折叠过渡有个稳定的家。Vue 的折叠也尊重减少动效与全局动画开关，做法是直接跳变而不做动画。原生 `<details>` 折叠只切换折叠箭头与子节点的显隐：summary 上的徽标或截断预览保持初始渲染时的内容（镜像没有代码去重写它）。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## 镜像没有的东西

- **没有 `editable`。** Vue 的菜单驱动编辑（API 表里的 `Editable`）会为每一行打开一个上下文菜单，把它翻成内联编辑器，并通过 `update:value` 交回每一次提交。镜像既没有这个 prop，也没有 `update:value` 这个 emit：它唯一的对外信号是 `on_toggle` 与 `on_copy`。
- **没有过渡。** Rust 一侧没有任何东西随时间折叠；渲染的就是最终状态。
- **`value` 的复制载荷不同。** Vue 用两空格缩进把 `value` 字符串化（`JSON.stringify(value, null, 2)`）；镜像用 `json_serialize` **紧凑地**序列化它。
- **渲染宿主不同。** 根保留了旧的 `s-tool-json-tree` 类，因为宿主以它为选择器，并且它被限制在 320px 的最大高度、带自己的覆盖层滚动条；镜像编译同一份样式表，所以高度上限与滚动条一致。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:value` | — |

### Rust

**属性** — `JsonTree`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 根是 `role="tree"`，并从 `ariaLabel` / `aria_label` 取得 `aria-label`——两种形态下空字符串都写不出属性，所以一页上有多于一棵树时，务必给树命名。
- **行不声明树项角色。** 可折叠组与长字符串组的行是 `summary.s-jt-row`（叶子行仍是 `div.s-jt-row`），依然没有 `role="treeitem"` 与 `aria-level`，所以被播报的结构仍是「一棵装着纯文本的树」；屏幕阅读器拿到键 / 值文本，而位置与折叠状态由组承载。打开状态落在语义上：`details` 的 `open` 属性与旋转的折叠箭头；Vue 形态用 `data-open` 标记打开的组。原生折叠不会重写 summary 文案——显示的徽标或截断预览是渲染时的状态。
- **可折叠组原生支持键盘。** 容器与长字符串组是 `summary.s-jt-row`，浏览器原生支持 Tab 聚焦与 Enter/Space 折叠展开；叶子行的复制仍是纯指针操作，树本身也没有 `tabindex` 与漫游光标，逐行游标访问的宿主要用自己的控件驱动 `expanded`。
- 复制入口是按下叶子行，没有按钮、没有标签、也没有播报——屏幕阅读器用户到不了它。如果复制确实重要，请在树旁边放一个真正的按钮并调用同一条代码路径（镜像里的 `on_copy` 就是为此留的接缝）。
- 长字符串与容器是**有意裁切的**（`.s-jt-clamp` / `.s-jt-preview`）：折叠时的文本并不是完整值，所以永远不要把看得见的内容当作载荷。
- 选择默认被拒绝，这也就等于从想复制片段的读者手里拿走了这个值；`selectable` 是有意的选择加入，并且不改变辅助技术播报的任何内容。
- 颜色是值类型的唯一信号（`.s-jv-null` / `bool` / `num` / `str`），所以类型也以纯文本写在值旁边（`s-jt-type`），这才是在没有样式表时仍然存活的那部分。

## 相关组件

- [Tree](./tree.md)——带标签、图标与状态的通用嵌套行视图。
- [TreeNode](./tree-node.md)——旧版节点，在两半上镜像（`HkTreeNode` / `TreeNode`）：单独一片叶子，带它自己的箭头 / 内容 / 标签标记。
- `HkToolBlock`——聊天里的工具输出面板，它的 JSON 结果就用这个查看器。
- [Collapse](./collapse.md)——旧件的动画折叠，宿主想要一个 Rust JSON 树没有的高度过渡时用它。
