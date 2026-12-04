---
title: NumberInput حقل رقمي
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput حقل رقمي

`HkNumberInput` هو الحقل الرقمي المؤطَّر: عنصر `type="number"` أصلي بزوائد بادئة وخاتمة داخل الحقل، محصور بين `min` / `max` ومحروس بعمود `HkNumberSteppers` المشترك على اليمين. والقيم تُقيَّد عند الحدود المعلنة ولا تُقرَّب على شبكة الدرجة أبداً. فاستخدمه للكميات والأعداد والأسعار بوحدات كاملة — أي شيء يدرجه المستخدم بواحد.

- للإدخال الحرّ الذي يصادف أنه يشبه الرقم، استخدم [HkInput](./input.md).
- لمنتقٍ بأسلوب المنزلق بمدى مرئي، استخدم عائلة المنزلق بدلاً من ذلك.
- لحقل مالي بقناع عملة، غلّف [HkInput](./input.md) بزائدة ومحلّل خاص بك.

## الاستيراد

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `NumberInput(NumberInputProps { … })`. وفرق واحد في التسمية: فـ Vue تسمّي القيمة `modelValue` (خاصية مطلوبة)، ونظير Rust يسمّيها `value: f64` وقيمتها الافتراضية `0.0` لتبقى بنية الخصائص قابلة للبناء بـ `Default`.

## الحدود والدرجة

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

تُقيّد `min` و`max` كل مسار — الكتابة، وعمود ±، ومفاتيح الأسهم الأصلية — وكل منها يبوّب أيضاً طرفه من العمود: فعند `max` يُعتَّم زر الأعلى، وعند `min` يُعتَّم زر الأسفل. و`step` مقدار ما تحرّكه كل ضغطة وسمة `step` الأصلية معاً.

## الزوائد والأحجام

تُرسم `prefix` و`suffix` نصاً داخل الحقل، موسَّطتين بـ flex على جانبي الإدخال؛ وفي Vue تغلب الفتحتان `#prefix` / `#suffix` خاصيتَي النص. و`size` — `sm` / `md` / `lg` — مشتركة مع عمود الدرج ليبقى الحقل وأزراره كتلة واحدة.

ويأخذ نظير Rust الزائدتين نفسهما كخاصيتَي نص، بالإضافة إلى خاصيتَي الفتحة `prefix_slot` / `suffix_slot`، وهما تغلبان بالترتيب نفسه.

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

## الحالات والحدود

الحقل المعطَّل يعتّم الصندوق والزوائد وعمود الدرج كله في آن، فلا شيء فيه يُقرأ قابلاً للضغط. والحقل الممسوك عند حدّ يُظهر نصفاً حيّاً واحداً من العمود فقط.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**الخصائص** — `NumberInput`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- الحقل `<input type="number">` أصلي: فتُعلنه التقنيات المساعِدة زرّ تدوير، وتُدرج مفاتيح الأسهم أصلياً، وأزرار التدوير الأصلية يخفيها الورق. والحمولة الفارغة تُقرأ `0`، موافقةً لـ `Number("")` في JavaScript.
- والتعليق مربوط: فـ Vue تولّد معرّف الحقل بـ `useId()` عند إغفال `id`، ونظير Rust يصدر `for={id}` ومعرّف الحقل نفسه عندما يمرّره المضيف. فمرّر `label` بدل نص شقيق شارد ليبقى الاسم موصولاً.
- وزرّا الدرج زرّان حقيقيان يملكهما `HkNumberSteppers`، ويُرسمان معتَّمين عند طريق مسدود بدل أن يختفيا — فالحد مرئي قبل بلوغه.
- وفي Rust يقسم النظير إطلاق Vue الواحد: فـ `oninput` تُطلق لكل قيمة مقبولة، و`onchange` عند تثبيت فقط (فقد التركيز، أو Enter، أو ضغطة درج)، وكلتاهما تحملان القيمة المقيَّدة نفسها.

## المكوّنات ذات الصلة

- [HkInput](./input.md) — حقل النص العام، بمتغيّر رقمي يُسقط عمود الدرج.
- [HkSearchInput](./search-input.md) — حقل البحث العاري.
- [HkPhoneInput](./phone-input.md) — حقل الهاتف بحبّة رمز اتصال.
- [HkOtpInput](./otp-input.md) — حقل كود الاستخدام الواحد.
