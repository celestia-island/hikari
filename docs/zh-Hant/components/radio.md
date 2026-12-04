---
title: Radio 單選按鈕
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio 單選按鈕

`HkRadio` 是單選群組：它取 `options` 陣列、每個選項畫一列，並經由 `update:modelValue` 回報所選值。只有一列能被選，而 `null` 表示還沒有——那是使用者在作答之前表單所需的形狀。群組擁有各列，所以沒有你可以自己放的獨立單選鈕。

- 不排除手足的選擇——任何數量都可以開——請用 [HkCheckbox](./checkbox.md)。
- 立刻生效、不需送出表單的設定，請用 [HkSwitch](./switch.md)。
- 互斥值的長清單，下拉或自動補全比一整片單選列更友善；見以 [HkInput](./input.md) 開始的文字輸入各頁。

## 匯入

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式，而它的名字與 Vue 的不符：`RadioGroup(RadioGroupProps { … })`。Vue 把選取叫作 `modelValue`（什麼都沒選時是 `null`）；Rust 鏡像把它叫作 `value: Option<String>`，所以 `None` 就是同一個「什麼都沒選」狀態。

## 選項與所選值

`options` 是必填且有順序：每個條目帶 `value`、`label` 與選填的自有 `disabled`。`modelValue` 以值命名所選選項，而已選的那一列被點擊時什麼都不發出——原生單選只在變成選取時觸發變更。下面的快照顯示兩個群組，一個已選、一個仍未作答。

Vue 範例是活的：點一列就能移動選取。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## 方向與尺寸

`direction` 是 `horizontal`（預設）或 `vertical`；它只設群組的 flex 方向與換行，所以寬的選項清單會換行而不是溢出。`size`——`sm` / `md`（預設）/ `lg`——以同一個級距縮放間距、盒子與說明。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## 停用列與整個群組

`disabled` 把整個群組移出遊戲；選項自己的 `disabled` 只停用那一列，而兩者是 OR，所以群組層級旗標勝過原本可選的那一列。停用的列變暗、被鍵盤跳過，也什麼都不發出。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**屬性** — `RadioGroup`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 每個選項是包住原生 `<input type="radio">` 的 `<label>`，所以說明文字命名那一列，而點列上任何地方都會選它。
- 各列不共用 `name` 屬性，所以瀏覽器不原生分組；是元件自己的 `modelValue` 讓這一組互斥。請把值留在你的狀態機裡，而不要依賴表單的原生分組。
- 原生 input 擁有角色與選取狀態，而元件不加自己的 `aria-*`。
- `options` 沒有群組名稱；當這個選擇要緊時，請從你自己的標記為周圍群組取無障礙名稱（帶 `legend` 的 `fieldset`，或具名容器）。
- 停用列用原生屬性，所以它離開鍵盤順序並被播報為不可用。

## 相關元件

- [HkCheckbox](./checkbox.md) —— 可與手足一起選中的獨立開關選擇。
- [HkSwitch](./switch.md) —— 立即生效的開關設定。
- [HkSlider](./slider.md) —— 沿數值範圍的選擇。
- [HkFormField](./form-field.md) —— 需要標籤行的群組所用的說明與訊息外殼。
