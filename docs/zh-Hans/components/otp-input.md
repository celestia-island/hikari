---
title: OtpInput 验证码输入框
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput 验证码输入框

`HkOtpInput` 是每格一个字符的验证码字段：TOTP、短信与邮件验证码、邀请码、恢复码都用它。格子是单个 `modelValue` 字符串的投影，因此字段始终受控：输入一串字符会向前铺开，粘贴会把整段剪贴板灌进格子，退格会退回一格，「填满」的那一刻触发一次 `complete`。只要验证码短、连续、来自另一台设备，就用它。

- 表单里的数值数量，用 [HkNumberInput](./number-input.md)。
- 由用户自由拼写的字符串，用 [HkInput](./input.md)。
- 接收验证码的手机号，用 [HkPhoneInput](./phone-input.md)。

## 导入

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `OtpInput(OtpInputProps { … })`。镜像里的 `length` 会被夹到 `1..=12`，与 Vue 的 `cellCount` 完全一致。

## 长度与分组

`length` 决定格子数量——6 是 TOTP 与短信的通用宽度，4 是一般 PIN。`separated` 把偶数行拆成两组（`123 456` 那种形状），奇数时忽略。`size`——`sm` / `md` / `lg`——只作用于类名：格子尺寸、间距与字号上限都由样式表按档位掌管。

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

## 字符集

默认只收数字；`alphanumeric` 把接受范围放宽到 `[0-9A-Za-z]`，供邀请码与恢复码使用。字符集被两处同时把守——输入时过滤，触屏设备上再通过 `inputmode` 给出数字键盘——所以把字母粘贴进只收数字的行时，字母会被丢弃，而不会被画进格子里。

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

## 状态与消息

`error` 把整行与格子涂成错误色并打印信息行；`hint` 是没有错误时显示的安静一行。`disabled` 与 `readonly` 作用于每一格，禁用的格子还会发布 `aria-disabled`。「由短变满」的那一刻是宿主校验或提交的时机——`complete` 在那里触发一次，`autoSubmit` 把它变成提交信号。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**属性** — `OtpInput`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 整行是 `role="group"`，由 `aria-label` 命名，缺省回退到 `label`；可选的描述指向提示行的 id（`{id}-hint`）。可见标题是 `<label>`，其 `for` 指向第一格的 id，之后每格获得 `{id}-{index}`。
- 每一格都有自己的名称：默认 `Digit {n}`，或 `cellAriaLabel` 按 1 起的位置返回的值——屏幕阅读器听到的是「第 2 格，共 6 格」，而不是一组无名输入框。标题给不出的名称，用 `ariaLabel` 补。
- `error` 会给每一格设置 `aria-invalid`，并把信息渲染进一个 `role="alert"` 段落，所以校验失败会被自动播报，无需手动转移焦点。
- 键盘：输入字符后光标自动前进；退格清空当前格，当前格已空则退回上一格并清空；Delete 只清当前格；方向键、Home 与 End 在行内移动（Home/End 跳到两端）。每一格都是独立的 Tab 停靠点。
- 浏览器里整行启用了验证码自动填充——第一格带 `autocomplete="one-time-code"`——并关闭 autocapitalize、autocorrect 与拼写检查，验证码不会被「纠正」。
- Rust 镜像无法移动焦点，所以它通过 `on_cursor_change` 报告 Vue 本会聚焦的索引，由宿主执行移动。Vue 的 `submitOnEnter` 处，Enter 会提交；`autoSubmit` 则在填满的那一刻触发它。

## 相关组件

- [HkPhoneInput](./phone-input.md) —— 验证码发送到达的号码字段。
- [HkInput](./input.md) —— 任意自由文本或秘密信息的输入。
- [HkNumberInput](./number-input.md) —— 带步进器的数值输入。
- [HkSearchInput](./search-input.md) —— 裸露的搜索字段。
