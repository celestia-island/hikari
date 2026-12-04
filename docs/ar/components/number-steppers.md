---
title: NumberSteppers عدّادات الأرقام
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers عدّادات الأرقام

`NumberSteppers` هو عمود الدرجتين المشترك الذي ترسمه حقول الأرقام في hikari على حافتها الخلفية: سهم إلى أعلى وسهم إلى أسفل في كومة واحدة، بمقاس الحقل. وهو بلا حالة — فالمضيف يملك القيمة — ومخرجه الوحيد نيّة درج.

- ركّبه بنفسك عندما تبني حقل رقم وتريد الأداة نفسها التي يستخدمها حقل الأرقام في الـ crate.
- والزرّان يبقيان خارج ترتيب التبويب (`tabindex="-1"`): فمستخدمو لوحة المفاتيح يدرجون بمفاتيح الأسهم الأصلية في الحقل، والعمود هو أداة المؤشر.
- ومصدر Vue لهذا المكوّن يُشحن غير مُصدَّر من barrel الحزمة، فتوثّق هذه الصفحة شكل Rust وحده.

## الاستيراد

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `NumberSteppers(NumberSteppersProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية — والخاصية المحذوفة تأخذ قيمتها الافتراضية.

## الأحجام

تركب `size` جذر الكومة كمُعدِّل وتطابق درجات حقل الأرقام نفسه: `NumberInputSize::Small`، و`Medium` (الافتراضية)، و`Large`. والسهمان يُرسمان دائماً بـ 14px؛ وقواعد الورقة لكل حجم تضبط صندوق الزرّين.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## الحدود

تقول `can_up` و`can_down` (كلتاهما `true` افتراضياً) أكان لا يزال لاتجاه ما متّسع. والاتجاه الذي حدّه مطفأ يرسم زرّه معطَّلاً، والضغط عليه لا يُصدر شيئاً؛ و`disabled` على العمود يُعتّم الاثنين. وكل اتجاه يقرأ حدّه وحده.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## الدرج وإيقاع الاستمرار

تُطلق `on_step` بـ `NumberStepperDirection` — ‏`Up` أو `Down` — مرة واحدة لكل نقرة. والضغط مع الاستمرار بعد تأخير تسليح مدّته 300 ms يجعل العمود يكرّر كل 50 ms؛ والاستمرار الذي بلغ مرحلة التكرار يبتلع نقرة إفلاته، فالتشغيل المستمر يسلّم عدد الدرجات الذي عدّه بالضبط، دون درجة إضافية. كما يموت الاستمرار لحظة موت حدّ اتجاهه في وسطه. ولا يسلّح الاستمرار إلا الزر الأساسي، والخروج من الزر يُلغيه.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `NumberSteppers`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## ملاحظات

- العمود متحكَّم به: فلا يحمل قيمة أبداً ولا يحبس قيمة. فالمضيف هو من يرقّم القيمة ويقرّر أكان لا يزال لاتجاه متّسع (وذلك ما `can_up` / `can_down` له) ويعيد العرض.
- والزرّان يسمّيان نفسيهما في النسخة المطابقة في Rust (`aria-label="Increase"` / `"Decrease"`)؛ ويبقى الرمزان `aria-hidden`. وهذا تحسين موثّق على شكل Vue، الذي زرّاه بلا تسمية (فـ svg الخاص بـ lucide هو `aria-hidden`)، فيعلن قارئ الشاشة هناك زرّين بلا اسم.
- ولا يعيش استمراران في وقت واحد، لأن المؤشر يمسك زراً واحداً. وعلامة التكرار يشترك فيها الاتجاهان، كما كانت علامة شكل Vue لكل نسخة.
- والمضيف بلا عمليات مؤقّت لا يحصل على إيقاع فحسب — فالنقرة ما زالت تدرج مرة واحدة، فتنحطّ الأداة إلى النقر وحده بدل أن تعلّق.
- ومصدر Vue لهذا المكوّن يُشحن غير مُصدَّر من barrel الحزمة، فليس لهذه الصفحة تبويب Vue.

## إمكانية الوصول

- الزرّان `<button type="button">` بأسماء صريحة يمكن الوصول إليها، فيعلن قارئ الشاشة غرضاً بدل زرّين بلا اسم.
- ويحمل الزرّان `tabindex="-1"`: فمسار لوحة المفاتيح هو سهما Up/Down في الحقل نفسه، ويبقيهما كل مضيف دلالات أرقام حقيقية.
- والاتجاه عند حدّه يرسم سمة `disabled` الأصلية، فتقرار التقنيات المساعِدة الطريق المسدود بدل أن يُسقَط الضغط بصمت.

## المكوّنات ذات الصلة

- [NumberInput](./number-input.md) — حقل الرقم المؤطَّر، وعمود الدرج مركَّب فيه أصلاً.
- [Input](./input.md) — حقل النص العام ونمط الرقم.
- [PasswordSurface](./password-surface.md) — سطح الحقل الآخر بأداة على حافته الخلفية.
