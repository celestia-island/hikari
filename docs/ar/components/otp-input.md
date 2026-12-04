---
title: OtpInput حقل رمز تحقّق
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput حقل رمز تحقّق

`HkOtpInput` حقل الرمز بخانة لكل حرف: رموز TOTP وSMS والبريد الإلكتروني، ورموز الدعوة ورموز الاسترداد. والخانات إسقاط لسلسلة `modelValue` واحدة، فيبقى الحقل محكوماً: فكتابة سلسلة تنشرها للأمام على الخانات، واللصق يسكب الحافظة كلها عبرها، وBackspace يرجع خانة، و`complete` يُطلق مرة واحدة عند حدّ الانتقال من الناقص إلى الكامل. اطلبه كلما كان الرمز قصيراً متّصلاً ومكتوباً من جهاز آخر.

- للكمية الرقمية داخل نموذج استعمل [HkNumberInput](./number-input.md).
- وللسلسلة الحرة التي يؤلّفها المستخدم استعمل [HkInput](./input.md).
- ولرقم الهاتف الذي يتلقّى الرمز استعمل [HkPhoneInput](./phone-input.md).

## الاستيراد

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

الصيغة في Rust دالة عادية، `OtpInput(OtpInputProps { … })`. و`length` مقيَّدة بـ `1..=12` في النظير، مثل `cellCount` في Vue بالضبط.

## الطول والتجميع

`length` يضبط عدد الخانات — 6 هو العرض العالمي لـ TOTP وSMS، و4 لرمز PIN. و`separated` يقسم الصف الزوجي إلى مجموعتين (شكل `123 456`) ويُتجاهل حين يكون العدد فردياً. و`size` — `sm` / `md` / `lg` — صنف وحده: فورقة الأنماط تملك صندوق الخانة والفراغ وسقف الخط لكل سلّم.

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

## الأبجدية

أرقام وحدها افتراضاً؛ و`alphanumeric` يوسّع المجموعة المقبولة إلى `[0-9A-Za-z]` لرموز الدعوة والاسترداد. والأبجدية مفروضة مرتين — ترشيح عند الدخول ولوحة أرقام على أجهزة اللمس عبر `inputmode` — فلصق أحرف وحده في صف أرقام وحده يُسقَط بدل أن يُرسم في خانة.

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

## الحالات والرسائل

`error` يرسم الصف والخانات في قناة الخطأ ويطبع سطر الرسالة؛ و`hint` السطر الهادئ المعروض حين لا خطأ. و`disabled` و`readonly` يبلغان كل خانة، والخانات المعطّلة تُصدر فوق ذلك `aria-disabled`. وحدّ الانتقال من الناقص إلى الكامل هو حيث يُرسل المضيف أو يتحقّق — فـ `complete` يُطلق هناك مرة واحدة، و`autoSubmit` يحوّله إلى إشارة إرسال.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**الخصائص** — `OtpInput`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- الصف `role="group"` مسمّى بـ `aria-label`، بالرجوع إلى `label`؛ ووصفه الاختياري يشير إلى معرّف سطر التلميح (`{id}-hint`). والتعليق المرئي `<label>` موجّهه `for` إلى معرّف الخانة الأولى، وكل خانة بعد الأولى تأخذ `{id}-{index}`.
- وكل خانة تحمل اسمها الخاص، `Digit {n}` افتراضاً أو ما تُعيده `cellAriaLabel` للموضع المبدوء بالواحد — فيسمع قارئ الشاشة "Digit 2 of 6" لا ثمانية حقول إدخال مجهولة. ومرّر `ariaLabel` حين يحتاج الصف اسماً لا يستطيع التعليق منحه.
- و`error` يضبط `aria-invalid` على كل خانة ويرسم الرسالة في فقرة `role="alert"`، فيُعلَن فشل التحقق دون إعادة تركيز يدوية.
- ولوحة المفاتيح: الحروف المكتوبة تُقدّم المؤشّر، وBackspace يمسح الخانة الحالية أو يرجع إلى السابقة، وDelete يمسح الخانة الحالية وحدها، وأسهم الاتجاهات وHome وEnd تجول الصف (وHome/End يقفزان إلى الطرفين). وكل خانة موقف تبويب خاص بها.
- وفي المتصفح يشارك الصف في التعبئة التلقائية للرمز الأحاديّ — فتحمل الخانة الأولى `autocomplete="one-time-code"` — ويُعطّل autocapitalize وautocorrect وspellcheck كي لا يُصحَّح رمز أبداً.
- ونظير Rust لا يستطيع تحريك التركيز، فيبلّغ عن الفهرس الذي كان Vue سيركّزه عبر `on_cursor_change`؛ والمضيف ينفّذ الحركة. وEnter يُرسل حيث كان `submitOnEnter` في Vue يُرسل، و`autoSubmit` يُطلقه عند حدّ الانتقال من الناقص إلى الكامل.

## المكوّنات ذات الصلة

- [HkPhoneInput](./phone-input.md) — الرقم الذي يُرسَل إليه الرمز.
- [HkInput](./input.md) — أي إدخال نص حر أو سرّي.
- [HkNumberInput](./number-input.md) — كمية رقمية بمربعات زيادة ونقصان.
- [HkSearchInput](./search-input.md) — حقل البحث العاري.
