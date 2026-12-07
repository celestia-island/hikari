---
title: 捲動容器
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer 捲動容器

`HkScrollContainer` 是函式庫的捲動宿主：一個把預設插槽變成表面唯一捲動區的盒子，以覆蓋外觀取代原生捲動條，並感知活的捲動幾何，好讓宿主掛在邊緣的任何東西——淡出、光暈、停靠、回到頂部訊號——都能對它反應。任何內容長過盒子、而周圍版面不得移動的地方，都用它。

- 內容體在自己的外觀裡捲動的卡片，請用帶 `scrollable` 的 [HkCard](./card.md)；那裡捲動歸卡片。
- 要把工具列或步驟頁首釘在邊緣、讓內容從底下捲過，請把它放進這個容器裡的 [HkScrollPin](./scroll-pin.md)，而不是放進絕對定位的包裝。
- 要為正在捲動的清單命名可見的列帶，請把內容包進 [HkScrollProgressDock](./scroll-progress-dock.md)。
- 邊緣淡出與光暈由 [HkEdgeGlow](./edge-glow.md) 繪製；`fade` 或 `overflowGlow` 開著時這個容器替你掛載它。

## 匯入

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

本頁只記載 Vue 實作：`packages/components/src` 不附 Rust 捲動容器，所以下面每個範例都是 TSX。

## 軸、溢出與淡出

`axis` 選捲動方向——`vertical`（預設）、`horizontal` 或 `both`。容器把每個軸上感知到的溢出寫到根上，作為 `data-h-overflow` / `data-v-overflow`，各為 `none` / `start` / `end` / `both` 之一，所以宿主能用純 CSS 為邊緣可負擔性設定樣式。感知使用 1px 死區，所以次像素版面永不被回報為溢出。

`fade` 在內容仍藏著的側邊遮罩視窗區。`fadeDistance`（預設 96）是亮帶從硬切逐漸加深到滿帶所經歷的隱藏距離像素，所以拉動條帶會讓尾端淡出變強，捲回去則減弱；`0` 或負值退化為二元形狀，任何亮的邊緣直接跳到滿帶。

容器需要來自上下文的受限盒子——網格拉伸、max-height、flex 父層——否則沒有東西可捲。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

水平範例是覆蓋捲動條與行內軸淡出所為而存在的案例：一條比盒子寬的條帶。`align="center"` 在那裡也合法，並將放得下的內容置中，而溢出的內容回落到行內起點——那是 `justify-content: center` 給不了的安全置中，因為它會裁切而不是捲動。

## 停靠、選擇提示與溢出光暈

三個選項搭那個感知。`overflowGlow` 點亮仍藏著內容的實體邊緣並呼吸，用於移除原生條但仍必須說「還有更多」的表面；當符合 `selectionSelector`（預設 `aria-current`、`aria-selected="true"` 或 `.is-active`）的後代落在可見帶之外時，`selectionHint` 點亮上或下邊緣。兩者都把共用的 [HkEdgeGlow](./edge-glow.md) 繪製器掛成根的不捲動子節點，那就是為什麼那條帶永不隨內容捲走。

`dockTop` / `dockBottom` 插槽持有內容捲動時保持釘住的停靠：預設 `dockMode="pin"` 下停靠是視窗區的不捲動 flex 兄弟，所以視窗區縮掉它的高度，而剩餘的視窗高度在短內容下方顯示。`dockMode="ride"` 改把底部停靠掛進流裡、在內容之後，藏在一塊正好等於實測停靠高度的區塊間隔之後——短內容直接把停靠拖在自身下方，長內容在捲動末端得到同樣的空氣。ride 在 `axis="horizontal"` 時被忽略，而它與 `autoFollow` 一起被記載為不受支援。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

釘住的停靠是 flex 兄弟：你給容器的盒子就是整個表面，停靠從裡面取自己的高度，而內容在剩下的部分捲動。`dockFade` 預設開並套用於釘住的停靠：捲動中途底邊在它底下溶解，最後一列貼齊後那條帶退場，所以停住的清單不會永久被陰影壓著。

## 鍵盤、命名與暴露的 API

`keyboardScroll`（預設開）讓視窗區可聚焦（`tabindex="0"`）並處理方向鍵、PageUp / PageDown、Home 與 End——但只在視窗區自己持有焦點時，所以內層 input 或按鈕保有自己的鍵。按著修飾鍵就退出，所以 IME 與瀏覽器縮放不受影響。`scrollRole` 與 `scrollLabel` 為視窗區命名；正在串流的內容請用 `region` 這類非即時角色，因為 `log` 與 `feed` 會播報每個附加的行。

元件暴露命令式表面：`scrollTo`、`scrollToElement`、`scrollToEnd`、`scrollToStart`、`getScrollElement`、`getScrollTop`、`refresh`、`getOverflow`、`isNearEnd`、`recheck` 與 `backTopVisible` ref。視窗區進入垂直末端閾值內時，`approachEnd` 加 `approachDistance` 發出 `approachEnd`——無限載入鉤子。兩者都是互動功能，所以這裡沒有靜止範例。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## 無障礙

- 視窗區預設可聚焦（`keyboardScroll`），那才是鍵盤使用者能到達捲動區域的原因；關掉它是以合規換少一個 Tab 停靠點。
- `scrollRole` 與 `scrollLabel` 是視窗區的 aria 表面。兩者都沒有的可捲動區域是無名的：請給持有不同內容的捲動區域 `scrollRole="region"` 與 `scrollLabel`，好讓它出現在螢幕閱讀器的地標清單裡。
- 持續生長的內容請偏好非即時角色。`log` 與 `feed` 帶隱含即時語意，會把每個附加的行在到達時讀出來。
- Home 與 End 跳到視窗區的起點與終點而不改變焦點，所以捲動位置可能移動而鍵盤焦點留在原處。
- 覆蓋捲動條是外觀；區域的捲動仍是瀏覽器自己的，所以鍵盤或螢幕閱讀器使用者永不被繪出的條擋住。

## 相關元件

- [HkScrollPin](./scroll-pin.md) —— 這個容器視窗區裡的黏性內容，帶空白契約。
- [HkScrollProgressDock](./scroll-progress-dock.md) —— 命名視窗區裡清單可見列帶的藥丸。
- [HkEdgeGlow](./edge-glow.md) —— 這個容器為 `fade` 與 `overflowGlow` 所掛載的共用邊緣繪製器。
- [HkCard](./card.md) —— 自己捲動內容體的較小表面。
