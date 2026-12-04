---
title: SkeletonList قائمة هياكل التحميل
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList قائمة هياكل التحميل

`HkSkeletonList` هو عنصر التحميل النائب المكدَّس: كتلة على شكل قائمة من الصفوف، كلها بالارتفاع نفسه ويتصل بها فراغ واحد، تُرسم ما دامت الصفوف الحقيقية في الطريق. وهو أداة الراحة في جانب Vue المبنية من [HkSkeleton](./skeleton.md)، فصفحة القائمة تحتاج مكوّناً واحداً بدل حلقة من الذرّات.

- الشريط الواحد أو الصورة الرمزية أو أي عنصر نائب بمقاس عشوائي هو [HkSkeleton](./skeleton.md): فحصراً، لا يرسم هذا المكوّن إلا صفوفاً بعرض كامل.
- الانتظار الذي ليس شكله قائمة — مخطط أو بطاقة أو صفحة كاملة — يعود إلى [HkSpinner](./spinner.md) أو إلى مجموعة من كتل الهياكل موضوعة يدوياً.
- وحين ينتهي الطلب دون أي صفوف إطلاقاً، يفسح العنصر النائب الطريق إلى [HkEmptyState](./empty-state.md).

## الاستيراد

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

ليس لهذا المكوّن نظير في Rust: فـ crate المطابقة لا يشحن إلا ذرّة [HkSkeleton](./skeleton.md)، التي تغطّي خاصيتها `rows` الحالة نفسها في جانب Rust.

## العدد والارتفاع والفراغ

`count` هو عدد الصفوف المرسومة (الافتراضي `3`)، و`itemHeight` ارتفاع كل صف (الافتراضي `"40px"`، أي ارتفاع صف قائمة معتاد)، و`gap` المسافة بينها (الافتراضي `"8px"`). طابِق `count` مع عدد الصفوف التي تتّسع فوق ثنية الشاشة لا مع حجم الصفحة: فقائمة نائبة أطول من منفذ العرض تمرّ دون أن تنتهي، وهذه ليست البصمة التي تريد تركها أبداً.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## النبرة

تمرّ `tone` مباشرةً إلى الذرّات: `primary` (الافتراضية) أو `muted`، الرمادي الأهدأ لقائمة تجلس على لوحة مصبوغة. وتتشارك كل الصفوف في القائمة الواحدة النبرة نفسها، لأن قائمة بعض صفوفها فاتح وبعضها غامق تُقرأ كبيانات لا كعنصر نائب.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## إمكانية الوصول

- القائمة `aria-hidden` وكل صف داخلها كذلك: فليس هنا محتوى، ولا يجوز لقارئ الشاشة أن يسير في عمود من الصفوف الفارغة.
- حالة التحميل تنتمي إلى المنطقة التي تملك القائمة — فاضبط `aria-busy="true"` عليها ما دامت الصفوف تُجلب، وامسحها عند وصولها.
- أبقِ هندسة العنصر النائب قريبة من الصفوف الحقيقية (الارتفاع والفراغ): فالمقصود حجز التخطيط، وأي تفاوت يُنتج بالضبط القفزة التي وُجد الهيكل لمنعها.
- ولأن الصفوف بلا أسماء، تحتاج المنطقة أيضاً إلى نص انشغال أو عنوان خاص بها؛ فالعنصر النائب وحده لا يقول شيئاً للتقنيات المساعِدة.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## المكوّنات ذات الصلة

- [HkSkeleton](./skeleton.md) — ذرّة العنصر النائب الواحد التي تتكوّن منها هذه القائمة.
- [HkEmptyState](./empty-state.md) — اللوحة التي تُعرض عندما لا يعود التحميل بشيء.
- [HkSpinner](./spinner.md) — مؤشر الانشغال لانتظار ليس تخطيطُه قائمة.
- [HkLoadingVeil](./loading-veil.md) — غلاف حاجب عندما يكون السطح كله منتظراً.
