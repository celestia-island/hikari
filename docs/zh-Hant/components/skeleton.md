---
title: Skeleton 骨架屏
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton 骨架屏

`HkSkeleton` 是閃爍的佔位區塊：一個尺寸正確的圓角條站在內容將會出現的位置，好讓版面保持形狀而不是在資料落地時跳動。

- 一整疊列、彼此一個間距步長，是 [HkSkeletonList](./skeleton-list.md)，那僅限 Vue 並組合這個原子。
- 無名的等待——儲存、登入、導覽——是 [HkSpinner](./spinner.md)；骨架只在答案的形狀已知時才有意義。
- 載入完成卻什麼都沒有時，佔位被 [HkEmptyState](./empty-state.md) 取代，而不是空白的區域。

## 匯入

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 寬度、高度與圓角

`width` 與 `height` 是 CSS 長度，所以卡上的一行文字是 `100%` 寬、`16px` 高，而典型頭像是帶圓形半徑的正方形。`radius` 設定角處理——圓形請傳 `"50%"`，或樣式表知道的任何 token。`animated`（預設開）跑閃爍掃掠；關掉它得到靜止區塊，那是頻繁重新載入區域較平靜的選擇。

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## 語氣

`tone` 選區塊的墨色：`primary`（預設）或 `muted`，佔位坐在已帶淡染表面時所用的較安靜灰。兩種語氣都會閃爍；只有靜止顏色改變。

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## Rust 鏡像裡的列

Rust 鏡像保留一個 Vue 沒有的額外便利：`rows` 在樣式表自己的清單容器裡渲染 N 條疊起來的線，除最後一條外每列滿寬，最後一條取 60%，好讓區塊讀成文字而不是實心條。`rows` 為一（或沒有）就正是 Vue 原子——見下方 API 備註，而 Vue 一側請偏好 [HkSkeletonList](./skeleton-list.md)。

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```

## 無障礙

- 每個區塊都是 `aria-hidden`：佔位是裝飾，而螢幕閱讀器不得播報一疊空 div。
- 請改在容器上播報等待——在正在載入的區域設 `aria-busy="true"`，資料到達時清掉。
- 閃爍是樣式表動畫；除了 `animated={false}` 沒有逐實例停止它的 prop。動態會造成干擾的地方請提供那個靜止變體。
- 請依真內容的度量設定區塊尺寸；載入時改變版面的佔位比沒有佔位更糟。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**屬性** — `Skeleton`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## 相關元件

- [HkSkeletonList](./skeleton-list.md) —— 這些區塊的堆疊，一個間隙一種語氣。
- [HkSpinner](./spinner.md) —— 形狀未知的等待所用的忙碌指示。
- [HkEmptyState](./empty-state.md) —— 載入完成卻一無所有的面板。
- [HkProgressBar](./progress-bar.md) —— 以軌道表示的可量測等待。
