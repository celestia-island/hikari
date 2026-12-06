---
title: 环形图
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart

`HkDonutChart` 画一个环形图加一套由块拼成的 DOM 图例：方形 viewBox 上的路径段（内半径 40%、外半径 68%，从 12 点方向起始、按输入顺序顺时针展开）、在固定高度列里堆叠并内联显示各占比的图例行，以及一处成对的高亮聚焦——它抬起一个扇区与它对应的图例行，同时压暗其余部分。

- 当问题在于「占总体的多少」时用它——一组相加之和、应当以分数形式比较的计数。
- 必须以量值而非占比比较的序列是 [BarChart](./bar-chart.md)；环形图归一化，柱状图不归一化。
- 几何住在一个纯模块里（Vue 里是 `donutSlices`，Rust 里是 `donut_slices`），由各自的测试钉住，所以两种形态从同样的条目算出完全相同的弧。

## 导入

`HkDonutEntry` 与 `HkDonutSlice` 以名字从 barrel 导出。Rust 里镜像是普通函数 `DonutChart(DonutChartProps { … })`；一个条目是 `DonutEntry { key, label, value, color, icon }`。

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

## 条目、占比与默认填充阶梯

`entries` 必填。每个条目是 `{ key, label, value, color?, icon? }`：`key` 是用于悬停聚焦与 select 载荷的稳定身份，`label` 是本地化名称，`value` 是原始量值。占比是相对**显示出的总和**计算的，所以非正的条目被丢掉、其余重新归一化。单独一个 100% 的条目会被拆成两个 180° 的半圆，因为孤零零的一段 360° 弧会退化。

颜色是预先解析好的：条目自己的 `color` 优先，没有 color 的条目落在一条十级阶梯上，即从 100% 开始递减的 `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))`——纯 token，所以换主题就会重绘整圈，不需要任何 JavaScript。想要预期的观感，就按降序传计数。

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## 图例、它的列与中心标题

图例是 `div.hk-donut__legend`，里面装着若干 `div.hk-donut__legend-col` 列，每列 `legendRows` 行（默认 5 行）。每一行是一个颜色点、一个标签，以及带 `%` 的整数百分比。`showLegend`（默认 `true`）关闭时移除整个图例；无论是否显示图例，圆环都保有它的无障碍名称。

行里的百分比是原始占比的**整数** `Math.round`，它也是扇区提示用的同一个数——对 2 位小数的 `percent` 再取整可能与图例不一致，所以实现只取整一次并存下来。

`centerValue` 在圆环内部画一段可选的中心说明，锚定在盒子正中。它是自由文本：没有任何东西被计算进去，所以总量、计数或标签全由宿主选择。`size`（默认 150）是方形环的固有宽高，也是它的 viewBox，所以更大的环是更大的图形，而不是被缩放出来的图形。

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## 空状态、提示与悬停聚焦

当每个条目都为零或列表为空时，组件渲染 `div.hk-donut.hk-donut--empty`，带 `emptyText`（"No data"），别的什么都没有——没有环，没有图例。

`hintOf` 构造每个扇区的悬停文字；默认是 `"{label} · {value} · {percentInt}%"`。该字符串落到扇区的 `aria-label` 与 `data-hint` 上，以及它图例行的 `data-hint` 上——hikari 不画原生 title 气泡，所以宿主的提示条读这个属性。

悬停一个扇区或它的图例行会抬起这一对（`is-hot`）并压暗该块的其余兄弟（`is-dim`），而不缩放任何形状。当 `entries` 变化时，镜像的悬停状态会被清掉，因为一个被悬停的元素可能在指针还按着的时候卸载而不触发 `mouseleave`——否则一个死键会把整张图压暗，直到指针有意重新进入。

两种形态之间记录在案的差异：

- **悬停聚焦没有被镜像。** 成对抬升需要一个逐实例的响应式 `hovered` 值，那是 Rust 形态不允许的；那些类留在镜像样式表里，但镜像从不发出它们。
- **`select` 只接在图例行上。** Vue 也从每个扇区 `<path>` 发出；那些活在不透明的 `dangerous_inner_html` 块里，那里挂不上 Rust 监听器。因此在 `showLegend: false` 时，镜像**完全没有点击通道**。
- **作用域的 `legendIcon` 插槽变成 `DonutEntry::icon`**，一个可选节点，渲染在行的文本标签位置——颜色点与行提示保留，与 Vue 的插槽完全一样。
- **`hintOf` 在 Rust 里是 `Callback<DonutSlice, String>`**；`None` 复现 Vue 的默认值。属性透传（`class` / `style`）没有被镜像。

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

Vue 卡片是交互式的那个：点击一个扇区或一行图例会发出该条目的 `key`。Rust 卡片是同一张图配一个自定义提示格式化器；快照从不跑指针，所以它画出来既没有悬停抬升也没有选中。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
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
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `select` | `string` |

### Rust

**属性** — `DonutChart`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

## 无障碍

- 根节点是一个带 `role="img"` 与 `aria-label` 的 div。没有显式 `ariaLabel` 时，名称就是图例摘要——每个扇区按 `"{label} {percentInt}%"` 写出、以逗号连接——这对少数几个扇区可读，对十几个就不可用；请传一个真正的名称。
- 环形图被作为**一张图像**播报。同一子树里的图例行、颜色点与百分比无法单独到达：屏幕阅读器用户得到的是摘要，而不是表格。需要逐扇区明细的宿主，必须在图表旁边自己渲染一份列表。
- 每个扇区路径带 `tabindex="0"` 与作为 `aria-label` 的提示，所以扇区是 Tab 停靠点，尽管它们位于一个 `role="img"` 容器内。这是一个值得了解的自相矛盾：焦点会进入扇区，但周围的结构并没有被暴露。
- 成对聚焦只有颜色与不透明度（`is-hot` / `is-dim`），没有无障碍对应物——指针在环上移动时屏幕阅读器听不到任何变化。
- 图例行是带 `data-hint` 属性与点击处理器的 div，不是按钮：它们不可聚焦、没有角色，所以图例自己的 `select` 路径是仅指针的。
- 默认填充阶梯是主 token 的十级混色，那是一条有序的明暗阶，不是分类调色板——阶梯中段的相邻扇区明度接近。当扇区必须不借助图例就能区分时，请传显式的 `color`。

## 相关组件

- [BarChart](./bar-chart.md)——同一份聚合画成可比的量值而不是占比。
