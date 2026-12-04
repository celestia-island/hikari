---
title: SkeletonList 骨架清單
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList 骨架清單

`HkSkeletonList` 是堆疊的載入佔位：一個清單形狀的列區塊，全部同高、以一個間隙分隔，在真列還在路上時畫出。它是用 [HkSkeleton](./skeleton.md) 建出的 Vue 側便利品，所以清單頁需要一個元件而不是一圈原子。

- 單一條、一個頭像，或任意尺寸的佔位是 [HkSkeleton](./skeleton.md)：這個元件永遠只畫滿寬列。
- 形狀不是清單的等待——圖表、卡片、整頁——屬於 [HkSpinner](./spinner.md)，或手放的骨架區塊組。
- 請求完成卻完全沒有列時，佔位讓位給 [HkEmptyState](./empty-state.md)。

## 匯入

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

這個元件沒有 Rust 對應物：鏡像 crate 只附 [HkSkeleton](./skeleton.md) 原子，而它的 `rows` prop 在 Rust 一側涵蓋同樣情形。

## 數量、高度與間隙

`count` 是畫幾列（預設 `3`）、`itemHeight` 是每一列的高度（預設 `"40px"`，典型清單列的高度），而 `gap` 是它們之間的空間（預設 `"8px"`）。請讓 `count` 對齊摺線上放得下的列而不是頁面大小：比視窗區更長的佔位清單會捲不到底，那永不是你想要的印象。

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## 語氣

`tone` 直接透傳給原子：`primary`（預設）或 `muted`，坐在帶淡染面板上的清單所用的較冷灰。一個清單裡所有列共用語氣，因為有些亮有些暗的列清單讀起來像資料而不是佔位。

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## 無障礙

- 清單是 `aria-hidden`，裡面每列也是：這裡沒有東西是內容，而螢幕閱讀器不得走過一欄空列。
- 載入狀態屬於擁有清單的區域——列抓取時在它上面設 `aria-busy="true"`，到達時清掉。
- 請讓佔位幾何貼近真列（高度與間隙）：重點是保留版面，而不符會產生骨架正存在的跳動。
- 因為列無名，區域也需要自己的忙碌文字或標題；佔位本身對輔助技術什麼都沒說。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## 相關元件

- [HkSkeleton](./skeleton.md) —— 這個清單所由組成的單一佔位原子。
- [HkEmptyState](./empty-state.md) —— 載入什麼都沒回來時要顯示的面板。
- [HkSpinner](./spinner.md) —— 版面不是清單的等待所用的忙碌指示。
- [HkLoadingVeil](./loading-veil.md) —— 整個表面在等時的阻擋式覆蓋層。
