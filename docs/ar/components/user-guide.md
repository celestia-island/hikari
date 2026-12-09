---
title: دليل المستخدم
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide دليل المستخدم

`HkUserGuide` في Vue و`UserGuide` في Rust هما المكوّن نفسه على جانبي حد الـ crate: طبقة الجولة الموجَّهة — طبقة تغميق على كامل الشاشة وبطاقة تلميح واحدة تعرض الخطوة الحالية من جولة تعريف مكتوبة مسبقًا، مع العنوان والعدّاد والوصف وزر التخطي وتنقّل الرجوع/التالي وصفٍّ من نقاط التقدّم. سطح الخاصيات هو الحقول التسعة نفسها في النصفين (`steps` و`current` و`visible` و`showProgress`/`show_progress` و`skippable` و`class` و`onStepChange`/`on_step_change` و`onFinish`/`on_finish` و`onSkip`/`on_skip`)، والبطاقة مُتحكَّم بها بالكامل في النصفين: لا تتقدّم بذاتها أبدًا، والأزرار تستدعي التغذية الراجعة فحسب.

- ولا شيء فيه مرتكز: فـ `GuideStep.target` محمول في البنية و**لا يُقرأ** أبداً في الرسم، فالبطاقة `position: fixed` في زاوية و`placement` لا تقلب إلا الجانب الذي تجلس عليه زخرفة السهم. والجولة التي يجب أن تشير إلى عنصر هي منبثقة المضيف نفسه مع قائمة خطوات.
- وتسلسل خطوات مصوَّرة ينتمي إلى [StepGuide](./step-guide.md): دلالات `<ol>` حقيقية، وتخطيط استعلام الحاوية وقائمة إنجاز، ويُرسم على الجانبين.

