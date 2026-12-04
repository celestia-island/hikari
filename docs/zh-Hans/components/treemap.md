---
title: Treemap 矩形树图
icon: layout-dashboard
component:
  layer: layer3
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap 矩形树图

`HkTreemap` 是本家族原生的平方化矩形树图：格子由 DOM 绘制，没有图表库，没有 `<svg>`。格子按 squarify 算法（Bruls / Huizing / van Wijk）布局，好让一个构图读起来就是面积——最大的叶子是最大的方块，而每个方块在空间允许的范围内携带它的标签与份额。

读法是逐级而下的，不是一刀切：高的格子显示标签、数值与份额；矮一些的只显示标签；小到放不下文字的格子保持为一块无声的色块，它的提示条携带完整描述。那句视觉隐藏的摘要与悬停提示，无论屏上装得下多少，总是描述每一个叶子。

- **可交互**的那个版本——点一个分组钻进去、平移缩放、面包屑——是 [TreemapStage](./treemap-stage.md)。本页是静态图表；那一页是你去操作的表面。
- 属于比例而非层级的构图是 `DonutChart` 或 `BarChart`；矩形树图把面积责任压在一棵树上。
- Rust 形态 `Treemap` 与 `TreemapStage` 共享布局核心——字面上就是 `data::treemap` 里同一批纯函数——并在三处成文的地方与 Vue 不同（测量、提示条、格式化器）。

## 导入

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` 是这个模块在 barrel 的默认导出（`HkTreemap`，别名为 `HTreemap`），它还导出了宿主需要的两个类型：`HkTreemapNode` 与 `HkTreemapValueFormatter`。`Treemap` 是 crate 根上的普通函数 `Treemap(TreemapProps { … })`，而 `TreemapNode` 是 crate 根名字、**不在** prelude 里（`TreemapProps` 在）。

## 节点模型

一个节点是 `{ id, label, value, color?, children?, labelItalic? }`。**`children` 列表非空**的节点是一个分组：它自己的 `value` 从不可信，而是从后代推导出来，所以传 `0`、让布局去把叶子加起来。没有子节点的节点是叶子，它的 `value` 就是它的面积。

`color` 是一个可选的不透明 sRGB 颜色——`#rgb`、`#rrggbb`、`#rrggbbaa`、`rgb()` / `rgba()` 或 `hsl()` / `hsla()`。格子是 DOM 绘制的，所以渲染时任何 CSS 颜色在技术上都能用，但标签的对比墨色与图例仍然需要一个可解析的具体值，所以无法解析或带透明度的颜色回落到继承来的调色板颜色。Rust 一侧的解析器是严格的（像 `"10x"` 这样带尾随垃圾的字符串解析不了、会回落，而在那里 JavaScript 的 `parseFloat` 会把它截断）。

`labelItalic` 标记一个明确**未知**或未归属的桶——它以斜体渲染标签，好让这个方块读起来不像一个普通类别——并且会被后代继承。

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

上面 `api` 分组**刻意**声明 `value: 0`：它真正的权重（64）来自它的两个孩子，而图例仍然印出 `api 64 (64%)`，因为布局推导了总量。两张卡片按构造都是 480px 宽——Vue 卡片传 `height={240}` 并让图表自己测量宽度，Rust 卡片被明确告知 `width: 480.0`，这就是下面说的测量差异。

## 布局、图例与阶梯

图表在一个坐标空间里画一个扁平的格子列表：一个分组贡献一块颜色**底板**（分组的填充，`aria-hidden`）、一条**头部色带**（上限 22px，携带分组标签以及它的数值/份额），然后是它的子节点，子节点按绘制顺序浮在底板之上。深度顺序就是绘制顺序，所以嵌套格子不需要任何 z-index 记账。

`showLegend`（默认 `true`）在图表上方画一条分类图例条：每个**可见叶子**一项，带色块、标签、数值与百分比。`emptyText`（默认 "No data"）是空状态。`valueFormatter` 是一个 `(value: number) => string`；没有它时默认是 `String(value)`——镜像把它写成 `Option<Callback<f64, String>>`，而 `None` 恰好就是同一个默认。

