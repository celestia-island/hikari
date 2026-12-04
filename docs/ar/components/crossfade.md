---
title: Crossfade تلاشٍ متقاطع
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade تلاشٍ متقاطع

`HkCrossfade` هو الذوبان في الموضع نفسه: يتلاشى المحتوى القديم بينما يتلاشى الجديد داخلاً، في المكان ذاته. يرسم شبكة ذات خلية واحدة يشغل فيها كل جيل الخلية نفسها، فيتراكب الاثنان على الهندسة نفسها طوال مدة التبادل — بلا نبضة فراغ بينهما، وبلا إعادة تدفّق جنباً إلى جنب، ويبقى المضيف الذي يقيس على محتواه بطول الأطول منهما حتى يكتمل الخروج.

- استعن به كلما كان مفتاح يسمّي "ما هو على المسرح" وكان التغيير يجب أن يُقرأ ذوباناً: تبديل عرض أو نمط، أو بطاقة مصادقة تنتقل بين شاشات، أو لوحة إعدادات. غيّر `swapKey` فيجري التبديل؛ وارسم القيمة نفسها فلا يحدث شيء.
- التبادل **شفافية صرف، وليس تحويلاً أبداً**. هذا هو العقد الذي تتّكل عليه مستهلكاته، وهو أيضاً سبب وجود [DirectionalSwap](./directional-swap.md) كمكوّن منفصل بدل خاصية هنا، وسبب حاجة التبديل الذي يغيّر الارتفاع إلى [TransitionContainer](./transition-container.md)، الذي يلفّ هذا المكوّن ويُسلسِل تحوّل الصندوق حوله.
- وإن كان على لوحة أن تبقى **مركَّبة** بينما أخرى على الشاشة (مخزن مسوّدة، أو قماش، أو مقبس)، فالذوبان هو الأداة الخطأ: استخدم [PaneHolder](./pane-holder.md) بدلاً منه.

