---
title: Stepper شريط الخطوات
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper شريط الخطوات

`Stepper` هو شريط الخطوات الخاص بـ Rust وحده: دوائر مرقَّمة بعدد `total` موصولة بخطوط، وحالة كل خطوة مشتقة من `current` — فالخطوات السالفة تُقرأ منتهية، والتي عند `current` تُقرأ نشطة، والباقي ما زال قادماً. وهو عدّ لا قائمة: فالشريط لا يرسم تسميات ولا أوصافاً ولا أزراراً خاصة به.

توثّق هذه الصفحة **سطح ترحيل قديم**. استقرّ `Stepper` في crate الخاص بـ Rust قبل وجود صفحات المكوّنات، و`packages/vue/src` لا يشحن `HkStepper` — فأقرب مكوّن في Vue هو `HkStepFlow`، الذي يملك المعالج كله (قائمة خطوات مع تبديل المتن المحرَّك) لا شريطاً عارياً. فاعتبرها هيئتها مجمَّدة؛ والسطح الجديد الذي يحتاج مؤشر تقدّم وحده ينبغي أن يرسم صفّه المرقَّم، أو يستخدم تدفّق الخطوات في Vue عندما يحتاج المعالج.

- وشقيقه المهجور `Steps` موثَّق هنا أيضاً: فهو اسم بديل رقيق يمرّر `current`، وطول قائمة `steps`، والاتجاه إلى `Stepper`، ويُسقط كل ما عدا ذلك؛ وهو موثَّق في «Steps، الاسم البديل المهجور» أدناه.
- و`Stepper` قراءة تقدّم؛ ومحتوى كل خطوة ترميز المضيف نفسه، وعادةً `Section` أو بطاقة بجانب الشريط.
- والنسبة بمسار ممتلئ هى `ProgressBar`؛ وحالة خطوة واحدة ليست موضعاً في تسلسل تنتمي إلى `Badge`.

