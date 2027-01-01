---
title: 向量场
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` 把一个真实的嵌入向量画成可比较的图景：每个维度变成球体或立方体里的一个点，再以固定的正交视图把这套形状投影到 canvas 2D 画布上。

正数、负数和零值使用各自的主题色，而点的大小与不透明度按 `|value| / max|value|` 分成八档，因此 768、1024、3072 维的行一眼就能看出区别。

- 图下的说明文字由 `model` 属性与维度数拼成（`"DeepSeek Embedding · 768 维"`），让原始向量与模型标签各归其位。
- 给定维度数与 `shape` 后布局是确定的：没有随机数，也不编造数值，所以同一个向量每次绘出同一张场。
- `null` 与 `[]` 显示空态（本地化的「未嵌入」文案与虚线轮廓），`NaN` 或无穷项会被跳过且不计入统计。

## 导入

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

该组件只有 Vue 实现（没有 Rust 对应物），同一个包入口还导出纯函数 `vectorFieldStats`、`vectorFieldPoints`、`vectorFieldFrame` 以及别名 `HVectorField`。

## 字段如何绘制

球体把 `n` 维中的第 `i` 维放在球形 Fibonacci 格点（Vogel 1979 的黄金角螺旋，Roberts 2018 再访）上，立方体把它放在基数为 2、3、5 的三维 Halton 序列上（Halton 1960）；两种视图共用一套固定正交投影（偏航 45°，再俯仰 `atan(1 / sqrt(2))`），把立方体收进与球体相同的单位圆盘内。

- 数值不移动点的位置，只由正负号（负值、零值、正值三种颜色）与八档幅度阶梯表达，所以强的维度能压在弱的维度上方保持可读。
- 表格行可以用 `size={40}` 与 `:show-caption="false"` 挂一个 `HkVectorField`；详情面板可以用更大的 `size` 并保留默认说明文字。
- 画布读取 `--hk-vector-field-ink-positive`、`--hk-vector-field-ink-negative`、`--hk-vector-field-ink-zero` 与 `--hk-vector-field-ink-frame`，因此绘制会随明暗主题变化，不写死颜色。

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

传入 `vector={null}` 或 `vector={[]}` 时，得到虚线空轮廓与本地化的「未嵌入」说明，并且不会创建 `canvas` 元素。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## 无障碍

- 绘图区是 `role="img"`，提供 `ariaLabel` 时把它作为无障碍名称，否则使用本地化摘要：维度数、最小值、最大值、均值与 L2 范数。
- 说明文字与摘要取自 hikari 的 11 套 `hikari::vectorField.*` 文案；宿主可以用 `ariaLabel` 覆盖绘图区名称，并用 `formatValue` 格式化摘要数字。
- 画布本身是 `aria-hidden="true"`，空态下说明文字也对辅助技术隐藏，因为绘图区的无障碍名称已经说明了「未嵌入」。
- 一行的所有维度共用一个画布，所以几十行、每行几百到上千维也只会多出按行计的 DOM 节点；`ResizeObserver` 与监听器清理把重绘限制在可见布局内。

## 相关组件

- [CalendarHeatmap](./calendar-heatmap.md) 展示随时间变化的值网格；向量场是把同一想法用在单个向量的各维度上。
- [GaugeRing](./gauge-ring.md) 用紧凑的单值读数展示本组件在文本里概括的那些统计量。
