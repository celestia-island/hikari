---
title: Mermaid 圖表
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram Mermaid 圖表

`HkMermaidDiagram` 把 mermaid 原始碼字串渲染成真正的圖表：解析產生一個已排版的節點與邊模型，而模型畫在函式庫的畫板表面上——一個可平移縮放的世界攝影機、選填的小地圖與縮放控制。它屬於 markdown 編輯器複合元件，因為 [MarkdownRenderer](./markdown-renderer.md) 為 ` ```mermaid ` 圍欄掛載它。

元件從不捆綁解析器。想要圖表的宿主在 `globalThis.hkMermaidParser` 上安裝引擎——正是經由 `globalThis.hljs` 提供語法高亮的同一慣例——而第一方引擎在 `@celestia-island/hikari/mermaid` 子路徑後面可用。沒有引擎、解析失敗或不受支援的圖表型別時，原始碼回落到普通代碼區塊：永遠不是壞掉的表面。

本頁**僅限 Vue**：`packages/components/src` 不宣告 `#[component] pub fn MermaidDiagram`，所以它沒有 Rust 快照。下面每個範例都是 TSX 圍欄。

### 何時使用

- 當宿主擁有自己渲染的 mermaid 原始碼時直接用它——設計文件、架構視圖——而不是在 markdown 內容裡。
- 在 markdown 裡，你經由渲染器免費得到它；你只需要知道宿主必須註冊什麼。
- 攝影機、縮放階梯與小地圖是畫板的契約，所以互動詞彙與 [Board](./board.md) 相同；本頁只涵蓋圖表專屬的部分。

## 匯入

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` 是原始 mermaid 文字，也是唯一必填輸入；元件在每次變更時解析它。引擎註冊表不是響應的——請在啟動時、第一次內容體渲染之前註冊，就像宿主為 `hljs` 接線那樣——所以在引擎存在之前掛載的圖表會停在載入狀態，直到引擎模組安定，然後自行解析。

## 來源、引擎與回落階梯

解析經由 `getMermaidEngine()` 執行，它讀那個全域。結果是要嘛已解析的文件（節點、邊、類別、註記、子圖），要嘛解析失敗的 `null`，要嘛因為引擎還不在的 `null`——而後兩者刻意被區別對待。引擎模組仍在載入時，元件顯示轉圈而不是原始碼；顯示原始文字會是對一個即將出現圖表的不誠實預覽。只有**已安定**的失敗才回落到代碼區塊。

回落真的觸發時，它渲染成帶原文的裝框（或不裝框）註記，所以內容永不丟失——讀者看到原始碼而不是空盒。

引擎是非同步載入的，所以響應式 epoch 在它安定後重跑解析；沒有那個，第一次解析會把失敗永遠快取起來。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## 它所畫在其上的畫板

已排版的模型變成畫板節點與邊：形狀帶自己的輪廓繪製器——圓角盒、菱形、藥丸、副程式、圓柱、六邊形、平行四邊形、梯形、旗幟與雙圓——而邊帶它們的樣式、錨點、虛線、箭頭與標籤，包含類別多重度。邊的墨色設為主色的 62% 而不是畫板低調的預設，因為圖表的邊*就是*它的內容，必須與節點框線落在同一個可讀帶裡。

`height: "auto"`（預設）用版面建議的高度，由 `maxHeight`（預設 `40vh`；`"none"` 退出）封頂。明確的數字或 CSS 長度兩者都取代。預設刻意可讀：高的圖形以 50% 地板平移，而不是自動貼合成不可讀的縮圖，而 `fitCap: 1` 讓小圖表不被放大超過自然尺寸。

`framed`（預設 true）給獨立圖表自己的框線；嵌入式卡片傳 `false`，好讓外層卡片擁有唯一的框。`grid` 預設關閉——圖表不是地圖。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## 外觀、互動與它的兩個宿主

`interactive` 閘控畫布手勢——拖曳與滾輪縮放——而節點輕觸兩種情況都仍運作。`minimap` 開啟畫板的完整總覽（節點圖、即時視窗區矩形、平移手勢與縮放控制）；`minimapCollapsible` 讓那張圖收合成標準圖示按鈕，而 `minimapFitReserve` 讓預設攝影機不把節點停在總覽底下。

縮放治理是百分比階梯而不是抽象尺度：`minZoomPercent`（50）、`maxZoomPercent`（200）與 `zoomStepPercent`（5）是各階，而 `fitCap`（1）是自動貼合的上限。

有兩個進入方式，而它們不同。**獨立**時，宿主掛載這個元件並擁有每個 prop。**在 markdown 裡**，[MarkdownRenderer](./markdown-renderer.md) 為每個 ` ```mermaid ` 圍欄以 `minimap: false` 與 `interactive: true` 掛載它——報告 context 是總覽只是噪音的窄閱讀窗格——而它在重新解析遇到位元完全相同的圍欄時**重用**已掛載的圖表，所以串流內容不會讓成長中段落上方的每個圖表重新排版。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## 無障礙

- 渲染出的圖表是 `role="img"`，無障礙名稱由圖表種類與它的第一行非註解原始碼組成（`mermaid graph diagram: graph TD`），所以螢幕閱讀器使用者得到圖片的識別，而代碼區塊不會被播報成一堆標籤。
- 載入狀態是名為「Loading mermaid diagram」的 `role="status"` 並含轉圈，所以等待被播報而不是以空盒出現。
- 回落是 `role="note"`，把原始碼放在 `<pre><code>` 裡，被播報為代碼並保持完全可讀——解析失敗退化成文字而不是什麼都沒有。
- 畫布是指標儀器：平移與縮放是拖曳與滾輪手勢，沒有鍵盤等價物，而小地圖提供的縮放控制是有名稱的真按鈕（「Zoom in」、「Zoom out」、「Reset view」）。無法使用指標的讀者，仍可經由畫板的 DOM 標籤層把節點標籤當文字到達。
- 在 markdown 內容裡，圖表以它自己的子應用掛在渲染後的 HTML 內，所以它的標籤像任何其他內容一樣參與頁面的無障礙樹；渲染器自己的連結與圖表的節點是分開的啟動路徑。

## 相關元件

- [MarkdownRenderer](./markdown-renderer.md) —— 為 mermaid 圍欄掛載這個元件的渲染器，也是記載宿主需執行一次的引擎註冊的頁面。
