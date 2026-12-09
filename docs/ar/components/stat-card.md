---
title: بطاقة إحصاء
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard بطاقة إحصاء

`HkStatCard` هي خلية مؤشر أداء واحدة لشبكة إحصاءات إدارية: تسمية، ورقم رئيسي واحد، وسطر تفصيل اختياري، ملفوفة في سطح البطاقة الذي تشترك فيه العائلة كلها. وهي أصغر وحدة في صف لوحة مؤشرات، فتبقى هادئة — فالبطاقة `plain` تعلن صحتها بنقطة ملوّنة بجانب التسمية ولا تعيد تلوين النص أبداً.

أربعة أشكال تتشارك ذلك السطح ولا تختلف إلا في كيفية عرض الرقم: `plain` (الافتراضية، نصية التوجّه)، و`chip` (حبّة أيقونة مصبوغة بالنبرة بجانب القيمة والتسمية)، و`ring` (حلقة استغلال واحدة والقيمة داخلها)، و`bar` (شريط تقدّم بلون النبرة تحت صف تسمية + قيمة). فاستخدم `plain` للعدّ، و`ring` أو `bar` عندما يكون الرقم حصة من حدّ أقصى معروف، و`chip` عندما يجب أن تُقرأ صفوف أيقونات بنظرة.

- والسلسلة الزمنية رسم بياني لا خلية إحصاء: فـ `BarChart` / `TrendChart` ترسمان شكل البيانات حيث تعلن بطاقة الإحصاء رقماً واحداً.
- وضوء الحالة بلا رقم هو `StatusPill`؛ وبطاقة بعنوان ومتن وتذييل هي `SectionCard`.

