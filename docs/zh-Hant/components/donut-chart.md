---
title: 環形圖
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart 環形圖

`HkDonutChart` 畫一個甜甜圈環加上分欄的 DOM 圖例：方形 viewBox 上的路徑段（內半徑 40%、外 68%、從 12 點鐘起依輸入順序順時針），以固定高度欄堆疊、各行內顯示佔比的圖例列，以及一個成對的懸停焦點，會抬起一片扇形與它的圖例列、同時讓其餘變暗。

- 當問題是「佔整體多少」時用它——一組相加起來、應該以分數相比的計數。
- 必須以量值而不是佔比相比的序列是 [BarChart](./bar-chart.md)；甜甜圈會正規化，柱狀圖不會。
- 幾何住在純模組裡（Vue 是 `donutSlices`，Rust 是 `donut_slices`），由自己的測試釘住，所以兩種形態從相同條目算出完全相同的弧。

## 匯入

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` 與 `HkDonutSlice` 以名稱從 barrel 匯出。在 Rust 裡鏡像是普通函式 `DonutChart(DonutChartProps { … })`；一個條目是 `DonutEntry { key, label, value, color, icon }`。

## 條目、佔比與預設填色階梯

`entries` 是必填的。每個條目是 `{ key, label, value, color?, icon? }`：`key` 是懸停焦點與選取負載所用的穩定身分，`label` 是本地化名稱，`value` 是原始量值。佔比是對**顯示總和**計算的，所以非正的條目被丟掉、其餘重新正規化。單一條目 100% 時會拆成兩個 180° 半圓，因為單獨一個 360° 弧會退化。

顏色是預先解析的：條目自己的 `color` 優先，沒有顏色的條目搭一條十階梯 `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))`，從 100% 遞減——token 純粹，所以主題切換會重畫整個環而不需要任何 JavaScript。想要預期的外觀，請依遞減順序傳計數。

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

## 圖例、它的欄與中央說明

圖例是 `div.hk-donut__legend`，裝著 `div.hk-donut__legend-col` 欄，每欄 `legendRows` 列（預設 5）。每列是一個色點、一個標籤，以及作為帶 `%` 整數百分比的佔比。`showLegend`（預設 `true`）關閉時移除整個圖例；環在兩種情況下都保留它的無障礙名稱。

一列裡的百分比是原始佔比的**整數** `Math.round`，而它與扇形的提示用的是同一個數字——重新對 2 位小數的 `percent` 取整可能會與圖例不一致，所以實作只取整一次並存下它。

`centerValue` 在環內畫一個選填的說明，錨在盒子中央。它是自由文字：不會有任何東西被算進去，所以總數、計數或標籤由宿主決定。`size`（預設 150）是方形環的固有寬高與它的 viewBox，所以更大的環是更大的圖，不是被縮放的圖。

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

## 空狀態、提示與懸停焦點

當每個條目都是零、或清單為空時，元件渲染 `div.hk-donut.hk-donut--empty` 帶 `emptyText`（「No data」），別的沒有——沒有環，沒有圖例。

`hintOf` 建立每個扇形的懸停文字；預設是 `"{label} · {value} · {percentInt}%"`。這個字串落進扇形的 `aria-label` 與 `data-hint`，以及它圖例列的 `data-hint`——hikari 不畫原生標題氣泡，所以宿主的提示讀取該屬性。

懸停扇形或它的圖例列會抬起這一對（`is-hot`），並讓該區塊的兄弟變暗（`is-dim`），而不重新縮放任何形狀。鏡像的懸停狀態在 `entries` 變更時清除，因為被懸停的元素可能在指標仍按著時卸載而不觸發 `mouseleave`——否則一個死掉的 key 會讓整張圖變暗，直到指標刻意重新進入它。

兩種形態之間已記載的差異：

- **懸停焦點沒有被鏡像。** 成對抬起需要一個響應的逐實例 `hovered` 值，那是 Rust 形態不允許的；類別留在鏡像的樣式表裡，但鏡像從不發出它們。
- **`select` 只在圖例列上有接線。** Vue 也從每個扇形 `<path>` 發出；那些住在不透明的 `dangerous_inner_html` 裡，Rust 監聽器掛不上去。所以 `showLegend: false` 時，鏡像**完全沒有點擊通道**。
- **作用域 `legendIcon` 插槽變成 `DonutEntry::icon`**，一個選填節點，渲染在該列的文標籤位置——色點與列提示保留，與 Vue 的插槽完全相同。
- **`hintOf` 在 Rust 是 `Callback<DonutSlice, String>`**；`None` 重現 Vue 的預設。屬性穿透（`class` / `style`）沒有被鏡像。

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

Vue 卡片是互動的那一個：點扇形或圖例列會發出該條目的 `key`。Rust 卡片是同一張圖配自訂提示格式化器；快照從不執行指標，所以它畫的時候沒有懸停抬起，也沒有選取。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

| 事件 | 負載 |
| --- | --- |
| `select` | `string` |

### Rust

**屬性** — `DonutChart`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 根是有 `role="img"` 與 `aria-label` 的 div。沒有明確的 `ariaLabel` 時，名稱是圖例摘要——每個扇形作為 `"{label} {percentInt}%"`、以逗號連接——對少數扇形可讀，對一打則用不了；請傳真正的名稱。
- 甜甜圈被播報成**一張圖片**。同一子樹裡的圖例列、色點與百分比不是分別可及的：螢幕閱讀器使用者得到的是摘要，不是表格。需要逐扇形拆解的宿主，必須在圖表旁邊渲染自己的清單。
- 每個扇形路徑有 `tabindex="0"`，並以提示作為 `aria-label`，所以扇形是 Tab 停靠點，即使它們在 `role="img"` 容器裡。那是個值得知道的矛盾：焦點進入扇形，但周圍結構沒有被揭露。
- 成對焦點只有顏色與不透明度（`is-hot` / `is-dim`），沒有無障礙對應物——指標在環上移動時，螢幕閱讀器聽不到任何變化。
- 圖例列是帶 `data-hint` 屬性與點擊處理器的 div，不是按鈕：它們不可聚焦、沒有角色，所以圖例自己的 `select` 路徑是純指標的。
- 預設填色階梯是主色 token 的十階混合，那是一個有序的深淺刻度，不是分類調色板——階梯中段的相鄰扇形明度很接近。當扇形必須在不看圖例的情況下分辨時，請傳明確的 `color`。

## 相關元件

- [BarChart](./bar-chart.md) —— 同一份彙總畫成可比較的量值而不是佔比。
