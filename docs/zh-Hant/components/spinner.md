---
title: Spinner 載入轉圈
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner 載入轉圈

`HkSpinner` 是小型旋轉忙碌指示：五個具名尺寸或明確的像素直徑、圓圈旁選填的說明文字，以及把它變成標準「這個區域正在載入」區塊的置中模式。

- 等待有可量測的分數時請顯示它：[HkProgressBar](./progress-bar.md) 或 [HkProgressRing](./progress-ring.md) 告訴使用者還剩多久，而不只是有東西在跑。
- 等待阻擋整個表面而不只是一個區域時，[HkLoadingVeil](./loading-veil.md) 畫出變暗、不可互動的背景與自己的轉圈。
- 內容的形狀已知時，[HkSkeleton](./skeleton.md) 為那個形狀佔位而不是旋轉。

## 匯入

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 尺寸

五個具名級距是 `xs`、`sm`、`md`（預設）、`lg` 與 `xl`。數字讀作像素直徑並覆寫具名類別——方便對齊一列裡的字形——而數字勝過類別，因為兩者只發一個。

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## 說明文字與語氣

`text` 在圓圈旁放簡短說明——正在發生什麼的動詞，已由呼叫方本地化。`tone="current"` 以 `currentcolor` 畫轉圈，那是填充按鈕、有色橫幅或任何轉圈該配合文字墨色的表面裡你所要的；預設 `primary` 維持主題主色。

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## 在區域中置中

`center` 把包裝切成共用的載入狀態放置：帶最小高度地板的直欄版面，所以把內容體換成轉圈的清單或面板不會塌陷。`minHeight` 為緊湊容器覆寫那個地板——字串透傳，數字讀作像素——而它只與 `center` 一起才要緊。

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## 無障礙

- 轉圈是裝飾：圓圈自己不帶文字、不帶角色、不帶標籤，所以它自己永不播報「忙碌」。
- 請在它旁邊命名工作——傳 `text`，或把轉圈放進已作為忙碌區域播報的容器，並在請求執行期間在該區域放 `aria-busy`。
- 請為慢轉圈配上說明正在發生什麼的文字，而不是赤裸的動畫，因為動態本身不傳達原因。
- 減少動態偏好下動畫是 CSS 樣式表的事，不是呼叫方的：不要自己另建第二個轉圈來控制它。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**屬性** — `Spinner`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 相關元件

- [HkLoadingVeil](./loading-veil.md) —— 帶自己轉圈的滿螢幕阻擋式等待。
- [HkProgressBar](./progress-bar.md) —— 分數已知的等待。
- [HkProgressRing](./progress-ring.md) —— 同一個分數作為圓弧。
- [HkSkeleton](./skeleton.md) —— 已知版面的佔位形狀。
- [HkEmptyState](./empty-state.md) —— 載入完成卻一無所有時區域顯示的面板。
- [Button](./button.md) —— 提交期間攜帶轉圈的文字按鈕。
