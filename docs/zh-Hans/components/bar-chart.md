---
title: 柱状图
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart

`HkBarChart` 在手写的声明式 SVG 之上、每个桶（bucket）画一根柱子——不用图表库——带 0 点、中点和取整上限处的三条辅助线、每根柱子下方的 x 轴标签，以及经消费方自己的提示条通道承接的悬停提示。它在设计上就是笨的：调用方先聚合，再把定好的桶传进来。

- 当一组带标签的量值需要一眼比对时用它——每天游玩时长、每档的数量、每小时请求数。
- 对同一批数字做占总比拆分是 [DonutChart](./donut-chart.md)；柱状图回答「每个有多大」，环形图回答「占整体的多少」。
- 所有几何都在一个纯布局模块里（Vue 里是 `barLayout`，Rust 里是 `bar_layout`），两者都由各自的测试钉住，所以两种形态从同一批值画出完全相同的路径。

## 导入

桶的 Vue 类型（`HkBarChartBar`）**不**从 barrel 重新导出；请自己声明一个 `{ label: string; value: number; hint?: string }` 数组让它推断，或从组件自己的模块导入该类型。Rust 里镜像是普通函数 `BarChart(BarChartProps { … })`；一个桶是 `BarDatum { label, value, hint }`。

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

## 桶、框架与轴阶梯

`bars` 必填：按轴序排列的桶（趋势图是从旧到新）。`width` 与 `height` 是 SVG 的 viewBox，默认 640×220；CSS 缩放这张图，所以框架是比例，而不是像素预算。

纵轴刻度不是原始最大值：`nice_max` 把峰值向上取整到 1-2-5 阶梯，所以峰值 3 画到 5，峰值 3.7 画到 4——一根读作「4」而不是「3.7」的轴。零、负数与 `NaN` 输入回退到 `1`，所以图表总有一根像样的轴。三条辅助线画在 0、一半与取整上限处，各自以自身的值作为轴标签。

柱是等宽槽位：一个槽是 `(width − 2 × 44) / n` 宽，里面那根柱占槽的 62%、封顶 36px，且只有顶部两角是圆的（做过夹持，所以矮胖的柱永远不会把圆角翻转过来）。

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## 数值、提示与空状态

`formatValue` 把图表写出的每个数字——轴辅助线、可选的柱上标签、以及派生的无障碍名称——变成文字；Vue 里默认是 `String(Math.round(v))`，镜像里是同样的整数取整。当量值不是纯计数（一个时长、一个百分比、一种货币）时请传格式化器。

一个桶的 `hint` 会落进柱的 `aria-label` **以及**它的 `data-hint` 属性；默认是 `"{label}: {formatted value}"`。hikari 不渲染原生提示气泡——宿主自己的提示条读 `data-hint`，这就是为什么同一个字符串兼作两个用途。

当每个桶都是零或列表为空时，组件除了一个带 `emptyText`（"No data"）的 `div.hk-bar-chart.hk-bar-chart--empty` 之外什么都不画。非空图表里的一个零桶则根本不画柱：没有可悬停的隐形细条，所以那里也没有可点击或可聚焦的东西。

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## 对比双色、插槽标记与差值表面

有两个可选 prop 承载分档直方图的需求。`showValues` 把格式化后的值画成每根柱上方的小标签——零桶拿不到标签，所以一个未播放的槽永远不会显示一个多余的「0」。`activeIndex` 是一对**对比高亮**的头：该索引处的柱保持它的悬停抬升（`data-hot`），其余每根柱被压暗（`data-dim`，约 0.45 不透明度）。宿主从 `hover` 事件接好它；`null` 则不画这对。

一个桶的 `icon` 用它的一枚标记替换可见的 x 轴标签——超舰之星——从 24 单位的 lucide 盒子映射到以标签视觉中心对齐的 12 单位标记上。无障碍字符串仍然使用该桶的 `label`。

两种形态之间记录在案的差异：

- **`select` 没有被镜像。** Vue 的柱是可单独点击的 `<path>` 并发出 `select(index)`；镜像的标记活在一段不透明的 `dangerous_inner_html` 块里，那里挂不上任何 Rust 监听器，所以镜像不暴露 `on_select`，而不是暴露一个永远不可能触发的。每根柱仍保留 Vue 的 `data-hint` / `aria-label` / `tabindex="0"`，所以宿主可以自己按桶索引做事件委托。
- **`formatValue` 是一个 `Callback`。** Vue 接收普通函数；镜像接收 `Option<Callback<f64, String>>`，而 `None` 复现 Vue 的默认值。
- **属性透传没有被镜像。** 镜像的根是一个惰性的 `display: contents` 宿主，而不是 Vue 的 `<svg>` 根，所以传给 `<BarChart>` 的 `class` / `style` 无处可落。

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

Vue 卡片是交互式的那个：悬停、聚焦或点击一根柱，宿主就会写入 `activeIndex`，对比高亮随之跟上。Rust 卡片是同一张图配一个 `Callback` 格式化器——快照从不跑悬停，所以它画出来根本没有对比高亮。

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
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
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**属性** — `BarChart`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## 无障碍

- svg 带 `role="img"` 与一个 `aria-label`。没有显式 `ariaLabel` 时，名称由每个桶按 `"{label} {formatted value}"` 拼起来——对少数几根柱是可用的回退，对三十根就不可读了——请传一个真正的名称。
- 每根柱都是带 `tabindex="0"` 的 path，所以柱子可用键盘到达，而每根的 `aria-label` 就是它的提示。于是图表的无障碍内容就是这些柱的总和，而不是一个视觉结构——对一条扁平序列来说这是正确的取舍。
- 因为 path 上的 `aria-label` 会取代 path 自身的内容，悬停提示**就是**无障碍名称；宿主的可视提示条与其朗读文字必须保持同步，这正是两者出自同一个字符串的原因。
- 对比高亮只有颜色与不透明度：`data-dim` 把一根柱的不透明度压到约 45%，没有无障碍对应物，所以无论是否有对比高亮，屏幕阅读器听到的都是同样的标签。
- 坐标轴与 x 轴标签是同一个 `<svg role="img">` 里的文本节点，这意味着屏幕阅读器取走图像的名称，而**不会**逐个走那些文本节点。不要依赖轴标签被播报。
- Vue 的柱在点击时响应 `select`；两种形态里都没有「激活这根柱」的键盘等价物，所以只靠点击的下钻路径是仅指针的。

## 相关组件

- [DonutChart](./donut-chart.md)——同一类聚合的占总比环形图。
