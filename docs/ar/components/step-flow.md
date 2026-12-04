---
title: StepFlow تدفّق الخطوات
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow تدفّق الخطوات

`HkStepFlow` حاوية نموذج متعدد الخطوات أو متن معالج: ترويسة خطوات اختيارية مربوطة بالخطوة الحالية، فوق مسرح يبدّل محتوى خطوة بأخرى بانزلاق واعٍ بالاتجاه. والترويسة هي مُدرِّج `HkTimeline` نفسه، فسطر "أين أنا" وأداة "عُد إلى هناك" يأتيان من المكوّن نفسه الذي يستخدمه بقية التطبيق لا من مكوّن ثانٍ مختلف قليلاً.

- وللترويسة وحدها — صف تقدّم للقراءة فقط أو مُدرِّج قابل للتحديد بلا متن مرتبط — استخدم [HkTimeline](./timeline.md).
- ومحتويان يتبادلان بلا نموذج خطوات إطلاقاً هما `HkCrossfade`؛ وهذا المكوّن هو الذي يشتقّ الترويسة ويجعلها على المسرح ويحرّكها مع التبديل أيضاً.
- وحوار إعدادات له خطوات يركّب هذا المكوّن بدل إعادة تنفيذ التبديل؛ وأسطح الإعدادات هي المكان الذي تنظر فيه عندما يعيش التدفّق داخل ورقة.

## الاستيراد

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `StepFlow(StepFlowProps { … })`. ولكل خاصية قيمة افتراضية في Rust، فلا شيء مطلوب داخل `rsx!` — فـ `steps` و`current_key` مطلوبتان على جانب Vue وحده (`[]` و`""` هنا)؛ و`collapse` ترجع إلى `auto`، وإخراج المتون يقوده المضيف (انظر القسم الأخير).

## الترويسة والمسرح

`steps` التدفّق بترتيبه (`key`، و`label`، و`disabled` اختيارية)، و`current_key` تسمّي الخطوة على المسرح. وتشتقّ الترويسة حالة كل خطوة من ذلك الزوج تماماً كـ `HkTimeline`: فالخطوات قبل الحالية مكتملة، والحالية نشطة وتحمل `aria-current="step"`، والباقي معلَّق. وتجعل `timeline_clickable` الخطوات المكتملة قابلة للتحديد وتُبلِّغ بالاختيار عبر `update:modelValue` — وهكذا يمشي المستخدم عائداً إلى خطوة أسبق.

و`hide_timeline` تُسقط الترويسة وتُبقي المسرح، لتدفّق سُمّيت خطواته في مكان آخر. وتُمرَّر `collapse` إلى الترويسة كما هي؛ ولاحظ أن الترويسة لا تأخذ شكل نافذتها المضغوطة الثلاثية إلا عندما تكون `collapse` هي `always`، لأن `auto` يحتاج قياساً لا يجريه التدفّق.

و`direction` يقود الانزلاق: فالانتقال إلى الأمام يُدخل المتن الجديد من الجانب السابق، والعودة من الجانب التالي. وفي TSX يشتقّها المكوّن من تاريخ فهارسه؛ وفي نظير Rust خاصية تسلّمها — و`step_flow_direction_from_keys` هي الاشتقاق الذي تستدعيه.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

يُظهر نصف TSX التدفّق بجانب [HkTimeline](./timeline.md) العارية التي يستضيفها — الخطوات الثلاث نفسها والمفتاح الحالي نفسه، فالترويسة التي يرسمها التدفّق هي المدرِّج نفسه بوضوح الذي يستخدمه بقية التطبيق. ونصف Rust هو التدفّق على خطوته الثانية، بـ `timeline_clickable` مضبوطة فتأخذ خطوة الترويسة المكتملة عقد زرها؛ و`HkTimeline` العارية بجانبها في TSX هي الترويسة نفسها التي يرسمها التدفّق.

## التبديل: انزلاق ثم تحوّل

يُعرض تغيير الخطوة كنافذتين متتاليتين. في نافذة **الانزلاق** ينزلق المتن القديم خارجاً بينما ينزلق الجديد داخلاً، وكلاهما يرسم الترويسة معه، ويُطلب من ارتفاع الورقة المستضيفة أن يبقى مجمَّداً؛ وفي نافذة **التحوّل** يُعاد تدوير العقدة القديمة وتُسلَّم الورقة ارتفاعها الجديد فيمرّ الطيّ، إن وُجد، وحده. والنافذتان منفصلتان بالقصد: فحركة واحدة متزامنة كانت تُبطئ معالجات GPUs في الهواتف وتظهر ومضات على المنطقة كلها.

و`data-direction` في المسرح `forward` أو `back` وأصناف المتن تجعل الانتقال على المسرح (`hk-stepflow-enter-from` على المتن الداخل خلال الانزلاق، و`hk-stepflow-leave-to` على المغادر). والحركة المخفَّفة والمضيف بلا ورقة أنماط ينحلّان فوراً، بلا انزلاق ولا مؤقّتات تعيش أطول.

