---
title: ShareBar 佔比條
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar 佔比條

`HkShareBar` 是水平佔比條：一個列標籤、一條填充寬度為 `value / total` 的軌道，以及一段除非你傳預先格式化文字否則就是原始值的說明。它是用量表格、配額面板或任何拆解清單裡的「X of Y」列——回答「這一列佔整體多少」的形狀。

- 百分比是條所畫的唯一東西：宿主持有的數字本身已是佔比時，`percentOverride` 直接設定它（0–100）；否則它就是 `value / total`，而 `total` 非正時讀作 0。
- 帶標籤與狀態、畫成條的有界數量是 [HkProgressBar](./progress-bar.md)；佔比條永遠是比較中的一列。
- 沒有總量的單一數字屬於 [HkRollingNumber](./rolling-number.md) 或 [HkPrice](./price.md)；條是為了對著鄰居被讀而存在。

## 匯入

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 形態不受控且無狀態：每個數字都在每次渲染時從 props 推導，所以改變的 `value` 只是重新渲染填充。Rust 形態從同樣的 props 推導同樣的幾何。

## 總量中的佔比

`value` 是分子、`total` 是分母，而填充寬度是保留分數的夾限百分比（`1 / 3` 填充 `33.333…%`，不是 `33%`）——樣式表過渡寬度，所以四捨五入的值會讓填充與說明看得出來地失步。說明是經 `toLocaleString()` 的原始 `value`，因此 `8,231` 的分組。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## 說明與顏色

`caption` 是預先格式化的文字，勝過原始數字，那是顯示 `41%` 而不是 `8,231` 的用量表格所要的。`color` 以任何 CSS 顏色為填充上色取代樣式表的主色；省略它就維持主題的墨色。兩者都只是呈現——播報永遠用標籤與一位小數的佔比。

Rust 鏡像以 en-US 分組形式渲染說明的回落數字，因為 crate 沒有可查的語言表；沒有語言的 Vue 宿主印同樣的數字。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## 覆寫百分比

`percentOverride` 完全跳過除法並夾限進 0–100：當宿主已持有佔比（`41.2`）而原始 `value` / `total` 對不是條該畫的數字時用它。負或超過 100 的覆寫會夾限，而不是畫到軌道之外。

Rust 鏡像以選用複製路徑（`on_copy`）擴充條：傳處理器把列變成啟動表面，在點擊、Enter 或 Space 時以條自己的無障礙文字觸發。Vue 的條不擁有複製可負擔性，所以那個 prop 沒有 Vue 雙胞胎。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**屬性** — `ShareBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 無障礙

- 根是 `role="img"` 配 `aria-label="<label>: <share>%"`，一位小數（`glm-5.2: 41.2%`），所以條作為一個數字播報，而不是三個散落的 span。
- 列標籤是帶 `title` 的純文字，所以被截斷的標籤懸停時仍可讀；說明是低調的表格化數字文字。
- 經典節點裡沒有東西可聚焦，也不發出事件，所以條不加 Tab 順序停靠點。
- Rust 的 `on_copy` 擴充把角色換成 `button` 並加上 `tabindex="0"`：列於是回應 Enter 與 Space，而它觸發的負載與 `aria-label` 是同一個字串，所以複製契約不會與播報漂移。只在列本該可啟動的地方用它。
- 顏色是裝飾：佔比在文字裡，永不只由填充傳達。

## 相關元件

- [HkRollingNumber](./rolling-number.md) —— 值變更時數字滾動的即時讀數。
- [HkPrice](./price.md) —— 一個金額，以其貨幣精度格式化。
- [HkProgressBar](./progress-bar.md) —— 帶標籤的有界數量，有自己的狀態語意。
- [Comment](./comment.md) —— 拆解列旁文字所使用的評論區塊。
