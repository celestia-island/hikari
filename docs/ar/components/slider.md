---
title: Slider منزلق
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider منزلق

`HkSlider` هو عنصر التحكم بالمدى للإعدادات والنماذج: سكة، ومقبض دائم، وملء حتى المقبض، ونقاط علامات اختيارية، مع تقييد القيمة على شبكة `step` مرساة عند `min`. والنقر على السكة ينقل المقبض إلى هناك والسحب يحرّكه باستمرار؛ ومفاتيح الأسهم تدرج، وPage Up / Page Down تدرج أربع مرات، وHome / End تقفزان إلى الطرفين. وهو متحكَّم به فقط — مرّر `modelValue` ووصّل `update:modelValue`.

- لرقم يُكتب أو يُدرَج بأزرار، استخدم [HkNumberInput](./number-input.md).
- لرقم له سطر تسميته ورسالة تحقّقه، غلّف عنصر التحكم هذا بـ [HkFormField](./form-field.md).
- لإعداد حالتين، استخدم [HkSwitch](./switch.md).

## الاستيراد

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Slider(SliderProps { … })`. وفرقان في التسمية: فـ Vue تسمّي القيمة `modelValue` (خاصية مطلوبة) والنظير يسمّيها `value: f64`، وقيمتها الافتراضية `0.0` لتبقى بنية الخصائص قابلة للبناء بـ `Default`؛ ويصير الحدث الحيّ `update:modelValue` هو `on_input`، الذي يُطلق باستمرار أثناء السحب، تماماً كما في Vue.

## القيمة والحدود والدرجة

تحصر `min` و`max` المدى (0 و100 افتراضياً)، و`step` شبكة التقييد — فالقيم المُطلقة دائماً `min + n * step`. و`step` غير الموجبة ترجع إلى `1`. والقيمة الممرَّرة والقيمة المبلَّغ بها كلتاهما تُقيَّدان في `[min, max]` وتُقرَّبان، فـ `modelValue` خارج الشبكة تُرسم عند أقرب محطة لا حيث أُعطيت. ومثال Vue حيّ: اسحب المقابض فتتبع القراءة.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const volume = ref(60);
const opacity = ref(0.5);

export default () => (
  <div style={column}>
    <HkSlider
      modelValue={volume.value}
      onUpdate:modelValue={(value) => (volume.value = value)}
      min={0}
      max={100}
      step={5}
      ariaLabel="Volume"
    />
    <HkSlider
      modelValue={opacity.value}
      onUpdate:modelValue={(value) => (opacity.value = value)}
      min={0}
      max={1}
      step={0.1}
      ariaLabel="Opacity"
    />
    <span>{Math.round(volume.value)} % · opacity {opacity.value.toFixed(1)}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 60.0,
            min: 0.0,
            max: 100.0,
            step: 5.0,
            aria_label: Some("Volume".to_string()),
        }
        Slider {
            value: 0.5,
            min: 0.0,
            max: 1.0,
            step: 0.1,
            aria_label: Some("Opacity".to_string()),
        }
    }
}
```

## العلامات والأحجام ونص القيمة

ترسم `showTicks` نقطة لكل محطة، والمحطات المعبورة معلَّمة نشطة. ولا تُرسم النقاط إلا لعدد محطات مقروء — أقل من محطتين، أو أكثر من اثنتين وثلاثين، يجعل السكة عارية، فيبقى مدى 0–100 بدرجة 1 نظيفاً. و`size` هي `sm` أو `md` (الافتراضية)؛ ولا درجة `lg`. وتوفّر `formatValue` الصيغة المنطوقة للقيمة (`aria-valuetext`)، وهي طريقة إعلان نسبة مئوية أو وحدة بدل رقم عارٍ.

ويأخذ نظير Rust المُنسِّق نفسه كـ `format_value`، وهي `Callback<f64, String>`: فـ `Callback::new` تغلّف دالة واحدة من رقم إلى نصه المنطوق.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const percent = (value: number) => `${Math.round(value)}%`;

export default () => (
  <div style={column}>
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Small rail with ticks" size="sm" formatValue={percent} />
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Medium rail with ticks" formatValue={percent} />
    <HkSlider modelValue={30} ariaLabel="Too many stops, so no ticks" showTicks formatValue={percent} />
  </div>
);
```

```hikari rust
fn percent_text(value: f64) -> String {
    format!("{}%", value.round())
}

rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Small rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Medium rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            aria_label: Some("Too many stops, so no ticks".to_string()),
            show_ticks: true,
            format_value: Some(Callback::new(percent_text)),
        }
    }
}
```

## العمودي والتعطيل وتتبّع السحب

تُقيم `vertical` السكة: فالقيم تعلو من الأسفل إلى الأعلى، والمقبض والعلامات تركب `top` بدل `left`، ومدى الملء يصير `height`، ويعلن الجذر `aria-orientation="vertical"`. والمضيف يقايس الارتفاع — فلا ارتفاع جوهري لعنصر التحكم — فالمثال يعطيه مسرحاً. ويعتّم `disabled` السكة، ويُخرجها من ترتيب التبويب، ويكتم المؤشر ولوحة المفاتيح سواءً بسواء.

ويتتبّع نظير Rust سحباً عبر أحداث فأرة عنصر الجذر نفسه: فالسحب الذي يغادر المسار يتوقف عن الإطلاق إلى أن يعود المؤشر، والإفلات في الخارج يُستعاد من حالة الزر، فتحويم لاحق لا يكتب قيمة أبداً. أما Vue فتربط مستمعَي حركتها وإفلاتها بـ `window`، ولهذا يواصل السحب تتبّعه خارج العنصر هناك.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-end" };
const stage: CSSProperties = {
  height: "160px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "80px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkSlider modelValue={40} vertical ariaLabel="Vertical level" showTicks step={25} />
    </div>
    <HkSlider modelValue={70} disabled ariaLabel="Locked by the plan" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-end",
        div { style: "height:160px;display:flex;align-items:center;justify-content:center;width:80px;border:1px dashed #a1a1aa;border-radius:8px",
            Slider {
                value: 40.0,
                vertical: true,
                show_ticks: true,
                step: 25.0,
                aria_label: Some("Vertical level".to_string()),
            }
        }
        Slider {
            value: 70.0,
            disabled: true,
            aria_label: Some("Locked by the plan".to_string()),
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
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `vertical` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**الخصائص** — `Slider`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here because Rust props need a `Default`). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step; non-positive values fall back to `1` (Vue's `safeStep`). |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | — |
| `vertical` | `bool` | `false` | Stand the rail upright (Vue: `vertical`, default `false`): values climb bottom→top, the thumb and ticks ride `top`, the fill's extent is `height`, the root announces `aria-orientation="vertical"` and the pointer maps off the track's bottom edge. |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter (Vue: `formatValue`). |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Emitted with the snapped value while interacting (Vue: `update:modelValue`, emitted continuously like Vue's drag/keyboard path). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- الجذر `<div role="slider">` بـ `aria-valuemin`، و`aria-valuemax`، و`aria-valuenow`، و`aria-valuetext`، فتُقرأ القيمة الحالية عند التركيز وعند كل تغيّر.
- و`aria-valuetext` هي صيغة الرقم نفسها إلا أن تُعطى `formatValue`؛ فمرّر واحدة كلما لم يكن الرقم الخام هو ما يسمعه المستخدم (نسبة مئوية، أو وحدة، أو كلمة).
- ومرّر `ariaLabel`: فالعنصر لا تسمية مرئية له، وإلا لعلّمه دوره وقيمته وحدهما.
- والجذر قابل للتركيز (`tabindex="0"`، و`-1` وهو معطَّل)، والأسهم وPage Up / Page Down وHome / End كلها تحرّكه؛ و`aria-orientation="vertical"` تُضبط في النمط العمودي وحده، ولوحة المفاتيح فيه لا تتغيّر — Up وRight تزيدان معاً.
- وتُستدعى `formatValue` للقيمة المنطوقة وحدها؛ ولا تغيّر الرقم المُطلق أبداً.

## المكوّنات ذات الصلة

- [HkFormField](./form-field.md) — غلاف التسمية والرسالة لعنصر تحكم يحتاج سطر تسمية.
- [HkNumberInput](./number-input.md) — العدد نفسه مكتوباً أو مُدرَجاً بدل مسحوباً.
- [HkSwitch](./switch.md) — إعداد حالتين.
- [HkCheckbox](./checkbox.md) — الاختيار المستقل للتشغيل/الإيقاف.
