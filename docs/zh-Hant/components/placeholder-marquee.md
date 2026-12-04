---
title: PlaceholderMarquee 佔位跑馬燈
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee 佔位跑馬燈

`HkPlaceholderMarquee` 是佔位文字放不進輸入框時的溢出策略。`marquee` 模式下，文字放得下時覆蓋層以隱形量測探針留在 DOM 裡，宿主輸入框顯示自己的原生佔位；文字一旦溢出，覆蓋層就變成可見，在裁切窗裡把文字並排渲染三次並循環平移那條條帶。`truncate` 模式則在容器邊緣硬切文字。

這個元件沒有 Rust 鏡像；它僅限 Vue。

- 帶單位選擇器的 token 預算是 [HkTokenInput](./token-input.md)；標籤欄位是 [HkTagInput](./tag-input.md)。
- 貨幣金額是 [HkMoneyInput](./money-input.md)。

## 匯入

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

元件只渲染覆蓋層；輸入框歸宿主，它監聽 `overflowChange`，並在那個邊緣把自己的原生佔位換成這個覆蓋層。

## 跑馬燈與截斷

`variant="marquee"`（預設）捲動溢出；`variant="truncate"` 對它加省略號。`text` 是佔位字串，而空的 `text` 完全不渲染。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## 速度與方向

`speed` 是條帶每秒移動的像素，預設 24。負速度向右捲（迴圈反播），而零速度把條帶停成靜態文字——非有限速度也一樣，它回落到預設速率。動態是純 CSS：一個註冊的無限 keyframe 動畫，其迴圈距離與時長住行內自訂屬性，每次幾何變更量一次而不是每幀量。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## 把它託管在輸入框裡

覆蓋層對幾何而不是打字反應：宿主元素上的 `ResizeObserver` 在每次尺寸變更時重新量，而 `text` 變更在下一繪製之後重新量。覆蓋層自己的邊緣停在宿主之後半像素——那個容差讓精確放得下保持靜態——而它暴露 `setActive(active)`，讓宿主在輸入框聚焦時停下條帶，以及 `measure()` 強制一趟量測。覆蓋層是 `aria-hidden`，所以它永不與輸入框自己的無障礙名稱相爭。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## 無障礙

- 覆蓋層是 `aria-hidden="true"`：佔位覆蓋文字，它永不成為欄位的名稱或描述。
- 捲動條帶只是視覺可負擔性；指標或鍵盤使用者照常讀欄位的 `placeholder` / `aria-label`。
- 動畫住在合成器上，而元件在宿主輸入框聚焦時停下它，所以它不在作用中的插入點底下跑；動畫 context 開關（`html[data-css-animations="0"]` 與 reduced motion）也會停下它。

## 相關元件

- [HkMoneyInput](./money-input.md) —— 規範十進位文字上的貨幣金額。
- [HkTokenInput](./token-input.md) —— 帶單位選擇器的 token 預算。
- [HkTagInput](./tag-input.md) —— 帶可搜尋目錄的排序標籤欄位。
- [HkTemplateField](./template-field.md) —— `{{ token }}` 填充模板的編輯器。
