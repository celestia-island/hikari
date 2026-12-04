---
title: Tag وسم
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag وسم

`HkTag` هي حبّة Vue: تسمية مضغوطة مرمّزة بالنبرة لرمز أو تصفية أو اختيار، مع رمز بادئ اختياري وزر إغلاق اختياري تُزيله علامته ×. وزر الإغلاق هو زر الأيقونة المعتمد في المكتبة عند درجته 16px، فتشترك الحبّة وبقية المظهر في قواعد زر واحدة. فاستخدمها عندما يرى المستخدم — أو يُزيل — كياناً مرتبطاً بشيء.

- في Vue وحدها: فجذر الـ crate لا يحمل نظيراً لهذه الصفحة. ومكوّن Rust بالاسم نفسه، `Tag`، هو سطح الترحيل الأقدم بترميز مختلف؛ وهو موثَّق في [Tag (legacy)](./tag-legacy.md)، والاثنان **ليسا** نظيرين لبعضهما.
- والحالة الثابتة التي لا يمكن إزالتها هي [Badge](./badge.md).
- والحقل الذي يجمع وسوماً عدة في قيمة مصفوفة هو [HkTagInput](./tag-input.md)؛ وهو يركّب حبّات مثل هذه داخل الحقل.

## الاستيراد

```tsx
import { HkTag } from "@celestia-island/hikari";
```

يُصدَّر اسم Vue كـ `HkTag` وكالاسم البديل القصير `HTag`؛ والأمثلة تستخدم `HkTag`. والعنصر `<span>`، فالوسم الذي هو أيضاً زر أو رابط تركيب يبنيه المضيف، لا خاصية.

## المتغيّرات

ست نبرات: `default`، و`primary`، و`success`، و`warning`، و`danger`، و`info`. وكل واحدة تضبط صبغة الحبّة وحبرها وإطارها من لوحة السمة.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## الأحجام والرمز البادئ

لـ `size` درجتان، `sm` و`md` (الافتراضية). وتُرسم فتحة `#icon` في `span.hk-tag-icon` قبل النص، بشفافية مخفَّضة، ويقايسها ما تضعه فيها من رمز — فالحبّة نفسها لا خاصية أيقونة لها.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## قابلية الإغلاق

تُلحق `closable` زر الإغلاق، الذي يُطلق `close` عند الضغط ولا يفعل شيئاً آخر بنفسه — فالحبّة لا تُزيل نفسها من الصفحة، فالمضيف يملك القائمة ويُسقط المدخل. وتصير `closeLabel` هي `aria-label` لذلك الزر؛ وتركها غير مضبوطة يُبقي الترميز قبل الخاصية حرفياً بايتاً ببايت، وذلك يهمّ لأن الزر بلا اسم في غير ذلك.

 والمثال أدناه يحتفظ بقائمته الخاصة ليصير الإزالة مرئية: فضغط × يُسقط الوسم، وتعود الوسوم بإعادة تحميل المثال.

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
    </div>
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `close` | — |

<!-- api:end -->

## إمكانية الوصول

- الحبّة `<span>` بلا دور: فهي غير قابلة للتركيز ولا تضيف شيئاً إلى ترتيب التبويب. وزر الإغلاق وحده يُوصل إليه، وهو زر الأيقونة، فيستقبل التركيز كبقية المظهر.
- وزر الإغلاق بلا نص مرئي، فاسمه يجب أن يأتي من `closeLabel`. وبدونه يُعلَن الزر زراً بلا اسم؛ ولا يستطيع مستخدم قارئ الشاشة التمييز بين "Remove release" و"Remove widgets".
- ولا تضع محتوى تفاعلياً غير زر الإغلاق داخل وسم: فرابط أو زر متداخل في حبّة غير تفاعلية يُقرأ عنصر تحكم شارداً.
- والنص هو التسمية؛ والنبرة ليست الرسالة أبداً، فأبقِ المعنى في الكلمات.

## المكوّنات ذات الصلة

- [Tag (legacy)](./tag-legacy.md) — سطح الترحيل في Rust بالاسم نفسه، وليس نظيراً لهذه الحبّة.
- [Badge](./badge.md) — تسمية ثابتة مرمّزة بالنبرة بلا زر إغلاق.
- [HkTagInput](./tag-input.md) — الحقل الذي يحوّل قائمة وسوم إلى قيمة مصفوفة.
- [HkCornerBadge](./corner-badge.md) — علامة مرساة في زاوية عنصر آخر.
