---
title: 矩形樹圖
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap 矩形樹圖

`HkTreemap` 是家族原生的 squarify 矩形樹圖：DOM 繪製的格子，沒有圖表函式庫，沒有 `<svg>`。格子以 squarify 演算法（Bruls / Huizing / van Wijk）排版，好讓組合讀成面積——最大的葉節點是最大的盒子，而每個盒子只要有空間就帶它的標籤與佔比。

閱讀順序是階梯而不是切斷：高的格子顯示標籤、值與佔比；較矮的只顯示標籤；太小放不下文字的格子維持沉默的色塊，其提示帶完整描述。視覺隱藏的摘要與懸停提示永遠描述每個葉節點，不論畫面上放得下什麼。

- **互動**版——點群組鑽進去、平移縮放、麵包屑——是 [TreemapStage](./treemap-stage.md)。本頁是靜態圖表；那一頁是你操作的表面。
- 是比例而不是階層的組合是 `DonutChart` 或 `BarChart`；矩形樹圖把面積記到樹上。
- Rust 形態 `Treemap` 與 `TreemapStage` 共用版面核心——字面上是 `data::treemap` 裡同一批純函式——並在三個已記載的地方與 Vue 不同（量測、提示、格式化器）。

## 匯入

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` 是 barrel 為這個模組的預設匯出（`HkTreemap`，別名 `HTreemap`），而它也匯出宿主需要的兩個型別：`HkTreemapNode` 與 `HkTreemapValueFormatter`。`Treemap` 是 crate 根的普通函式 `Treemap(TreemapProps { … })`，而 `TreemapNode` 是 crate 根名字，**不在** prelude（`TreemapProps` 在）。

## 節點模型

節點是 `{ id, label, value, color?, children?, labelItalic? }`。**`children` 清單非空的節點是群組**：它自己的 `value` 永不被信任，那從它的後代推導，所以傳 `0` 讓版面去加葉節點。沒有子節點的節點是葉節點，而它的 `value` 就是它的面積。

`color` 是選填的不透明 sRGB 顏色——`#rgb`、`#rrggbb`、`#rrggbbaa`、`rgb()` / `rgba()` 或 `hsl()` / `hsla()`。格子是 DOM 繪製的，所以理論上任何 CSS 顏色在渲染時都行，但標籤的對比墨色與圖例仍需可解析的具體值，所以無法解析或半透明的顏色回落到繼承的調色板色。解析器在 Rust 一側是嚴格的（像 `"10x"` 這樣帶尾垃圾的字串解析不了並回落，而 JavaScript 的 `parseFloat` 會截斷它）。

`labelItalic` 標記一個明確**未知**或未歸屬的桶——它以斜體渲染標籤，好讓盒子不讀成普通類別——而它由後代繼承。

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

上面的 `api` 群組**刻意**宣告 `value: 0`：它的真實權重（64）來自兩個子節點，而圖例仍印 `api 64 (64%)`，因為版面推導總量。兩張卡片依建構都是 480px 寬——Vue 卡片傳 `height={240}` 並讓圖表量自己的寬度，Rust 卡片被明確告知 `width: 480.0`，那就是下面的量測差異。

## 版面、圖例與階梯

圖表在一個座標空間裡畫一份平鋪的格子清單：群組貢獻一個顏色**底板**（群組的填充，`aria-hidden`）、一個**頭帶**（封頂 22px，帶群組標籤加它的值與佔比）然後它的子節點，依繪製順序騎在底板上。深度順序就是繪製順序，所以巢狀格子不需要 z-index 記帳。

`showLegend`（預設 `true`）在圖表上方畫分類圖例條：每個**可見葉節點**一個條目，帶色塊、標籤、值與百分比。`emptyText`（預設「No data」）是空狀態。`valueFormatter` 是 `(value: number) => string`；沒有它時預設是 `String(value)`——鏡像拼作 `Option<Callback<f64, String>>` 而 `None` 正是同樣的預設。

階梯依格子的繪製寬高對固定地板逐格計算（標籤最小寬 24px，值與佔比 56×40）。所以更大的盒子揭露更多，而中繼行永遠讀 `value · percent`。

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

