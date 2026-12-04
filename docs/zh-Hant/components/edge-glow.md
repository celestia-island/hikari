---
title: EdgeGlow 邊緣光暈
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow 邊緣光暈

`HkEdgeGlow` 是函式庫唯一的邊緣光暈繪製器：一條羽化的漸層帶，沿著它已定位父層的一邊或多邊鋪開。捲動表面用它說明內容仍藏在某一邊之外；任何其他會裁切的東西——圖表、輪播、固定頁首——都可以直接掛載它，而不必重新撰寫同一套偽元素配方。

- 捲動區內的這條帶通常替你掛好了：[HkScrollContainer](./scroll-container.md) 為 `fade` 與 `overflowGlow` 畫它。
- 這不是遮幕：帶貼著邊並向內淡出，它從不讓整個表面變暗或結霜，所以蓋在一切前面的覆蓋層是另一個元件。
- 分隔兩個區塊而不是溶解一條邊的細線是規則，不是帶——請用 [HkDivider](./divider.md)。

## 匯入

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

本頁只記載 Vue 實作：`packages/components/src` 沒有 Rust 邊緣光暈，所以下面每個範例都是 TSX。

## 邊

`edges` 取實體邊——`top`、`bottom`、`left`、`right`——從不是邏輯的行內或區塊邊。那是刻意的：需要繪製器的消費者是捲動可負擔性，而捲動容器已經自己解出書寫方向，並在推導各帶的同一趟裡，把感知到的行內起點與終點對映到實體邊，所以在這裡用邏輯邊會讓元件與它所繪製的幾何不一致。

預設點亮閱讀流程的兩條水平邊（`top` 與 `bottom`）。各帶以標準的 `top`、`bottom`、`left`、`right` 順序渲染，不論呼叫方怎麼列，好讓 DOM 跨渲染穩定。空陣列掛載無作用的根而不帶任何帶，這正是讓功能在不卸載繪製器的情況下切換它的帶的方式。

根是 `position: absolute; inset: 0`，所以宿主必須已定位。請把它掛在那個已定位祖先的最後一個子節點——通常在捲動視窗區之後——好讓它畫在內容之上。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## 尺寸、羽化與顏色

`size` 是從邊向內量的帶厚度，`feather` 是帶的兩端行內側溶解多遠；兩者都預設為共用的 `--space-24` token，而 `feather: "0"` 恢復硬邊的帶端。`color` 是漸層在邊緣的墨色——它向內淡成透明——預設為主色 token 的 32%，那是設定側軌出貨的輕重。

每個旋鈕都是 CSS 值空間裡的純字串，所以常見形式是消費者自己的變數、以函式庫值作為回落：宿主設 `var(--my-glow-size, var(--space-24))`，就能從樹上任何地方為這條帶設定主題。端點羽化是遮罩而不是第二個漸層，那讓幾何在沒有遮罩合成的引擎上也保持精確。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## 動畫與層疊

`animate` 加上共用的呼吸——不透明度在 2.6 秒內於 0.62 與 1 之間來回擺動，一個無限的 CSS 迴圈。它預設關閉是刻意的：靜態帶是狀態提示（「被選的那一列在這一邊之外」），而會脈動的提示把注意力引到錯的東西；會動的帶則是環境外觀（「這條條帶捲動時，這一邊之外還有內容」）。

繪製器只是裝飾：它是 `aria-hidden`、`pointer-events: none`，不持有可聚焦內容，也沒有自己的版面。它的 `z-index: 2` 讓它待在必須保持互動的覆蓋捲動條外觀（10）與跳回按鈕（11）之下，而迴圈在宿主的動畫匯流排上註冊，所以全域動畫開關會暫停它，`prefers-reduced-motion: reduce` 也一樣。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## 無障礙

- 繪製器在自己的標記裡就是 `aria-hidden="true"`，所以它對無障礙樹沒有任何貢獻：沒有名稱、沒有角色、沒有播報。螢幕閱讀器使用者永遠不會被告知內容藏在某一邊之外。
- 那意味著光暈在視覺上傳達的資訊沒有無障礙對應物。若「還有更多」對鍵盤或螢幕閱讀器使用者要緊，捲動區自己的 aria 表面才是承載它的地方——[HkScrollContainer](./scroll-container.md) 的具名區域，或宿主渲染的狀態行。
- `pointer-events: none` 讓這條帶不吞掉它重疊到的任何東西上的點擊，所以邊緣帶永遠不會成為它底下內容的死區。
- 呼吸迴圈在 `prefers-reduced-motion: reduce` 下與宿主的全域動畫開關下都會停用；靜態預設從不動。

## 相關元件

- [HkScrollContainer](./scroll-container.md) —— 為淡出、選取提示與溢出光暈掛載這個繪製器。
- [HkScrollPin](./scroll-pin.md) —— 另一個邊緣可負擔性：留下來而不是溶解的內容。
- [HkDivider](./divider.md) —— 細線規則，用於硬分隔。
- [HkCard](./card.md) —— 被裁切框架通常坐在其中的帶框線表面。
