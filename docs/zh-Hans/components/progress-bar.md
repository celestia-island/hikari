---
title: 进度条
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar 进度条

`HkProgressBar` 是水平进度轨道：圆角轨道里一段填充，三种状态墨色、三档轨道高度、可选的说明行，以及分段模式——用于表达「整体如何划分」而不是「单个任务走了多远」。

- 圆角小方块里的单个比值——分数、配额徽标、工具栏里的上传环——用 [HkProgressRing](./progress-ring.md)，在轨道会细成一条线的尺寸下它才说得清。
- 时长未知的操作由 [HkSpinner](./spinner.md) 或 [HkLoadingVeil](./loading-veil.md) 的主体来告知；不带 `value` 的进度条本身就会跑不确定扫光，但它说不出正在发生什么。

## 导入

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 数值、缓冲与状态

`value` 按 `max`（默认 `100`）换算并夹到 0–100%，所以调用方可以直接传字节、行数或分钟，让进度条自己做算术。`secondary` 在主填充后面画一条缓冲填充——这就是上传的形状：浅色是服务端已经确认的部分。`status` 选墨色：`loading`（默认）、`done` 或 `error`。最后一个示例还带了 `size="md"`——三档轨道高度（`xs`、`sm`（默认）与 `md`）之一，详见下方尺寸一节。

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## 尺寸与说明行

`size` 决定轨道高度：`xs`、`sm`（默认）与 `md`。给 `showLabel` 后轨道上方多一行说明——默认是四舍五入的百分比，或者由 `label` 指定的文字，任务名与「12 / 20 个文件」就放在这里。不传 `value` 时轨道改为跑不确定扫光（下面最后一个舞台）。

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## 分段

`segments` 把轨道切换成色块：每一项都是整体的一个百分比，按给定顺序从左往右排，颜色可以是任意 CSS 颜色——包括 `rgb(var(--x) / a)` 空格语法，这样 CSS 变量才能解析。各项之和不得超过 100。分段模式忽略 `status`，也没有单一数值可打印，所以只有显式的 `label` 才会显示。Rust 一侧传空向量同样进入分段模式，与 Vue 的空数组一致。

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```

## 无障碍

- 轨道自身不带 ARIA 角色：带数值的进度条必须在文字里说出来。用 `showLabel` 配一个自己写的 `label`（「12 / 40 个文件」），不要指望填充宽度自己说明。
- 不要只靠状态墨色：`done` 与 `error` 还应出现在周边文案或说明行里，因为两者唯一的区别就是填充颜色。
- 不确定扫光既不说进度也不说时长——旁边配一行文字说明正在跑什么。
- 分段只是同一个整体的装饰性切片；给进度条一句点名总量的说明，因为辅助技术没法把色块宽度加起来。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**属性** — `ProgressBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## 相关组件

- [HkProgressRing](./progress-ring.md)——同一个比值的圆弧形态，用于徽标与紧凑小方块。
- [HkSpinner](./spinner.md)——没有可测量宽度的任务用的行内加载指示。
- [HkLoadingVeil](./loading-veil.md)——整页等待时的阻塞遮罩。
- [HkSkeleton](./skeleton.md)——仍在加载的内容的占位形状。
- [HkEmptyState](./empty-state.md)——加载结束却什么都没有时，区域该显示的东西。
