---
title: دليل المستخدم (قديم)
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  rust: UserGuide
---

# UserGuide (legacy) دليل المستخدم (قديم)

`UserGuide` تراكب الجولة الموجَّهة في crate الخاص بـ Rust: طبقة معتَّمة ملء الشاشة مع بطاقة تلميح واحدة تعرض الخطوة الحالية من تأهيل مكتوب — عنوان، وعدّاد، ووصف، وزر تخطٍّ، وتنقّل رجوع/تالٍ، وصف من نقاط التقدّم. وهو يُبقي صفحات Rust القائمة قابلة للبناء؛ وعلى الأسطح الجديدة أن تستخدم [StepGuide](./step-guide.md) بدلاً منه.

- وتوثّق هذه الصفحة **سطح ترحيل قديم**. فهو خاص بـ Rust، بلا توأم في Vue، وبلا ورقة أنماط منعكسة ولا ورقة Hikari خاصة به — فـ CSS الخاصة به سلسلة حرفية داخل `display::user_guide`، وأسماء أصنافه من `UserGuideClass` في `hikari_palette` لا من ورقة مكوّن.
- ولا شيء فيه مرتكز: فـ `GuideStep.target` محمول في البنية و**لا يُقرأ** أبداً في الرسم، فالبطاقة `position: fixed` في زاوية و`placement` لا تقلب إلا الجانب الذي تجلس عليه زخرفة السهم. والجولة التي يجب أن تشير إلى عنصر هي منبثقة المضيف نفسه مع قائمة خطوات.
- وتسلسل خطوات مصوَّرة ينتمي إلى [StepGuide](./step-guide.md): دلالات `<ol>` حقيقية، وتخطيط استعلام الحاوية وقائمة إنجاز، ويُرسم على الجانبين.

## الاستيراد

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` دالة عادية، `UserGuide(UserGuideProps { … })`. و`GuideStep` و`GuidePlacement` من جذر الـ crate (يعيد `display::user_guide` تصدير الاثنين، و`pub use display::*` يرفعهما)؛ و`UserGuideProps` في الـ prelude. وداخل `rsx!` يجوز حذف كل خاصية، والرسم الافتراضي **لا شيء إطلاقاً** — فـ `visible` افتراضيتها `true` لكن `steps` افتراضيتها فارغة، والقائمة الفارغة تعيد vnode فارغاً.

## الخطوات والفهرس الحالي والتقييد

الخطوة `{ target, title, description, placement }`. ولا يُرسم إلا `title` و`description`؛ أما `target` فخاملة و`placement` (`top` / `bottom` / `left` / `right`) تختار صنف التوضيع.

و`current` من النوع `usize` عادي، و**تُقيَّد** بآخر خطوة قبل الاستخدام: فمرّر `99` مع ثلاث خطوات فتحصل على الثالثة. وذلك التقييد الحماية الوحيدة — فلا خطأ ولا تحذير — فعلى مضيف يملك الفهرس أن يقيّده بنفسه إن أراد معرفة الفرق بين "آخر خطوة" و"خارج المدى".

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## التخطي والتالي والإنهاء والفهرس المتحكَّم به

البطاقة متحكَّم بها كلياً: فلا تتقدّم بنفسها أبداً. والزرّان يستدعيان نداءً عائداً وهذا كل شيء.

- **تالٍ / إنهاء** تستدعي `on_step_change(current + 1)` في كل خطوة إلا الأخيرة، و`on_finish(())` في الأخيرة — فتتبدّل التسمية إلى "Finish" ويختفي السهم الختامي في تلك الخطوة الأخيرة.
- **رجوع** تستدعي `on_step_change(current - 1)` ولا تُرسم إطلاقاً في الخطوة الأولى.
- **تخطٍّ** يُرسم عندما تكون `skippable` (الافتراضية `true`) ويستدعي `on_skip(())` بلا شرط؛ وهو لا يُخفي الدليل — بل يتفاعل المضيف بقلب `visible` أو بفكّ التركيب.

### ما يبدّله العَلَمان

`show_progress` (الافتراضية `true`) تفعل أمرين: تضيف العدّاد (`1 / 3`) بجانب العنوان وترسم صف النقاط — والنقاط لا تظهر إلا عندما تكون هناك أكثر من خطوة. و`visible: false` أو `steps` فارغة تعيد vnode فارغاً، فـ "مخفي" و"لم يُبنَ بعد" هما DOM نفسه.

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## ما يرسمه النظير فعلاً — وعيوبه المعروفة

الترميز المطبوع شظية واحدة بابنين: `div.hk-user-guide-overlay` فارغ، وبطاقة `div.hk-user-guide-container` تحمل صنف التوضيع. والتراكب `pointer-events: none` ولا يحمل معالجاً، فلا يعتّم شيئاً فوق الصفحة ولا يبتلع نقرة — فهو زخرفة.

وأربعة أمور في هذا المكوّن مسجَّلة هنا عيوباً لا مزايا، لأن صفحة مرحَّلة ينبغي ألا تبني عليها:

- **قائمة أصناف التوضيع تنتهي بفراغ شارد.** فـ `ClassesBuilder` تدفع `class` حتى عندما تكون `""`، فيرسم الحاوي `class="hk-user-guide-container hk-user-guide-placement-right "` بفراغ في النهاية. غير مؤذٍ في DOM، لكنه يعني أن المضيف لا يستطيع مطابقة سمة الصنف بالضبط.
- **نقاط التقدّم لا تخرج دائرية أبداً.** فـ `.hk-user-guide-progress-dot` مكتوبة بـ `border-radius: 50%`، لكن الورقة سلسلة CSS خام لا ورقة مترجمة، فالنمط المطبوع يفقد النسبة — فالنقاط تُرسم إسفيناً مقتطعاً لا دوائر.
- **`GuidePlacement` تناقض نفسها.** فتنفيذ `Default` المكتوب يدوياً يقول `Bottom`؛ والافتراضي المشتقّ يقول `Top`. ولأن `#[define_props]` تستخدم المشتقّ للافتراضي الحرفي في بنية الخصائص بينما يستخدم `GuideStep { ..Default::default() }` المبنيّ يدوياً المكتوبَ يدوياً، فالخطوة نفسها قد تشير إلى الأعلى أو الأسفل حسب كيفية بنائها.
- **`target` حِمل ميت.** فهو في البنية العامة وموثَّق كالمرساة، ولا مسار كود يقرؤه. والارتكاز عمل المضيف.

