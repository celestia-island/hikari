---
title: 儀表環
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing 儀表環

`HkGaugeRing` 在選填的置中讀數周圍堆疊同心百分比環——最外圈在前。每個環是 `{ pct, color, trackColor }`，畫成其圓周的一段弧，所以 72% 的環是一條軌道，上面疊著 72% 的掃掠。它是「這個數字有多滿」的表面：配額使用、預算花費、快取命中率、任務進度。

- 當少數幾個相關佔比屬於一組、而單獨一個數字顯示不出你離天花板多近時用它。那些佔比應該共用一個軸——通常是 100% 表示「用完」的單位。
- 單一線性量是進度條；把一個總量拆成幾部分是 [DonutChart](./donut-chart.md)；隨時間變化的值是 [TrendChart](./trend-chart.md)。
- Rust 形態是同一個元件，多一個便利（`rings` 為 `None` 時的 `pct` / `color` / `trackColor`），且沒有掛載動畫。

## 匯入

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

Vue 形態是 `HkGaugeRing`；那裡 `rings` 是必填的。Rust 函式是 `GaugeRing(GaugeRingProps { … })`，`rings` 是 `Option<Vec<GaugeRingData>>`：`None` 取單環便利，`Some(vec![])` 重現 Vue 的「完全沒有環」。在 `rsx!` 裡其他每個 prop 都可以省略，並取 Vue 的預設。

## 圓環、半徑與環數上限

圓環由外往內排。第一個半徑是 `(size - strokeWidth) / 2`；每個後續環往內退 `strokeWidth + gap`，而迴圈在下一個半徑會小於半個筆寬時**停止**——小儀表會默默畫出比你傳的少的環，而不是讓它們重疊。`size` 是外徑，而根在兩側都正好是 `size × size`。

`pct` 只在上端夾限（`Math.min(pct, 100)`），所以 `120` 畫出滿環，而 `-20` 畫出負偏移——弧消失在軌道後面，而不是拋錯。那是兩側都出貨的行為，保留著而不是「修掉」。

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

中間那個環是兩種形態拼法不同的唯一地方：Vue 沒有單環簡寫，永遠傳陣列，而 Rust 的 `pct` / `color` / `track_color` 只在 `rings` 為 `None` 時被讀。第三個儀表刻意傳空陣列——`Some(vec![])` 就是 Vue 的 `rings={[]}`，一個帶讀數、沒有環的空框架。

## 中央讀數、尺寸與間隙

`centerValue` 是大標題（`.hk-gauge-ring-value`），`centerLabel` 是它下方的說明（`.hk-gauge-ring-label`）；兩者為空時都缺席，而兩者都空時整個中央區塊消失。沒有其他插槽——裡面有圖表的儀表，是宿主堆疊的兩個元件。

`strokeWidth`（預設 8）與 `gap`（預設 6）以 px 計，且不被 `size` 縮放，所以 44px 的儀表配三個環會依上面的環數上限用光空間。上面範例的尺寸就是對著這一點挑的：120px 的框架愉快地容納一個環，不是三個。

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

## 動畫，以及鏡像不帶的東西

`animate`（預設 true）是掃掠：Vue 以進度 `0` 渲染弧、下一幀經由動畫匯流排翻成 `1`，並在弧上保留 `0.8s` 的 `stroke-dashoffset` 過渡。`rings` 變更會重新踢起斜坡，所以新值是從零掃過而不是跳過去。

**[D]** Rust 鏡像沒有斜坡：它永遠傳已安定的 `1.0`，因為那裡的渲染趟不得持有響應狀態。`0.8s` 過渡仍在弧上發出，所以交出新 `pct` 的重新渲染會從它先前的偏移動畫；缺的只是從零開始的掛載掃掠。`prefers-reduced-motion` 由樣式表處理，兩側都是。

顏色在**行內 `style` 宣告**與 `stroke` 呈現屬性上都會搭載，兩種形態皆然。那是刻意的，且兩份原始碼都有記載：呈現屬性裡的 `var()` 引用不是每個引擎都會代入，而 Firefox 否則會丟掉宣告並畫出 `stroke: none`——一個看不見的環。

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

這一個的 Rust 卡片會是上面那個宣告式框架配固定 `pct`；快照沒有處理器可跑，所以成對範例留在前兩節。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**屬性** — `GaugeRing`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 標記裡任何地方都沒有角色，也沒有無障礙名稱：SVG 是裝飾圖，而讀數是兩個純 `div`。所以只有在宿主把百分比傳進 `centerValue` 時它才作為文字可達——值只活在弧裡的儀表是沉默的。
- `centerLabel` 在 DOM 順序裡排在值*之後*，所以螢幕閱讀器先讀「72%」再讀「Tokens used」。若閱讀順序要緊，請把名詞放進標籤前面（「used: 72」配 `centerValue="used"`）。
- 沒有東西可聚焦，也沒有東西能被聚焦進來：沒有鍵盤路徑、沒有提示、沒有懸停狀態。互動式配額控制項需要在它旁邊放真正的控制項。
- 軌道顏色是唯一把「環的其餘部分」與頁面分開的東西，所以請把範例所用的同一個 `trackColor`（`rgb(var(--color-text) / 8%)`）傳給為表面設定主題的宿主。

## 相關元件

- [DonutChart](./donut-chart.md) —— 一個總量拆成幾部分，當各部分要緊而不只是環有多滿時。