## الاستيراد

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Stepper` دالة عادية، `Stepper(StepperProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية: فقيمة `current` الافتراضية `0`، و`total` هي `5`، و`direction` هي `StepperDirection::Horizontal`، و`class` هي `""`. و`StepperProps` في الـ prelude؛ أما `StepperDirection` فليست كذلك، فيأخذها المضيف الذي يسمّي التعداد من `hikari_components` — رغم أن قيمة تعداد مكتوبة داخل `rsx!` لا تحتاج استيراداً إطلاقاً. ويصحّ التقسيم نفسه للاسم البديل: فـ `StepsProps` في الـ prelude، و`StepData` / `StepStatus` / `StepsDirection` ليست كذلك.

## الشريط الأفقي

يضع الاتجاه الافتراضي الخطوات في صف مرن؛ وتحمل كل خطوة `div.hk-step-number` بفهرسها المبدوء من 1، ويُرسم موصِّل بعد كل خطوة إلا الأخيرة. ومع `current: 0` و`total` الافتراضية تكون الدائرة الأولى نشطة والأربع الأخرى معلَّقة.

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## الخطوة الحالية وأسماء الحالات

`current` فهرس مبدوء من الصفر في `total` خطوة. وأسماء أصناف المكوّن تُقرأ معاكسةً للشاشة: فالخطوة السابقة لـ `current` تحصل على `hk-step-pending`، والخطوة عند `current` على `hk-step-active`، والخطوة التالية لها على `hk-step-finished`. والدائرة النشطة هي المؤكَّدة في حزمة الباني (`stepper.scss`، دائرة أساسية مؤطَّرة) وفي سجل الأنماط المترجم (`stepper.rs`، دائرة أساسية ممتلئة)؛ والنبرتان الأخريان أهدأ، فاسم الصنف هو الشيء الوحيد الذي يقول على أي جانب من الخطوة الحالية تجلس دائرة.

وفهرس عند `total` أو بعده لا يطابق أي خطوة، فشريط بـ `current: 9` من خمسة يبدو كالذي بـ `current: 5` — لا نشط وكل دائرة في حالة ما بعد؛ فقيّد القيمة قبل تمريرها.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## الشريط العمودي وأصناف المضيف

يحوّل `direction: StepperDirection::Vertical` الشريط إلى عمود، ويعطي كل خطوة صفاً بعرض كامل، ويرسم الموصِّل كقاعدة موضِعية نازلة من الدائرة السابقة بدل خط بينهما. وتُلحَق `class` بعد أصناف المكوّن نفسها، فيستطيع المضيف إعادة استهداف نسخة واحدة دون تفريع الورقة؛ ولا توجد خاصية `style`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps، الاسم البديل المهجور

كان `Steps` تنفيذاً ثانياً مستقلاً لشريط الخطوات ببياناته لكل خطوة (`StepData`)، وتعداد اتجاهه (`StepsDirection`)، و`StepStatus` الخاص به. وهو الآن اسم بديل رقيق: يبني `Stepper` ويمرّر `current`، و`total: steps.len()`، والاتجاه و`class`، و**يتجاهل كل ما لا يستطيع الشريط المبني على العدّ التعبير عنه** — `title` و`description` و`icon` و`status` لكل مدخل، بالإضافة إلى `style` و`on_change` الخاصين بـ `StepsProps`. فالشريط المرسوم بـ `Steps` هو الرسم نفسه الذي يرسمه `Stepper` بطول تلك القائمة؛ والتسميات التي تريدها الصفحة تنتمي بجانب الشريط.

ويحمل الاسم البديل ونوعاه ملاحظات `#[deprecated]`. وماكرو `#[component]` لا يعيد إصدار إلا توقيع الدالة، فالملاحظة على `Steps` نفسه لا تبلغ rustc أبداً — والتحذير الذي يراه المستهلك يأتي من الأنواع المهجورة `StepsProps` / `StepData` / `StepsDirection`، التي يجب أن يبنيها كل نداء. وشرط الإزالة المكتوب في المصدر أن البنود الأربعة تذهب بمجرد ألا يشير إليها شيء.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Stepper`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**الخصائص** — `Steps`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- الشريط سلسلة `div`s عادية: فلا قائمة، ولا دور مجموعة، ولا أسماء. ويقرأ قارئ الشاشة أرقام الخطوات نصاً شارِداً ("1"، "2"، …) بلا إشارة إلى أيها الحالي، فعلى نص المضيف أن يقول الموضع — وسطر بجانب الشريط مثل "Step 2 of 5: Review" هو الإصلاح المحمول.
- ولا شيء في الشريط قابل للتركيز ولا للنقر، فلا يضيف محطة إلى ترتيب التبويب ولا يوفر مسار لوحة مفاتيح إلى خطوة. والانتقال بين الخطوات محتوى المضيف وشأنه.
- والحالة تحملها أسماء `hk-step-*` ونبرة الدائرة وحدها؛ فلا أيقونة ولا تسمية مخفية بصرياً تميّز المنتهي من القادم، فاللون القناة الوحيدة — فأبقِ النثر المصاحب صريحاً بدل الاعتماد على الصبغة.
- و`Steps` يرسم الشريط نفسه الذي يرسمه `Stepper`، فيرث كل نقطة أعلاه؛ و`title` / `status` لكل خطوة التي يقبلها لا تُعرض أبداً، فلا يمكنها حمل المعنى أيضاً.

## المكوّنات ذات الصلة

- `HkStepFlow` — معالج Vue: قائمة الخطوات مع المتن الذي يتبدّل بين الخطوات.
- `ProgressBar` — قراءة النسبة عندما يقول مسار ممتلئ واحد أكثر من صف مرقَّم.
- `Section` — الكتلة التي تحمل عادةً محتوى خطوة بجانب الشريط.
- [Layout](./layout.md) — إطار الصفحة القديم، عندما يترأّس شريط خطوات صفحة نموذج.
