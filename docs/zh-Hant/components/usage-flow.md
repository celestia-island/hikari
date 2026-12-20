---
title: 用量流向
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow 用量流向

`HkUsageFlow` 是三階段 Sankey——呼叫方 → 上游 → 模型——畫在一個用量視窗上，下方是每個已註冊模型的圖例表。它回答「流量去哪了」：哪個 key 驅動哪個後端進到哪個模型，以及哪些模型已註冊卻閒置。元件**依設計很笨**：宿主聚合列、挑指標（token、請求、成本）並提供語言字串；這個元件把已安定的數字排版。

- 在必須一次顯示跨三個已知維度分布的管理或主控台表面用它。版面與指標無關——同樣的列對任何量級都渲染。
- 緞帶以**目標**節點的顏色填充，所以一條流永遠讀成「流入那條棒」。
- 兩層拆解是 [DonutChart](./donut-chart.md) 加圖例；隨時間的值是 [TrendChart](./trend-chart.md)。這個元件擁有第三維。

## 匯入

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` 在這個版本**沒有 Rust 對應物**：crate 不附 `UsageFlow`，所以 Rust 頁面要嘛把數字渲染成表格，要嘛託管 Vue 島。下面一切都是 Vue 契約，而三節因此都是 TSX 圍欄。

## 列、名冊與版面框架

`rows` 是每個不同 `{ source, middle, target }` 三元組一個條目，指標作為 `value`。元件不聚合：你若把同一個三元組傳兩次，兩列都畫。值不是正數的列什麼都不貢獻，而**沒有**正數列的集合渲染空面容而不是沒有棒的軸。

`models` 是*完整*已註冊名冊。名冊順序固定每個模型的顏色槽，所以沒有流量的模型保住它的色塊並作為變灰的 `--idle` 圖例列出現在而不是消失。有流量卻沒有名冊條目的模型附加在名冊之後——圖表顯示發生了什麼，圖例顯示存在什麼。

`width` / `height` 是 SVG `viewBox`，以版面單位而不是 CSS 像素：圖表以 `preserveAspectRatio="xMidYMid meet"` 縮放到容器，而標籤文字在同一批單位裡定尺寸，所以宿主挑符合它的欄的寬度而不是追斷點。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

棒裡的標籤在棒太短載不了可讀文字時被丟掉（`labelVisible`），所以字串永不在密集尾部互相堆疊；`data-hint` 負載與圖例列仍命名那個節點。

## 收合長尾

`maxNodes` 封頂每欄節點並把尾部折進以 `othersLabel` 標示的一個桶——傳本地化字串（「Others」、「其他」）。上限夾限到至少 `2` 以及框架實際能堆疊的量，所以宿主無法要求放不下的版面。那個桶保普通節點形狀，所以它像任何其他節點一樣懸停提示並列進圖例。

`labelMaxChars` 是節點標籤以字元單位計的截斷預算，CJK 計二——混文字腳本的 key id 不會得到拉丁文的兩倍空間。懸停仍經由 `data-hint` 給完整字串。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

`maxNodes={2}` 時上游欄保住最大的兩條棒並把 `edge-apac` 折進「Others」；模型欄也一樣，而圖例仍列出全部四個已註冊模型與每個實際承載的流量。

## 數字、顏色與空面容

`formatValue` 格式化每個圖例數字與每個提示；省略它就用執行期語言的 `toLocaleString()`，那就是為什麼釘住語言的宿主傳自己的格式化器。圖例的百分比欄來自**未四捨五入**佔比上的 `formatFlowPercent`，所以列可以無漂移地重新加總。

`colors` 覆寫內建語意階梯（主題 token 運算式）。圖例色塊、棒填充與緞帶填充都讀同一個解析後的顏色，所以覆寫一次就夠。`showLegend={false}` 丟掉表格但保住圖表的無障礙名稱——那時回落到圖例自己的佔比摘要字串。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

傳 `rows={[]}`，元件換成 `hk-usage-flow--empty`：`emptyText` 行，加上有提供時的名冊表，所以「所有已註冊模型」仍可回答。那個分支把每列讀作 `0%` 與 `--idle`，那是誠實狀態，不是錯誤。 空態按圖表的寬高比預留佔位（即圖表在容器寬度下會佔據的面積），名冊圖例在其下方按需換行。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## 無障礙

- 有資料時，派圖式 `<svg>` 是 `role="img"` 並擁有無障礙名稱：有給 `ariaLabel` 時是它，否則是由圖例建出的佔比摘要（「sonnet 71%, embed 0%」）。逐棒的 `aria-label` 刻意缺席——`img` 角色子樹是呈現性的，所以它們會是死標記。
- 圖表下方的圖例表是真文字（帶標籤、值與百分比的 `ul` / `li` 列），而它**就是**無障礙拆解。除非宿主在別處渲染同樣的數字，請保持 `showLegend` 開著。
- 空面容裡根是帶 `ariaLabel`（或完全無名）的 `role="group"`，`emptyText` 在裡面；圖例列仍以 `0` 列出每個模型。
- 懸停提示搭 `data-hint`，家族慣例——沒有原生 `title` 氣泡也沒有圖表函式庫，所以沒有東西自己打開，也沒有東西鎖住焦點。
- 沒有東西可聚焦：沒有棒也沒有圖例列取焦點，所以鍵盤使用者讀表格，不是讀圖表。

## 相關元件

- [DonutChart](./donut-chart.md) —— 兩層佔比拆解，當第三維會比頁面能讀的更像圖表時。
