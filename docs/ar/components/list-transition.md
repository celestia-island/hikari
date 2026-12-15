---
title: انتقال القائمة
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition انتقال القائمة

`HkListTransition` هو إخراج حركة القائمة المفتاحية: فالصفوف تتلاشى وتتدرّج دخولاً، وتنطوي المساحةُ التي شغلتها عند الإزالة، ويجعل أخواتها ينزلقن إلى المواضع الجديدة. وهو الحاوية الأساسية لـ "تغيّرت بنود القائمة" في المكتبة — فالصفوف والبطاقات والشلالات كلها تشغّل إضافتها وإزالتها وإعادة ترتيبها عبره بدل حركة تدرّج مصنوعة يدوياً، فيُكتب الإخراج الحرّكي وتقرير الحركة وانطواء تقليل الحركة مرة واحدة.

- استعمله حول أي قائمة مفتاحية ترسمها: أعطِ كل صف مفتاحاً مستقراً، ولفّ القائمة، فيأتي الإضافة / الإزالة / النقل بحركة العائلة مجاناً. والقائمة المرسومة بالجملة التي ينبغي أن تظهر صامتة تُبقي `appear` مطفأ، وهو الافتراضي.
- هو الشقيق القائمي لـ [Crossfade](./crossfade.md): فذاك يبدّل **جيلاً واحداً** من المحتوى في مكانه، وهذا يحرّك **عدة** صفوف دفعة واحدة ويملك أيضاً المساحة التي يفرجون عنها.
- أما الجانب المفرد الذي يجب أن تبقى نسخته حيّة فاستخدم له [PaneHolder](./pane-holder.md)؛ ولتبديل محتوى واحد يتغيّر صندوقه [TransitionContainer](./transition-container.md).

