---
title: ProgressRing 進度環
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing 進度環

`HkProgressRing` 是圓形進度弧：一圈描邊環繞選填的中心，以像素定尺寸，帶 `success` / `exception` 墨色、選填的背景軌、置中的百分比，以及一個給呼叫方想在中央放什麼的插槽。

- 讀起來像長度的比例——有真實步驟的任務、檔案傳輸、儲存拆分——是 [HkProgressBar](./progress-bar.md)，眼睛一眼就能判斷剩餘軌道。
- 沒有可量測分數的工作沒有弧可畫：請用 [HkSpinner](./spinner.md)，而不是凍結在零的環。

## 匯入

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 值、尺寸與變體

`value` 是 0–100 的百分比；呼叫方已有四捨五入的數字時 `pct` 覆寫它。`size` 是外徑像素，`strokeWidth` 是帶的厚度——幾何從這兩者計算，所以任何一對都畫出乾淨的環。`variant` 為弧重新上色：`normal`（預設）、`success` 或 `exception`。`showTrack` 畫背景圓；環坐在自己錶盤上時請關掉它。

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

## 中心

`showLabel` 以環直徑的五分之一印出四捨五入的百分比。預設插槽以你自己的內容取代它——傳輸完成時的勾選字形、一個計數、一個說明——那是數字本身說不出環在量什麼時該用的形狀。在 Rust 鏡像裡那個插槽是 `overlay` 元素 prop，而存在的 overlay 會像 Vue 一樣壓下內建標籤。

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

`segments` 為每個條目畫一道弧而不是單一填充：每個值是整圈的百分比，弧首尾相接，而相鄰弧之間刻出一格的空隙，好讓它們永不相觸。值被夾限到剩餘可用的 100% 內，而收合到空無的弧被略過。`value`、`pct` 與 `variant` 在此模式被忽略，而無障礙總量變成各分段的總和。顏色搭行內 `stroke`，所以 `rgb(var(--x) / a)` 會解析。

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

## 無障礙

- 根是 `progressbar`：它發布 `aria-valuenow`（百分比，或分段總和）、最小值 0 與最大值 100，所以環不需要另外的說明就可讀。
- 弧是以虛線偏移從整圓裁出來的，那意味著值在任何像素尺寸下都活過縮放與列印——關於環沒有任何東西只靠顏色來傳達數字。
- 分段模式下總量四捨五入到一位小數並夾限到 100；弧本身不逐一被播報。
- 環不可互動；它不取焦點，也不取鍵盤輸入。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**屬性** — `ProgressRing`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 相關元件

- [HkProgressBar](./progress-bar.md) —— 同一個比例作為軌道，帶分段與說明行。
- [HkSpinner](./spinner.md) —— 不定忙碌指示，用於環會讀成卡住的地方。
- [HkSkeleton](./skeleton.md) —— 環所量測之物的佔位形狀。
- [HkEmptyState](./empty-state.md) —— 等待結束卻一無所有時要顯示的面板。
- [HkIconButton](./icon-button.md) —— 純圖示觸發器，當環意味著坐在按鈕裡時。
