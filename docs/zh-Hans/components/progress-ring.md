---
title: ProgressRing 进度环
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing 进度环

`HkProgressRing` 是圆环进度：一圈描边的环围住可选的中心区，像素尺寸，带 `success` / `exception` 墨色、可选的背景轨、居中的百分比，以及一个让调用方放任何东西的插槽。

- 以长度读出的比值——有明确阶段的作业、文件传输、存储占比——用 [HkProgressBar](./progress-bar.md)，剩余轨道一眼就能估出来。
- 没有可测量的份额就没有弧可画：用 [HkSpinner](./spinner.md)，别用停在零点的环。

## 导入

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 数值、尺寸与变体

`value` 是 0–100 的百分比；调用方手上已是四舍五入后的数字时用 `pct` 覆盖它。`size` 是外径（像素），`strokeWidth` 是环带厚度——几何都由这两个数算出，任意一对都能画得干净。`variant` 给弧换色：`normal`（默认）、`success` 或 `exception`。`showTrack` 画背景圆；环单独摆在某个表盘上时关掉它。

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## 中心区

`showLabel` 以环直径的五分之一字号打印四舍五入的百分比。默认插槽用你自己的内容替换它——传输完成时的对勾、一个计数、一句说明——数字本身说不清这个环在量什么时就用它。Rust 镜像里这个插槽是 `overlay` 元素属性，存在 overlay 时内建标签被抑制，与 Vue 一致。

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## 分段

`segments` 让每一段各画一条弧，而不是单一填充：每个值都是整环的百分比，弧首尾相接，相邻弧之间刻出 1% 的间隙，所以它们永远不碰。数值被夹到剩余的 100% 之内，长度塌成零的弧被跳过。这个模式下 `value`、`pct` 与 `variant` 都被忽略，无障碍总量变成各段之和。颜色走行内 `stroke`，所以 `rgb(var(--x) / a)` 能解析。

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```

## 无障碍

- 根节点是一个 `progressbar`：发布 `aria-valuenow`（百分比，或分段之和）、最小 0、最大 100，所以环不需要额外说明就能被读出。
- 弧是用虚线偏移从整圆里裁出来的，因此任意像素尺寸下放大或打印都保持数值——环传达数字也不只靠颜色。
- 分段模式下总量保留一位小数并夹到 100；各条弧本身不会被逐个播报。
- 环不可交互：不接收焦点，也不接收键盘输入。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**属性** — `ProgressRing`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## 相关组件

- [HkProgressBar](./progress-bar.md)——同一个比值的轨道形态，带分段与说明行。
- [HkSpinner](./spinner.md)——不确定的忙碌指示；用环会读成卡住不动。
- [HkSkeleton](./skeleton.md)——环所度量的内容的占位形状。
- [HkEmptyState](./empty-state.md)——等待结束却什么都没有时要显示的面板。
- [HkIconButton](./icon-button.md)——环要嵌进按钮时用的纯图标触发器。
