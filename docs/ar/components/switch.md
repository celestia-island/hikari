---
title: Switch مفتاح
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch مفتاح

`HkSwitch` هو إعداد التشغيل/الإيقاف الفوري: مسار بمقبض ينزلق إلى اليمين عندما تكون القيمة مفعّلة. وهو مبني على `<input type="checkbox">` أصلي مخفي داخل `<label>`، فنقرة على التعليق أو المسار أو المقبض كلها تقلب القيمة نفسها، ويُعلَن التغيّر كما يُعلَن لمربّع اختيار. فاستخدمه عندما يسري قلب القيمة في الحال — تفضيل، أو تصفية حيّة — بدل أن يُجمع لإرسال.

- ولقيمة تُجمع في نموذج وتُؤكَّد لاحقاً، استخدم [HkCheckbox](./checkbox.md).
- ولاختيار يستثني أشقّاءه، استخدم [HkRadio](./radio.md).
- ولمستوى رقمي يُنتقى على مدى، استخدم [HkSlider](./slider.md).

## الاستيراد

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Switch(SwitchProps { … })`. وتصير `modelValue` هي `checked`، وتصير `update:modelValue` هي `on_change`، التي تحمل القيمة المقلوبة لا التي يملكها المضيف أصلاً.

## الأحجام والألوان

ثلاثة أحجام للمسار — `sm`، و`md` (الافتراضية)، و`lg` — وأربعة أحبار للتحديد: `primary` (الافتراضية)، و`secondary`، و`danger`، و`warning`. ولا ترسم `color` المسار إلا والمفتاح مفعّل؛ ومسار الإيقاف هو الملء المحايد المشترك، ولهذا يبدو مفتاح `danger` مطفأً كأي مفتاح آخر.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## النص داخل المسار

تضع `checkedContent` و`uncheckedContent` كلمة قصيرة داخل المسار بجانب المقبض: ولا يُرسم إلا واحدة منهما، وعلى جهة حالتها وحدها. وهما سلاسل عادية لا فتحات، فيستطيع مسار أن يقول `ON` / `OFF` بلا ترميز إضافي.

ومثال Vue حيّ: اضغط مفتاحاً لترى كلمة مساره تتبدّل.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## التعطيل والتعليق والاسم الذي يمكن الوصول إليه

يعتّم `disabled` المفتاح ويكتم مسارَي القلب. والتعليق هو `label`، والفتحة الافتراضية تغلبه للمحتوى الغني. و`ariaLabel` تسمّي عنصر التحكم صراحةً: فتغلب `label`، والسلسلة الفارغة لا تخترع اسماً أبداً — فمفتاح يقوده تعليق خارجي يواصل العمل دون أن يختلق المكوّن تسمية فارغة له.

ومثال Rust أدناه يربط معالجاً؛ والسياج يعمل بلا متصفح، فمخرجه اللقطة المرسومة.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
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
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**الخصائص** — `Switch`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- الجذر `<label>` حول `<input type="checkbox">` الأصلي، فالتعليق اسم المفتاح ونقرة في أي مكان من الصف تقلبه.
- والحقل الأصلي يملك الدور وحالة التحديد؛ ولا يضيف المكوّن `aria-checked`، لأنها ستعلن الحالة مرتين.
- و`ariaLabel` تعطي مفتاحاً بلا تعليق اسماً حتمياً: فالتسمية الصريحة تفوز، و`label` الرجوع، ولا شيء يُختلق عندما تكون كلتاهما فارغة. وبلا ذلك يأخذ مفتاح يعرض مساره `ON` / `OFF` تلك الكلمة جزءاً من اسمه.
- والحقل ممسوح بصرياً، فتُرسم حلقة التركيز على المسار من `:focus-visible` للحقل؛ ويبقى المفتاح قابلاً للوصول ومرئياً في ترتيب التبويب.
- و`disabled` يستخدم السمة الأصلية، فيغادر عنصر التحكم ترتيب لوحة المفاتيح ويُعلَن غير متاح.

## المكوّنات ذات الصلة

- [HkCheckbox](./checkbox.md) — القيمة المجمَّعة في نموذج، مع حالة ثالثة غير محسومة.
- [HkRadio](./radio.md) — مجموعة الاختيار الواحد.
- [HkSlider](./slider.md) — رقم يُنتقى على مدى.
- [HkFormField](./form-field.md) — غلاف التسمية والرسالة لعنصر تحكم يحتاج سطر تسمية.
