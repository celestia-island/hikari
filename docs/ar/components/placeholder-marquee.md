---
title: PlaceholderMarquee نص نائب متحرك
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee نص نائب متحرك

`HkPlaceholderMarquee` هي استراتيجية الفائض لنص نائب لا يتّسع له حقل إدخاله. ففي نمط `marquee` يبقى الغلاف في DOM كمسبار قياس غير مرئي ما دام النص يتّسع، ويُظهر حقل المضيف نصّه النائب الأصلي؛ وبمجرد أن يفيض النص يصير الغلاف مرئياً، ويرسم النص ثلاث مرات جنباً إلى جنب داخل نافذة تقتطع، ويزحزح الشريط في حلقة. أما نمط `truncate` فيقتطع النص اقتطاعاً حاداً عند حافة الحاوية.

ولا نظير في Rust لهذا المكوّن؛ فهو في Vue وحده.

- ميزانية رموز مع منتقي وحدة هي [HkTokenInput](./token-input.md)؛ وحقل الوسوم هو [HkTagInput](./tag-input.md).
- المبلغ المالي هو [HkMoneyInput](./money-input.md).

## الاستيراد

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

لا يرسم المكوّن إلا الغلاف؛ فالمضيف يملك حقل الإدخال، ويستمع إلى `overflowChange`، ويبدّل نصّه النائب الأصلي بهذا الغلاف عند تلك الحدود.

## النص المتحرك والاقتطاع

تُمرِّر `variant="marquee"` (الافتراضية) الفائض؛ و`variant="truncate"` تقتطعه بنقاط. و`text` هي سلسلة النص النائب، و`text` الفارغة لا ترسم شيئاً إطلاقاً.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## السرعة والاتجاه

`speed` هي مسافة سفر الشريط بالبكسل في الثانية وقيمتها الافتراضية 24. والسرعة السالبة تمرّر الشريط نحو اليمين (فتُعرض الحلقة معكوسة)، والسرعة الصفرية تُوقف الشريط كنص ثابت — وكذلك تفعل السرعة غير المحدودة، التي ترجع إلى المعدّل الافتراضي. والحركة CSS خالصة: حركة إطارات مفتاحية واحدة مسجَّلة لا نهائية، تعيش مسافة حلقاتها ومدّتها في خصائص مخصّصة سطرية، وتُقاس مرة واحدة لكل تغيّر هندسي لا في كل إطار.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## استضافته داخل حقل إدخال

يتفاعل الغلاف مع الهندسة لا مع الكتابة: فـ `ResizeObserver` على عنصر المضيف يعيد القياس عند كل تغيّر في الحجم، وتغيّرات `text` تعيد القياس بعد الرسم التالي. وحافة الغلاف نفسه تجلس نصف بكسل بعد المضيف — فالإبسيلون يُبقي الملاءمة التامة ثابتة — ويكشف `setActive(active)` ليوقف المضيف الشريط ما دام حقل إدخاله مركَّزاً، و`measure()` لإجبار تمريرة. والغلاف `aria-hidden`، فلا ينافس أبداً الاسمَ الذي يمكن الوصول إليه لحقل الإدخال نفسه.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## إمكانية الوصول

- الغلاف `aria-hidden="true"`: فهو يغطي نص النائب، ولا يصير اسم الحقل أو وصفه أبداً.
- الشريط المتمرّر أداة بصرية فقط؛ فيقرأ مستخدم المؤشر أو لوحة المفاتيح `placeholder` / `aria-label` الخاص بالحقل كما كان تماماً.
- تعيش الحركة على المُركِّب، ويوقفها المكوّن ما دام حقل إدخال المضيف مركَّزاً، فلا تعمل تحت مؤشر كتابة نشط؛ كما يوقفها مفتاح سياق الحركة (`html[data-css-animations="0"]` والحركة المخفَّفة).

## المكوّنات ذات الصلة

- [HkMoneyInput](./money-input.md) — مبلغ مالي فوق نص عشري قانوني.
- [HkTokenInput](./token-input.md) — ميزانية رموز مع منتقي وحدة.
- [HkTagInput](./tag-input.md) — حقل وسوم مرتَّب مع كتالوج قابل للبحث.
- [HkTemplateField](./template-field.md) — محرر قوالب التعبئة `{{ token }}`.
