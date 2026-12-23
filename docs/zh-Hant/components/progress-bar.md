---
title: 進度條
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar 進度條

`HkProgressBar` 是水平進度軌：圓角軌道裡一個填充，帶三種狀態墨色、三種軌道高度、選填的說明行，以及給「顯示整體如何劃分」而不是「單一工作走到哪」的條用的分段模式。

- 圓角方磚裡的單一比（分數、配額徽標、工具列裡的環形上傳）是 [HkProgressRing](./progress-ring.md)，它在軌道只會是一條細線的尺寸下仍可讀。
- 時長未知的操作由 [HkSpinner](./spinner.md) 或 [HkLoadingVeil](./loading-veil.md) 的內容體告知；沒有 `value` 的條已經畫不確定掃掠，但它對正在發生什麼什麼都沒說。

## 匯入

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 值、次要填充與狀態

`value` 對 `max`（預設 `100`）讀取並夾限到 0–100%，所以呼叫方可以傳位元組、列數或分鐘，讓條做算術。`secondary` 在主要填充後面畫緩衝填充——上傳的形狀，淺色填充是伺服器已確認的部分。`status` 選墨色：`loading`（預設）、`done` 或 `error`。最後那個舞台也展示 `size="md"`——三個軌道高度之一（`xs`、`sm`——預設——與 `md`），詳見下方「尺寸」。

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

## 尺寸與標籤行

`size` 設定軌道高度：`xs`、`sm`（預設）與 `md`。有 `showLabel` 時說明行坐在軌道上方——預設是四捨五入的百分比，或 `label` 說的任何東西，工作的名稱或「12 of 20 files」就是這樣進來的。不設 `value` 時軌道改跑不確定掃掠（下方最後那個舞台）。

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

`segments` 把軌道切成區塊：每個條目是整體的一個百分比，依給定順序由左到右排布，可用任何 CSS 顏色——包括 `rgb(var(--x) / a)` 空格語法，好讓 CSS 變數解析。條目總和不得超過 100。分段模式忽略 `status`，也沒有單一值可印，所以只顯示明確的 `label`。在 Rust 裡空向量仍會選中該模式，與 Vue 的空陣列完全相同。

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

## 無障礙

- 軌道不暴露自己的 ARIA 角色：帶數字的條必須在文字裡說出來。請用 `showLabel` 配你自己的 `label`（「12 of 40 files」），而不要依賴填充的寬度。
- 不要只靠狀態墨色：`done` 與 `error` 也該在周圍文案或說明裡陳述，因為填充顏色是唯一的差別。
- 不確定掃掠對進度與時長什麼都沒說——請配一行短文字說明正在跑什麼。
- 分段是整體的裝飾切片；請給這條條一個命名總量的說明，因為輔助技術無法把區塊寬度加起來。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**屬性** — `ProgressBar`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 相關元件

- [HkProgressRing](./progress-ring.md) —— 同一個比例作為圓弧，用於徽標與緊湊方磚。
- [HkSpinner](./spinner.md) —— 沒有可量測寬度的工作所用的行內忙碌指示。
- [HkLoadingVeil](./loading-veil.md) —— 整頁在等時的阻擋式覆蓋層。
- [HkSkeleton](./skeleton.md) —— 仍在載入的內容的佔位形狀。
- [HkEmptyState](./empty-state.md) —— 載入完成卻空無一物時區域顯示什麼。
