---
title: LoadingVeil 載入遮罩
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil 載入遮罩

`HkLoadingVeil` 是阻擋式等待：一層罩住整個視窗區、變暗且模糊的背景，中間一個轉圈與一行文字，在工作完成之前吞掉每一個指標事件。

- 清單、卡片或表單欄位裡的轉圈是 [HkSpinner](./spinner.md)——表面其餘部分仍可用，那對部分重新載入是正確行為。
- 需要回答、取消按鈕或焦點陷阱的等待是對話框；遮罩不擁有那些的任何一個。
- 有可量測分數的工作，讀起來比沒有量詞的轉圈更像 [HkProgressBar](./progress-bar.md) 或 [HkProgressRing](./progress-ring.md)。

## 匯入

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## 繪製與阻擋

`active` 就是全部控制：它為 `true` 時遮罩畫在所有東西之上，包括輕提示帶，並吞掉所有指標事件——沒有雙擊、沒有捲動、沒有與底下任何東西的互動。它變 `false` 時遮罩離開樹。請只在一次使用者可見操作的期間保持它 active：活得比請求久的遮罩，會把頁面變成一個鎖住的視窗。

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## 標籤

`label` 是轉圈下方那一行，已由呼叫方本地化。命名操作——「Signing in」、「Preparing the export」——正是把看起來有目的的等待與看起來卡住的等待分開的東西。沒有標籤時遮罩仍帶無障礙名稱（「loading」），所以它仍可被播報，但畫面上沒有東西說明正在發生什麼。

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```

## 無障礙

- 根是 `aria-live="polite"` 的 `status` 即時區域，所以遮罩出現時標籤被播報——轉圈本身是 `aria-hidden`。
- 遮罩不是模態：它不鎖焦點、不鎖捲動，也不在 Escape 時關閉。等待期間不得到達的任何東西，必須由呼叫方停用或移除；遮罩只阻擋指標。
- 請讓標籤簡短且具體。它是螢幕閱讀器使用者對這次等待唯一會聽到的東西。
- 請在別處播報工作結束——清除遮罩是告訴明眼使用者的東西，但標籤離開樹才是輔助技術使用者從這個元件得到的唯一事件。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**屬性** — `LoadingVeil`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## 相關元件

- [HkSpinner](./spinner.md) —— 區域用的非阻擋指示。
- [HkProgressBar](./progress-bar.md) —— 能說出進到哪裡的等待。
- [HkSkeleton](./skeleton.md) —— 版面在資料之前已知時的佔位形狀。
- [HkEmptyState](./empty-state.md) —— 載入完成卻是空的時候表面顯示什麼。
- [HkModal](./modal.md) —— 真正擁有焦點與 Escape 的對話框。
