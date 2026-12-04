---
title: Timeline خط زمني
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline خط زمني

`HkTimeline` هو مُدرِّج الخطوات في نظام التصميم: صف (أو عمود) مرتَّب من الخطوات، كل منها مكتملة أو نشطة أو معلَّقة إزاء مفتاح حالي واحد، موصولة بموصِّلات، والخطوات المكتملة قابلة للتحديد اختياراً. ومؤشرها يؤدي دور علامة الموضع أيضاً — علامة صحّ لخطوة خلفك، ورقم الخطوة في غير ذلك.

- وهو مُدرِّج **خطوات** لا تغذية أحداث: يُظهر التقدّم في تسلسل ثابت. وملاحظات وحدة النظير في Rust تقول ذلك حين تسجّل أن أصداف تغذية الأحداث `TimelineItem` المتقاعدة استُبدلت بسطح المدرِّج هذا، والصفحة المجمَّعة الأقدم التي كانت ترسم قائمة أحداث مؤرَّخة هي الشكل الذي **ليس** هذا المكوّن.
- و`HkTimeline` هو أيضاً الترويسة التي يستضيفها `HkStepFlow`، فالمدرِّج الذي يقود متناً يتبدّل مكانه [StepFlow](./step-flow.md) لا جمعُه يدوياً هنا. و`Stepper` المنفصل في الـ crate شريط خطوات مختلف — بعائلة أصناف `hk-step*` الخاصة به، وزوج `current` / `total` بسيط، وبلا أسماء لكل خطوة — وليس اسماً ثانياً لهذا.
- والترويسة تُوضع فوق محتوى الصفحة؛ ولمحتوى يبقى مرئياً بينما تتمرّر منطقة، فالعقد التثبيت هو [ScrollPin](./scroll-pin.md).

