---
title: OtpInput 驗證碼輸入框
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput 驗證碼輸入框

`HkOtpInput` 是每字一格的代碼欄位：TOTP、簡訊與電子郵件驗證碼、邀請碼與恢復碼。格子是單一 `modelValue` 字串的投影，所以欄位維持受控：打一串會向前散到各格、貼上會把整份剪貼板灌進它們、Backspace 退一格，而 `complete` 在從短到滿的邊緣觸發一次。只要代碼短、連續且從別台裝置輸入，就用它。

- 表單裡的數值數量請用 [HkNumberInput](./number-input.md)。
- 使用者自行組合的任意字串請用 [HkInput](./input.md)。
- 接收代碼的電話號碼請用 [HkPhoneInput](./phone-input.md)。

## 匯入

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `OtpInput(OtpInputProps { … })`。`length` 在鏡像裡夾限到 `1..=12`，與 Vue 的 `cellCount` 完全相同。

## 長度與分組

`length` 設定格子數——6 是通用的 TOTP 與簡訊寬度，4 是 PIN。`separated` 把偶數列切成兩組（`123 456` 形狀），奇數時被忽略。`size`——`sm` / `md` / `lg`——只有類別：樣式表擁有每一階的格子盒、間距與字級上限。

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const code = ref("");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue={code.value} onUpdate:modelValue={(value) => (code.value = value)} length={6} label="Verification code" />
    <HkOtpInput modelValue="123456" length={6} separated label="Grouped" />
    <HkOtpInput modelValue="12" length={4} label="A four-digit PIN" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            id: Some("otp-main".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            separated: true,
            label: Some("Grouped".to_string()),
        }
        OtpInput {
            model_value: "12".to_string(),
            length: 4,
            label: Some("A four-digit PIN".to_string()),
        }
    }
}
```

## 字母集

預設只有數字；`alphanumeric` 為邀請碼與恢復碼把接受集放寬到 `[0-9A-Za-z]`。字母集被兩次強制——進來的過濾與觸控裝置上經由 `inputmode` 的數字鍵盤——所以把只有字母的內容貼進只有數字的列會被丟掉，而不是被畫進格子。

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="482913" length={6} label="SMS code" hint="Six digits." />
    <HkOtpInput modelValue="K7QF2M" length={6} alphanumeric label="Invite code" hint="Letters and digits." />
    <HkOtpInput modelValue="" length={8} alphanumeric label="Recovery code" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            model_value: "482913".to_string(),
            length: 6,
            label: Some("SMS code".to_string()),
            hint: Some("Six digits.".to_string()),
        }
        OtpInput {
            model_value: "K7QF2M".to_string(),
            length: 6,
            alphanumeric: true,
            label: Some("Invite code".to_string()),
            hint: Some("Letters and digits.".to_string()),
        }
        OtpInput {
            model_value: String::new(),
            length: 8,
            alphanumeric: true,
            label: Some("Recovery code".to_string()),
            size: OtpSize::Lg,
        }
    }
}
```

## 狀態與訊息

