---
title: GaugeRing 仪表环
icon: circle-gauge
component:
  layer: layer3
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing 仪表环

`HkGaugeRing` 把若干同心百分比环从外到内叠起来，围绕着一个可选的中心读数。每个环是 `{ pct, color, trackColor }`，画成它周长上的一段弧，所以一个 72% 的环就是一条轨道上面压着 72% 的扫描弧。它是回答「这一个数字填得多满」的表面：配额使用、预算消耗、缓存命中率、任务进度。

- 当几个相关的占比应当放在一起看、而单给一个数字看不出离天花板还有多远时，用它。这些占比应当共享同一个轴——通常是一个 100% 即「用尽」的量纲。
- 单个线性数量是进度条；把一个总量拆成若干份是 [DonutChart](./donut-chart.md)；随时间的取值是 [TrendChart](./trend-chart.md)。
- Rust 形态是同一个组件，多一项便利（`rings` 为 `None` 时的 `pct` / `color` / `trackColor`），但没有挂载动画。

## 导入

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

Vue 形态是 `HkGaugeRing`，那里的 `rings` 是必填的。Rust 函数是 `GaugeRing(GaugeRingProps { … })`，它的 `rings` 是 `Option<Vec<GaugeRingData>>`：`None` 走单环的便利路径，`Some(vec![])` 复现 Vue 的「一个环都没有」。在 `rsx!` 里其余每个 prop 都可以省略，取 Vue 的默认值。

## 环、半径与环数上限

环从外向内布局。第一个半径是 `(size - strokeWidth) / 2`；之后每个环向内收 `strokeWidth + gap`，而且一旦下一个半径会小于半个描边宽度，循环就**停止**——小尺寸的仪表会悄悄画出比你传入更少的环，而不是让它们互相重叠。`size` 是外直径，根节点在两边都恰好是 `size × size`。

`pct` 只在顶部做夹取（`Math.min(pct, 100)`），所以 `120` 画出的是一个满环，而 `-20` 画出一段负偏移——弧线缩到轨道后面去了，而不是抛错。这是两边既有的行为，被保留下来而不是「修正」掉。

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

两种形态只有中间那只环的写法不同：Vue 没有单环简写，总是传一个数组；而 Rust 的 `pct` / `color` / `track_color` 只在 `rings` 为 `None` 时被读取。第三只仪表刻意传了空数组——`Some(vec![])` 就是 Vue 的 `rings={[]}`，一个只有读数、没有环的空框。

## 中心读数、尺寸与间隙

`centerValue` 是主标题（`.hk-gauge-ring-value`），`centerLabel` 是它下面的说明文字（`.hk-gauge-ring-label`）；两者为空时都不出现，两者都为空时整个中心块消失。这里没有别的插槽——环里嵌一张图表的仪表，是宿主把两个组件叠起来做的。

`strokeWidth`（默认 8）与 `gap`（默认 6）以 px 计，且不随 `size` 缩放，所以一只 44px、带三个环的仪表会按上面的环数上限没地方放。上面示例里的尺寸就是照这个规则选的：120px 的框从容地放一个环，而不是三个。

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## 动画，以及镜像没有携带的东西

`animate`（默认 true）就是那段扫描：Vue 先在进度 `0` 渲染弧线，下一帧经动画总线翻到 `1`，并让弧线保持一个 `0.8s` 的 `stroke-dashoffset` 过渡。`rings` 变化会重新启动这段爬升，所以新值是从零扫上去的，而不是跳变。

**[D]** Rust 镜像没有这段爬升：它总是传入稳定的 `1.0`，因为那里的渲染过程可能不持有响应式状态。弧线上的 `0.8s` 过渡仍然会被输出，所以一次换上新 `pct` 的重渲染会从它此前的偏移处动起来；缺的只是从零开始的挂载扫描。`prefers-reduced-motion` 由样式表处理，两边都如此。

两种形态里，颜色既写在 **`style` 内联声明上、也写在** `stroke` 呈现属性上。这是有意的，两边的源码里都有记录：呈现属性里的 `var()` 引用并非在每个引擎上都会被替换，否则 Firefox 会丢掉那条声明并画出 `stroke: none`——一个看不见的环。

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```

这一个的 Rust 卡片应当就是上面那个声明式框架、配一个固定的 `pct`；快照没有可运行的处理器，所以成对的示例止步于前两节。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**Props** — `GaugeRing`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

## 无障碍

- 标记里任何地方都没有角色，也没有可访问名：SVG 是一幅装饰性图形，读数则是两个普通 `div`。因此只有当宿主把百分比传进 `centerValue` 时，它才以文本形式可达——一只把值只放在弧线里的仪表是沉默的。
- `centerLabel` 在 DOM 顺序上位于数值**之后**，所以屏幕阅读器先读「72%」再读「Tokens used」。如果读取顺序重要，请把名词放在标签前面（`centerValue="used"` 配 `centerLabel="72"` 之类的写法不适用，直接用 `centerValue="used"` 的写法需宿主自行调整顺序）。
- 没有东西可聚焦，也没有东西能被聚焦进来：没有键盘路径、没有提示条、没有悬停状态。一个可交互的配额控件需要在它旁边放一个真正的控件。
- 轨道色是唯一把「环的剩余部分」与页面区分开的东西，所以给会调主题的宿主传上示例里用的同一个 `trackColor`（`rgb(var(--color-text) / 8%)`）。

## 相关组件

- [DonutChart](./donut-chart.md)——把一个总量拆成若干份，用于各部分本身重要、而不只是环填得多满的场合。
