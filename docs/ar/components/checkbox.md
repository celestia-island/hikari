---
title: Checkbox مربّع اختيار
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox مربّع اختيار

`HkCheckbox` هو الاختيار المستقل للتشغيل/الإيقاف: صندوق مربّع برمز صحّ، وتعليق اختياري، وحالة ثالثة — غير محسومة — ترسم شرطة لمعنى "بعض ما هو أدناه محدَّد". وهو متحكَّم به فقط: يمرّر المضيف `modelValue` ويستمع إلى `update:modelValue`. ويرسم المكوّن نفسه أيضاً النسخة المستديرة (`type="radio"`)، وهي صف واحد في مجموعة دوائر اختيار.

- للاختيار الذي يستثني أشقّاءه — واحد بالضبط من مجموعة — استخدم [HkRadio](./radio.md)، الذي يملك المجموعة كلها وخياراتها.
- لإعداد يسري في الحال، بلا إرسال نموذج، استخدم [HkSwitch](./switch.md).
- لقيمة رقمية تُنتقى على مدى، استخدم [HkSlider](./slider.md) أو حقل الدرج [HkNumberInput](./number-input.md).

## الاستيراد

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Checkbox(CheckboxProps { … })`. وتسمّي Vue الحالة `modelValue`، وهي `boolean` تؤدي دور علامة الحالات الثلاث (`null` ترسم الشرطة)؛ ويقسمها نظير Rust إلى علمين، `checked` و`indeterminate`، لأن `bool` في Rust لا يحمل `null`.

## المحدَّد وغير المحدَّد وغير المحسوم

`modelValue` هي الحالة كلها: فـ `true` ترسم رمز الصحّ، و`false` ترسم صندوقاً فارغاً، و`null` ترسم شرطة عدم الحسم. والنقر على الشرطة يُبلِّغ بـ `true` — فيمسح المتصفح الشرطة ويؤشّر الصندوق — فيستطيع عنصر التحكم نفسه أن يمثّل "كل الصفوف أدناه" ويحسم نفسه. وفي نظير Rust ذلك الصندوق الأول هو الزوج `checked: false` / `indeterminate: true`. ومثال Vue أدناه حيّ: فانقر الصناديق لترى الحالة تتبع النقر.

و`HkCheckbox` تعلن `modelValue` كخاصية `Boolean`، فذراع `null` حالة وقت تشغيل لا نوعاً معلوماً في TypeScript؛ والمضيف الذي يدفع الشرطة يحتفظ بحالة `boolean | null` الخاصة به ويمرّرها. وأمثلة الصفحة تبقى على النوع المعلَن.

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

## الأحجام والنسخة المستديرة

تُقايس `size` — `sm` / `md` (الافتراضية) / `lg` — الصندوق والرمز والتعليق معاً. و`type="radio"` تستبدل الصندوق المربّع ورمز صحّه بصندوق مستدير ذي نقطة، وتُتجاهل `indeterminate` في ذلك الذراع: فدائرة الاختيار ليس لها حالة ثالثة.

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

## التعطيل والتعليق والتغيير

يُعتّم `disabled` عنصر التحكم، ويُخرجه من ترتيب التبويب ويكتم التغيير: فالنقرة لا تُبلِّغ بشيء. والتعليق هو `label`، والفتحة الافتراضية تغلبه عندما يحتاج المستدعي ترميزاً لا نصاً — وهو الترتيب نفسه الذي يحتفظ به نظير Rust بين `label` وعنصر `children` الخاص به. وكل تبديل مقبول يُطلق `update:modelValue` بحالة التحديد التي يُبلِّغ بها المتصفح الآن؛ فوصّل حالتك هناك.

أمثلة Rust في هذا القسم تربط معالج حدث؛ والسياجات تعمل بلا متصفح، فالمخرج هو اللقطة المرسومة.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**الخصائص** — `Checkbox`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- الجذر `<label>` و`<input type="checkbox">` الأصلي يجلس داخله، فنقرة في أي مكان من التعليق أو الصندوق تُنشّط عنصر التحكم، ويكون التعليق اسمه الذي يمكن الوصول إليه بلا توصيل `id`.
- والحقل يملك الدور وحالة التحديد؛ ولا يضيف المكوّن `aria-checked` خاصاً به، لأن ذلك سيعلن الحالة مرتين.
- وحالة عدم الحسم هي علم `indeterminate` في المتصفح على الحقل؛ والشرطة تُرسم بجانبه وليست حالة ثانية تُوصف.
- ويستخدم `disabled` السمة الأصلية، فيخرج عنصر التحكم من ترتيب التبويب ويُعلَن غير متاح.
- وحلقة التركيز تُرسم على الصندوق من `:focus-visible` للحقل المتداخل، فيكون تركيز لوحة المفاتيح مرئياً رغم أن الحقل شفاف.

## المكوّنات ذات الصلة

- [HkRadio](./radio.md) — الشقيق للاختيار الواحد، صف لكل خيار ومجموعة حولها.
- [HkSwitch](./switch.md) — إعداد التشغيل/الإيقاف الفوري.
- [HkSlider](./slider.md) — اختيار على مدى رقمي.
- [HkFormField](./form-field.md) — غلاف التسمية والرسالة لعنصر تحكم يحتاج سطر تسمية.