اضبط `show_progress` على `false` فيختفي عدّاد "1 / 3" مع النقاط — فالاثنان مفتاح واحد لا اثنان.

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

البطاقة الثانية هي التقييد وصنف موضع الاستدعاء في لقطة واحدة: فـ `current: 5` يرسم الخطوة الأخيرة ("Then refine"، و"Finish"، بلا سهم)، و`skippable: false` يُزيل زر التخطي، وصنف المضيف يُلحق بعد صنف التوضيع — بالفراغ الختامي.

<!-- api:start -->
## API

### Rust

**الخصائص** — `UserGuide`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

البطاقة الثانية هي التقييد وصنف موضع الاستدعاء في لقطة واحدة: فـ `current: 5` يرسم الخطوة الأخيرة ("Then refine"، و"Finish"، بلا سهم)، و`skippable: false` يُزيل زر التخطي، وصنف المضيف يُلحق بعد صنف التوضيع — بالفراغ الختامي.

## إمكانية الوصول

- البطاقة **بلا دور وبلا اسم يمكن الوصول إليه**، ولا شيء فيها يُعلَن مجتمعاً: فالتراكب `div` عارٍ، والعنوان `span`، والوصف `div`. فقارئ الشاشة الذي يبلغ البطاقة يقرأ ثلاث كتل نص غير مترابطة.
- ولا شيء يحبس التركيز ولا شيء ينقل التركيز إلى البطاقة عند ظهورها، فمستخدم لوحة المفاتيح قد لا يبلغها أبداً؛ ولأن التراكب `pointer-events: none` فالصفحة تحته ما زالت عاملة تماماً — وهو عكس ما تريده جولة.
- والتخطي / التالي / الإنهاء عناصر `<button>` حقيقية بنص مرئي، فهي الجزء العامل الوحيد؛ وفي الخطوة الأولى الزرّان الوحيدان التخطي والتالي، وفي الأخيرة التخطي والإنهاء.
- ونقاط التقدّم `div`s زخرفية بلا تسمية وبلا `aria-current`، فلا ينال القارئ منها "الخطوة 2 من 3"؛ والعدّاد النصي (`show_progress`) إشارة التقدّم الوحيدة التي يستطيع قارئ الشاشة سماعها.

- وتسميتا التخطي والتالي سلاسل إنجليزية مبثوثة في الكود ("Skip"، و"Next"، و"Finish") — فلا مفتاح i18n في المكوّن إطلاقاً، فعلى صفحة مترجمة أن تترجم حوله أو تستبدله.

## المكوّنات ذات الصلة

- [StepGuide](./step-guide.md) — البديل: بطاقات خطوات مصوَّرة بدلالات قائمة حقيقية وقائمة إنجاز اختيارية، على الجانبين.