阶梯是对每个格子按它被画出来的宽高、对照固定的地板值算出来的（标签至少 24px 宽，数值与份额要 56×40）。所以更大的盒子暴露更多，而元数据行总是读作 `value · percent`。

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

斜体桶正是这一对的意义：`unattributed` 在格子里与图例里都用 `hk-treemap__label--unknown` 渲染，所以一个明确「我们不知道这是谁」的桶，绝不会读成一个名叫 "unattributed" 的普通类别。格式化器是两边在代码上分道扬镳的地方：Vue 里是函数 prop，Rust 里是 `Callback<f64, String>`——同样的输出，不同的管道。

## 测量、提示条与数字文本

比较两种形态时有三处差异要紧，而且三处都是结构性的、不是外观性的。

- **Rust 里没有测量 API。** Vue 测量图表元素（`ResizeObserver` → `clientWidth` / `clientHeight`）并往测出来的盒子里布局，所以图表是响应式的、填满父级。镜像没有这种 API：它把画布盒子当作 `width` / `height` prop 收（各自默认 320），并把 `height` 写到 `.hk-treemap__body` 上。宿主必须传它实际渲染的宽度，否则格子会被布进错误的矩形。
- **Rust 里没有逐格提示条。** Vue 把每个格子包进 `HkTooltip`，它的外壳*就是*那个绝对定位的格子框，所以悬停一个盒子会显示一段浮动描述。镜像的 `Tooltip` 没有 `style` prop，外壳是 `position:relative`，所以它当不了那个框；镜像改为把同样的提示文字放进每个格子原生的 `title`。信息一样，呈现是平台的。
- **`summary_id` 变成一个宿主问题。** Vue 用 `useId()` 分配那句视觉隐藏摘要段落的 id，每个实例唯一、且 SSR 安全。镜像默认用字面量 `hk-treemap-summary`，所以除非宿主传不同的 `summary_id` 值，**同一页上两张矩形树图共用一个 id**——而重复的 id 意味着两张图表的 `aria-describedby` 都指向第一段。请给每张图各传一个。

数字文本在边角处也有差异：`toFixed(1)` 逢半远离零，Rust 的 `{:.1}` 逢半取偶，`1e21` 印法也不同。对图表通常携带的普通取值两者一致；恰好落在中点的百分比可能不一致。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**Props** — `Treemap`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## 无障碍

- 图表区域是一个 `role="img"`，由 `ariaLabel` 命名（默认 "Treemap"），并且在有数据时 `aria-describedby` 那段隐藏摘要段落。因此屏幕阅读器用户拿到的是图表的名字，以及每一个可见叶子的完整文本描述——`api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)`——而不必去走几十个没有标签的盒子。
- 每个被画出来的格子也带自己的 `role="img"` 与 `aria-label`（`label: value · percent`），外加一个对应的 `title`。因为父区域已经是一张带描述的图，这些嵌套名字对屏幕阅读器大多是冗余的，对指针悬停则有用；它们无害，但不是承重的。
- 分组的颜色底板是 `aria-hidden="true"`——它是子节点背后的填充，不是内容。
- `labelItalic` 标记**仅是视觉的**：标记与可访问名里都没有「unknown」字样。如果这个区分要紧，请把它写进标签文字（像上面示例那样写 "unattributed"）。
- 可见图例是一张普通的 `<ul>`，`<li>` 项以标签为文本；它可读，它的色块是 `aria-hidden`。它重复了摘要的信息，所以屏幕阅读器会把同样的数字遇到两遍——接受它，或者在摘要就是你唯一想要的描述时设 `showLegend={false}`。
- 颜色是宿主的输入，墨色从每块实心底板自身的亮度（WCAG 对比）推导，白色与家族近黑色都达不到 AA 时回落到纯黑。**半透明**颜色不被测量——它回落到主题的文字 token——所以低透明度的填充仍然可能产出低对比的标签；请传不透明颜色。
- 静态图表里没有东西可聚焦：没有格子是按钮，Tab 顺序里不增加停靠点，也没有键盘路径到达某个格子的提示条。[TreemapStage](./treemap-stage.md) 存在的理由就在这里——它的格子是真正的按钮。

## 相关组件

- [TreemapStage](./treemap-stage.md)——可交互的兄弟：同样的布局核心，加上钻取、平移缩放与可用键盘激活的格子。
