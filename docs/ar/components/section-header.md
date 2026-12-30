---
title: ترويسة قسم
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader ترويسة قسم

`HkSectionHeader` هي الترويسة المعتمدة لقسم: عنوان صغير متوسط الوزن، وتحته وصف اختياري من سطر واحد، وعنقود إجراءات ختامي، وإذا شئت أيقونة بادئة وعدّاد بجانب العنوان. وهي موجودة لأن التشريح نفسه كان يُلفّ يدوياً عشرات المرات في المستهلكين بأحجام وتباعدات مختلفة قليلاً؛ فمكوّن واحد يستبدل تلك العائلة، ولهذا يشحن شكلاً واحداً في Vue وبلا نظير في Rust.

- والترويسة التي تملك متناً أيضاً — لوحة متباعدة بإطارها وتذييلها — هي [HkSectionCard](./section-card.md)؛ أما هذا المكوّن فصف التسمية وحده، للوحات التي يرسم المضيف مظهرها أصلاً.
- وكتلة محتوى كاملة بعنوانها ووصفها ومتنها هي `Section` على جانب Rust.
- ومستوى العنوان `level`؛ وعندما يجب ألا تنضم التسمية إلى مخطط المستند إطلاقاً، فمرّر `level="div"`.

## الاستيراد

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

لا نظير في Rust: فـ `packages/components/src` لا يحمل `SectionHeader`، فيجمع مضيف Rust الصف نفسه من `h3` الخاص به وصف مرن.

## المتغيّرات

ثلاثة متغيّرات: `default` (وهو الاصطلاح السائد)، و`micro` (حاجب علوي صغير بأحرف كبيرة للّوحات الكثيفة)، و`mono` (اصطلاح التسمية الأحادية العرض التي تستخدمه الدفاتر ومسارات التفاصيل). وكل متغيّر صنف على الجذر، `hk-section-header-{variant}`، ولا يعيد تنسيق إلا سطر العنوان — أما الصف والوصف والإجراءات فتحتفظ بمواضعها في الثلاثة.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## الوصف والعدّاد والإجراءات

يُرسم `description` فقرة خاصة به تحت سطر العنوان، وتؤدي فتحة `description` المهمة نفسها بعقد بدل سلسلة — والخاصية تغلب عند إعطاء الاثنين. و`count` رقم ختامي يُرسم بجانب العنوان (اصطلاح "12 total") يأخذ الخط الأحادي العرض في متغيّر `mono`. وتُدفع فتحة `actions` إلى الحافة الختامية لصف العنوان، وهي مكان زر صغير أو مفتاح؛ ولا تُرسم إلا عند استخدام الفتحة. وتشدّ `dense` الفراغ بين سطر العنوان والوصف للّوحات المضغوطة.

وتأخذ خاصية `icon` مكوّناً وتُرسم في span خفيض بمقاس 15px، فيستطيع رأس القسم حمل علامة بادئة صغيرة دون أن يرسم المضيف صفه بنفسه. والخاصية مكوّن لا اسم أيقونة: فالمثال يمرّر دالة رسم صغيرة، وتصدير lucide يعمل بالطريقة نفسها.

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## مستوى العنوان

تختار `level` العنصر الذي يُرسم به العنوان: `h2`، أو `h3` (الافتراضي)، أو `div`. والأولان يُبقيان التسمية في مخطط المستند — فاختر المستوى الذي يناسب عنوان الصفحة نفسها — و`div` تحفظ المظهر البصري وتُخرج التسمية من المخطط، وهو الخيار الصحيح عندما تحمل المنطقة المحيطة الاسم الذي يمكن الوصول إليه أصلاً.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## التفاعل

لا تملك الترويسة حالة، وحدثها الخاص الوحيد هو فعل الإضافة المحلي: يُصدر `add` الحدث `add` عند ضغط زر الزائد القياسي. وكل ما في فتحة `actions` يبقى عنصر تحكم خاصاً بالمضيف يوصله هو. والمسرح أدناه يضع `HkButton` عادية هناك ويعدّ ضغطاتها في موضع الاستدعاء، وهو عقد التفاعل كله للفتحة.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## فعل الإضافة المحلي

يرسم `add` فعل الإضافة المحلي القياسي: زر أيقونة زائد شبحي بحجم 24px في مقدمة مجموعة الإجراءات، يُصدر `add`. وزر الأيقونة فقط يجب أن يعلن على ماذا يعمل، لذا اسمه المتاح الافتراضي هو عنوان القسم، و`addDisabled` يعطّله، والإجراءات المخصصة تُرسم بعده. هذه قواعد «أضف واحداً آخر» لقائمة داخل المحررات والحواريات والمعالجات والبطاقات: زر الإضافة المعنون تحت القائمة هو الشكل المتقاعد. والإنشاء على مستوى الصفحة يبقى من شريط إجراءات الصفحة ولا يأتي هنا أبداً.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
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
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**يُصدر** — `add`: ضُغط فعل الإضافة القياسي (لا يُرسم إلا عند ضبط `add`).

## إمكانية الوصول

- العنوان `h2` / `h3` حقيقي افتراضياً، فهو ما يقفز بينه مستخدم قارئ الشاشة؛ فحافظ على تناسق المستويات مع مخطط الصفحة نفسه، وامدد يدك إلى `level="div"` فقط عندما تكون المنطقة مسمّاة أصلاً بشيء آخر.
- و`count` span داخل عنصر العنوان، فيُقرأ العدّاد جزءاً من اسم العنوان ("Members 12 total"). فأبقه قصيراً بما لا يطمر العنوان.
- و`description` `<p>` بجانب العنوان لا جزءاً منه، فالنص المساعد الطويل لا يطيل اسم العنوان؛ وفتحة `description` تتصرف التصرف نفسه.
- والأيقونة البادئة ترميز زخرفي بلا نص وبلا دور، فلا تكون المؤشر الوحيد لما هو القسم أبداً: فالعنوان يحمل المعنى.
- فعل الإضافة زر أيقونة فقط اسمه المتاح الافتراضي هو عنوان القسم، فيعلن القسم الذي يعمل عليه؛ و`addLabel` يعيد تعيينه عندما يجب أن يختلف اسم الفعل عن العنوان.

## المكوّنات ذات الصلة

- [SectionCard](./section-card.md) — تشريح التسمية نفسه ملفوفاً حول متن متباعد بمظهر ترويسة وتذييل.
- [Card](./card.md) — السطح العادي؛ فأعطِه `title` عندما تنتمي التسمية إلى ترويسة البطاقة نفسها.
- `Section` — النظير في Rust لكتلة معنونة كاملة، بخصائص `title` و`description`.