---
title: Radio دائرة اختيار
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio دائرة اختيار

`HkRadio` هي مجموعة الاختيار الواحد: تأخذ مصفوفة `options`، وترسم صفاً لكل خيار، وتُبلِّغ بالقيمة المختارة عبر `update:modelValue`. ولا يمكن اختيار إلا صف واحد، و`null` تعني لا شيء بعد — وهو الشكل الذي يحتاجه نموذج قبل أن يجيب المستخدم. والمجموعة تملك الصفوف، فلا توجد دائرة اختيار مستقلة تضعها بنفسك.

- ولاختيار لا يستثني أشقّاءه — يجوز أن يكون أي منها مفعّلاً — استخدم [HkCheckbox](./checkbox.md).
- لإعداد يسري في الحال، بلا إرسال نموذج، استخدم [HkSwitch](./switch.md).
- ولقائمة طويلة من القيم المتعارضة، المنتقي أو الإكمال التلقائي أوثق من جدار من صفوف دوائر الاختيار؛ انظر صفحات إدخال النص بدءاً من [HkInput](./input.md).

## الاستيراد

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، واسمه لا يطابق اسم Vue: `RadioGroup(RadioGroupProps { … })`. وتسمّي Vue الاختيار `modelValue` (`null` عندما لا شيء مختار)؛ ويسمّيه نظير Rust `value: Option<String>`، فـ `None` هي حالة "لا شيء مختار" نفسها.

## الخيارات والقيمة المختارة

`options` مطلوبة ومرتَّبة: فكل مدخل يحمل `value`، و`label`، و`disabled` خاصة به اختيارية. وتسمّي `modelValue` الخيار المختار بقيمته، والصف المختار أصلاً لا يُطلق شيئاً عند نقره — فدائرة الاختيار الأصلية لا تُطلق تغييراً إلا عندما تصير محدَّدة. وتُظهر اللقطة أدناه مجموعتين، واحدة باختيار وأخرى بلا جواب بعد.

ومثال Vue حيّ: انقر صفاً لتنقل الاختيار.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## الاتجاه والحجم

`direction` هي `horizontal` (الافتراضية) أو `vertical`؛ وهي تضبط اتجاه flex في المجموعة والتفافها فقط، فقائمة خيارات واسعة تلتفّ بدل أن تفيض. و`size` — `sm` / `md` (الافتراضية) / `lg` — تقايس الفراغ والصندوق والتعليق من الدرجة نفسها.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## تعطيل الصفوف والمجموعة كلها

تُخرج `disabled` المجموعة كلها من اللعب؛ و`disabled` الخاصة بالخيار تُعطّل ذلك الصف وحده، والاثنتان تُدمجان بـ OR، فعلم على مستوى المجموعة يفوز على صف كان سيصير قابلاً للاختيار. والصف المعطَّل معتَّم، ويتخطّاه ترتيب لوحة المفاتيح، ولا يُطلق شيئاً.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**الخصائص** — `RadioGroup`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- كل خيار `<label>` يغلّف `<input type="radio">` الأصلي، فنص التعليق يسمّي الصف والنقر في أي مكان من الصف يختاره.
- والصفوف لا تتشارك سمة `name`، فالمتصفح لا يجمعها أصلياً؛ و`modelValue` الخاصة بالمكوّن هي ما يجعل المجموعة متنافية. فأبقِ القيمة في آلة حالتك بدل الاعتماد على تجميع النموذج الأصلي.
- والحقل الأصلي يملك الدور وحالة التحديد، ولا يضيف المكوّن أي `aria-*` خاصة به.
- و`options` بلا اسم مجموعة؛ فأعطِ المجموعة المحيطة اسماً يمكن الوصول إليه من ترميزك (حقل `fieldset` بعنوان `legend`، أو حاوية مسمّاة) عندما يهمّ الاختيار.
- والصف المعطَّل يستخدم السمة الأصلية، فيغادر ترتيب لوحة المفاتيح ويُعلَن غير متاح.

## المكوّنات ذات الصلة

- [HkCheckbox](./checkbox.md) — الاختيار المستقل للتشغيل/الإيقاف الذي يجوز اختياره إلى جانب أشقّائه.
- [HkSwitch](./switch.md) — إعداد التشغيل/الإيقاف الفوري.
- [HkSlider](./slider.md) — اختيار على مدى رقمي.
- [HkFormField](./form-field.md) — غلاف التسمية والرسالة لمجموعة تحتاج سطر تسمية.
