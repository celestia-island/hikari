---
title: PhaseTransition انتقال الأطوار
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition انتقال الأطوار

`HkPhaseTransition` تبديل آلة الحالة: أعطِه كائن `state` يحمل `type`، فيرسم الفتحة المسماة بذلك النوع داخل انتقال `mode="out-in"`، مفتاحيةً على النوع زائد بقية الحالة. وهو البدائي الصغير الأقدم لـ "هذا السطح له أطوار مسمّاة ولكل طور ترميزه الخاص" — loading وempty وerror وdone.

- اطلبه حين تكون الأطوار سلفاً مجموعة مغلقة من الفتحات وترميز كل طور مكتوباً مستقلاً. والتغيير تلاشٍ قصير بانزلاق (`out-in`: فالطور القديم يغادر قبل وصول الجديد)، طوراً واحداً في المرة.
- وهو **ليس** الأداة نفسها التي في [Crossfade](./crossfade.md). فذاك يحفظ الجيلين في خلية واحدة ويُذيب بتعتيم خالص؛ وهذا يعنون الفتحات ويشغّل تلاشياً زائد `translateY` بنبضة خروج بين الاثنين. فإن لم يكن يجب قصّ شيء وأردت بلا نبضة فراغ، فـ Crossfade هو الاختيار الحديث.
- وليس له كوريوغرافيا مقاس خاصة به — فالصندوق يتبع محتوى الطور نفسه. والتبديل الذي يجب أن يتحوّل صندوقه هو [TransitionContainer](./transition-container.md).

