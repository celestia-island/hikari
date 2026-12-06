---
title: درج تأجيل الطوارئ
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray درج تأجيل الطوارئ

`HkEmergencySnoozeTray` هو حيث يذهب تنبيه الطوارئ المؤجّل: "الإخفاء الآن" يجب ألا يجعل التنبيه يختفي، فيُصغَّر الشريط إلى حبّة دائمة في الزاوية اللاحقة من شريط الكروم — الشريط الذي يتشاركه شريط عنوان سطح المكتب وترويسة المتصفح. ويركّب المضيف الصينية هناك، بجوار أدوات التحكم بالنافذة.

وهو **تأليف محض** لموظّفات المنبع: الحبّات هي `HkPersistentToast` (أيقونة نبرة الخطورة، ووسم، وبطاقة تفصيل عند التحويم أو التثبيت)، والصف هو `HkPersistentToastGroup` (الأولى N ظاهرة، والباقي مطويّ في عدّاد `+N`). ولا ترميز حبّات مخصّصاً هنا.

- لجأ إليه كلما رُكِّب [EmergencyAlert](./emergency-alert.md): فالاثنان نصفا تدفق واحد — الشريط للحالة القائمة، والصينية لما أخفاه المستخدم.
- الصينية تصيّر **لا شيء البتة** ما دام لا تنبيه مؤجّل، فلا تكلّف صف الكروم شيئاً حين لا شيء مما يُعرض.
- هذا المكوّن **خاص بـ Vue وحده** — فحزمة Rust لا تحوي صينية ولا سياق طوارئ.

## الاستيراد

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

لـ`HEmergencySnoozeTray` خاصيتان، كلتاهما عن العرض:

- `iconOnly` (افتراضياً `false`) تطوي كل حبّة إلى أيقونة نبرتها. والمضيف يقرّر متى — و`useBreakpoint().isMobile` هو المحرّك المتوقّع — لأن نقطة الانكسار من سياق شريط الكروم لا من شأن الصينية نفسه.
- `maxVisible` (افتراضياً `0`، أي "دع الصينية تقرّر") هو عدد الحبّات الظاهرة قبل أن يتولّى العدّاد `+N`. وتُحلّ `0` إلى **1 حين تكون `iconOnly`** و**3 في غير ذلك**، وهذا هو شكل الهاتف تماماً: أيقونة واحدة مع عدّاد.

تقرأ الصينية سياق تنبيه الطوارئ المشترك (`useEmergencyAlert`)، فلا تحتاج إلى خصائص لتعرف ما تعرضه.

## الحبّات: النبرة والوسم وبطاقة التفصيل

يصير كل تنبيه مؤجّل حبّة تتبع نبرتها خطورته — فتنبيهات `danger` تُصيَّر بنبرة الخطأ، وتنبيهات `warning` بنبرة التحذير — ووسمها عنوان التنبيه. والحبّة تقتطع ولا تلتفّ، ولهذا وُجدت بطاقة التفصيل: تحويم الحبّة أو تركيزها يفتح بطاقة مثبّتة تعرض نص التنبيه العابر الأصلي (أيقونة النبرة والعنوان والوصف).

تلك البطاقة هي الحكاية كلها التي ترويها الصينية. فزر الصينية الخاص "إظهار مجدداً" **أُحيل إلى التقاعد** — واستعادة التنبيه المؤجّل صارت في لوحة [NotificationBell](./notification-bell.md)، وهي سطح السجل. ولذلك يجد المستخدم الذي أخفى تنبيهاً مكانين له، والجرس وحده هو القادر على إعادته.

ولا تحمل الحبّات نصاً ولا أداة إغلاق: فهي صف تذكير لا سطح تحكّم.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

يرفع المثال ويؤجّل على مستوى الوحدة كي تكون للصينية حبّة من أول رسم؛ وفي صفحة حقيقية ينتمي النداءان إلى دورة حياة الحالة نفسها لا إلى الاستيراد.

## الأشرطة الضيقة والطيّ

مع `iconOnly` تُسقط كل حبّة وسمها وتصير رمز النبرة وحده — وما زالت زراً حقيقياً، وما زالت تفاعلية كلياً عبر فتحة التفصيل، ويُعلن اسمها عبر `aria-label` المأخوذ من نص الوسم. فالصينية لا تنتزع الوسم من التقنيات المساعدة، بل من البكسلات فقط.