## الاستيراد

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` دالة عادية، `ListTransition(ListTransitionProps { … })`؛ وداخل `rsx!` يجوز حذف كل خاصية — فـ `items` الفارغة وبلا صفوف `leaving` قائمة فارغة قانونية لا ترسم صفوفاً ولا تُفشل التشغيل. وصيغة Vue تأخذ صفوفها أبناءً مفتاحية للفتحة الافتراضية؛ والنظير يأخذها متجهاً `items` من `ListTransitionItem { key, content }`، زائد متجه `leaving` للصفوف التي ما زال المضيف يحتفظ بها.

## المتغيّرات والمدد ومسار النقل

خمسة متغيّرات دخول/خروج، كلها باسم `hk-list-{variant}` في DOM:

- `pop` (الافتراضي)، و`slide`، و`fade` — التلاشيات القياسية للدخول/الخروج؛ والصف الخارج يُرفع من التدفق (`position: absolute`) فتنقبض المساحة فوراً.
- `grow` — دخول بالتكبير مع تتابع بضربة واحدة؛ والخروج ينطوي في مكانه والأخوات يسددن الفجوة بعده.
- `reveal` — عصر يراعي الارتفاع: فالصفوف الداخلة تتمدد من 80% من ارتفاعها الطبيعي، والخارجة تنكمش رجوعاً، فيتحرك ارتفاع الحاوية نفسها.
- `surface` — إخراج النوافذ: يعلو الصف 10px بينما يستقرّ من تكبير 97% ويتلاشى دخولاً، ويغادر بأن يغرق رجوعاً؛ والأخوات ينزلقن إلى المساحة المحرَّرة.

ثلاث خصائص مخصصة تحمل الساعة: فمسار النقل (FLIP) يشغّل `--hk-list-duration` (0.3s)، ومسارا الدخول والخروج يشغّلان نصفها (0.15s) ويبدآن **في الوقت نفسه** مع النقل — فصف قديم ينكمش بعيداً بينما ينزلق جيرانه، ولا شيء ينتظر شيئاً. ويتجاوز المضيف لكل مثيل بـ `duration` / `enterDuration` / `leaveDuration` (أوقات CSS، تُنشر كالخصائص الثلاث على عنصر المضيف)، أو يضبط الخصائص على أي سلف، لأن الخصائص المخصصة تُورَّث.

`move` يشترك في تمريرة FLIP على الأخوات؛ ومع إطفائه يحمل عنصر المضيف `hk-list-move-disabled` بدلاً منها. خاص بـ Vue: فالنظير في Rust يكتب ذلك الصنف أيضاً (عبر خاصيته `move_enabled`)، لكن tairitsu ترقع بلا تمريرة FLIP، فلا شيء ينزلق هناك على أي حال.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**المقتطف إطار ساكن؛ والإخراج الحرّكي ليس فيه.** ترسم بطاقة Rust دفعة واحدة: ثلاثة صفوف نشطة بترتيب `items` وشبح محتفظ به واحد بعدها. والطور هو `Idle` الافتراضي، فلا يحمل أي صف صنف انتقال والشبح هو ببساطة صف إضافي في الذيل — صورة دفعة استقرّت. وكل خطوة كانت ستجعله يتحرك (صف يتدرّج عند `-enter-from`، والأخوات تنقلب بـ FLIP، والشبح ينكمش بعيداً) تقودها بيئة تشغيل المضيف، والمقتطف يرسم الترميز دون تشغيل أي منها.

## الدفعة المتحكَّم فيها (Rust) مقابل TransitionGroup (Vue)

تشغّل `TransitionGroup` في Vue الدفعة عبر خطافات لكل ابن: فـ `beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` تحسب مرجعياً نافذة انتقال واحدة مُبلَّغة، وفي `beforeLeave` يُثبَّت الصف الخارج عند هندسته قبل الترقيع ليبقى الشبح ذو الموضع المطلق حيث رآه المستخدم آخر مرة بالضبط. ولا خطافات انتقال لـ tairitsu، فيحوّل النظير الدفعة إلى **طور `phase` متحكَّم فيه**:

- `enter` — الدفعة تشكّلت للتو: الصفوف الداخلة عند `*-enter-from`، والخارجة عند `*-leave-from`.
- `entering` — جارية: الصفوف الداخلة عند `*-enter-to`، والخارجة عند `*-leave-to`.
- `leaving` — الذيل: الصفوف النشطة استقرّت، ولا تتحرك إلا الصفوف المغادرة.
- `idle` — لا شيء في الطريق؛ بلا أصناف على الإطلاق.

`list_transition_row_classes` هو الجدول الكامل؛ و`list_transition_name` يعطي `hk-list-none` عند `disabled` (وعندها لا يتغيّر تعيين الطور، فالسابقة وحدها تتحرك)، و`list_transition_ghost_keys` قاعدة الاحتفاظ — فمفتاح عاد إلى `items` لا يُشبح أبداً، والتكرارات تنطوي والمفاتيح الفارغة لا تفتح صفاً أبداً — و`list_transition_uses_absolute_leave` هي مجموعة المتغيّرات التي تحتاج قاعدة خروجها إلى تثبيت الهندسة عند المضيف، و`list_transition_enter_ms` هي الميزانية التي يحتاجها المتغيّر، ولهذا يبقى كل متغيّر داخل نافذة التقرير البالغة 320 ms.

وفرقان بنيويان يظهران حتى في إطار ساكن: فالنظير **يلفّ كل صف في `div` عادي قائمة أصنافه هي بالضبط ما يعيده `list_transition_row_classes()`** — `hk-list-{variant}-enter-active` مع `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`، أو `hk-list-{variant}-leave-active` مع `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`، وبادئة `hk-list-none` عند `disabled` — يحمل مفتاح الترقيع و`data-list-key`، لأن tairitsu لا تستطيع حقن صنف في عنصر يقدّمه المستدعي؛ فمضيف تخطيطه حسّاس للصندوق الإضافي يستطيع استهداف صفوفه عبر `[data-list-key]` أو تنميق محتوى صفه بنفسه. والصف المستقر (`Idle`) لا يحمل أي صنف، ولا وجود لصنف تغليف ثانٍ ثابت: فـ `.hk-list-item`، الصندوق الذي كانت ترسمه ورقة أنماط markdown المتقاعدة، لم يبقَ له اليوم مُصدِر ولا قاعدة في هذه الشجرة. والنظير له خمسة متغيّرات لا ستة: فمتغيّر `surface` في Vue (إخراج النوافذ) لا مقابل له، ويعرض `ListTransitionVariant` القيم `pop` / `slide` / `fade` / `grow` / `reveal`، ومضيف Rust الذي يريد حركة السطح عليه أن يبنيها أو يستخدم مكوّن Vue.

ومدد الصفوف خصائص الملف المضيف المخصصة في Rust لا خصائص المكوّن، فميزانية التقرير الثابت `LIST_TRANSITION_REPORT_MS` (320 ms) لا توسيع Vue لكل مثيل.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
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
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**الخصائص** — `ListTransition`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

تثبّت تلك الحاوية المقتطف الساكن المثير: فـ `phase: Entering` يضع `hk-list-slide-enter-to` على الصفين الباقيين و`hk-list-slide-leave-to` على `one` المحتفظ به، الذي يتبع الدفعة — الإطار الذي فيه الشبح في طريقه للخروج والباقون هبطوا أصلاً. و`appear` خاص بـ Vue وحده: فمضيف متحكَّم فيه يعبّر عن دخول التركيب بالبدء عند `Enter`، والنظير ليس له هذه الخاصية ببساطة.

## تقليل الحركة، والهندسة التي يدين بها المضيف

يعطّل الملف المضيف الحركة تحت `prefers-reduced-motion: reduce` وتحت مفتاح المضيف `html[data-css-animations="0"]` — والقائمة بالضبط الموضع الذي يستطيع فيه طيّ أو تصفية إزالة عشرة صفوف دفعة واحدة، ولا يجوز أن يصير الانطواء عرض شرائح لقارئ طلب ألّا يكون كذلك. ولأن الانسحاب مكتوب في الملف المضيف (لا مدة مضمّنة)، يبلغه استعلام وسائط في الصيغتين.

الشيء الوحيد الذي يدين به مضيف Rust للنظير هو التثبيت: ففي المتغيّرات التي ترفع قاعدة خروجها صفاً من التدفق (`pop` / `slide` / `fade` / `grow`) يُوضع الشبح مقابل صندوق حشو المضيف، والمضيف الذي ينكمش إلى حجم محتواه يعيد ضبط أصله بمجرد خروج الشبح من التدفق. وVue تثبّت الصف عند هندسته قبل الترقيع في `beforeLeave` وتعوّض في تمريرة الترقيع نفسها؛ والنظير يترك ذلك القياس للمضيف — `list_transition_uses_absolute_leave` تسمّي صنف المتغيّرات التي تحتاجه، والمضيف يقيس ويُموضع الصفوف المحتفظ بها بنفسه.

تقرير الحركة محسوب مرجعياً عبر الدفعة في كلتا الصيغتين: فدفعة من N صفوف تسلّح N مطالبات على المسار المشترك، ويبقى المسار مسلّحاً حتى يستقرّ آخر صف — فلا تُقطع إخراجاً حرّكياً بـ JS يجب أن يعيش أطول من عمل CSS (كإعادة تمركز ملف للصفوف بعد اختفاء صف).

## إمكانية الوصول

- الصفوف المائتة محتوى ميت في Vue: فالصف الخارج يُعلم `inert` قبل تثبيته خارج التدفق، فلا يستقبل نقرات — والأهم أنه لا يستقبل تركيز Tab. و`pointer-events: none` وحدها لا تفعل ذلك؛ فـ Tab يهبط في منتصف الخروج كان سيركّز عنصر تحكّم محكوماً عليه ويسقط التركيز إلى `body` عند فكّ تركيبه. والنظير لا يستطيع تعليم صف بأنه inert للمضيف (فصفوفه صناديق عادية)؛ وعلى المضيف الذي يُبقي أشباحاً حوله أن يفعل الشيء نفسه.
- أعلِن الدفعة لا الصفوف: فـ `TransitionGroup` لا تضيف منطقة حيّة ولا دور قائمة، ولا يفعل النظير ذلك. وإذا ظهرت صفوف أو اختفت دون فعل المستخدم (تصفية أو تحديث)، فالعَدّ مكانه سطر الحالة الخاص بالمضيف.
- المفاتيح هوية لا تسميات: فـ `data-list-key` للصف هو ما تتبعه الحركة. وإعادة استخدام مفتاح لمحتوى مختلف تجعل الصف المنقول يبدو كتحرير؛ وتغيير مفتاح لصف واحد يجعله يبدو كإزالة زائد إدراج.
- تحت الحركة المقلَّلة تظهر الصفوف وتختفي ببساطة — انطواء الملف المضيف نفسه، بلا مدة مضمّنة يمكن تجاوزها — فلا يوجد محتوى موقوف في منتصف انتقال أبداً.
- عنصر المضيف حاوية عادية بلا دور: فدلالات القائمة (`ul` / `li`، أو قائمة ARIA) على المضيف، وهذا المكوّن لا يضيفها ولا يزيلها. مرّر `tag="ul"` وصفوفاً `<li>` مفتاحية حين تكون القائمة قائمة بمعنى المستند.

## المكوّنات ذات الصلة

- [Crossfade](./crossfade.md) — جيل واحد من المحتوى يُبدَّل في مكانه؛ الشقيق ذو الصفوف المتعددة لهذا المكوّن.
- [TransitionContainer](./transition-container.md) — تبديل محتوى واحد يتحوّل صندوقه، حين تكون "القائمة" لوحة واحدة فعلاً.
- [DirectionalSwap](./directional-swap.md) — تبادل ألواح واعٍ بالاتجاه؛ خاص بـ Vue وحده، كبقية فروق جانب Vue في هذه الصفحة.
- [PaneHolder](./pane-holder.md) — البديل الذي يُبقي التركيب حين يجب ألّا تُعاد الصفوف بناءً.