## الاستيراد

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` هي `defineComponent` تُصدّر وحدتها أيضاً مساعد `statToneColor` والاسمين البديلين `StatTone` / `StatVariant`؛ ويعيد البرميل تصدير المكوّن بالاسمين `HkStatCard` والاسم القديم `HStatCard`، والاسمين البديلين للنوع كـ `StatTone` / `StatVariant`. وشكل Rust دالة عادية، `StatCard(StatCardProps { … })`؛ و`StatTone` و`StatVariant` في جذر الـ crate و**ليست** في الـ prelude، فالمضيف الذي يسمّيها يستوردها من `hikari_components::*` (كما تفعل الكتلة أعلاه).

## الأشكال الأربعة

تختار `variant` الشكل؛ ولا يتغيّر شيء آخر في البطاقة. فـ `plain` ترسم صف `.hk-stat-card-head` (تسمية + نقطة)، ثم القيمة، ثم التلميح. و`chip` ترسم `.hk-stat-card-chip-body` تحمل حبّة أيقونة اختيارية، وكومة قيمة + تسمية، وفتحة `aside` اختيارية. و`ring` ترسم `HkGaugeRing` مثبَّتة عند 104px بخطّ 7px والقيمة (مع `unit`) موسَّطة داخلها، يتبعها صف تسمية قد يحمل الأيقونة عند 13px. و`bar` ترسم صف رأس تسمية + قيمة فوق `HkProgressBar` بحجم `xs`، بمقطع واحد عرضاً.

و`tone` مشتركة في الأربعة وقيمتها الافتراضية `muted`. واللوحة مصدَّرة كـ `statToneColor(tone)` فيستطيع مظهر شقيق مطابقة بطاقة بدقة بدل إعادة إعلان الربط؛ والنظير في Rust `StatTone::color()`، والقيم الست متطابقة.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

البطاقتان الأشكال الأربعة نفسها، لكن **الأيقونة حيث يفترق وقتا التشغيل**: فـ Vue تأخذ مرجع مكوّن (`icon={Server}`, مرسوماً عند 16px في `chip` و13px في `ring`)، والنظير يأخذ `Option<MdiIcon>` مرمَّزاً. ومجموعتا الأيقونات لا تتداخلان كثيراً — فمجموعة lucide المضغوطة ليس فيها رمز `server` أو `hard-drive`، فبطاقات Rust أعلاه ترتدي علامة صحّ حيث ترتدي بطاقات TSX خادماً ومعالجاً. فاختر أيقونة Rust من قائمة أسماء `MdiIcon` (كل اسم نصّ عرض يرسم شكلاً واحداً من lucide)، لا بنسخ اسم lucide الذي استخدمته على جانب Vue.

## القيم والنسب وسطر التلميح

`value` هي `String | Number` على جانب Vue وسلسلة عادية في النظير؛ ولا تنسّقها البطاقة أبداً، فالمضيف الذي يريد فواصل آلاف أو وحدة يكتبها في السلسلة. و`pct` تغذّي `ring` و`bar` وحدهما و**تُقيَّد في 0–100** بـ `clampPct` (`stat_clamp_pct` في النظير) — فـ `null` / `undefined` تُقيَّد عند 0، فشريط بلا `pct` يرسم مساراً فارغاً بدل أن يختفي.

و`hint` سطر التفصيل تحت القيمة. ويُرسم `.hk-stat-card-hint` ويصير `title` للعنصر، باستثناء يحترمه الجانبان: ففي `chip` لا يحمل التلميح سمة `title` (فلا يكرّر تلميح المتصفح السطر المرئي)، بينما `ring` و`bar` تضيفان مُعدِّل تفصيلهما (`hk-stat-card-ring-detail`، و`hk-stat-card-bar-detail`). والتلميح الغائب لا يرسم عقدة تلميح إطلاقاً.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

الشريط الثالث هو التقييد مُظهراً للعيان: فـ `pct: 140` يرسم مساراً ممتلئاً، تماماً كما يرسم `-5` مساراً فارغاً. ولاحظ أن `hint` هنا *نص حرّ* — لا يُشتقّ من `pct` — فبطاقة تقول تلميحها "72%" و`pct` فيها 40 ترسم شريط 40%. فأبقِ الاثنين متزامنين في المضيف؛ فالبطاقة لا تفعل.

## الفتحات والنفاذ والبطاقة القابلة للنقر

ثلاث فتحات في Vue تزيّن بطاقة، ويأخذ النظير الثلاث نفسها كخصائص `Option<Element>`: `aside` (في `chip` وحدها — عنصر ختامي بجانب كومة القيمة، لشعار طبقة أو مقدار تغيّر)، و`footer` (صف حرّ تحت التلميح، لكل الأشكال) و`action` (أداة زاوية مثبَّتة عند الحافة الختامية لسطر التلميح — الزاوية اليمنى السفلية للبطاقة، وعادةً زر أيقونة). وتُغلَّف فتحة `action` في `.hk-stat-card-action` ومعالج نقرها يستدعي `stopPropagation`، فزر إجراء لا يضاعف إطلاق نقرة بطاقة `clickable` أبداً.

و`clickable` تحوّل البطاقة كلها زراً: فيأخذ الجذر `role="button"` و`tabindex="0"`، والنقرة تُطلق `click`، وEnter / Space على البطاقة نفسها تُطلق الحدث نفسه بعد `preventDefault`. وأحداث المفاتيح التي تنتشر من عنصر قابل للتركيز **داخل** البطاقة تُتجاوز (`e.target !== e.currentTarget`)، فيستطيع زر `aside` أن يُنشَّط دون أن ينفذ أيضاً.

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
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
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**الخصائص** — `StatCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

بطاقة Rust **مرسومة بـ `role="button"` و`tabindex="0"` وبلا `aria-label`**، وهو خلل لا خيار تصميمي: فالاسم الذي يمكن الوصول إليه لذلك الزر هو أي نص ينتهي داخل البطاقة، فيعلن قارئ الشاشة التسمية والقيمة والتلميح متصلة ولا يقدّم بياناً عمّا *تفعله* البطاقة. ولـ Vue الثغرة نفسها — فهي لا تضبط `aria-label` ولا `aria-labelledby` أيضاً — فاعتبر "البطاقة القابلة للنقر" عنصر تحكم يحتاج المضيف لتوفير اسم، وانظر قسم إمكانية الوصول.

واختلافان أصغر في هذه الصفحة:

