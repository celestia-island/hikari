---
title: Switch 開關
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch 開關

`HkSwitch` 是立即生效的開關設定：一條軌道配一個在值為開時滑到右邊的滑塊。它建在藏在 `<label>` 裡的原生 `<input type="checkbox">` 上，所以點說明、點軌道或點滑塊都切換同一個值，而變更像核取方塊那樣被播報。當翻轉值會立刻生效——一個偏好、一個即時篩選——而不是收集起來等提交時用它。

- 收集進表單、稍後確認的值，請用 [HkCheckbox](./checkbox.md)。
- 排除手足的選擇，請用 [HkRadio](./radio.md)。
- 沿範圍挑選的數值級別，請用 [HkSlider](./slider.md)。

## 匯入

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Switch(SwitchProps { … })`。`modelValue` 變成 `checked`，而 `update:modelValue` 變成 `on_change`，它攜帶翻轉後的值而不是宿主已持有的那個。

## 尺寸與顏色

三個軌道尺寸——`sm`、`md`（預設）、`lg`——與四種已勾選墨色：`primary`（預設）、`secondary`、`danger` 與 `warning`。`color` 只在開關開著時為軌道上色；關閉的軌道是共用中性填充，那就是為什麼關閉的 `danger` 開關看起來像任何其他關閉開關。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## 軌道裡的文字

`checkedContent` 與 `uncheckedContent` 在軌道裡、滑塊旁放一個短詞：只會渲染其中一個，而且只在其自身的狀態那一側。它們是純字串而不是插槽，所以軌道能說 `ON` / `OFF` 而不需要額外標記。

Vue 範例是活的：按開關看它的軌道詞交換。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## 停用、說明與無障礙名稱

`disabled` 讓開關變暗並讓兩條切換路徑沉默。說明是 `label`，而預設插槽為豐富內容勝過它。`ariaLabel` 明確命名控制項：它勝過 `label`，而空字串永不發明名稱——所以由外部說明驅動的開關繼續運作，而元件不會為它捏造空標籤。

下面的 Rust 範例接上處理器；圍欄沒有瀏覽器跑，所以它的輸出是渲染出的快照。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
            },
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
| `modelValue` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**屬性** — `Switch`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 根是包住原生 `<input type="checkbox">` 的 `<label>`，所以說明就是開關的名稱，點列上任何地方都切換它。
- 原生 input 擁有角色與勾選狀態；元件不加 `aria-checked`，那會把狀態播報兩次。
- `ariaLabel` 給無說明開關一個確定性名稱：明確標籤勝、`label` 是回落，而兩者都空時不發明任何東西。沒有它時，軌道顯示 `ON` / `OFF` 的開關會把那個詞當成它名稱的一部分。
- input 在視覺上被抹掉，所以焦點環從 input 的 `:focus-visible` 畫在軌道上；開關仍在 Tab 順序裡可達且可見。
- `disabled` 用原生屬性，所以控制項離開鍵盤順序並被播報為不可用。

## 相關元件

- [HkCheckbox](./checkbox.md) —— 收集進表單的值，帶第三個不確定狀態。
- [HkRadio](./radio.md) —— 單選群組。
- [HkSlider](./slider.md) —— 沿範圍挑的數字。
- [HkFormField](./form-field.md) —— 需要標籤行的控制項所用的說明與訊息外殼。
