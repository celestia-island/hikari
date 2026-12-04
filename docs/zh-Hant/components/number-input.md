---
title: NumberInput 數字輸入框
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput 數字輸入框

`HkNumberInput` 是裝框的數值欄位：原生 `type="number"` 元素，帶欄內前後附件，由 `min` / `max` 界定並由右側共用的 `HkNumberSteppers` 欄看守。值被夾限到宣告的邊界，永不吸附到步進網格。用它放數量、計數、整數單位的價格——任何使用者以一為單位微調的東西。

- 恰好長得像數字的自由文字輸入，請用 [HkInput](./input.md)。
- 帶可見範圍的滑桿式選擇器，請用滑桿家族。
- 帶貨幣遮罩的金額欄位，請用字尾與你自己的解析器包住 [HkInput](./input.md)。

## 匯入

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `NumberInput(NumberInputProps { … })`。一處命名差異：Vue 把值叫作 `modelValue`（必填 prop），Rust 鏡像把它叫作 `value: f64` 並預設 `0.0`，好讓 props 結構保持可 `Default` 建構。

## 邊界與步進

`min` 與 `max` 夾限每一條路徑——打字、± 欄與原生方向鍵——而每一個也閘控自己那一端的欄：在 `max` 時上按鈕變灰，在 `min` 時下按鈕變灰。`step` 既是每次按壓移動的量，也是原生 `step` 屬性。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };
const seats = ref(25);

export default () => (
  <div style={column}>
    <HkNumberInput
      modelValue={seats.value}
      onUpdate:modelValue={(value) => (seats.value = value)}
      min={0}
      max={100}
      step={1}
      label="Seats"
    />
    <span>Seats booked: {seats.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 25.0,
            min: Some(0.0),
            max: Some(100.0),
            step: 1.0,
            label: Some("Seats".to_string()),
            id: Some("seats".to_string()),
        }
    }
}
```

## 前後附件與尺寸

`prefix` 與 `suffix` 在欄位內渲染文字，在 input 兩側 flex 置中；在 Vue 裡 `#prefix` / `#suffix` 插槽勝過文字 props。`size`——`sm` / `md` / `lg`——與步進欄共用，好讓欄位與它的按鈕保持同一塊。

Rust 鏡像取同樣兩個附件作為文字 props，加上插槽 props `prefix_slot` / `suffix_slot`，以同樣順序勝出。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={12} min={0} label="Quantity" suffix="pcs" />
    <HkNumberInput modelValue={128} min={0} max={999} step={10} label="Weight" suffix="kg" size="sm" />
    <HkNumberInput modelValue={480} min={0} step={4} label="Price" prefix="¥" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 12.0,
            min: Some(0.0),
            label: Some("Quantity".to_string()),
            suffix: Some("pcs".to_string()),
        }
        NumberInput {
            value: 128.0,
            min: Some(0.0),
            max: Some(999.0),
            step: 10.0,
            label: Some("Weight".to_string()),
            suffix: Some("kg".to_string()),
            size: NumberInputSize::Small,
        }
        NumberInput {
            value: 480.0,
            min: Some(0.0),
            step: 4.0,
            label: Some("Price".to_string()),
            prefix: Some("¥".to_string()),
            size: NumberInputSize::Large,
        }
    }
}
```

## 狀態與邊界

停用的欄位同時讓盒子、附件與整個步進欄變暗，所以它沒有任何東西讀起來可按。停在邊界上的欄位只顯示欄的一個活半邊。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={4} disabled label="Disabled" />
    <HkNumberInput modelValue={10} min={0} max={10} label="At the maximum" />
    <HkNumberInput modelValue={0} min={0} max={10} label="At the minimum" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput { value: 4.0, disabled: true, label: Some("Disabled".to_string()) }
        NumberInput {
            value: 10.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the maximum".to_string()),
        }
        NumberInput {
            value: 0.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the minimum".to_string()),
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
| `modelValue` | `Number` | `0` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `prefix` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**屬性** — `NumberInput`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, default 0). |
| `min` | `Option<f64>` | `None` | Lower bound; also the decrement dead end (Vue default `undefined`). |
| `max` | `Option<f64>` | `None` | Upper bound; also the increment dead end (Vue default `undefined`). |
| `step` | `f64` | `1.0` | Step size used by the ± column and the native `step` attribute. |
| `disabled` | `bool` | `false` | — |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` renders no attribute. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`); empty means "no caption". |
| `prefix` | `Option<String>` | `None` | In-field affix text before the input (Vue: `prefix`). |
| `suffix` | `Option<String>` | `None` | In-field affix text after the input (Vue: `suffix`). |
| `prefix_slot` | `Option<Element>` | `None` | Vue: the `#prefix` slot — wins over `NumberInputProps::prefix`. |
| `suffix_slot` | `Option<Element>` | `None` | Vue: the `#suffix` slot — wins over `NumberInputProps::suffix`. |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-{size}`), shared with the step column. |
| `id` | `Option<String>` | `None` | Element id; when present, the caption's `for` points at the field and the field carries the id (delta &#91;D&#93; — Vue leaves the caption unbound). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |
| `oninput` | `Option<EventHandler<f64>>` | `None` | Vue's `update:modelValue` — live, per keystroke and per step. |
| `onchange` | `Option<EventHandler<f64>>` | `None` | Commit channel (delta &#91;D&#93;): the field's native `change` (blur / Enter) and every step click, with the same clamped value as `oninput`. |

<!-- api:end -->

## 無障礙

- 欄位是原生 `<input type="number">`：輔助技術把它播報為微調按鈕，方向鍵原生步進它，而原生微調按鈕由樣式表隱藏。空負載讀作 `0`，與 JavaScript 的 `Number("")` 相符。
- 說明有綁定：Vue 在省略 `id` 時以 `useId()` 生成欄位 id，而 Rust 鏡像在宿主傳入時發出 `for={id}`，把說明綁到欄位自己的 `id` 屬性上。請傳 `label` 而不是散落的兄弟文字，好讓名稱保持附著。
- 兩顆步進按鈕是 `HkNumberSteppers` 擁有的真按鈕，而它們在死路時渲染成變灰而不是消失——邊界在被撞到之前就可見。
- 在 Rust 裡鏡像把 Vue 的單一 emit 拆開：`oninput` 每個被接受的值觸發，`onchange` 只在提交（失焦、Enter 或按步進）時觸發，兩者都帶同樣的夾限值。

## 相關元件

- [HkInput](./input.md) —— 一般文字欄位，帶去掉步進欄的數字變體。
- [HkSearchInput](./search-input.md) —— 裸搜尋欄位。
- [HkPhoneInput](./phone-input.md) —— 帶國碼晶片的電話欄位。
- [HkOtpInput](./otp-input.md) —— 一次性代碼欄位。