## الاستيراد

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` دالة عادية، `PhaseTransition(PhaseTransitionProps { … })`؛ وداخل `rsx!` يجوز إغفال كل خاصية — فاسم الطور والبصمة افتراضهما السلسلة الفارغة، وكذلك `content`، الذي يرسم حينها الغلاف حول لا شيء. و`phase_transition_key` الدالة المساعِدة العامة التي تبني مفتاح الانتقال، فيستطيع مضيف تثبيت اشتقاق المفتاح نفسه خارج المكوّن.

## الأطوار والفتحات والمفتاح

`state` هو `{ type, ... }`. والمكوّن يبحث عن الفتحة المسماة `state.type` ويرسمها بالحالة كلها وسيطاً لها؛ فإن لم تكن الفتحة موجودة رسم `null` — لا غلاف ولا خطأ. والمحتوى المرسوم ملفوف في `div.hk-phase-content`، ومفتاح الغلاف `state.type` زائد بصمة JSON للحقول الأخرى، فتغيير الطور يعيد تعنون العقدة، وتغيير حقل غير ذي صلة داخل الطور نفسه يعيد تعنونها كذلك.

ولأن الشجرة `<Transition name="hk-phase" mode="out-in" appear>`، فالطور الأول يتلاشى داخلاً عند التركيب (`appear` غير مشروطة هنا)، وتغيير يشغّل مغادرة الطور الخارج قبل دخول الطور الداخل، ومنحنيات الورقة غير متناظرة عن قصد: سريعة (0.15s) في الاتجاهين، و`hk-phase-enter-from` عند `translateY(8px)`، و`hk-phase-leave-to` عند `translateY(-8px)`.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**اللقطة إطار ساكن: التلاشي والانزلاق ليسا فيها.** فبطاقة Rust ترسم الطور الداخل كما يبدو بين النبضتين — غلاف `hk-phase-content` موجود، ويحمل `key`، ويحمل محتوى الطور نفسه؛ وأصناف `hk-phase-*` و`translateY` بينها تخصّ وقت تشغيل ينفّذ انتقالاً، وهو ما لا تفعله اللقطة. وصف الأزرار زخرفة خاملة في اللقطة للسبب نفسه: فاللقطة لا تشغّل نقرة أبداً.

## ما يحمله نظير Rust وما لا يحمله

النظير **تكييف**، وترويسة ملفه تقول ذلك. وثلاثة أشياء مختلفة بالبناء:

- **لا فتحات مسمّاة.** فـ tairitsu rsx لا سجل فتحات فيه، فيمرّر المتصل محتوى الطور النشط `content` (عنصراً) لا إحدى فتحات عدة. واسم الطور نفسه ينال خاصية `phase`، لأنه جزء من المفتاح.
- و**بصمة المفتاح على المتصل.** Vue يحسب `type + JSON.stringify(entries)` داخلياً. والنظير بلا انعكاس JSON في وقت التشغيل، فيمرّر المضيف `detail` — بصمته هو للحقول نفسها غير `type` — ويربط النظير المفتاح على `phase + ":" + detail`، أو على `phase` وحده حين تكون `detail` فارغة. وذلك ما تفعله `phase_transition_key`، وهو سبب أن الصيغتين **غير متطابقتين بايتاً ببايت** في مفاتيحهما حتى حين تتطابقان في DOM.
- و**لا مدير انتقالات.** فـ `tairitsu` بلا آلة `<Transition>`، فأصناف `.hk-phase-enter-active` / `-leave-active` في الورقة بلا مدير تلقائي في Rust: عند تغيّر المفتاح **يُعاد تركيب** الغلاف ببساطة، والمضيف الذي يريد التلاشي عليه تطبيق تلك الأصناف بنفسه. والـ CSS ما زال يُجمَّع ويُشحن في الصيغتين، فتتطابق أوراق الأنماط مع أن السلوك لا يتطابق.

والمكوّن لا يحجب محتواه أبداً في أي من الصيغتين: فالأطوار حصرية بالبناء، فلا تراكم ولا نسخة ميتة. وتلك هي النقطة الوحيدة التي يكون فيها هذا البدائي الأقدم *أبسط* من عائلة الإذابة — بثمن نبضة الخروج.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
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
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**الخصائص** — `PhaseTransition`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

البطاقتان أعلاه هما مغزى بصمة المفتاح: النوع نفسه، والحقول الأخرى مختلفة، فـ **مفتاحان مختلفان** وتبادلان منفصلان لا طور واحد محرَّر صامتاً. ومثال Vue يُظهر الأمر نفسه من الجهة الأخرى — فحقل `attempt` جزء من الحالة، فكل فشل يعيد دخول طور الخطأ ويعيد تشغيل تلاشيه. وفي إطار ساكن تكون بطاقتا Rust غير قابلتين للتمييز؛ والفرق تحمله المفاتيح داخل `div.hk-phase-content` لا البكسلات.

## الحركة المخفَّضة والورقة

الورقة تحفظ التلاشي التبادلي في التعتيم تحت `prefers-reduced-motion: reduce` وتسقط انزلاق `translateY` على الجانبين، وتقصّر المسارين إلى `--duration-fast`. ومفتاح `html[data-css-animations="0"]` العام في المضيف تعالجه ورقة السمة الخاصة بالمضيف، وهي تثبّت هذه الانتقالات كأي انتقال آخر — فكتلة الوسائط موجودة للمضيفين الذين لم يوصلوا المفتاح قط. وفي صيغة Rust لا يجري شيء من ذلك إلا إذا طبّق المضيف الأصناف، فمضيف Rust بـ حركة مخفَّضة يعيد التركيب بلا حركة ببساطة.

## إمكانية الوصول

- الأطوار حصرية والتبادل `out-in`، فلا تكون طوران في الشجرة وقابلتين للبلوغ في أي لحظة: فلا نسخة متقادمة تُقرأ ولا حبس تركيز داخل شبح. والثمن النبضة بين المغادرة والدخول، تُفرغ خلالها المنطقة لحظياً.
- ولا شيء يُعلَن. فـ `div.hk-phase-content` بلا دور وبلا سلوك منطقة حيّة، فتغيير طور من `loading` إلى `error` غير مرئي لقارئ الشاشة إلا إذا حمل ترميز طور الخطأ الرسالة نفسها ووضع المضيف منطقة حيّة بجانبه.
- والتركيز غير مُدار: فعنصر تحكّم مركَّز داخل الطور الخارج يُفكّ تركيبه معه، فيسقط التركيز إلى `body`. فانقل التركيز إلى الطور الداخل أولاً إن كان القارئ يعمل داخل القديم.
- و**الفتحة الغائبة ترسم لا شيء** — لا غلاف ولا احتياط. وفي Vue تلك منطقة فارغة صامتة، فاحفظ فتحة لكل `type` تستطيع آلة حالتك إنتاجه، أو تأكد أن طوراً مجهولاً بياضٌ مقصود. وفي Rust لا فتحات تُفتقد: فـ `content` ما مرّره المضيف، والمُغفَل هو البياض نفسه.
- وتحت الحركة المخفَّضة يكون التبادل تلاشياً مقصَّراً بلا إزاحة؛ والمحتوى ما زال يغيّر حالته، وصيغة Rust المعتمدة على إعادة التركيب وحدها تتغيّر فوراً.

## المكوّنات ذات الصلة

- [Crossfade](./crossfade.md) — الإذابة بتعتيم خالص في الموضع نفسه بلا نبضة خروج؛ البديل الحديث لمعظم استعمالات هذا المكوّن.
- [TransitionContainer](./transition-container.md) — تبديل محتوى يُقاس صندوقه ويُحوَّل.
- [ListTransition](./list-transition.md) — صفوف معنونة، حين تكون "الأطوار" في الحقيقة قائمة يتغيّر أعضاؤها.
- [PaneHolder](./pane-holder.md) — حين يجب أن تبقى الأطوار مركَّبة بدل تبديلها.
