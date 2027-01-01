---
title: 向量場
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` 把一個真實的嵌入向量畫成可比較的圖景：每個維度變成球體或立方體中的一點，再以固定的正交視圖把這套形狀投影到 canvas 2D 畫布上。

正數、負數與零值各自使用主題色，而點的大小與不透明度依 `|value| / max|value|` 分成八個等級，因此 768、1024、3072 維的列一眼就能看出差異。

- 圖下的說明文字由 `model` 屬性與維度數拼成（`"DeepSeek Embedding · 768 維"`），讓原始向量與模型標籤各歸其位。
- 給定維度數與 `shape` 後配置是確定的：沒有亂數，也不編造數值，所以同一個向量每次畫出同一張場。
- `null` 與 `[]` 顯示空狀態（在地化的「未嵌入」文案與虛線輪廓），`NaN` 或無限項會被略過且不計入統計。

## 匯入

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

這個元件只有 Vue 實作（沒有 Rust 對應物），同一個套件入口還匯出純函式 `vectorFieldStats`、`vectorFieldPoints`、`vectorFieldFrame` 以及別名 `HVectorField`。

## 欄位如何繪製

球體把 `n` 維中的第 `i` 維放在球面 Fibonacci 格點（Vogel 1979 的黃金角螺旋，Roberts 2018 再訪）上，立方體把它放在底數為 2、3、5 的三維 Halton 序列上（Halton 1960）；兩種視圖共用一套固定正交投影（偏航 45°，再俯仰 `atan(1 / sqrt(2))`），把立方體收進與球體相同的單位圓盤內。

- 數值不移動點的位置，只由正負號（負值、零值、正值三種顏色）與八檔幅度階梯表達，所以強的維度能壓在弱的維度上方保持可讀。
- 表格列可以用 `size={40}` 與 `:show-caption="false"` 掛一個 `HkVectorField`；詳情面板可以用更大的 `size` 並保留預設說明文字。
- 畫布讀取 `--hk-vector-field-ink-positive`、`--hk-vector-field-ink-negative`、`--hk-vector-field-ink-zero` 與 `--hk-vector-field-ink-frame`，因此繪製會隨明暗主題變化，不寫死顏色。

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

傳入 `vector={null}` 或 `vector={[]}` 時，得到虛線空輪廓與在地化的「未嵌入」說明，並且不會建立 `canvas` 元素。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## 無障礙

- 繪圖區是 `role="img"`，提供 `ariaLabel` 時把它作為無障礙名稱，否則使用在地化摘要：維度數、最小值、最大值、平均值與 L2 範數。
- 說明文字與摘要取自 hikari 的 11 套 `hikari::vectorField.*` 文案；宿主可以用 `ariaLabel` 覆蓋繪圖區名稱，並用 `formatValue` 格式化摘要數字。
- 畫布本身是 `aria-hidden="true"`，空狀態下說明文字也對輔助技術隱藏，因為繪圖區的無障礙名稱已經說明了「未嵌入」。
- 一列的所有維度共用一個畫布，所以幾十列、每列幾百到上千維也只會多出按列計的 DOM 節點；`ResizeObserver` 與監聽器清理把重繪限制在可見版面內。

## 相關元件

- [CalendarHeatmap](./calendar-heatmap.md) 展示隨時間變化的值網格；向量場是把同一想法用在單一向量各維度上。
- [GaugeRing](./gauge-ring.md) 用緊湊的單值讀數展示本元件在文字裡概括的那些統計量。
