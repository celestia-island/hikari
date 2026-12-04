---
title: Checkbox 複選框
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox 複選框

`HkCheckbox` 是獨立的開／關選擇：一個帶勾選字形的方形盒、選填的說明文字，以及第三種狀態——不確定——為「底下有一些東西被選了」畫一條橫線。它只能受控：宿主傳 `modelValue` 並監聽 `update:modelValue`。同一個元件也渲染圓形變體（`type="radio"`），那是單選組的一列。

- 會排除手足的選擇——一組裡恰好一個——請用 [HkRadio](./radio.md)，它擁有整個群組與它的選項。
- 立即生效、不需送出表單的設定，請用 [HkSwitch](./switch.md)。
- 沿著範圍選的數值，請用 [HkSlider](./slider.md) 或步進欄位 [HkNumberInput](./number-input.md)。

## 匯入

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Checkbox(CheckboxProps { … })`。Vue 把狀態叫作 `modelValue`，一個同時兼任三態標記的 `boolean`（`null` 渲染橫線）；Rust 鏡像把它拆成兩個旗標 `checked` 與 `indeterminate`，因為 Rust 的 `bool` 帶不了 `null`。

## 已勾選、未勾選與不確定

`modelValue` 就是整個狀態：`true` 畫勾選字形，`false` 畫空盒，而 `null` 畫不確定橫線。在橫線上點擊會回報 `true`——瀏覽器清掉橫線並勾上盒子——所以同一個控制項可以代表「底下所有列」並自己搞定。在 Rust 鏡像裡那個第一個盒子就是 `checked: false` / `indeterminate: true` 這一對。下面的 Vue 範例是活的：點盒子就能看到狀態跟著點擊走。

`HkCheckbox` 把 `modelValue` 宣告成 `Boolean` prop，所以 `null` 那一支是執行期狀態，而不是宣告過的 TypeScript 型別；驅動橫線的宿主自己保留 `boolean | null` 狀態並傳過去。本頁的範例維持在宣告過的型別上。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## 尺寸與單選變體

`size` —— `sm` / `md`（預設）/ `lg` —— 一起縮放盒子、字形與說明文字。`type="radio"` 把方形盒與它的勾選字形換成帶點的圓盒，而 `indeterminate` 在那一支被忽略：單選沒有第三種狀態。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## 停用、說明與變更

`disabled` 讓控制項變暗、把它移出 Tab 順序，並讓變更沉默：點擊什麼都不回報。說明文字是 `label`，而呼叫方需要標記而不是文字時，預設插槽優先於它——Rust 鏡像在 `label` 與它的 `children` 元素之間保持同樣的順序。每次被接受的切換都以瀏覽器現在回報的勾選狀態發出 `update:modelValue`；把你的狀態接在那裡。

本節的 Rust 範例都掛了事件處理器；圍欄在沒有瀏覽器的情況下執行，所以輸出是渲染後的快照。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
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
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**屬性** — `Checkbox`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 根是 `<label>`，而原生 `<input type="checkbox">` 坐在它裡面，所以點說明文字或盒子的任何地方都會啟動控制項，而說明文字就是它的無障礙名稱，不需要接 `id`。
- 角色與勾選狀態歸 input 管；元件不加自己的 `aria-checked`，因為那會把狀態播報兩次。
- 不確定狀態是瀏覽器自己在 input 上的 `indeterminate` 旗標；橫線是畫在旁邊的，不是另一種要描述的狀態。
- `disabled` 用原生屬性，所以控制項離開 Tab 順序，並被播報為不可用。
- 焦點環是由巢狀 input 的 `:focus-visible` 畫在盒子上的，所以即使 input 是透明的，鍵盤焦點仍看得見。

## 相關元件

- [HkRadio](./radio.md) —— 單選手足，每個選項一列，外面一圈是群組。
- [HkSwitch](./switch.md) —— 立即生效的開／關設定。
- [HkSlider](./slider.md) —— 沿著數值範圍的選擇。
- [HkFormField](./form-field.md) —— 給需要標籤行的控制項用的說明與訊息外殼。
