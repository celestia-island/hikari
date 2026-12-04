---
title: DateTag وسم تاريخ
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag وسم تاريخ

`HkDateTag` حبّة تاريخ واعية بموضع اللغة: سطر أفقي واحد تُقرأ فيه أرقام التقويم بالترتيب الذي تكتب به *اللغة النشطة* التواريخ — `2024/10/06` بالسنة أولاً للصينية، و`10/06/2024` بالسنة أخيراً للإنجليزية، و`06.10.2024` باليوم أولاً للألمانية والروسية — موصولةً بفواصل تلك اللغة الحرفية نفسها. والحبّة جزء أعمال عام لا حقل نموذج: فترسم المضيفات تواريخ مضغوطة لكل صف في الجداول والبطاقات، وتغيّر اللغة يعيد ترتيب السطر حيّاً.

- مع `time` يحمل مقطع رابع خفيض الساعة بعد فاصل فارغ.
- و`value` الفارغة أو غير القابلة للتحليل ترسم هيكل الحبّة بلا أبناء — فالمستدعي يملك الحالة الفارغة.
- وعندما على المستخدم أن *يختار* تاريخاً، فليس هذا عنصر التحكم؛ حقل تاريخ يملك ذلك التدفّق، والحبّة لا تعرض إلا ما خزّنه.

## الاستيراد

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## ترتيب اللغة والفواصل

ترتيب المقاطع والفاصلان هما ما يُنتجه `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })`. فـ Vue تسأل منسّق المنصّة في كل عرض، فـ `setLocale` من المضيف يعيد ترتيب السطر؛ والنسخة المطابقة في Rust تحمل التخطيط نفسه للغات التسع كجدول وتقرأ اللغة النشطة من سياق i18n في كل عرض.

والشهر واليوم مبطنان بالصفر، أما السنة فلا تُبطَّن أبداً. ويُقرأ مقطع السنة ومقطع الساعة الاختياري بحبر سياقي خفيض؛ ويحمل رقما الشهر واليوم حبر المتن.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

و`value` في Rust هي الشكل النصي وحده: `YYYY-M-D` بسيطة، أو `THH:MM[:SS]` اختيارية (أو مسافة بدل `T`)، أو سلسلة حقبة عشرية بالملي **ثانية** — لا بالثواني أبداً. وتُقرأ قيمة الحقبة بـ UTC، لأن هذا الـ crate لا يحمل قاعدة بيانات للمناطق؛ بينما تعرض Vue اللحظة نفسها في المنطقة المحلية للمضيف. وتتحمّل النسخة المطابقة أيضاً `2024-1-6` غير المبطَّنة بالصفر، التي يرفضها محلِّل `Date` في Vue فتقع في الحبّة الفارغة. والتواريخ خارج المدى (`2026-02-31`) لا تُحلَّل إلى شيء في الشكلين — فالنسخة المطابقة تتحقّق من التقويم بدل أن تدع بانيةً تطبيعية تتدحرج إلى مارس.

## مقطع الساعة

تُضيف `time` مقطع الساعة الخفيض: الساعة والدقيقة، بخانتين. وفي Vue توسّع `seconds` المقطع نفسه إلى `hour:minute:second` ولا تفعل شيئاً إن كانت `time` مطفأة؛ والنسخة المطابقة في Rust لا تملك إلا شكل `HH:mm`.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `DateTag`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## إمكانية الوصول

- الحبّة عنصر نصي سطري واحد، فيقرأ قارئ الشاشة الأرقام والفواصل بالترتيب الذي تظهر به — وهو الترتيب نفسه الذي يراه القارئ المبصر.
- الفواصل حبر خفيض، لا رموزاً مخفية: فتبقى في النص وتستمرّ في القراءة كترقيم اللغة.
- مقطع الساعة خفيض بالقصد، فيقع مسح الصف على التاريخ أولاً؛ وهو ما زال نصاً، فيُعلَن رغم ذلك.
- الحبّة الفارغة لا ترسم أي نص. فإن كان التاريخ الغائب يهمّ، فارسم عنصر المضيف النائب الخاص به (سطر [HkEmptyState](./empty-state.md) أو «—») بدل ترك حبّة فارغة بلا إعلان.

## المكوّنات ذات الصلة

- [HkStatusPill](./status-pill.md) — القراءة السطرية المضغوطة الأخرى: حالة صحة بدل تاريخ.
- [HkCountdownDigit](./countdown-digit.md) — ساعة تتحرّك، للثواني المتبقية لا للحظة.
- [HkEmptyState](./empty-state.md) — المعالجة الفارغة التي يملكها المستدعي لتاريخ غائب.