`error` 以錯誤通道畫出這一列與格子並印出訊息行；`hint` 是沒有錯誤時顯示的安靜行。`disabled` 與 `readonly` 到達每個格子，而停用的格子也發布 `aria-disabled`。從短到滿的邊緣是宿主送出或驗證的地方——`complete` 在那裡觸發一次，而 `autoSubmit` 把它變成送出訊號。

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const state = ref("Waiting for the code");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="" length={6} label="Verification code" hint="Six digits, sent by SMS." />
    <HkOtpInput modelValue="000000" length={6} label="Verification code" error="That code has expired." />
    <HkOtpInput modelValue="123456" length={6} label="Read-only" readonly disabled />
    <span>{state.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            hint: Some("Six digits, sent by SMS.".to_string()),
        }
        OtpInput {
            model_value: "000000".to_string(),
            length: 6,
            label: Some("Verification code".to_string()),
            error: Some("That code has expired.".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            label: Some("Read-only".to_string()),
            readonly: true,
            disabled: true,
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
| `modelValue` | `String` | `""` | — |
| `length` | `Number` | `6` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `alphanumeric` | `Boolean` | `false` | — |
| `separated` | `Boolean` | `false` | — |
| `autofocus` | `Boolean` | `false` | — |
| `id` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autoSubmit` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `cellAriaLabel` | `Function as PropType<(index: number) => string>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**屬性** — `OtpInput`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The composed code, at most `length` characters (Vue: `modelValue`). |
| `length` | `i32` | `6` | Cell count; clamped to `1..=12` like Vue's `cellCount`. |
| `error` | `Option<String>` | `None` | Error ink + message line; also marks every cell `aria-invalid`. |
| `hint` | `Option<String>` | `None` | Quiet message under the row, shown only while `error` is unset. |
| `label` | `Option<String>` | `None` | Visible caption above the row. |
| `size` | `OtpSize` | `OtpSize::Md` | — |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `alphanumeric` | `bool` | `false` | Accept `[0-9A-Za-z]` instead of digits only (invite / recovery codes). |
| `separated` | `bool` | `false` | Split an even row into two groups (the "123 456" SMS shape). |
| `id` | `Option<String>` | `None` | First cell's id (Vue: `id`); cell &#42;n&#42; gets `{id}-{n}`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent: Enter in any cell, and `auto_submit` on the fill edge. |
| `auto_submit` | `bool` | `false` | Fire `submit_on_enter` the moment the row fills (Vue: `autoSubmit`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the row (Vue: `ariaLabel`, falls back to `label`). |
| `cell_aria_label` | `Option<Callback<usize, String>>` | `None` | Per-cell accessible name (Vue: `cellAriaLabel`, called with the 1-based position). |
| `on_cursor_change` | `Option<EventHandler<usize>>` | `None` | The caret index Vue would have moved to (see the header delta) — auto-advance after a keystroke/paste, the step-back target after Backspace, the landing cell after ←/→/Home/End. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized code. |
| `on_complete` | `Option<EventHandler<String>>` | `None` | Vue: `complete`, fired on the short → full edge only. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit (per cell). |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit (per cell). |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the field's own handling. |
| `class` | `String` | `""` | Host classes, appended to the row (Vue merges `$attrs.class` there). |
| `style` | `String` | `""` | Host style, applied to the row (Vue merges `$attrs.style` there). |

<!-- api:end -->

## 無障礙

- 這一列是由 `aria-label` 命名的 `role="group"`，回落到 `label`；它的選填描述指向提示行的 id（`{id}-hint`）。可見的說明是 `<label>`，其 `for` 指向第一格的 id，而第一格之後每格得到 `{id}-{index}`。
- 每一格帶自己的名稱，預設 `Digit {n}` 或 `cellAriaLabel` 為 1 起算位置回傳的任何東西——所以螢幕閱讀器聽到「Digit 2 of 6」，而不是八個匿名 input。需要說明給不了的行名時，請傳 `ariaLabel`。
- `error` 在每格上設 `aria-invalid`，並在 `role="alert"` 段落裡渲染訊息，所以驗證失敗不需要手動重新聚焦就被播報。
- 鍵盤：打的字元前進插入點，Backspace 清掉當前格或退回前一格，Delete 只清掉當前格，而方向鍵、Home 與 End 走過這一列（Home/End 跳到兩端）。每格是自己的 Tab 停靠點。
- 瀏覽器裡這一列選擇啟用一次性代碼自動填充——第一格帶 `autocomplete="one-time-code"`——並關掉 autocapitalize、autocorrect 與 spellcheck，所以代碼永不被「改正」。
- Rust 鏡像無法移動焦點，所以它經由 `on_cursor_change` 回報 Vue 會聚焦的索引；由宿主執行移動。Enter 在 Vue 的 `submitOnEnter` 會送出的地方送出，而 `autoSubmit` 在從短到滿的邊緣觸發它。

## 相關元件

- [HkPhoneInput](./phone-input.md) —— 代碼所送去的號碼。
- [HkInput](./input.md) —— 任何自由文字或祕密輸入。
- [HkNumberInput](./number-input.md) —— 帶步進器的數值數量。
- [HkSearchInput](./search-input.md) —— 裸搜尋欄位。