تُظهر المجموعة أول `maxVisible` حبّة وتصيّر عدّاداً `+N` للباقي. والعدّاد `span` عادي لا عنصر تفاعلي، فلا يمكن توسيع قائمة طويلة جداً من التنبيهات المؤجّلة من الصينية — ولوحة الجرس هي القائمة الكاملة.

ولأن الصينية `inline-flex` بـ`min-width: 0`، فهي تجلس في صف كروم مرن دون أن تفرض توسيعه؛ والمجموعة تطوي الفائض بدل لفّ الحبّات إلى سطر ثانٍ.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

الصفوف الثلاثة هي التنبيهات المؤجّلة الأربعة نفسها تحت ثلاث سياسات: الافتراضية (ثلاث حبّات مع عدّاد)، و`maxVisible={2}` صريحة، وشكل الهاتف (حبّة أيقونة واحدة مع العدّاد).

## أين تسكن، وما لا تفعله

تنتمي الصينية إلى الزاوية اللاحقة من شريط الكروم، بجوار أدوات التحكم بالنافذة، وتُركَّب مرة واحدة — بالقاعدة نفسها "مرة واحدة لكل صدَف" كما في [EmergencyAlert](./emergency-alert.md) و[NotificationBell](./notification-bell.md). وورقة أنماطها صغيرة بقرار مقصود: تعرّف صف الصينية المضمّن وكتلة محتوى بطاقة التفصيل، ولا شيء آخر. وحبر الحبّات يأتي من أصناف نبرة المنبع.

لا مؤقّت ولا استقصاء دوري ولا حالة خاصة بها: تُعاد الصينية التصيير حين يتغيّر سياق التنبيه، والتنبيه الذي يتوقف عن التأجيل (أُلغي تأجيله، أو مُحي، أو أُعيد رفعه نشطاً) يختفي ببساطة من الصف.

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## إمكانية الوصول

- كل حبّة `<button>` حقيقية باسم متاح من عنوان التنبيه، حتى في وضع `iconOnly` — فالوسم ينتقل من البكسلات إلى `aria-label` ولا يُسقَط. والنبرة تُعبَّر عنها بصنف نبرة الحبّة وأيقونتها لا بالاسم، فحبّة التحذير وحبّة الخطورة تُعلنان بنوع الاسم نفسه.
- تُفتح بطاقة التفصيل عند التحويم **وعند التركيز**، فيبلغ نصّ عنوان تنبيه مقتطَع كاملاً من غير مؤشّر. ولا سبيل إلى إبقائها مفتوحة من لوحة المفاتيح بعد إبقاء التركيز على الحبّة، ولا شيء يعلن بوجود أداة تفاصيل.
- العدّاد `+N` نص عادي بلا دور وبلا نافذة منبثقة: يسمع مستخدم قارئ الشاشة العدّ لكنه لا يبلغ الحبّات المطويّة من الصينية. والقائمة الكاملة — مع إجراء الاستعادة — في لوحة الجرس.
- لا تصيّر الصينية شيئاً حين لا شيء مؤجّل، فلا صف الكروم حائزاً على عنصر نائب فارغ ولا منطقة ميتة قابلة للتركيز.
- الصينية ليست منطقة حية: تأجيل تنبيه والصينية على الشاشة يضيف حبّة صامتاً. فشريط التنبيه الجازم هو ما أعلن الحالة؛ والصينية تحفظه ظاهراً فقط.
- تجلس الحبّات في زاوية الكروم اللاحقة بترتيب DOM، فترتيب القراءة هو ترتيب التنبيهات لا ترتيب الخطورة: والصينية لا ترتّب بالنبرة.

## المكوّنات ذات الصلة

- [EmergencyAlert](./emergency-alert.md) — الشريط الذي يرسل تنبيهه هنا عبر "إخفاء الآن".
- [NotificationBell](./notification-bell.md) — اللوحة التي تسرد الوقائع المؤجّلة بإجراء "إظهار مجدداً".
- [BlockingToast](./blocking-toast.md) — العضو الآخر الذي يُقيَّد إغلاقه في السجل بدل أن يضيع.