## الاستيراد

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` دالة عادية، `Crossfade(CrossfadeProps { … })`؛ وداخل `rsx!` تكون صيغة العنصر `Crossfade { … }` ويمكن حذف كل خاصية. والفتحة الافتراضية في صيغة Vue هي الحقل `children` المطلوب في Rust، وهناك حقل واحد يحتاجه النظير وليس في Vue — `previous`، الجيل الخارجي المجمّد — لأن اللقطة لا تستطيع الاحتفاظ بشجرة فرعية كما يفعل `<Transition>` في Vue مع طفله.

## الذوبان، وما يمكن للقطة أن تُظهره منه

التبديل هو هوية عنصر واحدة (`swapKey`) تُستبدل بأخرى داخل `<Transition>` في النمط الافتراضي **بلا `mode`** — وهذا الحذف هو المكوّن كلّه: فـ `out-in` سيعيد فراغَ الخروج بين الجيلين، و`in-out` سيكدّس نسختين بتمام الشفافية. وغلاف العنصر `div.hk-crossfade-item` عادي يحمل `data-crossfade-key`، ويعمل الجانبان بـ `--duration-normal` بمنحنى ease-out، والنسخة الخارجة تُسقط أيضاً أحداث المؤشر وتُعلَّم `inert` / `aria-hidden` خلال التبادل.

`appear` يُذيب العنصر الموجود عند التركيب؛ وهو معطّل افتراضياً، لأن أول رسم — هيكل، أو عرض مستعاد — يجب ألا يتحرّك أبداً. و`tag` يختار عنصر المضيف (`div` افتراضياً) ويُطبَّق كما هو في Vue؛ أما النظير فيُرجع السلسلة الفارغة إلى `div` حتى لا يرسم اسم عنصر معطوب أبداً.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**اللقطة إطار ساكن، والذوبان نفسه ليس فيها.** يرسم سياج Rust أعلاه لحظة واحدة من التبادل — الجيلان في الخلية، والمجمّد تحت الداخل — والحركة التي ستحمل هذين الساكنين من شفافية 1 إلى 0 ومن 0 إلى 1 تقودها بيئة تشغيل المضيف، لا اللقطة أبداً: فاللقطة ترسم ترميزاً، ولا تشغّل انتقالات. ويصدق الشيء نفسه على ذوبان التركيب في `appear` وعلى تسلسل الدخول الموصوف أدناه؛ وما يمكن لعمود Rust أن يثبّته هو بالضبط ما هو قابل للملاحظة في DOM في طور واحد. وفي البطاقة أعلاه، الجيل الثاني من التلاشي المتقاطع الأول مُهيّأ عند `enter-from` (شفافية 0) بينما يجلس المحتفَظ به عند `leave-from`، والتلاشي المتقاطع الثاني هو مسار `disabled`: عنصر عارٍ واحد، بلا شبح.

## الطور المتحكَّم فيه (Rust) مقابل خطّافات Transition (Vue)

تقود Vue هذا المكوّن من محرّك الانتقال `<Transition>` المحكوم بـ rAF: فـ `beforeEnter` / `beforeLeave` يسلّحان نافذة الانتقال المُبلَّغ عنه وحارس وقوع التبديل، و`afterLeave` يستقرّ بهما، والنسخة الخارجة تُعلَّم خاملة في طريق خروجها. وليس في tairitsu خطّافات انتقال، فيحوّل النظير دورة الحياة تلك إلى **خاصية `phase` متحكَّم فيها** ويترك للمضيف دور الساعة:

- `enter` — تبديل سُلّح للتوّ: الجيلان مهيّآن في حالتهما `*-from`.
- `entering` — الذوبان المتزامن يعمل: الداخل عند `*-enter-to`، والخارج المحتفَظ به عند `*-leave-to`.
- `leaving` — ذيل التبديل: الجيل الخارجي وحده لا يزال يتحرّك.
- `idle` — لا شيء في الجريان؛ ولا أصناف انتقال إطلاقاً.

وجدول أصناف النظير لهذه الحالات هو مجموعة أصناف `hk-crossfade-*` نفسها التي تكتبها `Transition` في Vue، فلا تحتاج الورقة إلى لهجة ثانية. وخاصيتان أخريان تعيدان إنتاج مسارات تسلكها Vue من تلقاء نفسها: `suppressed` هو حكم حارس المضيف (وهو `suppress` الداخلي في Vue)، وكلٌّ من `disabled` و`suppressed` يرسم الجيل الداخل **عارياً** — بلا أصناف انتقال وبلا شبح — وهو بالضبط مسار الرسم المنحطّ في Vue.

**المضيف هو من يقود `previous`، وهذا أكبر اختلاف في المكوّن.** تحتفظ `<Transition>` في Vue بالشجرة الفرعية المرسومة القديمة مركَّبة حتى `afterLeave`؛ أما النظير فلا يستطيع أخذ لقطة لشجرة فرعية، فيمرّر المضيف الجيل المجمّد كـ `previous` مع `previous_key` ويمسح كليهما حين يستقرّ الخروج. ولا يوجد شبح إلا ما دام الطور ليس `idle` وكان المفتاحان مختلفين (فالرجوع إلى المفتاح نفسه، أو مفتاح سابق فارغ/غائب، لا يترك شيئاً) — ولأن عنصر `previous` الغائب يظل يرسم **صندوقاً فارغاً**، فإن هندسة الذوبان تنجو مع مضيف لم يحفظ إلا المفتاح.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

كلتا البطاقتين ساكنتان للمكوّن نفسه تفصلهما حالة واحدة: الأولى جيل مستقرّ، والثانية إطار ما قبل تبديل. و`appear` في جانب Vue و`phase: Idle` عند التركيب في جانب Rust هما البيان نفسه — "المحتوى الموجود هنا الآن لم يصل بالتحرّك إلى الداخل". ولا يوجد `appear` إطلاقاً في النظير: فالمضيف المتحكَّم فيه يعبّر عن ذوبان التركيب بالبدء عند `Enter` بدل `Idle`، ولهذا تغيب الخاصية من جدوله بدل أن تُهمَل.

## تسلسل الدخول وحارس الوقوع

`enterDelay` (ms، الافتراضي `0`) يُبقي جهة **الدخول** عند شفافية 0 لنبضة قبل أن يبدأ تلاشيها، فيستطيع تبديل يغيّر الارتفاع أن يُلاشي المحتوى القديم أولاً ثم يُلاشي الجديد فقط حين يصبح الصندوق جاهزاً. والتأخير المطبَّق ليس نمطاً وقتياً: بل يسافر كخاصية مخصّصة `--hk-crossfade-enter-delay` على المضيف، وتقرأها قاعدة الدخول في الورقة بعد اختصارها `transition`. والخاصية نفسها لا تفعل إلا أن **توسّع ميزانيات المكوّن** — الحارس ونافذة الانتقال المُبلَّغ عنه — لتغطي أسوأ حالة إمساك. أما المكوّن الذي يقودها فعلاً فهو [TransitionContainer](./transition-container.md).

والنصف الآخر من قصة السلامة هو حارس وقوع التبديل: الميزانية `450ms` (`CROSSFADE_WATCHDOG_MS`) زائد `enterDelay` غير السالبة، وهي أعلى من أي إكمال سليم للذوبان. وإن كان المحرّك معطوباً (rAF متجمّد، فلا يمكن للعنصر الخارجي أن يُزال من التركيب)، فإن الكنس يزيل الأصناف المجمّدة ويحذف العنصر المتقادم وينتقل إلى الرسم المتزامن حتى يعيد `swapKey` التالي تسليح Transition.

تفاوتان يستحقّان المعرفة قبل نقل مضيف:

- **خاصية التأخير تُضبط بشكل مختلف.** تضبط Vue `--hk-crossfade-enter-delay` على **سلف** من الخارج، وعليها إعادتها إلى `0ms` بعد كل تبديل، وإلا يرث تلاشٍ متقاطع متداخل في الفتحة نبضة متقادمة كاملة. أما النظير فيعلن الخاصية على **جذره هو، من `enter_delay`** — فيُحدّد التلاشي المتقاطع المتداخل إمساكه الخاص، ولا يصل إليه إلا قيمة المضيف الخارجية بالميراث.
- **الحارس بيانات، لا مؤقّتاً.** في Rust، `crossfade_watchdog_budget_ms` و`crossfade_watchdog_should_remove` (صنف الخروج المجمّد **و** مفتاح عنصر لم يعد النشط) و`crossfade_retains_previous` هي الميزانية ومسنَد الكنس وقاعدة الاحتفاظ؛ والمضيف يملك الساعة التي تشغّلها.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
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
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**الخصائص** — `Crossfade`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

`enter_delay: 300.0` يكتب `--hk-crossfade-enter-delay:300ms` على جذر النظير نفسه ويوسّع ميزانياته إلى `750ms` — والإطار الساكن هو **إطار ما قبل الدخول**: المحتوى الداخل في الخلية، مرسوم شفافاً بـ `-enter-from`، منتظراً انقضاء الإمساك. وتثبيت القيم غير المتناهية متعمَّد: فـ `NaN` / اللانهاية تُقرأ كعدم إمساك، فلا يوقف رقم معطوب المحتوى خارج الشاشة أبداً.

## إمكانية الوصول

- الجيل الخارجي محتوى ميت ويُخرج من **ترتيب Tab وشجرة إمكانية الوصول معاً**: `inert` مع `aria-hidden="true"` ما دام يذوب. وبلا ذلك تسير قارئة الشاشة في نسخة متقادمة مكرّرة من اللوحة طوال التبديل، وقد تقع ضغطة Tab داخل نسخة على وشك الزوال.
- **المقايضة هي التركيز.** عنصر تحكّم مركَّز داخل العنصر الخارجي يفقد التركيز بمجرّد أن يصيب `inert` — أي أسرع من الزوال بمقدار `--duration`. لذا على المضيف الذي يبدّل منطقة يعمل فيها المستخدم أن ينقل التركيز **أولاً**، ثم يغيّر `swapKey`.
- **الحركة المخفّضة تبقي الذوبان لكنها تقصّره**: تحت `prefers-reduced-motion: reduce` تعود قاعدتا الانتقال إلى `--duration-fast` (0.15s). والتلاشي لا يحمل حركة، ولهذا يُبقى التبادل بدل إزالته. أما المضيفون الذين يقودون المفتاح العام `html[data-css-animations="0"]` فيثبّتون كل انتقال في ورقة سمتهم؛ وهذا المكوّن لا يضيف متغيّراً له.
- عنصر المضيف `<div>` عادي افتراضياً ولا يحمل دوراً ولا اسماً ولا دلالة حيّة — فأعلِن "تغيّر العرض" بنفسك إن كان القارئ يعتمد على سماع ذلك. ولا شيء في المكوّن قابل للتركيز: فوقفات Tab تخصّ محتوى الفتحة كلياً.
- `disabled` ومسار `suppressed` في الحارس يرسمان عنصراً عارياً بلا أصناف انتقال، فلا توجد حالة يكون فيها المحتوى غير مرئي بانتظار حركة.

## المكوّنات ذات الصلة

- [DirectionalSwap](./directional-swap.md) — الهندسة نفسها ذات الخلية الواحدة زائد انتقال يعرف الاتجاه؛ في Vue وحده.
- [TransitionContainer](./transition-container.md) — هذا الذوبان ملفوفاً بتحوّل عرض/ارتفاع مقيس، للتبديلات التي يتغيّر فيها الصندوق.
- [ListTransition](./list-transition.md) — النظير في القوائم المفتَّحة: صفوف تدخل وتخرج وتُغلق الفجوة.
- [PhaseTransition](./phase-transition.md) — تبديل الفتحة-لكل-حالة الأقدم، بنبضة `out-in` وتلاشٍ ثابت.
- [PaneHolder](./pane-holder.md) — البديل حين يجب أن تبقى اللوحات مركَّبة بدل التبديل.
- [Glow](./glow.md) و[Background](./background.md) — التأثيرات المحيطة الخاصة بـ Rust: حركة تعيش خارج أي تبديل محتوى.
