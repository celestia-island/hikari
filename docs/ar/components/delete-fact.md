---
title: حقيقة الحذف
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact حقيقة الحذف

- استخدم حبّة واحدة لكل حقيقة يحتاج إليها القارئ ليتعرّف على هدفه: الاسم (والاسم المستعار إن وُجد)، والمالك، والحجم أو العدّادات، وأسماء الموارد المرتبطة.
- الحبّة صغيرة عمداً وبلا حالة: إنها زوج `<span>` يتضمّن جزء تسمية وجزء قيمة، لا شيء يُركَّز عليه ولا شيء يُخفى.
- البوابة التي تستضيفها هي [DeleteGateWindow](./delete-gate-window.md)؛ وعنصر التحكّم الذي يؤكّد الحذف فعلاً هو [SerpentineUnlock](./serpentine-unlock.md).

## الاستيراد

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` في Vue وحدها: فـ `packages/components/src` ليس فيها `delete_fact.rs` ولا `pub fn DeleteFact`، فجانب Rust من هذه الصفحة بلا مقابل في هذه الموجة. والخاصيتان كلتاهما سلاسل مطلوبة — `label` هو اسم الحقيقة ("Name"، "Owner"، "Repositories") و`value` هو ما تلك الحقيقة ("ml-lab"، "demiurge"، "7").

## التسمية والقيمة

يرسم المكوّن `span` اثنين بالضبط داخل غلافه: `.hk-delete-fact-label` لاسم الحقيقة و`.hk-delete-fact-value` للقيمة. لا فاصل ولا أيقونة ولا فتحة — فالفصل البصري بينهما شأن الورقة، ولهذا تبقى الحبّة عبارة من كلمتين في وسط الرسالة بدل أن تكون بطاقة قائمة بذاتها.

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

القيمتان أعلاه سلاسل عادية، وهذه هي واجهة الخصائص كلها: فالحبّة لا تستطيع رسم ترميز ولا وسم متداخل ولا رابط. والحقيقة التي تكون قيمتها قائمة بذاتها ("ci-cache, datasets, checkpoints") تُكتب سلسلة واحدة، ويؤدّي صياغة الرسالة نفسها الباقي.

## داخل رسالة البوابة

المنزل الحقيقي لحبّة الحقيقة هو الفتحة الافتراضية لنافذة الحذف. فتلك النافذة ترسم غلاف الرسالة بنفسها، فتدخل الحبّات مباشرةً — بلا اسم صنف وبلا همّ تخطيط — وتصير كلٌّ منها جزءاً من الجملة التي يقرؤها المستخدم قبل أن يلمس المقبض.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## حبّة واحدة لكل حقيقة

القاعدة التي تجعل الوسم يستحق أن يكون مكوّناً: يجب ألا تترك بوابة حذف شيئاً بلا اسم. فالاسم المستعار الذي يعرف المستخدم به الهدف، والمالك الذي سيلاحظ، والعدّادات التي يمكنه التحقّق منها بنظرة، وأسماء الأشياء التي تذهب معه — كل حقيقة تحصل على حبّتها الخاصة، لأن الحبّة شيء تستقرّ عليه العين، وفقرة النثر شيء تتخطّاه العين في طريقها إلى الزر.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

الفقرة الثانية تُظهر الوسم يؤدي المهمة التي بُني لها: فالحبّات تقعد *داخل* جملة، فيكون ترتيب القراءة ترتيب الجملة لا ترتيب جدول. **في Vue وحدها.** لا نظير في Rust لهذا المكوّن، فكل مثال على هذه الصفحة بـ TSX فقط؛ وبوابة حذف في Rust ترسم الحقائق نفسها كعناصر span عادية بجانب عنصر تأكيدها الخاص.

## إمكانية الوصول

- الحبّة عنصرا `<span>` عاديان داخل غلاف `<span>`: فلا دور ولا `aria-label` ولا جزء قابل للتركيز، فتُقرأ نصّاً كما هي — "Name ml-lab" — داخل الجملة المحيطة.
- ولأن التسمية والقيمة مفصولتان بصرياً لكن لا تُعلَنان زوجاً، يجب أن تكون التسمية اسماً قصيراً ("Name"، "Owner") لا جملة كاملة؛ فالقارئ يسمع الكلمتين متلاصقتين، والغلاف لا يقول له شيئاً.
- لا شيء داخل الحبّة تفاعلي، فلا تصير وقفة Tab أبداً، ولا تستطيع سرقة ضغطة من مقبض البوابة الذي يقعد تحتها.
- لا تحمل الحبّة إشارة لونية وحدها: فالتوكيد خطّي، وتمييز التسمية عن القيمة يبقى في نمط الألوان الإجباري لأن كليهما يظل نصاً.
- الحبّة ليست عنواناً ولا علامة أرضية — فبوابة بعدّة حقائق لا يزال لها بنية وصول واحدة: عنوان النافذة وفتحة الرسالة.

## المكوّنات ذات الصلة

- [DeleteGateWindow](./delete-gate-window.md) — نافذة التأكيد التي وُجدت هذه الحبّة لتملأها؛ وفتحة رسالتها هي منزل الحبّة المقصود الوحيد.
