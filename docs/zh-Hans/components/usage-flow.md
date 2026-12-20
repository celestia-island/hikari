---
title: 用量分布
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow 用量分布

`HkUsageFlow` 是一张三级桑基图——调用方 → 上游 → 模型——画在一个用量窗口之上，并在它下面配一张列出每个已登记模型的图例表。它回答的是「流量去了哪里」：哪个密钥把哪个后端打进了哪个模型，以及哪些模型登记了却闲着。这个组件**刻意是「笨」的**：行由宿主聚合，量纲（token、请求数、费用）由宿主选定，区域设置字符串也由宿主提供；这个组件只负责把定下来的数字摆出来。

- 在必须同时展示三个已知维度上分布的后台或控制台表面用它。这套布局与量纲无关——同样的行在任何数量级下都渲染得出来。
- 缎带填的是**目标**节点的颜色，所以一条流向总是读作「流进那根条」。
- 两级拆分是 [DonutChart](./donut-chart.md) 加一张图例；随时间的取值是 [TrendChart](./trend-chart.md)。这第三个维度归本组件管。

## 导入

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` 在本版本里**没有 Rust 对应物**：crate 不带 `UsageFlow`，所以 Rust 页面要么把数字渲染成一张表，要么承载 Vue 岛。下面全部是 Vue 侧契约，三节示例都是 TSX 围栏，原因也在这里。

## 行、名册与布局框架

`rows` 里每个不同的 `{ source, middle, target }` 三元组占一项，量纲放在 `value`。组件不做聚合：同一个三元组交来两次，两行都会画。取值不是正数的行不贡献任何东西，而一组**没有**正数行的数据会渲染空面孔，而不是一根柱子都没有的坐标轴。

`models` 是*完整的*已登记名册。名册顺序决定每个模型的颜色槽位，所以没有流量的模型保住它的色块，并以一条灰化的 `--idle` 图例行出现，而不是消失。有流量、却没有名册条目的模型追加在名册之后——图表画的是发生了什么，图例列的是存在什么。

`width` / `height` 是 SVG 的 `viewBox`，单位是布局单元而不是 CSS 像素：图表以 `preserveAspectRatio="xMidYMid meet"` 缩放到容器，标签文字也按同一套单元定尺寸，所以宿主应当选一个贴合自己栏宽的宽度，而不是去追断点。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

条内标签在条太短、装不下可读文字时会被丢掉（`labelVisible`），所以那些字符串绝不会在密集的尾部互相叠起来；`data-hint` 载荷与图例行仍然点明那个节点。

## 折叠长尾

`maxNodes` 限制每一列节点的数量，并把尾部折进一个由 `othersLabel` 命名的桶——请传本地化字符串（"Others"、"其他"）。上限至少夹到 `2`，并且夹到框内真正能叠下的数量，所以宿主没法要求一个放不下的布局。这个桶保持普通节点的形状，所以它像任何其他节点一样有悬停提示、也进图例。

`labelMaxChars` 是节点标签的截断预算，以字符为单位，CJK 按两个计——一个混写文字的密钥 id 不会拿到拉丁字母的两倍空间。悬停时仍然通过 `data-hint` 给出完整字符串。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

在 `maxNodes={2}` 下，上游列保住它最大的两根条并把 `edge-apac` 折进 "Others"；模型列同样处理，而图例仍然列出全部四个已登记模型，以及每个模型实际承载的流量。

## 数字、颜色与空面孔

`formatValue` 格式化图例里的每个数字与每条提示；省略它就用运行时区域设置的 `toLocaleString()`，这正是钉住某个区域设置的宿主需要自备格式化函数的原因。图例的百分比列由 `formatFlowPercent` 作用于**未取整**的份额得出，所以各行可以重新加总而不产生漂移。

`colors` 覆盖内建的语义阶梯（主题 token 表达式）。图例色块、条填充与缎带填充都读同一个解析出来的颜色，所以覆盖一次就够。`showLegend={false}` 去掉这张表，但保留图表自身的可访问名——那时它会回落到图例自己的份额摘要字符串。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

交给它 `rows={[]}`，组件就切换到 `hk-usage-flow--empty`：一行 `emptyText`，如果当初提供了名册，还会附上名册表，这样「所有已登记模型」仍然答得出来。那个分支把每一行都读作 `0%` 与 `--idle`，这是诚实的状态，而不是错误。 空态按图表的宽高比预留占位（即图表在容器宽度下会占据的面积），名册图例在其下方按需换行。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## 无障碍

- 有数据时，这张饼式的 `<svg>` 是 `role="img"` 并持有可访问名：给了 `ariaLabel` 就用它，否则用由图例拼出的份额摘要（"sonnet 71%, embed 0%"）。每根条的 `aria-label` 是刻意不带的——`img` 角色下的子树是呈现性的，它们只会成为死标记。
- 图表下面的图例表是真实文本（`ul` / `li` 行，各含标签、数值与百分比），而且**就是**那份可访问的拆分。除非宿主在别处渲染了同样的数字，请保持 `showLegend` 开启。
- 空面孔下根是 `role="group"`，带 `ariaLabel`（或者干脯没有名字），`emptyText` 在它里面；图例行仍然把每个模型列在 `0`。
- 悬停提示走 `data-hint`，这是本家族的约定——没有原生 `title` 气泡，也没有图表库，所以什么都不会自己弹出，也不会有什么困住焦点。
- 没有东西可聚焦：既没有条、也没有图例行取得焦点，所以键盘用户读到的是表，而不是图。

## 相关组件

- [DonutChart](./donut-chart.md)——两级份额拆分，用于第三个维度会让图表超出页面可读范围的时候。