斜體桶是這一對的重點：`unattributed` 在格子與圖例都以 `hk-treemap__label--unknown` 渲染，所以一個明確「我們不知道這是誰」的桶永不讀成名為「unattributed」的普通類別。格式化器是兩側在程式碼上分道的地方：Vue 是函式 prop，Rust 是 `Callback<f64, String>`——同樣輸出，不同管路。

## 量測、提示與數字文字

比較兩種形態時有三個差異要緊，三者都是結構性的而不是外觀的。

- **Rust 沒有量測 API。** Vue 量圖表元素（`ResizeObserver` → `clientWidth` / `clientHeight`）並排版進量到的盒子，所以圖表是響應式的並填滿父層。鏡像沒有這種 API：它把畫布盒子當 `width` / `height` props 接收（預設各 320）並把 `height` 寫到 `.hk-treemap__body` 上。宿主必須傳它實際渲染的寬度，否則格子會被排進錯的矩形。
- **Rust 沒有逐格提示。** Vue 把每個格子包進 `HkTooltip`，其包裝**就是**絕對格子框架，所以懸停盒子顯示浮動描述。鏡像 `Tooltip` 沒有 `style` prop 且包裝是 `position:relative`，所以它無法當那個框架；鏡像改把同樣的提示文字放進每個格子的原生 `title`。資訊相同，呈現是平台的。
- **`summary_id` 變成宿主關注。** Vue 以 `useId()` 配置視覺隱藏摘要段落的 id，逐實例唯一且 SSR 安全。鏡像預設字面的 `hk-treemap-summary`，所以除非宿主傳不同的 `summary_id` 值，**一頁上兩個矩形樹圖共用一個 id**——而重複 id 意味著兩個圖表的 `aria-describedby` 都指向第一個段落。請每張圖表傳一個。

數字文字在邊界也不同：`toFixed(1)` 以半遠離零捨入、Rust 的 `{:.1}` 以半到偶數捨入，而 `1e21` 印法不同。圖表所帶的普通值兩者相符；精確中點的百分比可能不符。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**屬性** — `Treemap`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## 無障礙

- 圖表區域是單一 `role="img"`，由 `ariaLabel` 命名（預設「Treemap」），而有資料時它 `aria-describedby` 隱藏摘要段落。所以螢幕閱讀器使用者得到圖表名稱與每個可見葉節點的完整文字描述——`api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)`——而不是必須走過幾十個無標籤盒子。
- 每個繪製格子也帶自己的 `role="img"` 與 `aria-label`（`label: value · percent`）加上相符的 `title`。因為父層區域已經是帶描述的圖像，這些巢狀名稱對螢幕閱讀器大多多餘而對指標懸停有用；它們無害，不是承重的。
- 群組的顏色底板是 `aria-hidden="true"`——它是子節點背後的填充，不是內容。
- `labelItalic` 標記**只是視覺的**：標記與無障礙名稱裡都沒有東西說「未知」。若那個區別要緊，請放進標籤文字（「unattributed」），如上面的範例。
- 可見圖例是標籤作為文字的 `<li>` 條目的普通 `<ul>`；它可讀而它的色塊是 `aria-hidden`。它重複摘要的資訊，所以螢幕閱讀器兩次遇到同樣的數字——接受它，或在摘要是你唯一想要的描述時設 `showLegend={false}`。
- 顏色是宿主的輸入，而墨色從每個實心底板自己的亮度推導（WCAG 對比），當白與家族近黑都過不了 AA 時回落到純黑。**半透明**顏色不被量測——它回落到主題的文字 token——所以低 alpha 填充仍可能產生低對比標籤；請傳不透明顏色。
- 靜態圖表裡沒有東西可聚焦：沒有格子是按鈕、Tab 順序不加停靠點，也沒有鍵盤方式到達特定格子的提示。那正是 [TreemapStage](./treemap-stage.md) 存在的原因——它的格子是真按鈕。

## 相關元件

- [TreemapStage](./treemap-stage.md) —— 互動手足：同樣的版面核心，帶下鑽、平移縮放與可用鍵盤啟動的格子。
