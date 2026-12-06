---
title: 柱狀圖
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart 柱狀圖

`HkBarChart` 在親手寫的宣告式 SVG 上為每個分桶畫一根柱——不用圖表函式庫——帶零、半與一個好看的最大值三條輔助線，每根柱下方一個 x 標籤，而懸停提示經由消費者自己的提示通道傳遞。它刻意是笨的：呼叫方自己彙總，把已定案的分桶傳進來。

- 當一系列帶標籤的量值需要一眼比較時用它——每日遊玩時間、各層級計數、每小時請求數。
- 同樣數字的佔比拆解是 [DonutChart](./donut-chart.md)；柱狀圖回答「每個多大」，甜甜圈回答「佔整體多少」。
- 所有幾何都在純版面模組裡（Vue 是 `barLayout`，Rust 是 `bar_layout`），兩者都被各自的測試釘住，所以兩種形態從同樣的值畫出完全相同的路徑。

## 匯入

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

分桶的 Vue 型別（`HkBarChartBar`）**沒有**從 barrel 再匯出；請自己宣告 `{ label: string; value: number; hint?: string }` 陣列讓它推斷，或從元件自己的模組匯入該型別。在 Rust 裡鏡像是普通函式 `BarChart(BarChartProps { … })`；一個分桶是 `BarDatum { label, value, hint }`。

## 分桶、框架與軸階梯

`bars` 是必填的：依軸順序排列的分桶（趨勢則從舊到新）。`width` 與 `height` 是 SVG 的 viewBox，預設 640×220；CSS 會縮放圖形，所以框架是比例，不是像素預算。

垂直刻度不是原始最大值：`nice_max` 把峰值往 1-2-5 階梯上取整，所以峰值 3 畫出的軸到 5，峰值 3.7 畫到 4——一條讀作「4」而不是「3.7」的軸。零、負數與 `NaN` 輸入回落到 `1`，所以圖表永遠有合理的軸。三條輔助線畫在 0、半與好看的最大值，每條都以它的值作為軸標籤。

柱是等分的槽：一個槽寬 `(width − 2 × 44) / n`，槽內的柱是槽的 62%、上限 36px，而且只有上角是圓的（並做限制，好讓矮柱永遠不會把角翻過來）。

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

## 值、提示與空狀態

`formatValue` 把圖表寫出的每個數字——軸輔助線、選填的柱上標籤，以及推導出來的無障礙名稱——都轉成文字；在 Vue 裡預設是 `String(Math.round(v))`，鏡像裡是同樣的整數取整。當量值不是單純的計數時（時長、百分比、貨幣），請傳格式化器。

分桶的 `hint` 會落進柱的 `aria-label`**與**它的 `data-hint` 屬性；預設是 `"{label}: {formatted value}"`。Hikari 不渲染原生提示氣泡——宿主自己的提示讀 `data-hint`，這就是同一個字串兩用的原因。

當每個分桶都是零、或清單為空時，元件什麼都不畫，只畫一個帶 `emptyText`（「No data」）的 `div.hk-bar-chart.hk-bar-chart--empty`。非空圖表裡的零分桶完全不畫柱：沒有看不見的細條可以懸停，所以那裡也沒有東西可點或可聚焦。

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

## 變暗配對、插槽標記與差異表面

兩個選填 props 承載層級直方圖的需求。`showValues` 把格式化後的值畫成每根柱上方的小標籤——零分桶不給標籤，所以沒玩過的槽永遠不會顯示一個孤零零的「0」。`activeIndex` 是**變暗配對**的頭：那個索引的柱保留它的懸停抬升（`data-hot`），其他每根柱都變暗（`data-dim`，大約 0.45 不透明度）。宿主從 `hover` 事件接上它；`null` 不畫配對。

分桶的 `icon` 用標記取代它可見的 x 標籤——超船星號——從 24 單位的 lucide 盒定位到一個 12 單位的標記，居中在標籤的視覺中心上。無障礙字串仍用分桶的 `label`。

兩種形態之間已記載的差異：

- **`select` 沒有被鏡像。** Vue 的柱是各自可點擊的 `<path>` 並發出 `select(index)`；鏡像的標記住在一團不透明的 `dangerous_inner_html` 裡，Rust 監聽器掛不上去，所以鏡像不提供一個永遠發不動的 `on_select`。每根柱都保留 Vue 的 `data-hint` / `aria-label` / `tabindex="0"`，所以宿主可以自己按分桶索引做委派。
- **`formatValue` 是 `Callback`。** Vue 取普通函式；鏡像取 `Option<Callback<f64, String>>`，而 `None` 重現 Vue 的預設。
- **屬性穿透沒有被鏡像。** 鏡像的根是無作用的 `display: contents` 宿主，不是 Vue 的 `<svg>` 根，所以傳給 `<BarChart>` 的 `class` / `style` 沒有地方落。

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

Vue 卡片是互動的那一個：懸停、聚焦或點擊柱時，由宿主寫入 `activeIndex`，變暗配對跟著走。Rust 卡片是同一張圖表，配一個 `Callback` 格式化器——快照從不執行懸停，所以它畫的時候完全沒有配對。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

| 事件 | 負載 |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**屬性** — `BarChart`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## 無障礙

- svg 帶 `role="img"` 與 `aria-label`。沒有明確的 `ariaLabel` 時，名稱是把每個分桶以 `"{label} {formatted value}"` 接起來推導的，對少數幾根柱可用，對三十根則讀不下去——請傳真正的名稱。
- 每根柱都是帶 `tabindex="0"` 的 path，所以柱可以用鍵盤到達，每一根的 `aria-label` 就是它的提示。圖表的無障礙內容因此是各柱的總和，不是一個視覺結構——對平的序列而言這是正確的取捨。
- 因為 path 上的 `aria-label` 取代了 path 自己的內容，懸停提示**就是**無障礙名稱；宿主的視覺提示與其唸出的文字必須同步，這就是兩者來自同一個字串的原因。
- 變暗配對只有顏色與不透明度：`data-dim` 把柱的不透明度降到約 45%，沒有無障礙對應物，所以螢幕閱讀器不管有沒有配對作用中，聽到的標籤都一樣。
- 軸與 x 標籤是同一個 `<svg role="img">` 裡的文字節點，意思是螢幕閱讀器取的是圖片的名稱，而**不會**走過個別文字節點。不要依賴軸標籤被播報。
- Vue 的柱會回應點擊上的 `select`；兩種形態都沒有提供「啟用這根柱」的鍵盤等價操作，所以只能點的下鑽是純指標的。

## 相關元件

- [DonutChart](./donut-chart.md) —— 同類彙總的佔比圓環。
