---
title: 趨勢圖
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart 趨勢圖

`HkTrendChart` 在滾動時間窗上畫帶標籤的時序——元件稱它們為*筆*——並帶選填的警報閾值導引。每筆是 `{ label, data: [{ time, value }], thresholds? }`，而每個閾值群組是 `hh` / `h` / `l` / `ll`，以警報色的虛線與點線水平導引畫出。

- 當問題是「這個指標現在在做什麼」時用它：CPU、延遲、佇列深度、請求率。視窗是最近 `timeWindowMs`（預設五分鐘），不是整段歷史。
- 它是**無相依**的：沒有 ECharts、沒有畫布、沒有量測 API、沒有動畫。元件是手繪的宣告式 SVG 子樹，所以首繪*就是*完成的帧——快照與活圖表是同樣的標記。
- 單一視窗上的分類拆解是 [DonutChart](./donut-chart.md)；跨類別的長條比較是 `HkBarChart`。兩者都不帶時間軸。

## 匯入

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

Rust 形態是普通函式 `TrendChart(TrendChartProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；沒有 `pens` 的圖表渲染空框架。整個投影兩側都住在純函式裡——`data::trend_chart` 的 `trend_geometry`、`trendGeometry.ts` 的 `trendGeometry`——而渲染層只串接字串。

## 筆、樣本與滾動視窗

一個樣本是 `{ time: epochMs, value }`，而一筆的樣本假定依時間升序；元件什麼都不排序。視窗兩端都閉合，`now - timeWindowMs … now`，更舊或更新的都在投影前丟掉。落在同一 x 的樣本仍畫真實線段，所以密集序列是一條折線，而只有一個樣本的序列什麼都不畫（折線需要兩個點）。

`now` 在**兩側都是 prop**，而它是元件裡唯一的時鐘。省略它，視窗凍結在跨所有筆的最新樣本，那讓無法分辨的渲染可重現；傳時間戳，視窗就在那裡結束。非正的 `timeWindowMs` 把視窗塌成一個瞬間而不是除以零。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

兩側都不畫圖例：筆的*標籤*在資料裡攜帶但永不繪出，所以宿主自己寫鍵（TSX 卡片在框架下方用一個小清單做）。那兩側都是刻意的，不是樣式缺口。

## 閾值導引

一筆的 `thresholds` 物件最多持有四個值：`hh` 與 `ll` 是虛線極值、`h` 與 `l` 是點線軟限。每個存在的值變成它投影 y 上的一條水平線，在筆**之前**畫，所以筆在其上保持可讀。顏色是固定的，不是主題化的：`hh` 與 `ll` 是 `#FF1744`、`h` 是 `#FF6D00`、`l` 是 `#FFD600`——元件從它所取代的 ECharts 建置繼承的警報階梯。

`showThresholds`（預設 `true`）是它們全部的終止開關。顯示值範圍之外的閾值被裁掉，不是夾限到邊緣，所以你跨不過的導引就單純不顯示。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## Vue 形態額外攜帶的東西

`HkTrendChart` 接受超出 Rust 鏡像骨架的選填 props：圖表層級具名 `guides`（帶左緣標籤的虛線層級線）、逐樣本點墨（`TrendPoint.fill` / `.hint`）、y 軸格線數字（`yAxisFormat` 加 `yAxisClearancePx` 碰撞規則）、基線 x 刻（`xTickCount` + `xTickFormat` + `xTickDomain`）、淡淡的背景 `grid`、可調的 `plotPadding` 畫框、階梯式 y 範圍（`yDomain` 配 `padToMultiple` / `minSpan` / `floorAtZero`）與 `preserveAspectRatio` 覆寫。**全部缺席時標記與 Rust 鏡像逐位元相同**——那就是為什麼上面成對的範例兩側看起來一樣。

`grid`（預設 `false`）只在軸附加項給出的刻度位置上畫淡淡的墨：橫線需要 `yAxisFormat`（三條——底、中、頂），豎線需要 `xTickCount` 與 `xTickFormat`。沒有刻度就沒有格線。

`plotPadding` 是 viewBox px 的內距映射 `{ top?, right?, bottom?, left? }`：省略的一側沿用整幅圖的既定邊距（上 30 / 右 20 / 下 40 / 左 50），所以緊湊卡片可以把高度花在繪圖區上，而不是繼承整幅圖的溝槽——`HkMetricCard` 傳的就是 `{ top: 4, right: 8, bottom: 20, left: 32 }`。

`xTickDomain`（預設 `"data"`）選擇 x 刻度覆蓋的範圍。`"data"` 保留舊規則：刻度均分在**已顯示**的樣本上，數量按現有樣本數截斷，所以只有一筆樣本時軸會塌縮。`"window"` 改為標註整個捲動 `timeWindowMs` 視窗，樣本一筆筆到達時刻度保持不動——每個標籤仍由 `xTickFormat` 格式化。

同樣的標記也可作為純字串而無須掛載 Vue：`renderTrendChartSvg(pens, options)` 從套件根匯出，所以宿主能內嵌靜態匯出或設為 `data:` URL。`trendGeometry`、`trendPenColor`、`trendWindowEnd` 與 `TREND_CHART_*` 常數也隨它匯出。

**[D]** Rust 鏡像停在那個共用框架：它只在 props 上記錄 `grid`、`plotPadding` 與 `xTickDomain` 而不實作，它沒有 `guides`、沒有點、沒有軸文字、沒有 `yDomain`、沒有 `preserveAspectRatio`，而它永遠在每條線下方渲染面積填充——Vue 的預設框架也一樣，所以基礎圖相符，但額外項只存在於 Vue 一側。宿主屬性穿透（`<HkTrendChart>` 上的 `class` / `style`）也僅限 Vue；Rust 圖表需要放置時請包進 `div`。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

上面的 `guides` 條目刻意行內寫而不是經 `TrendGuide[]` 標註：`HkTrendChart.tsx` 從自己的模組再匯出 `TrendGuide` 與 `TrendYDomain`，但 `packages/vue/src/index.ts` 停在那些兩個名字之前——`import { type TrendGuide } from "@celestia-island/hikari"` 今天是 `TS2305`，而 `TrendPen`、`TrendPoint` 與 `AlarmThresholds` 經 barrel 通過。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**屬性** — `TrendChart`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## 無障礙

- 根是**兩側**都沒有角色也沒有無障礙名稱的 `div`，而筆標籤永不渲染。螢幕閱讀器從圖表什麼都得不到，所以宿主必須提供文字替代：說明、`figure` / `figcaption` 對，或同樣數字的相鄰表格。
- 每個墨層都是裝飾：`<svg>` 帶等效 `aria-hidden` 的不可見性，只因為裡面沒有東西是文字——閾值導引、面積填充與折線是沒有無障礙內容的 path。
- 什麼都不可互動。沒有懸停讀數、沒有十字線、沒有提示、沒有鍵盤路徑；元件永不宣稱焦點。使用者必須詰問的圖表需要在旁邊發布數字。
- 顏色階梯（主題主色 → success → warning → error → info，依筆索引）與固定警報色是區分一筆與另一筆的唯一通道，所以一個框架上超過兩筆的宿主也應該用色相以外的東西區分它們。

## 相關元件

- [DonutChart](./donut-chart.md) —— 同樣無相依的 SVG 做法，用於佔總量比例的拆解而不是時間軸。
