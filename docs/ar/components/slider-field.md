---
title: Slider Field حقل منزلق
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# Slider Field حقل منزلق

`HkSliderField` هو منزلق النموذج المؤطَّر: [HkSlider](./slider.md) يركب صفاً مؤطَّراً واحداً بين فتحة بادئة وفتحة ختامية. وكل فتحة تأخذ محتوى حرّاً — محرر قيمة، أو منسدلة، أو شعاراً — والمنزلق يأخذ كل المساحة التي يتركانها، فيُقرأ الصف كعنصر تحكم واحد لا كسكة عارية.

- فاستخدمه عندما يحتاج المنزلق سياقاً في الصف: زوج `−` / `+` على جانبيه، أو قراءة رقمية مثبَّتة في الطرف، أو شعار حيّ على اليسار.
- وهو عام صرف: فلا فكرة له بما تعنيه القيمة ولا يتغيّر شيء من سلوك المنزلق نفسه. وكل ما يتعلق بالسكة — شبكة التقييد، والسحب، ومفاتيح الأسهم — موثَّق في [HkSlider](./slider.md).
- والقيمة التي تحتاج سلّماً مدرَّجاً يقودها المضيف في فضاء الفهارس (`min 0`، و`max stops - 1`) والفتحة الختامية تحمل التسمية البشرية.
- لسكة عارية بلا إطار استخدم [HkSlider](./slider.md)؛ ولرقم يُكتب أو يُدرَج بأزرار استخدم [HkNumberInput](./number-input.md).

## الاستيراد

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `SliderField(SliderFieldProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية. وفرقان في التسمية عن Vue: فالقيمة `value` في النظير (`modelValue` مطلوبة في Vue، وخصائص Rust يجب أن تكون قابلة للبناء بـ `Default`، فقيمة `value` الافتراضية `0.0`)، و`update:modelValue` تصير `on_input`، مررَّرةً من المنزلق الداخلي تماماً كما تمرّر Vue إطلاقها.

## الصف وفتحتاه

تُرسم `#leading` و`#trailing` صناديق `.hk-slider-field-slot` بـ `data-side="leading"` / `"trailing"`؛ وعندما تغيب فتحة يغيب صندوقها أيضاً (لا صندوق فارغ)، ويأخذ المنزلق مساحة أكثر ببساطة. والصندوق يملك الإطار والتباعد؛ وقائمة أصناف جذر المنزلق تصير `hk-slider hk-slider-field-slider`، فتستطيع الورقة مقايسة السكة داخل الصف دون لمس قواعد المنزلق نفسها.

و`size` سلّم المنزلق من درجتين — `sm` أو `md` (الافتراضية) — وتستقرّ `data-size` على السكة الداخلية. و`showTicks` ترسم نقطة لكل محطة، و`formatValue` تصير `aria-valuetext` للسكة، و`disabled` تعلّم المجموعة (`is-disabled`) والسكة (`aria-disabled`، و`tabindex="-1"`).

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

بطاقة Rust إطار ساكن: المقبض عند `42%` وعند `3/5`، والعلامات مرسومة، ولا معالج يعمل. وفي الصف الثاني يحمل الصندوق الختامي نصاً ثابتاً — أما النسخة الحيّة أعلاه فتحفظ `ref` وتكتب القراءة منه.

## القيم والدرجات وحالة التعطيل

تحصر `min` / `max` المدى (0 و100 افتراضياً) و`step` شبكة التقييد: فالقيم المُطلقة `min + n * step`، والدرجة غير الموجبة ترجع إلى `1`، والقيمة خارج المدى تُقيَّد قبل رسمها. والحقل نفسه لا يملك أي رياضيات قيمة — فهو يمرّر كل خاصية إلى المنزلق ويعيد إطلاق ما يعود كما هو — فـ `modelValue` خارج الشبكة تُرسم عند أقرب محطة لا حيث أُعطيت.

و`disabled` تبلغ المجموعة والسكة الداخلية معاً. فالحقل المعطَّل معتَّم، والسكة تغادر ترتيب التبويب، وتبقى الفتحات مرئية (فقراءة بجانب قيمة مقفلة هي المقصود عادةً) — فضع `disabled` على عناصر التحكم التي تضعها في الفتحات بنفسك.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

## التفاعل

الصف متحكَّم به في Vue: فـ `update:modelValue` تأتي من المنزلق الداخلي كما هي، فالمضيف يقوم بالكتابة كلها. والبطاقة أدناه تقرن قراءة ختامية بالقيمة التي تقرؤها — فالضغط أو السحب أو الأسهم على السكة يحرّك الاثنين.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**الخصائص** — `SliderField`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->

وجانب Rust من الحلقة نفسها `on_input`: تُطلق باستمرار أثناء السحب، تماماً كما في Vue، والإطار الساكن لا يُشغّلها أبداً. ومضيف Rust يحفظ `value` في حالته ويكتب الرقم المُبلَّغ به عائدةً.

## إمكانية الوصول

- الصف `role="group"` ويأخذ اسمه من `ariaLabel`. **[D]** ويحفظ النظير إطلاق Vue المزدوج: فالاسم يستقرّ على المجموعة ويُمرَّر إلى السكة، فيُعلَن المنزلق نفسه "Output volume, slider" داخل مجموعة بالاسم نفسه. وهذا ما تفعله Vue بالضبط، فهو اسم واحد يُسمَع مرتين لا اسم ضائع.
- والسكة عنصر التحكم القابل للتركيز (`role="slider"`، و`tabindex="0"`) بـ `aria-valuemin` / `aria-valuemax` / `aria-valuenow` من الخصائص الممرَّرة — محطة تبويب واحدة، والأسهم وPage Up / Page Down وHome / End تعمل كما هو موثَّق في [HkSlider](./slider.md).
- و`formatValue` طريق منح القيمة معنى لقارئ الشاشة: فهي تصير `aria-valuetext`، فيحلّ `"Level 3"` أو `"80 %"` محل رقم عارٍ.
- و`disabled` تضبط `aria-disabled="true"` وتُخرج السكة من ترتيب التبويب (`tabindex="-1"`)، وتحفظ المجموعة اسمها فيظلّ الصف يعلن ما هو.
- والمحتوى الذي تضعه في الفتحات ترميزك: فـ `<span>42%</span>` عارٍ يُقرأ مرة، بعد المنزلق مباشرةً، وحقل إدخال داخل فتحة يحتاج تسميته.

## المكوّنات ذات الصلة

- [HkSlider](./slider.md) — السكة العارية التي يغلّفها هذا الحقل، بعقد لوحة المفاتيح والدرجات كاملاً.
- [HkNumberInput](./number-input.md) — حقل رقمي بعمود درج، لقيمة تُكتب لا تُسحب.
- [HkFormField](./form-field.md) — غلاف التسمية والرسالة حول عنصر تحكم واحد.
- [HkFilePickerField](./file-picker-field.md) — حقل آخر يقرن عنصر تحكم بإجراء ختامي.
- [HkImagePreview](./image-preview.md) — البلاطة الحالية الأخرى في عائلة الحقول: فمحتوى الفتحة قد يكون معاينة.
- [HkFileField](./file-field.md) — صفحة شقيقة في عائلة الحقول بالسطح ذي الجانبين نفسه.
- [HkFileBrowserDialog](./file-browser-dialog.md) — صفحة شقيقة في عائلة الحقول بالسطح ذي الجانبين نفسه.