## الاستيراد

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` دالة عادية، `UserGuide(UserGuideProps { … })`. و`GuideStep` و`GuidePlacement` من جذر الـ crate (يعيد `display::user_guide` تصدير الاثنين، و`pub use display::*` يرفعهما)؛ و`UserGuideProps` في الـ prelude. وداخل `rsx!` يجوز حذف كل خاصية، والرسم الافتراضي **لا شيء إطلاقاً** — فـ `visible` افتراضيتها `true` لكن `steps` افتراضيتها فارغة، والقائمة الفارغة تعيد vnode فارغاً.

شكل Rust دالة عادية `UserGuide(UserGuideProps { … })`؛ ويأتي `GuideStep` و`GuidePlacement` من جذر الـ crate. داخل `rsx!` يمكن إسقاط كل خاصية، والرسم الافتراضي هو **لا شيء على الإطلاق** — `visible` افتراضها `true` لكن `steps` افتراضها فارغ، والقائمة الفارغة تعيد vnode فارغًا. أما شكل Vue فيأخذ الحقول نفسها بإملاء Vue: `steps` مصفوفة من كائنات `{ target, title, description, placement }` بأسماء التوضيع بالأحرف الصغيرة (`"top"` / `"bottom"` / `"left"` / `"right"`)، والتقارير الثلاث خصائص دوال (`onStepChange` و`onFinish` و`onSkip`) حيث يقرأ Rust `Option<EventHandler<_>>`، و`showProgress` هي الصيغة الهجائية لـ `show_progress`.

## الخطوات والفهرس الحالي والتقييد

الخطوة `{ target, title, description, placement }`. ولا يُرسم إلا `title` و`description`؛ أما `target` فخاملة و`placement` (`top` / `bottom` / `left` / `right`) تختار صنف التوضيع.

و`current` من النوع `usize` عادي، و**تُقيَّد** بآخر خطوة قبل الاستخدام: فمرّر `99` مع ثلاث خطوات فتحصل على الثالثة. وذلك التقييد الحماية الوحيدة — فلا خطأ ولا تحذير — فعلى مضيف يملك الفهرس أن يقيّده بنفسه إن أراد معرفة الفرق بين "آخر خطوة" و"خارج المدى".

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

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

تسميات الأزرار الثلاث هي النسخة الوحيدة التي ليست خاصية، والنصفان يملؤانها بشكل مختلف: يقرأ Vue مفاتيح الفهرس `hikari::userGuide.skip` / `next` / `finish` فتتبع التسميات لغة الصفحة؛ ويكتب Rust الحروف الإنجليزية الحرفية `"Skip"` / `"Next"` / `"Finish"`. مرّر تذييلك الخاص عبر بطاقة يبنيها المضيف إذا كان جانب Rust يجب أن يطابق.

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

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

الترميز المطبوع شظية واحدة بابنين: `div.hk-user-guide-overlay` فارغ، وبطاقة `div.hk-user-guide-container` تحمل صنف التوضيع. والتراكب `pointer-events: none` ولا يحمل معالجاً، فلا يعتّم شيئاً فوق الصفحة ولا يبتلع نقرة — فهو زخرفة. والنصفان الآن يُترجمان ورقة المرآة المبيَّعة نفسها (`HkUserGuide.scss`)، فالطلاء من مصدر واحد، وتلاشي ظهور البطاقة (`hi-user-guide-fade-in`، 300ms) يُشحن في تلك الورقة على الجانبين.

وأربعة أمور في هذا المكوّن مسجَّلة هنا عيوباً لا مزايا، لأن صفحة مرحَّلة ينبغي ألا تبني عليها:

- **قائمة أصناف التوضيع تنتهي بفراغ شارد في نصف Rust.** فـ `ClassesBuilder` تدفع `class` حتى عندما تكون `""`، فيرسم بطاقة Rust الصفة `class="hk-user-guide-container hk-user-guide-placement-right "` بفراغ لاحق. أمر غير ضار في DOM، لكنه يعني أن المضيف لا يستطيع مطابقة صفة class بدقة؛ بينما نصف Vue يُسقط `class` الفارغة بدلًا من إلحاقها.
- **`GuidePlacement` يختلف مع نفسه في جانب Rust.** التنفيذ اليدوي لـ `Default` على `GuideStep` يقول `Bottom`؛ والافتراض المشتق على التعداد نفسه يقول `Top`. و`#[define_props]` ليس طرفًا في هذا الخلاف: افتراضه لـ `steps` هو `Vec` فارغ ولا يبني خطوة أبدًا، فما يُطبَّق تحدده طريقة بناء المضيف للقيمة فقط — `GuideStep::default()` تشير أسفل، و`GuidePlacement::default()` المباشرة تشير أعلى. ونوع الخطوة في Vue ليس له أي افتراض للتوضيع؛ فـ `placement` مطلوب في كل خطوة.
- **`target` حَمل ميت.** إنه في البنية العامة وموثَّق كمرساة، ولا مسار كود في أيٍّ من النصفين يقرأه. التثبيت عمل المضيف.
- **تسميات Rust إنجليزية مكتوبة بإحكام.** ليس لـ `"Skip"` / `"Next"` / `"Finish"` مفتاح i18n في أي مكان داخل مكوّن Rust؛ بينما نصف Vue يقرأ `hikari::userGuide.skip` / `next` / `finish`، فالتسميات تُترجم هناك لكن ليس في الـ crate.

اضبط `show_progress` على `false` فيختفي عدّاد "1 / 3" مع النقاط — فالاثنان مفتاح واحد لا اثنان.

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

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

البطاقة الثانية هي التقييد وصنف موضع الاستدعاء في لقطة واحدة: فـ `current: 5` يرسم الخطوة الأخيرة ("Then refine"، و"Finish"، بلا سهم)، و`skippable: false` يُزيل زر التخطي، وصنف المضيف يُلحق بعد صنف التوضيع — بالفراغ الختامي. ذلك الفراغ اللاحق في نصف Rust فقط؛ أما نصف Vue فيُسقط الفئة الفارغة.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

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
- والتخطي / التالي / الإنهاء عناصر `<button>` حقيقية بنص مرئي، فهي الجزء العامل الوحيد؛ وفي الخطوة الأولى الزرّان الوحيدان التخطي والتالي، وفي الأخيرة التخطي والإنهاء. التسميات تُترجم على نصف Vue عبر مفاتيح `hikari::userGuide` وتبقى إنجليزية على نصف Rust.
- ونقاط التقدّم `div`s زخرفية بلا تسمية وبلا `aria-current`، فلا ينال القارئ منها "الخطوة 2 من 3"؛ والعدّاد النصي (`show_progress`) إشارة التقدّم الوحيدة التي يستطيع قارئ الشاشة سماعها.


## المكوّنات ذات الصلة

- [StepGuide](./step-guide.md) — البديل: بطاقات خطوات مصوَّرة بدلالات قائمة حقيقية وقائمة إنجاز اختيارية، على الجانبين.
