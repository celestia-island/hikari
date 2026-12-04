---
title: Icon أيقونة
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
---

# Icon أيقونة

`HkIcon` يرسم محرفاً واحداً من سجل lucide المملوك للمكتبة داخل `span.hk-icon`. وهو موجود ليستطيع بقية نظام التصميم أن يطلب محرفاً **بالاسم** — سلسلة يستطيع المضيف حملها في بياناته أو في الترجمة أو في سمة — دون استيراد مكوّن لكل أيقونة. وهو العنصر الأولي للمحارف: الأزرار والحبّات والوسوم والشعارات وحالات الفراغ كلها تتناوله بدل أن ترسم `<svg>` خاصاً بها.

- المحرف داخل مساحة نقر بشكل زر هو [HkIconButton](./icon-button.md)، لا أيقونة بمعالج نقر.
- المحرف داخل كبسولة مصبوغة صغيرة تُقرأ كرمز هو [HkIconChip](./icon-chip.md).
- علامة العلامة التجارية هي [Logo](./logo.md)؛ ولا تملك `HkIcon` أي أصول علامة تجارية.
- لا يمكن الحديث عن محرف بالكلمات وحده: فهو يحتاج دائماً إلى عنونة قريبة، أو زر، أو `aria-label` صريحة على مضيفه.

## الاستيراد

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

اسم Vue مُصدَّر كـ `HkIcon` وكالاسم المختصر `HIcon`؛ والأمثلة تستخدم `HkIcon`. والمكوّن يرسم `<span>` يغلّف مكوّن lucide، فاسم المحرف الزخرفي ليس وظيفة أحد — انظر [إمكانية الوصول](#accessibility).

## الأحجام

`size` مجموعة مغلقة من سبع درجات — `16`، و`20` (الافتراضية)، و`24`، و`32`، و`40`، و`48`، و`64` — وكلٌّ منها قاعدة في ملف الأنماط (`hk-icon-16` … `hk-icon-64`) لا عرضاً مضمّناً. والمحرف يُقاس بالصندوق؛ والرسم نفسه يستخدم `currentColor`، فترث الأيقونة حبرها من النص المحيط ما لم تقل `color` غير ذلك.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

## نبرات اللون

`color` يسمّي واحدة من سبع نبرات في السمة — `primary`، و`secondary`، و`accent`، و`success`، و`warning`، و`danger`، و`muted` — ويضيف `hk-icon-{tone}`، التي تقرأ متغيّر اللون في اللوحة. اتركها غير مضبوطة فيبقى المحرف على `currentColor`: وهي الافتراضية لمحرف يسير داخل نص أو داخل زر ملوّن.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

## الأسماء والأسماء البديلة والحزم

`name` سلسلة لا نوع: فالاسم الخارج عن السجل ليس خطأ نوع في أي موضع من المكتبة — فـ `iconByName` تجيب `Info`، فتسجّل خطأً في الكتابة يرسم "i" رمادياً بدل أن يفشل. وتُحَلّ ثلاثة أشكال كتابية:

1. مفتاح سجل بالكتابة نفسها — اسم تصدير lucide بحالة CamelCase كما تبويبه السجل (`"Sparkles"`، و`"Trash2"`، و`"Settings"`، والأسماء البديلة `CheckCircle2` / `AlertTriangle` / `AlertCircle`).
2. الاسم نفسه مكتوباً بحروف كبيرة من سلسلة صغيرة أو kebab أو snake: فـ `iconByName` ترفع حالة أول السلسلة وأول كل تتابع `-` / `_` وتُسقط الفواصل، فيستطيع خادم أو قاموس سمة أن يقدّم `"chevron-left"` أو `"trash-2"`. وهذا إعادة كتابة لمفتاح سجل لا مفتاح ثانٍ: فـ `"chevronleft"` تعطي `Chevronleft`، وهو ليس في السجل ولذلك يرسم `Info`.
3. المفتاحان الدلاليان `close` و`back`، وهما يمرّان أولاً عبر خط المعالجة الوظيفي: فحزمة material مسجّلة قد تستبدل المحرف بـ SVG معقّماً خاصاً بها (سمة تبدّل عائلة زخرفة النوافذ)، وبلا حزمة يرتدّان إلى الاسمين البديلين المدمجين — `close` هو `X` في lucide، و`back` هو `ChevronLeft`.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

<!-- api:end -->

الأولان يرسمان المحرف نفسه عبر شكلين كتابيين — مفتاح السجل، ثم سلسلة kebab مرفوعة الحالة إلى ذلك المفتاح. والآخران هما المفتاحان الدلاليان. ولا شيء هنا يُتحقق منه وقت الترجمة: فالاسم الذي لا يُحَلّ إلى شيء يرسم بديل `Info` بهدوء، فتحقّق من الاسم الجديد مقابل السجل (`packages/vue/src/composables/iconRegistry.ts`) قبل شحنه.

## إمكانية الوصول

- الغلاف `<span class="hk-icon">` بلا دور وبلا اسم مفيد. والمحرف الزخرفي الذي يجلس بجانب نصه صامت على نحو صحيح؛ وهذه هي الحالة الشائعة ولا تحتاج شيئاً من المضيف.
- المحرف الذي *هو* محتوى عنصر التحكّم يأخذ اسمه من عنصر التحكّم. في [HkIconButton](./icon-button.md) اسم الزر هو `aria-label` الخاص به؛ و`HkIcon` داخل `<button>` عادي يحتاج إلى واحدة مكتوبة على ذلك الزر.
- حين يحمل المحرف معنى لا يعيد النص المحيط ذكره، ضع `role="img"` و`aria-label` على عنصر المضيف الذي يملكه المضيف — فـ `HkIcon` لا يعلن أياً منهما، وأنواع JSX في Vue لا تقبل إلا الخصائص التي يعلنها المكوّن، فغلّف الأيقونة (أو استخدم زراً) بدل تمريرهما عبرها.
- لا تُتحقق الأسماء وقت الترجمة. فالاسم المكتوب خطأً يمرّفحص النوع ويرسم بديل `Info`، فيسمع مستخدم قارئ الشاشة ما تقوله عنونة المضيف — وهي الآن كذب. تحقّق من الاسم مقابل السجل وأنت تكتبه.
- الحجم صنف لا نمط: `16` درجة قياسية للمحرف المضمّن مع النص و`20` درجة المتن الافتراضية؛ وأبقِ 32 وما فوق للعلامات المستقلة لا لصفوف النص.

## المكوّنات ذات الصلة

- [HkIconButton](./icon-button.md) — محرف واحد كزر حقيقي، مع حلقة تركيز زر الأيقونة وتوصيل التسمية.
- [HkIconButtonGroup](./icon-button-group.md) — عدة أزرار أيقونات في مسار مقسّم واحد.
- [HkIconChip](./icon-chip.md) — محرف في كبسولة مصبوغة، للرموز والحالات.
- [Badge](./badge.md) — عنونة نصية كثيراً ما تحمل أيقونة.
- [Logo](./logo.md) — علامة العلامة التجارية، صورة أو عنصر بديل مملوء بنبرة.