**[D]** نظير Rust هو آلة الحالة الخالصة لتلك المعالجة ولا يحفظ أي مؤقّتات أو قياسات أو مراجع في Vue. ويأخذ التبديل كله قيمة واحدة: `swap` (`Some(StepFlowSwap::slide(leaving_key))` تفتح نافذة الانزلاق، و`settle()` تنتقل إلى نافذة التحوّل، و`None` خاملة) ويرسم المتن المغادر من `leaving_children`. ومساعدات القرار مصدَّرة — `step_flow_begin_swap`، و`step_flow_direction_from_keys`، و`step_flow_bodies`، و`step_flow_body_classes` — و`step_flow_is_complete` / `step_flow_completed_count` تجيبان عن سؤال "أانتهى التدفّق" لأي أداة إنهاء يرسمها المضيف. **[D]** و`data-body-id` عدّاد تركيب أحادي في Vue، لكن النظير بلا هويات تركيب، فيحمل الرقم الترتيبي للمتن على المسرح بدل ذلك (`0` للمتن المغادر، و`1` للحالي). **[D]** ولا نظير في Rust للحدث المخصّص `hk-stepflow-swap` بفرق الارتفاع المقيس: فالمضيف يملك القياس والورقة معاً.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**الخصائص** — `StepFlow`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

نصف Rust في وسط الانزلاق، فتُظهر المتنين على المسرح — المغادر أولاً، مرسوماً بـ `hk-stepflow-leave-to`. ونصف TSX لا خاصية مكافئة: فـ Vue تركّب متنيها وتُقيلهما بنفسها، مع القياسات والمؤقّتات التي تُغلق النوافذ، فمسرحها لا يُرصد إلا في الراحة. ولهذا أيضاً لا عرض تفاعل للتبديل في هذه الصفحة: فكل حالة تستحق العرض إطار في وسط انتقال، وهي بالضبط ما تتحكم فيه خصائص Rust.

## الترويسة اللاصقة ونصيب المضيف

تثبّت `sticky_header` الترويسة في أعلى مضيف التمرير، ركوباً على عقد تثبيت التمرير: فتأخذ الترويسة `hk-scroll-pin`، و`data-side="top"`، و`data-strategy` بـ `bleed` (الافتراضي) أو `offset`. وتختار Vue‏ `offset` بنفسها عندما يعلن أقرب مضيف تمرير `data-pad-cover`؛ **[D]** ويأخذ نظير Rust ذلك الاختيار كخاصية متحكَّم بها `sticky_strategy`.

**[D]** وورقة تثبيت التمرير نفسها غير منعكسة في هذه الموجة، فترويسة Rust تُصدر العلامات لكن التثبيت يلتصق إلا أن يشحن المضيف تلك الطبقة. **[D]** ومعالجة التركيز تبقى أيضاً للمضيف: فـ Vue تُزيل تركيز الحقل المركَّز في المتن المغادر قبل أول إطار محرَّك (فحقل مركَّز كان يجعل لوحة التعبئة التلقائية في Android ترتجف في الانزلاق كله) بينما تحفظ التركيز قصداً على خطوة مدرِّج قادت التغيير، وذلك يحتاج `document.activeElement` ومشياً حيّاً في DOM لا يبلغه النظير.

## إمكانية الوصول

- الترويسة `HkTimeline` حقيقية: فالخطوة النشطة تحمل `aria-current="step"`، وعند ضبط `timeline_clickable` تكون كل خطوة ممكَّنة `role="button"` بـ `tabindex="0"` تجيب Enter وSpace كما تجيب النقرة. والخطوة غير المكتملة بعد تبقى خارج ترتيب التبويب، فمسار لوحة المفاتيح لا يمشي إلا في خطوات يجوز للمستخدم العودة إليها.
- ومتون الخطوات `<div>`s عادية بلا علامة معمارية خاصة بها. ولأن المتن يُعاد تركيبه عند التغيير، فأعلن التغيير بنفسك إن كان التدفّق يهمّ التقنيات المساعِدة — فـ `aria-current` في الترويسة ينتقل، لكن شيئاً لا يعلن "الخطوة الثانية من أربع" تلقائياً.
- ولا تجعل التدفّق نموذجاً يرسل بـ Enter إلا أن يكون Enter محصوراً بالمتن: فخطوة المدرِّج زر، وEnter شاردة عليها ستتنقّل بدل أن ترسل.
- والتبديل ينزع التركيز من المتن: فـ Vue تُزيل تركيز الحقل المركَّز في المتن المغادر قبل أول إطار محرَّك، فمستخدم لوحة المفاتيح كان يكتب داخل خطوة يفقد ذلك الحقل عند التنقّل. فأبقِ التأكيد داخل زر المتن نفسه بدل الاعتماد على Enter في حقل، وحرّك التركيز عمداً (إلى أول حقل في الخطوة الجديدة) عندما يستمر التدفّق. وتحت الحركة المخفَّفة يُزال الانزلاق وينحلّ التبديل فوراً، فتبقى إزالة التركيز تلك الشيء الوحيد من الانتقال.
- والخطوة التي يُعاد تركيب متنها شجرة جديدة؛ فإن أعدت التركيز إليها برمجياً فافعل ذلك بعد انحلال التبديل لا في وسط الانزلاق.

## المكوّنات ذات الصلة

- [HkTimeline](./timeline.md) — الترويسة التي يستضيفها هذا المكوّن، والاختيار الصحيح حين لا متن يتبدّل.
- `HkCrossfade` — التلاشي في الموضع المستخدم حين يتبادل عرضان بلا نموذج خطوات.
- [ScrollPin](./scroll-pin.md) — عقد الفراغ الأبيض الذي يركبه `sticky_header`.
- [SectionCard](./section-card.md) — اللوحة المعنونة الذي يجلس فوقها تدفّق خطوات عادةً.
