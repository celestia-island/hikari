---
title: حقل الإدخال
icon: text-cursor-input
component:
  layer: layer1
  group: text-inputs
  order: 10
  vue: HkInput
  rust: Input
---

# Input حقل الإدخال

`HkInput` هو غلاف حقل النص المشترك في نظام التصميم: تسمية، وصندوق مؤطَّر، وزائدة اختيارية على كل جانب، والحقل الأصلي، وسطر رسالة — وكلها موصولة للنماذج (`label` / `for`، و`required`، و`error`، و`hint`، و`submitOnEnter`). وهو يرسم `<input>` أو — مع `type="textarea"` — `<textarea>` داخل المظهر نفسه. فاستخدمه لأي إدخال نص حرّ يحتاج تسمية أو رسالة تحقّق.

- لمحرر متعدد الأسطر بسيط بعدّاد محارف وبلا مظهر تسمية، استخدم [HkTextarea](./textarea.md).
- لحقل وظيفته الوحيدة تصفية قائمة، استخدم [HkSearchInput](./search-input.md).
- لحقل رقمي بعمود الدرج ±، استخدم [HkNumberInput](./number-input.md).

## الاستيراد

```tsx
import { HkInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Input, InputSize, InputVariant, InputAlign
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

شكل Rust دالة عادية، `Input(InputProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية، والخاصية المحذوفة تأخذ قيمتها الافتراضية. وشكل Vue متحكَّم به (`modelValue` + `update:modelValue`)؛ وشكل Rust لقطة ساكنة، فأمثلته تمرّر القيمة التي يحملها الحقل.

## الأحجام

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

ثلاث درجات، `sm` / `md` (الافتراضية) / `lg`، تحملها `hk-input-box-{size}`: وتضبط معاً ارتفاع الصندوق والتباعد الداخلي وحجم الخط.

## التسمية والتلميح والخطأ

ترسم `label` التسمية فوق الصندوق؛ و`hint` السطر الهادئ تحته، و`error` تستبدل ذلك السطر وتحوّل الصندوق إلى الأحمر. وتُلحق `required` علامة `*` بالتسمية. وتُبقي `hideLabel` التسمية بعيداً عن الأبصار لكن دلالية — فيحملها الحقل `aria-label` له.

## الزوائد والمحاذاة

تضع `#prefix` / `#suffix` محتوى حرّاً داخل الصندوق، و`#prefixIcon` / `#suffixIcon` هما الاختصار الرمزي وحده؛ والفتحة تغلب الأيقونة دائماً. وتختار `align` موضع سطر النص: فـ `center` (الافتراضية) تحجز مساحةً للزائدتين معاً بتناظر ليبقى المؤشر على محور الصندوق، بينما `start` و`end` تُباعدان الزائدة الموجودة فعلاً فقط.

ويأخذ نظير Rust الفتحات الأربع نفسها كخصائص عناصر، حيث تغلب الفتحة أيقونتها تماماً كما في Vue.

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

## أنواع التاريخ والوقت الأصلية

لا يعرض `HkInput` عناصر التحكم الأصلية للتاريخ والوقت في المتصفح. أنواع الإدخال `date`، `time`، `datetime-local`، `week`، `month` ترتد إلى `type="text"` في كل من Vue وRust؛ ويسجّل Vue أيضًا تحذيرًا خاصًا بوضع التطوير مرة واحدة لكل نوع محظور. استخدم `HkDatePicker` أو `HkDateTimePicker` أو `HkTimePicker` لحقول التاريخ والوقت، مع ملاحظة أن `week` و`month` لا يملكان منتقيًا مخصصًا بعد. يبقى النوع `textarea` وجميع أنواع الإدخال الأخرى دون تغيير.

## المتغيّرات والحالات

يحوّل `variant="number"` العنصر إلى `type="number"` ويخفي أزرار التدوير الأصلية. وفي نظير Rust يكون المتغيّر صنفاً فقط: فهو يحفظ سلوك تلك العلامة لكنه لا يشحن عمود درج ± — فالحقل الرقمي بدرجات عمل [HkNumberInput](./number-input.md)؛ و`type="textarea"` تبدّل العنصر بـ `<textarea>` داخل الصندوق نفسه، و`rows` و`autoGrow` تحدّدان ارتفاعه. و`disabled` و`readonly` الحالتان الأصليتان — فالحقل المعطَّل معتَّم ويتخطّاه ترتيب التبويب، والقابل للقراءة فقط ما زال يأخذ التركيز فيُحدَّد نصه ويُنسخ.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**الخصائص** — `Input`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- التسمية `<label>` حقيقية يشير `for` الخاص بها إلى الحقل. وفي Vue يُولَّد معرّف الحقل بـ `useId()` عند إغفال `id`، فـ `label` عادية ترتبط بلا جهد من المستدعي؛ ونظير Rust لا يولّد معرّفاً، فمرّر `id` عندما يجب أن ترتبط تسمية بحقلها برمجياً.
- و`hideLabel` لا تُزيل الاسم: فالحقل حينها يحمل `aria-label={label}` بدل تسمية مرئية.
- ويُعلَن `error` كنص تحت الحقل؛ فوصّله بـ `aria-describedby` خاص بك إن احتجت أن يبقى الربط عبر إعادة العرض، وأبقِ `required` على الحقل ليعلنه قارئ الشاشة.
- وEnter بلا معدِّلات تشغّل `submitOnEnter` — إلا في `textarea`، حيث Enter سطر جديد أصلي إلا أن تُعطى `submitOnEnter`. ويحتفظ الحقل حينها بتركيزه؛ ويُمنع أولاً إرسال النموذج الضمني في المتصفح.
- و`autocomplete="off"` هو الافتراضي، والحقول التي تُخرج نفسها من تعبئة مدير كلمات المرور (`data-1p-ignore` / `data-lpignore`) تفعل ذلك على عنصرها.

## المكوّنات ذات الصلة

- [HkTextarea](./textarea.md) — المحرر نفسه بلا مظهر التسمية والزوائد، مع عدّاد محارف.
- [HkSearchInput](./search-input.md) — حقل البحث العاري بعدسة بادئة وزر مسح.
- [HkNumberInput](./number-input.md) — حقل رقمي بعمود درج وزوائد داخل الحقل.
- [HkPhoneInput](./phone-input.md) — حقل إدخال زائدته البادئة منتقي رمز اتصال بلد.
- [HkOtpInput](./otp-input.md) — خلية لكل محرف لأكواد الاستخدام الواحد.
