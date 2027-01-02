---
title: حقل التاريخ والوقت
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

يجمع `HkDateTimeField` بين `HkDatePicker` و`HkTimePicker` في صف واحد بعنوان ويخزّن سلسلة واحدة بالتوقيت المحلي. قيمة `modelValue` هي `YYYY-MM-DDTHH:mm`، أو `""` عندما لا يُختار شيء أو تُمسح القيمة.

يجاور الحقل `HkDateTimePicker` دون تغيير واجهة Date الإلزامية الخاصة به: تحصل المضيفات التي تخزّن سلسلة على عقد سلسلة هنا.

- اختيار التاريخ وحده أو الوقت وحده يُبقي مسودة محلية ولا يصدر أي قيمة.
- أول زوج مكتمل من التاريخ والوقت يصدر سلسلة كاملة واحدة، وتغيير أي نصف بعده يحافظ على النصف الآخر.
- الدالتان الصافيتان `parseLocalDateTime` و`formatLocalDateTime` تفصلان السلسلة نفسها وتعيدان تركيبها دون لمس DOM.

## الاستيراد

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

المكوّن خاص بـ Vue (لا مقابل له في Rust)، ونفس مدخل الحزمة يصدّر أيضًا الاسم البديل `HDateTimeField` والدالتين الصافيتين والنوع `LocalDateTimeParts`.

## الاستخدام

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

تمرير `""` يعرض حقلًا فارغًا، و`clearable={false}` يخفي زر مسح الحقل، و`disabled` يمنع النصفين.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## إمكانية الوصول

- الجذر مجموعة بعنوان: مع `label` يسميها التعليق المرئي عبر `aria-labelledby`، وبدون `label` تستخدم المجموعة `aria-label` مترجمًا.
- كل منتقٍ يسمّي مشغّله بنصف التاريخ أو الوقت في الحقل، ويستخدم زر المسح الاسم المترجم من `hikari::dateTimeField.clear`.
- المنتقيان الداخليان يخفيان أزرار المسح الخاصة بهما، لذا يعرض الحقل إجراء مسح واحدًا متوقعًا وتصل الحالة المعطلة إلى المشغلين.

## المكوّنات ذات الصلة

- [File Field](./file-field.md) يتبع نمط الحقل نفسه بعنوان فوق عنصر تحكم محاط بإطار.
- [Input](./input.md) هو حقل النص العادي للقيم التي ليست تاريخًا ووقتًا محليين.
