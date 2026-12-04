---
title: PhoneInput حقل هاتف
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput حقل هاتف

`HkPhoneInput` حقل رقم الهاتف بحبّة رمز اتصال الدولة راكبة على حافته اليسرى. والحبّة تفتح قائمة دول قابلة للبحث، والرقم نفسه هو الجزء الوطني وحده، والحقل ينقّي ما يقبله: فالأرقام والفراغات والشرطات تبقى، وكل ما عداها (صيغة `+86` ملصقة، أو أقواس، أو حروف شاردة) يُسقط. وإخراج التركيز من الحقل يُطلق صيغة E.164 المركَّبة.

- ولعنوان أو معرّف أو أي نص حر آخر استخدم [HkInput](./input.md).
- ولرمز تحقّق من ستة أرقام يُرسل إلى هاتف استخدم [HkOtpInput](./otp-input.md).
- وإن كانت الدولة مثبَّتة بالنشر، فـ `HkInput` ببادئة `+86` تكفي.

## الاستيراد

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `PhoneInput(PhoneInputProps { … })`. وكتالوج دوله `DIAL_CODES` إلا أن تستبدله `countries`، وتسمية حبّته `dial_code`.

## صفوف النماذج

`modelValue` الرقم الوطني وحده — لا رمز الاتصال أبداً — فتبقى القيمة المحفوظة صالحة عندما تتغيّر الدولة. و`dialCode` تقبل أي شكل (`"+86"`، أو `"86"`، أو `"0086"`) ولا تُقنَّن إلا للمطابقة، فدورة `v-model` تحفظ كتابة المستدعي. و`label` و`hint` و`error` تأتي من [HkInput](./input.md) مباشرةً، الذي يندّد هذا الحقل هيكله.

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

## الأحجام والقراءة فقط والتعطيل

`size` تركب الحقل المندَّد: `sm` / `md` / `lg`. و`disabled` و`readonly` تبلغان الحقل والحبّة معاً — فمستقبِل للقراءة فقط يعرض رقماً يجب نسخه حرفياً، ولا يمكن تبديل دولته كذلك.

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

## كتالوج الدول

تحصر `countries` القائمة — فنشر للبر الرئيسي يمرّر صفاً واحداً، والكتالوج المرفق (`DIAL_CODES`، والصين أولاً) هو الافتراضي. وتُظهر الحبّة رمز `+…` المعتمد للدولة المحلولة مع سهم؛ واختيار صف يُطلق رمز الاتصال، ويُطلق التغيير المركَّب، وفي Vue يعيد تركيز حقل الرقم فلا يحتاج الاختيار ثم الكتابة نقرة ثانية. ونظير Rust لا يستطيع تحريك التركيز، فيُبلِّغ بالطلب عبر زوج `open` / `on_open_change` المتحكَّم به بدلاً من ذلك.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**الخصائص** — `PhoneInput`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- الحبّة `<button type="button">` حقيقي ينشر `aria-haspopup="listbox"` و`aria-expanded`، واسمه الدولة مع "Choose country code" المترجمة — فالنص المرئي هو الرمز وحده. وفي نظير Rust اللوحة listbox سطري (`role="listbox"` بخيار `role="option"` لكل صف، كل منها يحمل `aria-selected`)؛ أما شكل Vue فيفتح منتقي الإضافات المشترك.
- وحقل الرقم هو [HkInput](./input.md) المندَّد، فيحفظ ربط تسمية ذلك الحقل، وسطر `error` / `hint`، ومعالجة Enter. وفي Vue يحمل الحقل أيضاً `inputmode="tel"` (فيرفع لوحة الاتصال على أجهزة اللمس) و`maxlength="18"`؛ ونظير Rust يترك الاثنين للمضيف.
- و`readonly` تعطّل الحبّة والحقل معاً: فرقم لا يمكن تحريره يجب ألا يُعاد تسبيفه من دولة أخرى.
- وتصل E.164 المركَّبة في `change` عند إخراج التركيز — فتحقّق أو أرسل من تلك الحمولة بدل إعادة اشتقاقها، واحفظ القيمة الوطنية لتخزينك.
- وللحصر الشديد كلفة: فحقل محدود بالصين البر الرئيسي يرفض بصمت رقماً بـ `+1` يلصقه المستخدم. فأبقِ كل مسار إرسال قادراً على الهاتف.

## المكوّنات ذات الصلة

- [HkInput](./input.md) — هيكل الحقل الذي يندّده عنصر التحكم هذا.
- [HkSearchInput](./search-input.md) — حقل البحث العاري بزر تفريغ.
- [HkNumberInput](./number-input.md) — الحقل الرقمي بعمود درج.
- [HkOtpInput](./otp-input.md) — الكود لمرة واحدة الذي يوصله SMS.
