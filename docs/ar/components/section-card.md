---
title: بطاقة قسم
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard بطاقة قسم

`HkSectionCard` هو القسم المعنون المعتمد: عنوان بسطر تلميح اختياري، فوق بطاقة واحدة تحمل المتن، بالإضافة إلى سطر حاشية اختياري تحت البطاقة. وهو موجود لتأخذ صفحة مبنية من قوائم عدة — فئات إعدادات، أو لوحات تبويب، أو لوحات مؤشرات — إيقاع عنوانها إلى متنها ومطبوع تلميحها من تعريف واحد بدل أن يلفّ كل مستدعٍ هوامشه يدوياً.

- لسطح عارٍ بلا عنوان، استخدم [HkCard](./card.md)؛ وإن كانت البطاقة هي اللوحة كلها والتسمية `title` بسيطة، فالبطاقة وحدها تكفي.
- لخط بين كتلتين لا تحتاجان عنواناً، استخدم [HkDivider](./divider.md).
- وحيث تُبقي هيكلة الصفحة الصفوف المعبَّأة على الشاشة عبر تحديث، يستبدل هذا القسم متنه كلما كانت `loading` صحيحة — انظر ملاحظة الحالة أدناه.

## الاستيراد

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

شكل Rust دالة عادية، `SectionCard(SectionCardProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية؛ و`title` الحقل الوحيد بلا `#[default]`، وقيمته الافتراضية السلسلة الفارغة، فالعنوان المحذوف يرسم عنصر عنوان فارغاً لا لا شيء.

## العنوان والتلميح والعدّاد

`title` مطلوبة. و`hint` سطر الشرح تحت العنوان — نص "لماذا هذه القائمة" الذي كانت كل حزمة تهجّئه بنفسها. و`level` تختار عنصر العنوان وحده (`h2`، أو `h3` افتراضياً، أو `div` عندما لا يجب أن تنضم التسمية إلى مخطط المستند)؛ والحجم البصري تحدده أنماط الترويسة. و`count` يُرسم شعاراً ختامياً بجانب العنوان. و`dense` تشدّ تباعد الترويسة لللوحات الكثيفة.

ويملك القسم الإيقاع داخل القسم وحده (كتلة العنوان، ثم البطاقة). أما الفراغ *بين* الأقسام فمن عمل الصفحة: فالأشقّاء المتعددون يحتاجون `gap` الخاصة بالأب، لأن هذا المكوّن لا يضيف هامشاً خارجياً بالقصد — ومن هنا العمود المرن في الأمثلة.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## الفتحات: الأيقونة والإجراءات والوصف والتذييل

`icon` رمز بادئ و`actions` عنقود محاذى يميناً بجانب العنوان — وفي Vue يمرّان عبر فتحتَي الترويسة، فـ `v-slots` هي الشكل الذي يسلكه المرمِّز. وفتحة `description` احتياط الترويسة لتلميح غير نصي، ولا تُرسم إلا عندما تكون الخاصية `hint` غير مضبوطة، تماماً كقاعدة أولوية الخاصية داخل الترويسة. وفتحة `footer` تضيف ملاحظات ختامية تحت البطاقة بالإيقاع نفسه، فتتوقّف تلك الملاحظات عن كونها هامشاً لكل مستهلك.

وفي نظير Rust تكون الأربعة نفسها فتحات `Element`؛ وحجم أيقونة الترويسة من المضيف نفسه، فابنِ الرمز بالمقاس الذي تستخدمه الترويسة (15 وحدة) بدل أن تتوقّع حقنه.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## الحالات وتباعد المتن

للمتن ثلاث حالات: فـ `error` تستبدله بتنبيه، و`loading` تستبدله بمؤشر انشغال موسَّط، وإلا تُرسم الفتحة الافتراضية. و`error` تغلب عندما تُضبط الاثنتان، والسلسلة الفارغة تُعدّ بلا خطأ — فالحالة تتبع صدق JavaScript. وكلتا الحالتين الثابتتين ترتكزان على بطاقة **متباعدة** (فالحالة محتوى لا جدولاً)، بينما يحترم المتن العادي `padded`، وقيمتها `false` افتراضياً لأن الجداول تحمل تباعد خلاياها ويجب أن تجلس ملاصقة للبطاقة.

و`loading` تستبدل المتن كلما كانت صحيحة. وذلك فرق مقصود عن هيكلة الصفحة، التي تستبدل المتناً الفارغ وحده وتُبقي الصفوف المعبَّأة على الشاشة عبر التحديث: فمرّر `loading` لتحميل القسم الأول، لا لكل إعادة جلب، وإلا فرّغ التحديث قائمة يقرأها المستخدم.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```
## فعل الإضافة

`add` يمرّر فعل الإضافة المحلي القياسي للعنوان: زر زائد شبح 24px في مقدمة مجموعة إجراءات العنوان. اسمه الذي تنطق به قارئات الشاشة يأخذ `title` القسم افتراضيًا، و`addLabel` يستبدله، و`addDisabled` يعطّله، والنقر يرسل `add` مع حدث الفأرة — فلا يبني القسم هذا الزر يدويًا في فتحة `actions`. وفي مرآة Rust الفعل نفسه هو `add` و`add_disabled` و`add_label` و`on_add`.

تُعرض `actions` المخصّصة بعد زر الإضافة، وبلا `add` أو `actions` لا يرسم العنوان أي مجموعة إجراءات.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**الخصائص** — `SectionCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- العنوان عنصر `h2` أو `h3` حقيقي يغلّف نص العنوان، فينضم إلى مخطط المستند؛ و`level` هي ما يُبقي ذلك المخطط معقولاً عندما تتداخل الأقسام في صفحة لها عناوينها أصلاً. و`level="div"` ترسم عنواناً بصرياً بلا مدخل في المخطط — فاستخدمها فقط عندما تكون البنية المحيطة قد سمّت المجموعة.
- وعنصر القسم `<section>`، وهي منطقة عامة إلا أن تحمل اسماً يمكن الوصول إليه؛ وتسميتها تعني إعطاء العنوان المستوى الصحيح ليستقرّ في المخطط، لا الاعتماد على الغلاف.
- وسطر الوصف `<p>` تحت العنوان، لا جزءاً من اسمه: فيسمع مستخدم قارئ الشاشة العنوان ثم التلميح، بهذا الترتيب.
- و`count` span عادي بجانب العنوان، فيُقرأ جزءاً من نص العنوان ("Deployments 3")؛ فأبقه قصيراً. و`error` و`loading` تستبدلان المتن بدل الجلوس فوقه، فلا يبقى شيء متقادم في شجرة إمكانية الوصول ما دامت الحالة قائمة.

## المكوّنات ذات الصلة

- [HkCard](./card.md) — السطح المؤطَّر الذي يغلّفه هذا القسم، بتباعده وخيارات تمريره.
- [HkDivider](./divider.md) — الخط العاري، للفواصل التي لا تحتاج عنواناً.
- `HkTable` — القائمة التي تملأ المتن الملاصق بلا تباعد عادةً.
- [HkAlert](./alert.md) — التنبيه الذي ترسمه حالة `error`.
