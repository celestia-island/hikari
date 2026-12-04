---
title: PhoneInput 電話輸入框
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput 電話輸入框

`HkPhoneInput` 是電話號碼欄位，左緣騎著國碼晶片。晶片開啟可搜尋的國別清單，號碼本身只是國內部分，而欄位會淨化它接受的東西：數字、空白與連字號存活，其他一切（貼上的 `+86`、括號、散落字母）被丟掉。失焦時欄位發出組好的 E.164 形式。

- 地址、證件號或任何其他自由文字，請用 [HkInput](./input.md)。
- 送到手機的六位驗證碼，請用 [HkOtpInput](./otp-input.md)。
- 若國別由部署固定，帶 `+86` 前綴的 `HkInput` 就夠了。

## 匯入

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `PhoneInput(PhoneInputProps { … })`。它的國別目錄是 `DIAL_CODES`，除非 `countries` 取代它，而它的晶片標籤是 `dial_code`。

## 表單列

`modelValue` 只是國內號碼——永不是國碼——所以儲存的值在國別改變時仍然有效。`dialCode` 接受任何形狀（`"+86"`、`"86"`、`"0086"`），只在比對時正規化，所以 `v-model` 往返保留呼叫方的拼法。`label`、`hint` 與 `error` 直接來自 [HkInput](./input.md)，而這個欄位嵌套它的外殼。

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```

## 尺寸、唯讀與停用

`size` 隨嵌套欄位：`sm` / `md` / `lg`。`disabled` 與 `readonly` 到達欄位與晶片兩者——唯讀的接收者顯示必須原樣複製的號碼，它的國別也不能切換。

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```

## 國別目錄

`countries` 界定清單——只給中國大陸的部署傳單一列，而內附目錄（`DIAL_CODES`，中國在前）是預設。晶片顯示解析後國別的標準 `+…` 代碼加一個箭頭；選一列發出國碼、發出組好的變更，並在 Vue 裡重新聚焦號碼欄位，所以「先選後打」不需要第二次點擊。Rust 鏡像無法移動焦點，所以它改經由受控的 `open` / `on_open_change` 對回報請求。

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**屬性** — `PhoneInput`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->

## 無障礙

- 晶片是真正的 `<button type="button">`，發布 `aria-haspopup="listbox"` 與 `aria-expanded`，並由國別與本地化的「Choose country code」命名——可見文字只有代碼。在 Rust 鏡像裡面板是行內 listbox（`role="listbox"`，每列一個 `role="option"`，各帶 `aria-selected`）；Vue 形態改開共用的附件選擇器。
- 號碼欄位是嵌套的 [HkInput](./input.md)，所以它保留那個欄位的說明綁定、`error` / `hint` 行與 Enter 處理。在 Vue 裡欄位另帶 `inputmode="tel"`（在觸控裝置上抬起撥號鍵盤）與 `maxlength="18"`；Rust 鏡像把兩者都留給宿主。
- `readonly` 連晶片一起停用：不可編輯的號碼不得從另一個國別重新加前綴。
- 組好的 E.164 在失焦時於 `change` 到達——請從那個負載驗證或送出，而不是重新推導，並把國內值留給你的儲存。
- 界定得太嚴有代價：限制在中國大陸的欄位會默默拒絕使用者貼上的 `+1` 號碼。請讓每條派送路徑都支援電話。

## 相關元件

- [HkInput](./input.md) —— 這個控制項所嵌套的欄位外殼。
- [HkSearchInput](./search-input.md) —— 帶清除按鈕的裸搜尋欄位。
- [HkNumberInput](./number-input.md) —— 帶步進欄的數值欄位。
- [HkOtpInput](./otp-input.md) —— 簡訊送達的一次性代碼。
