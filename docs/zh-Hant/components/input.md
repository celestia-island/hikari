---
title: 輸入框
icon: text-cursor-input
component:
  layer: layer1
  group: text-inputs
  order: 10
  vue: HkInput
  rust: Input
---

# Input 輸入框

`HkInput` 是設計系統共用的文字欄位外殼：一個說明、一個帶框線的盒子、選填的任一邊附件、原生欄位與一行訊息——全都為表單接好線（`label` / `for`、`required`、`error`、`hint`、`submitOnEnter`）。它渲染 `<input>`，或在 `type="textarea"` 時於同樣外觀內渲染 `<textarea>`。任何需要標籤或驗證訊息的自由文字輸入，就用它。

- 帶字數計數、沒有說明外觀的純多行編輯器，請用 [HkTextarea](./textarea.md)。
- 唯一工作是篩選清單的欄位，請用 [HkSearchInput](./search-input.md)。
- 帶 ± 步進欄的數值欄位，請用 [HkNumberInput](./number-input.md)。

## 匯入

```tsx
import { HkInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Input, InputSize, InputVariant, InputAlign
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 形態是普通函式 `Input(InputProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而省略的 prop 取預設值。Vue 形態是受控的（`modelValue` + `update:modelValue`）；Rust 形態是靜止的，所以它的範例傳入欄位所持有的值。

## 尺寸

三個級距，`sm` / `md`（預設）/ `lg`，由 `hk-input-box-{size}` 承載：它們一起設定盒高、內距與字級。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Small" size="sm" placeholder="Compact rows" />
    <HkInput label="Medium" placeholder="The default step" />
    <HkInput label="Large" size="lg" placeholder="Touch targets" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Input {
            label: Some("Small".to_string()),
            size: InputSize::Small,
            placeholder: Some("Compact rows".to_string()),
        }
        Input {
            label: Some("Medium".to_string()),
            placeholder: Some("The default step".to_string()),
        }
        Input {
            label: Some("Large".to_string()),
            size: InputSize::Large,
            placeholder: Some("Touch targets".to_string()),
        }
    }
}
```

## 說明、提示與錯誤

`label` 在盒子上方渲染說明；`hint` 是它下方的安靜行，而 `error` 取代那一行並把盒子轉紅。`required` 在說明後附加 `*` 標記。`hideLabel` 讓說明離開視線但保留語意——欄位接著把它當成自己的 `aria-label` 攜帶。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Email" required hint="We only use it for receipts." placeholder="you@example.com" />
    <HkInput label="Email" required error="Enter a valid address." modelValue="you@" />
    <HkInput label="Account" placeholder="A second caption would repeat the row header" hideLabel />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Email".to_string()),
            required: true,
            hint: Some("We only use it for receipts.".to_string()),
            placeholder: Some("you@example.com".to_string()),
        }
        Input {
            label: Some("Email".to_string()),
            required: true,
            error: Some("Enter a valid address.".to_string()),
            model_value: "you@".to_string(),
        }
        Input {
            label: Some("Account".to_string()),
            placeholder: Some("A second caption would repeat the row header".to_string()),
            hide_label: true,
        }
    }
}
```

## 附件與對齊

`#prefix` / `#suffix` 把任意內容放進盒內，而 `#prefixIcon` / `#suffixIcon` 是純字形簡寫；插槽永遠優先於圖示。`align` 選文字行坐哪裡：`center`（預設）對稱地為兩個附件留空間，好讓插入點留在盒子軸線上，而 `start` 與 `end` 只為實際存在的那個附件加內距。