- تكتب `padding` خاصية مخصّصة `--hk-pad` واحدة على البطاقة فيمكن تجاوز الإزاحة المشتركة لكل بطاقة (في Vue: `none` / `xs` / `sm` / `md` / `lg`؛ وعدم الضبط يحفظ الإزاحة التاريخية). وللنظير الخاصية نفسها، لكن نوعها `HkPad` — التعداد في `hikari_components::utils`، الذي **لا** يعيد جذِر الـ crate ولا الـ prelude تصديره، فـ `padding` في النظير لا يُوصل إليه إلا من مضيف يكتب استيرادات على مستوى `let` أو يعتمد على نسخته من النوع.
- **[D]** فتحة `action` في Vue لا توجد إلا عندما يمرّرها المضيف؛ وبلا `action` يُرسم التلميح عارياً. ويغلّف النظير التلميح في `.hk-stat-card-foot[data-has-action]` فقط عندما تكون `action` هي `Some`، و — خلافاً لـ Vue — ما زال يُصدر غلاف القدم ذاك عندما تكون `action` حاضرة و`hint` غائبة. فيتفق الـ DOMان كلما كانتا مملوءتين أو فارغتين، ويختلفان في تلك الحالة الحدّية.

## إمكانية الوصول

- كل بطاقة **مجموعة نص** لا علامة معمارية: فالتسمية `<span>`، والقيمة `<div>`، ولا مستوى عنوان في أي مكان. فشبكة من عشر بطاقات لا تضيف مداخل مخطط؛ وإن وجب أن تكون الشبكة قابلة للتنقّل كمنطقة، فالمضيف يغلّفها بـ `section` مسمّاة.
- وإشارة الصحة نقطة لونية بـ `aria-hidden="true"` — فالنبرة (`success` / `warning` / `error` …) **لا تُعلَن في أي مكان**. فبطاقة تحمل نبرتها معنى تحتاج ذلك المعنى في التسمية أو التلميح ("Hub health — degraded")، وإلا قرأ مستخدم قارئ الشاشة "2/2" محايداً.
- وأيقونتا `chip` و`ring` زخرفيتان على الجانبين (`aria-hidden="true"` على span الغلاف)، فالأيقونة ليست اسم أي شيء الذي يمكن الوصول إليه أبداً.
- و`clickable` تجعل الجذر `role="button"` بـ `tabindex="0"`. وEnter وSpace تُنشّطانه، والمفاتيح المضغوطة داخل عنصر متداخل قابل للتركيز تُترك له. و**لا تنفيذ يسمّي الزر**: فلا `aria-label` ولا `aria-labelledby` ولا `aria-describedby` على الجذر، فالاسم المحسوب هو كل نص البطاقة موصولاً. فإن لم تُقرأ تسمية البطاقة وقيمتها إجراءً ("Deploys today 17 last 12:04")، فمرّر `footer` أو `hint` يكمّل الجملة — فالمكتبة لا تستطيع إصلاح ذلك من الداخل.
- وغلاف فتحة `action` يوقف انتشار النقر لكنه ليس هدف تركيز بذاته؛ والزر الذي يضعه المضيف داخله يجلب اسمه، وذلك الزر الجزء الوحيد من بطاقة قابلة للنقر ليس تنشيطَ البطاقة أيضاً.
- و`hint` تؤدي دور `title`، فيُوصل إليها بتحويم المؤشر لا بتركيز لوحة المفاتيح — وفي `plain` / `ring` / `bar` النص نفسه مرئي أيضاً، فيبقى متاحاً للجميع. وفي `chip` لا يحمل التلميح `title`؛ وذلك بالقصد ولا يكلّف شيئاً، لأن النص على الشاشة.

- و`StatCard` في Rust المكوّن نفسه: الأصناف نفسها، والورقة نفسها، ولوحة النبرة نفسها. واختلافاته الموثّقة مدرجة تحت "الاختلافات بين الشكلين".

## المكوّنات ذات الصلة

- [Tabs](./tabs.md) — الشريط الذي تُصفّى به شبكة الإحصاءات عادةً؛ مظهر الحبّة الذي يقترن بهذه الخلايا في ترويسة لوحة مؤشرات.
