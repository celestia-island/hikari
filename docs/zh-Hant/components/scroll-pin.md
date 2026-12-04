---
title: ScrollPin 捲動釘住
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin 捲動釘住

`HkScrollPin` 是帶空白契約的黏性內容：插槽騎在最近具標記捲動宿主的一邊、永不捲走，而宿主的內距隨它旅行，所以釘住的工具列或步驟頁首保有呼吸空間，而不是貼著上方的頁首。它是普通的 `position: sticky` 包裝——那就是它渲染的全部，加上決定空白從哪裡來的契約。

- 捲動區域本身請用 [HkScrollContainer](./scroll-container.md)；這個元件是你放進去的東西。
- 要在捲動清單上漂浮藥丸或停靠，那是 [HkScrollProgressDock](./scroll-progress-dock.md)，不是釘住。
- 屬於卡片而不是捲動區域的頁首，卡片自己的頁首插槽才是正確位置。

## 匯入

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

本頁只記載 Vue 實作：`packages/components/src` 不附 Rust 捲動釘住，所以下面每個範例都是 TSX。

## 側邊

`side` 是要釘住的捲動宿主那一邊：`top`（預設）、`bottom`、`left` 或 `right`。垂直捲動器釘上與下，水平釘左與右；與宿主宣告軸矛盾的側邊在開發環境給警告而不是執行期錯誤，所以不符在建造期間保持可見。

釘住必須坐在宿主的捲動流裡——不在 `position: absolute` 或 `position: fixed` 祖先裡，也不在它與宿主之間 `overflow: hidden` 祖先的後面，那會破壞黏性。層疊替你處理：釘住浮在捲動內容之上，而宿主可經由 `--hk-scroll-pin-z` 或 `z` prop 重調那一層。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## 策略

`strategy` 決定誰擁有宿主為內容保留的空白：

- `auto`（預設）讀宿主：自己繪製內縮的宿主（帶 `data-pad-cover` 屬性並宣告相符的 `--hk-scroll-pad-*` 值）解析為 `offset`；其他每個宿主解析為 `bleed`。
- `offset` 停在宿主宣告的內縮線，讓宿主繪製釘住上方或下方的區域，所以捲過的內容消失在空白之下而不是從縫裡透出來。
- `bleed` 把宿主流內內距吸進釘住自身（內距加負邊距），所以釘住自己的背景畫過內距區，而空白隨釘住的內容旅行。那只對邊界釘住安全——頂部 bleed 釘住必須是捲動內容的第一個元素，底部 bleed 釘住是最後一個——否則負邊距會與前一個兄弟重疊。
- `none` 是貼齊邊緣的普通 sticky 元素，用於沒有宣告內距的宿主，或選擇退出契約的消費者。

解析出的策略寫到根上作為 `data-strategy`，所以樣式表有一個開關可鍵。解析在掛載時跑一次：換宿主的釘住必須由消費者重新給 key。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

上面兩個釘住都坐在捲動內容的邊界，那就是為什麼 `bleed`——在不自繪內縮的宿主上 `auto` 所解析成的策略——對它們合法。流中間的工具列應該給 `strategy="none"`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## 無障礙

- 釘住不加自己的角色、名稱或 Tab 停靠點：它是包裝。落進去的任何東西保有自己的語意，所以釘住裡的工具列仍是工具列，而釘住的內容在閱讀順序裡仍可達。
- 黏性內容留在版面放它的地方，所以 DOM 順序就是閱讀順序：作為捲動內容第一個子節點的釘住，在無障礙樹裡與畫面上都先於它所漂浮其上的每個東西。
- 黏住時蓋住內容的釘住列只是視覺覆蓋；它底下實際內容仍在樹裡，所以螢幕閱讀器使用者不捲動也能讀完整清單。
- 宿主未標記或側邊與宿主軸矛盾時，元件在開發環境警告。兩個警告都指向真實的可用性失敗——沒有空白契約的釘住貼得死緊，而垂直捲動器上的水平釘住永不黏。
- 這裡沒有東西持有監聽器，所以卸載不需要拆卸，釘住也不留狀態。

## 相關元件

- [HkScrollContainer](./scroll-container.md) —— 這個釘住所黏於其視窗區內的具標記捲動宿主。
- [HkScrollProgressDock](./scroll-progress-dock.md) —— 停在視窗區邊緣的列帶藥丸。
- [HkEdgeGlow](./edge-glow.md) —— 繪出的邊緣帶，用於藏起而不是黏住的內容。
- [HkCard](./card.md) —— 自己的頁首是捲動內容體上方固定列的卡片。
