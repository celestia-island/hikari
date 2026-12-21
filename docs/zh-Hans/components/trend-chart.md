---
title: 趋势图
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart 趋势图

`HkTrendChart` 在一条滚动时间窗上绘制带标签的时间序列——组件把它们叫作 *pen*（画笔）——并可选地画出告警阈值参考线。每支 pen 是 `{ label, data: [{ time, value }], thresholds? }`，每组阈值是 `hh` / `h` / `l` / `ll`，以告警色画成虚线与点线两条横参考线。

- 当问题问的是「这个指标此刻在做什么」时用它：CPU、延迟、队列深度、请求速率。窗口是最近 `timeWindowMs`（默认五分钟），而不是整段历史。
- 它**零依赖**：没有 ECharts，没有 canvas，没有测量 API，没有动画。这个组件是一棵手写的声明式 SVG 子树，所以首次渲染*就是*成品的画面——快照与实时图表是同一份标记。
- 在单个窗口上做分类拆分是 [DonutChart](./donut-chart.md)；跨类别比较是 `HkBarChart`。这两者都不带时间轴。

## 导入

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

Rust 形态是普通函数 `TrendChart(TrendChartProps { … })`。在 `rsx!` 里每个 prop 都可以省略；没有 `pens` 的图表渲染出一个空框。整套投影在两边都住在纯函数里——`data::trend_chart` 里的 `trend_geometry`、`trendGeometry.ts` 里的 `trendGeometry`——渲染层只负责拼接字符串。

## Pen、样本与滚动窗口

一个样本是 `{ time: epochMs, value }`，一支 pen 的样本假定按时间升序排列；组件不做任何排序。窗口两端闭合，即 `now - timeWindowMs … now`，更旧或更新的样本在投影前就被丢掉。落在同一 x 上的样本仍然画出一段真实线段，所以密集的序列是一条折线，而单样本序列什么都不画（折线至少需要两个点）。

`now` **在两边都是 prop**，并且是组件里唯一的时钟。省略它，窗口就冻结在所有 pen 中最新样本的那一刻——这正是让一次无法分辨的渲染可复现的原因；传入时间戳，窗口就在那里结束。非正的 `timeWindowMs` 会把窗口收成一个瞬间，而不是做除零。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

两边都不画图例：pen 的 *label* 随数据携带，却从不被绘制，所以图例由宿主自己写（上面的 TSX 卡片是在图框下方用一个小列表做的）。这在两边都是有意的，不是样式缺失。

## 阈值参考线

一支 pen 的 `thresholds` 对象最多容纳四个值：`hh` 与 `ll` 是虚线画出的极端值，`h` 与 `l` 是点线画出的软限值。每个存在的值都会在它投影出的 y 上变成一条横线，并且画在 pen **之前**，这样 pen 压在它上面仍然可读。颜色是固定的，不随主题：`hh` 与 `ll` 是 `#FF1744`，`h` 是 `#FF6D00`，`l` 是 `#FFD600`——这套告警阶梯是组件从它所取代的 ECharts 实现继承来的。

`showThresholds`（默认 `true`）是这些参考线的总开关。落在显示值域之外的阈值被裁掉，而不是夹到边缘，所以你跨不过去的那条参考线干脆不显示。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## Vue 形态多带的东西

`HkTrendChart` 接受超出 Rust 镜像骨架的可选 prop：图表级的具名 `guides`（带左缘标签的虚线层级线）、逐样本圆点着色（`TrendPoint.fill` / `.hint`）、y 轴网格线数字（`yAxisFormat` 加上 `yAxisClearancePx` 的避让规则）、基线 x 刻度（`xTickCount` + `xTickFormat` + `xTickDomain`）、淡淡的背景 `grid`、可调的 `plotPadding` 画框、阶梯式的 y 值域（`yDomain` 配 `padToMultiple` / `minSpan` / `floorAtZero`）以及一个覆盖用的 `preserveAspectRatio`。**这些全部缺席时，标记与 Rust 镜像逐字节相同**——这正是上面那些成对示例在两边看起来一样的原因。

`grid`（默认 `false`）只在轴附加项给出的刻度位置上画淡淡的墨：横线需要 `yAxisFormat`（三条——底、中、顶），竖线需要 `xTickCount` 与 `xTickFormat`。没有刻度就没有网格。

`plotPadding` 是 viewBox px 的内边距映射 `{ top?, right?, bottom?, left? }`：省略的一侧沿用整幅图的既定边距（上 30 / 右 20 / 下 40 / 左 50），所以紧凑卡片可以把高度花在绘图区上，而不是继承整幅图的沟槽——`HkMetricCard` 传的就是 `{ top: 4, right: 8, bottom: 20, left: 32 }`。

`xTickDomain`（默认 `"data"`）选择 x 刻度覆盖的范围。`"data"` 保留旧规则：刻度均分在**已显示**的样本上，数量按现有样本数截断，所以只有一条样本时轴会塌缩。`"window"` 改为标注整个滚动 `timeWindowMs` 窗口，样本一条条到达时刻度保持不动——每个标签仍由 `xTickFormat` 格式化。

同一份标记也可以不挂载 Vue、直接拿到纯字符串：`renderTrendChartSvg(pens, options)` 从包的根导出，所以宿主可以内联一份静态导出，或者把它设成 `data:` URL。`trendGeometry`、`trendPenColor`、`trendWindowEnd` 与 `TREND_CHART_*` 常量与它一同导出。

**[D]** Rust 镜像止步于那个共享的骨架：它只在 props 上记录 `grid`、`plotPadding` 与 `xTickDomain` 而不实现，它没有 `guides`、没有圆点、没有轴文字、没有 `yDomain`、没有 `preserveAspectRatio`，而且它总是渲染每条线下面的面积填充——Vue 的默认骨架也这么做，所以基础画面一致，但那些附加物只存在于 Vue 一侧。宿主属性透传（`<HkTrendChart>` 上的 `class` / `style`）同样仅限 Vue；Rust 图表需要定位时，请在外面包一个 `div`。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

上面 `guides` 的条目是刻意内联写的、而不是通过 `TrendGuide[]` 注解：`HkTrendChart.tsx` 从它自己的模块里重新导出了 `TrendGuide` 与 `TrendYDomain`，但 `packages/vue/src/index.ts` 还没带上这两个名字——今天写 `import { type TrendGuide } from "@celestia-island/hikari"` 会得到 `TS2305`，而 `TrendPen`、`TrendPoint` 与 `AlarmThresholds` 是经由 barrel 导出的。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**属性** — `TrendChart`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## 无障碍

- 根是一个既没有角色也没有可访问名的 `div`（**两侧都是**），而 pen 的标签从不被渲染。屏幕阅读器从这张图里拿不到任何东西，所以替代文本必须由宿主提供：一段说明、一对 `figure` / `figcaption`，或者旁边放一张装着同样数字的表格。
- 每一层墨迹都是装饰：`<svg>` 之所以等同于 `aria-hidden`，只是因为里面没有任何文字——阈值参考线、面积填充与折线都是没有可访问内容的路径。
- 没有任何交互。没有悬停读数、没有十字线、没有提示条、也没有键盘路径；组件从不取得焦点。用户必须去问的图表，就得把数字摆在它旁边。
- 颜色阶梯（按 pen 索引取主题 primary → success → warning → error → info）与固定的告警色，是把一支 pen 与另一支区分开的唯一通道，所以同一张图里超过两支 pen 的宿主，还应当用色相以外的东西区分它们。

## 相关组件

- [DonutChart](./donut-chart.md)——同样的零依赖 SVG 路线，用于占比拆分而不是时间轴。