## الاستيراد

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `Timeline(TimelineProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية؛ وقيمة `current_key` حينها السلسلة الفارغة، وهي لا تطابق أي خطوة وتترك كل الخطوات معلَّقة — وهو الشكل نفسه الذي في Vue عندما لا يسمّي `currentKey` شيئاً.

وسطرا استيراد TSX أعلاه يستحقان ملاحظة لأنهما غير متناظرين. فـ `HkTimeline` يُعاد تصديره من جذر الحزمة، أما أنواع الخطوات فلا: فالبرميل يصدّر ربط `default` للمكوّن وحده، فـ `TimelineStep` (و`TimelineCollapse`) يأتيان من مسار وحدة المكوّن نفسه، `@celestia-island/hikari/components/HkTimeline`، الذي يغطيه تصدير المسار الفرعي `./components/*` في الحزمة. واستيراد `import type { TimelineStep } from "@celestia-island/hikari"` على مستوى الجذر يفشل في `vue-tsc` بـ `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`

## الحالة من المفتاح الحالي

كل حالة مشتقة من `current_key` وحده: فالخطوات قبله `completed` وترسم علامة صحّ في المؤشر، والتي عنده `active` وتحمل `aria-current="step"`، والتي بعده `pending` وترسم فهرسها المبدوء من 1. ولا تُعلَّم إلا الخطوة الأخيرة `data-last`، وكل خطوة أخرى تحمل موصِّلاً بعدها.

ويحوّل `orientation` المدرِّج نفسه إلى عمود — `horizontal` (الافتراضية) أو `vertical` — مع تبعية الموصِّلات للمحور.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## الخطوات القابلة للنقر

مع `clickable` تصير الخطوة المكتملة غير المعطَّلة قابلة للتشغيل: فتأخذ `data-clickable`، و`role="button"`، و`tabindex="0"`، وتُبلِّغ بمفتاحها عند النقر أو عند ضغط Enter / Space عليها. ولا شيء آخر يستمع — فالخطوة النشطة والخطوات المعلَّقة لا تأخذ معالجاً إطلاقاً، فلا يستطيع المدرِّج إلا أن يتحرّك للخلف نحو عمل أنجزه المستخدم. وفي مدرِّج غير قابل للنقر لا خطوة قابلة للتشغيل، فلا يضيف محطة تبويب إطلاقاً.

و`disabled` هي ما يُخرج خطوة من ذلك المسار دون إخفائها: فالعيّنة أدناه فيها خطوة `Archive` لا يجوز زيارتها بعد، فتُقرأ في التدفّق وتبقى غير قابلة للنقر. وجانب Rust هو المدرِّج نفسه بسماته اللوحية في موضعها، لأن اللقطة لا تُطلق المعالج أبداً.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## النافذة المضغوطة، وأين يختلف الشكلان

تقرّر `collapse` ما يفعله المدرِّج عندما لا يتّسع الصف لمضيفه: فـ `always` ترسم شكل النافذة المضغوطة (الخطوة السابقة والحالية والتالية كخلايا ثلاث ثابتة، مع تلاشي تراكب الوصل على الجانب الذي ما زال يخفي خطوات)، و`never` ترسم الصف الكامل دائماً، و`auto` تقيس أولاً. ولا معنى للنافذة إلا لخطوات أكثر مما تُظهر — فخطّ زمني من ثلاث خطوات هو نافذته، ويبقى في النمط الكامل أيّاً قال `collapse`.

**[D]** `auto` هي الحالة الوحيدة التي لا يتشاركها الشكلان. فـ Vue تقيس العرض الطبيعي للصف بنسخة `max-content` خارج الشاشة تحت `ResizeObserver`، بتباطؤ 16px قبل أن يتمدّد مجدداً. ونظير Rust لا يقيس شيئاً: فـ `collapsed` **خاصية متحكَّم بها** يُبلِّغ بها المضيف، فـ `auto` لا تُشغّل النافذة إلا عندما يقول المضيف. **[D]** و`nav_dir` (اتجاه مسح النافذة المضغوطة) خاصية كذلك بدل تاريخ فهارس؛ و`None` تُبقي `data-dir` غائبة، فلا شيء يتحرّك في العرض الأول — وهو عقد Vue بالضبط. **[D]** و`TimelineStep::icon` موجود في النوعين لكن لا عارض يرسمه؛ فهو محمول لتوازي الأنواع فقط.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```
`collapse="always"` هي الشكل المحمول لشكل النافذة: فكلاهما يرسم الخلايا الثلاث نفسها، لكن TSX لا يحتاج قياساً بينما يحتاج Rust `collapsed: true` صريحة.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `select` | `string` |

### Rust

**الخصائص** — `Timeline`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## إمكانية الوصول

- الخطوة النشطة تحمل `aria-current="step"`، وهذا ما يتيح لمستخدم قارئ الشاشة أن يضع نفسه في التدفّق دون قراءة كل تسمية.
- والمؤشر `aria-hidden="true"` والرقم أو الصحّ داخله زخرفة؛ واسم الخطوة الذي يمكن الوصول إليه هو نص تسميتها، فسمِّ الخطوات بما هي لا بموضعها.
- وفي مدرِّج قابل للنقر تأخذ الخطوات المكتملة `role="button"`، و`tabindex="0"`، ومعالجة Enter / Space؛ والخطوة غير القابلة للتحديد ليست في ترتيب التبويب، فالمدرِّج الإخباري الصرف لا يضيف أي محطة لوحة مفاتيح.
- والخطوة `disabled` تبقى في القائمة وتبقى مقروءة: فهي خاملة لا مخفية، فينجو شكل التدفّق من بوابة.

## المكوّنات ذات الصلة

- وفي النافذة المضغوطة يكون تراكب الرابط `aria-hidden="true"`؛ والخلية الثلاث تبقى تحمل الحالات نفسها والتسميات المقروءة نفسها.
- [HkStepFlow](./step-flow.md) — المدرِّج كترويسة لمتن يتبدّل بين الخطوات.
- [Stepper](./stepper.md) — شريط الخطوات الآخر في الـ crate: صناديق مرقَّمة فوق زوج `current` / `total`، بلا أسماء لكل خطوة ولا اختيار.
- `HkCrossfade` — التلاشي في الموضع لتبديل عروض بلا نموذج خطوات.
- [ScrollPin](./scroll-pin.md) — يثبّت ترويسة فوق منطقة تمرير.
- [SectionCard](./section-card.md) — اللوحة المعنونة التي يجلس فوقها المدرِّج عادةً في صفحة إعدادات.