Rust 鏡像把同樣四個插槽當元素 props 取，插槽與 Vue 一樣優先於它的圖示。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import { Search } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput
      label="Search the catalogue"
      placeholder="Type a query"
      v-slots={{ prefixIcon: () => <Search size={16} /> }}
    />
    <HkInput
      label="Address"
      modelValue="example.com/path"
      align="start"
      v-slots={{ prefix: () => <span>https://</span>, suffix: () => <span>.app</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Search the catalogue".to_string()),
            placeholder: Some("Type a query".to_string()),
            prefix_icon: Some(rsx! { Icon { icon: MdiIcon::Magnify, size: 16 } }),
        }
        Input {
            label: Some("Address".to_string()),
            model_value: "example.com/path".to_string(),
            align: InputAlign::Start,
            prefix: Some(rsx! { span { "https://" } }),
            suffix: Some(rsx! { span { ".app" } }),
        }
    }
}
```

## 原生日期/時間類型

`HkInput` 不會渲染瀏覽器原生的日期或時間控制項。`date`、`time`、`datetime-local`、`week` 與 `month` 五種輸入類型在 Vue 與 Rust 中都會回退為 `type="text"`；Vue 還會在開發環境中對每種被攔截的類型只警告一次。日期與時間欄位請使用 `HkDatePicker`、`HkDateTimePicker` 或 `HkTimePicker`，並注意 `week` 與 `month` 目前還沒有專用選擇器。`textarea` 類型與其餘所有輸入類型維持不變。

## 變體與狀態

`variant="number"` 把元素對映到 `type="number"` 並隱藏原生增減按鈕。在 Rust 鏡像裡變體只有類別：它保留那個標記行為，但不附 ± 步進欄——帶步進的數值欄位是 [HkNumberInput](./number-input.md) 的工作；`type="textarea"` 把元素換成同一個盒子裡的 `<textarea>`，由 `rows` 與 `autoGrow` 決定高度。`disabled` 與 `readonly` 是原生狀態——停用欄位變暗並被 Tab 順序跳過，唯讀的仍接收焦點，以便選取與複製其文字。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Quantity" variant="number" modelValue="12" hint="Whole units only." />
    <HkInput type="textarea" label="Notes" modelValue="" rows={4} autoGrow placeholder="Anything else?" />
    <HkInput label="Disabled" modelValue="Locked by the plan" disabled />
    <HkInput label="Read-only" modelValue="acct_9f2c41" readonly hint="Copy it with Ctrl+C." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Quantity".to_string()),
            variant: InputVariant::Number,
            model_value: "12".to_string(),
            hint: Some("Whole units only.".to_string()),
        }
        Input {
            input_type: Some("textarea".to_string()),
            label: Some("Notes".to_string()),
            rows: 4,
            auto_grow: true,
            placeholder: Some("Anything else?".to_string()),
        }
        Input {
            label: Some("Disabled".to_string()),
            model_value: "Locked by the plan".to_string(),
            disabled: true,
        }
        Input {
            label: Some("Read-only".to_string()),
            model_value: "acct_9f2c41".to_string(),
            readonly: true,
            hint: Some("Copy it with Ctrl+C.".to_string()),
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
| `type` | `String` | `"text"` | — |
| `placeholder` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `spellcheck` | `Boolean` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autocomplete` | `String` | `undefined` | — |
| `rows` | `Number` | `3` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `autoGrowMax` | `Number` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `variant` | <code>String as () =&gt; "text" &#124; "password" &#124; "number"</code> | `"text"` | — |
| `passwordTrailing` | <code>String as () =&gt; "eye" &#124; "strength" &#124; "none"</code> | `"eye"` | — |
| `revealStrategy` | <code>String as () =&gt; "filter" &#124; "sweep" &#124; "noise" &#124; "plain"</code> | `"filter"` | — |
| `revealTrigger` | <code>String as () =&gt; "hold" &#124; "toggle"</code> | `"hold"` | — |
| `revealAutoHideMs` | `Number` | `8000` | — |
| `strengthEvaluator` | `Function as PropType<PasswordStrengthEvaluator>` | `undefined` | — |
| `align` | <code>String as () =&gt; "center" &#124; "start" &#124; "end"</code> | `"center"` | — |
| `placeholderVariant` | <code>String as () =&gt; "marquee" &#124; "truncate"</code> | `"marquee"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**屬性** — `Input`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `value` | `Option<String>` | `None` | Pre-mirror alias of `InputProps::model_value`; wins when `Some`. |
| `input_type` | `Option<String>` | `None` | Vue's `type` (`"text"`, `"number"`, `"textarea"`, …); `None` renders `"text"`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`, default undefined). |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `InputProps::hint`. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at (Vue: `id`, `useId()` when omitted — no Rust analogue, see the header deltas). |
| `spellcheck` | `Option<bool>` | `None` | Native `spellcheck` toggle; `None` keeps the browser default. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders `"off"` (Vue's `?? "off"`). |
| `autofocus` | `bool` | `false` | Focus the field on mount (Vue leaves this to the attrs spread). |
| `rows` | `u32` | `3` | Textarea row count (Vue: `rows`, default 3). |
| `auto_grow` | `bool` | `false` | Textarea auto-grow opt-in (Vue: `autoGrow`); adds the `data-autogrow` box marker and the element's autogrow class. |
| `size` | `InputSize` | `InputSize::Medium` | Size step (`hk-input-box-{size}`). |
| `hide_label` | `bool` | `false` | Keep `label` semantic but off screen: the element gets `aria-label={label}` instead (Vue: `hideLabel`). |
| `variant` | `InputVariant` | `InputVariant::Text` | Input variant; `number` maps the element type, `password` renders the password surface. |
| `align` | `InputAlign` | `InputAlign::Center` | Text-line alignment (`data-align`). |
| `prefix` | `Option<Element>` | `None` | Affix slot (Vue: `#prefix`); wins over `InputProps::prefix_icon`. |
| `prefix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Affix slot (Vue: `#suffix`); wins over `InputProps::suffix_icon`. |
| `suffix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#suffixIcon`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onfocus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `onblur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `onkeydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit (after the submit-on-Enter interception). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `password_trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | Right-edge affordance of the password surface (Vue: `passwordTrailing`, default `eye`). |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction of the password eye (Vue: `revealTrigger`, default `hold`). |
| `host_password_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict for the strength dot (Vue: `strengthEvaluator`). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the eye reveal paints (Vue: `revealStrategy`, default `filter`). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Vue's `revealAutoHideMs` (default 8000, `0` disables) — the delay the surface publishes through its own `on_auto_hide` intent; this shell runs no clock. |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`). |
| `password_visible` | `bool` | `false` | The controlled reveal state of the password surface (Vue's local `revealing` ref). |
| `password_reveal` | `Option<Element>` | `None` | What the reveal shows (Vue: the canvas reveal pass, &#91;D1&#93; here): rendered after the text lanes and before the input while `password_visible`. |
| `on_password_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT of the password surface: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `maxlength`, `min`, `step`, `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no caption, box, affixes or message line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |
| `glow` | `bool` | `false` | Retired glow toggle; the Vue sheet owns the field chrome. |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | Retired glow blur step. |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | Retired glow ink. |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | Retired glow intensity. |

<!-- api:end -->

## 無障礙

- 說明是真正的 `<label>`，其 `for` 指向欄位。在 Vue 裡省略 `id` 時以 `useId()` 生成欄位 id，所以裸 `label` 不勞呼叫方就能關聯；Rust 鏡像不生成 id，所以當說明與欄位必須程式化綁定時請傳 `id`。
- `hideLabel` 不移除名稱：欄位接著以 `aria-label={label}` 代替可見說明。
- `error` 以欄位下方的文字被播報；若關聯必須活過重新渲染，請接到你自己的 `aria-describedby`，並把 `required` 留在欄位上，好讓螢幕閱讀器播報它。
- 沒有修飾鍵的 Enter 會執行 `submitOnEnter`——除了 textarea，那裡 Enter 是原生換行，除非有給 `submitOnEnter`。欄位接著保留焦點；瀏覽器的隱式表單送出會先被阻止。
- `autocomplete="off"` 是預設，而選擇退出密碼管理員填充（`data-1p-ignore` / `data-lpignore`）的欄位是在它們自己的元素上做。

## 相關元件

- [HkTextarea](./textarea.md) —— 同樣的編輯器，沒有說明與附件外觀，外加字數計數。
- [HkSearchInput](./search-input.md) —— 裸搜尋欄位，帶前置放大鏡與清除按鈕。
- [HkNumberInput](./number-input.md) —— 帶步進欄與欄內附件的數值欄位。
- [HkPhoneInput](./phone-input.md) —— 前置附件是國碼選擇器的 Input。
- [HkOtpInput](./otp-input.md) —— 一次性代碼每字一格的輸入。
