---
title: RollingNumber رقم متدحرج
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber رقم متدحرج

`HkRollingNumber` يرسم القيمة خليةً لكل محرف، وعندما يتغيّر رقم ينزلق القديم إلى الأعلى بينما ينزلق الجديد للداخل — إطار مفتاحي CSS خالص، بلا عدّادات وبلا تبعيات. وهو قراءة الأرقام التي تتحرّك أمام المستخدم: عدد رموز حيّ، أو مؤقّت، أو رصيد. وكل ما ليس رقماً ASCII متغيّراً يبقى محرفاً عادياً في موضعه، فـ `1,234.56` يحفظ فواصله ولا تتدحرج إلا الأرقام التي تحرّكت فعلاً.

- والقيمة تُقطَّع محارف لا أرقاماً: فتغيّر الطول يعيد بناء قائمة الخلايا ولا يتحرّك شيء، و`,` أو `.` أو `-` متغيّرة تُبدَّل في موضعها. ولا يتدحرج إلا ما يطابق `/^[0-9]$/`.
- والرقم الذي لا يتغيّر أبداً نص عادي؛ والرقم الذي يجب أن يصطفّ رقماً برقم في عمود هو `tabular-nums` في [HkPrice](./price.md).
- والحركة زخرفة: وتحت `prefers-reduced-motion` تُطفأ التدحرج ويظهر الرقم الجديد في راحته، وهي الحالة النهائية نفسها.

## الاستيراد

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Vue متحكَّم به: مرّر `value` (`number | string`، مطلوبة) وأعد عرضها عندما يتغيّر الرقم. وشكل Rust آلة الحالة نفسها محرفاً بمحرف في لقطة ساكنة — يرسم القيمة التي تُسلَّم إليه، فالمثال أدناه يُظهر قراءة ساكنة.

## المحارف والخلايا

كل محرف خليته، فالمكوّن لا يخمّن أين الأرقام أبداً. فيحفظ الرقم المالي فاصلة تجميعه ونقطته العشرية خلايا عادية؛ وتحفظ الساعة نقطتَيها؛ وتحفظ النسبة إشارتها. والأرقام الخلايا الوحيدة القادرة على التدحرج.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## ما يتدحرج

قاعدتان تحدّدان الحركة، وكلتاهما من تقطيع المحارف. فإن تغيّر عدد المحارف — من `9` إلى `10`، أو من `99` إلى `100` — تُعاد بناء قائمة الخلايا ولا يتحرّك شيء، لأنه لا موضع يمكن القول إنه يحمل الرقم "نفسه". وإن بقي العدد، فكل موضع تغيّر محرفه يصير خانة متدحرجة تحمل الرقم القديم والجديد، والمواضع التي لم تلمس تبقى في راحتها.

ثم يُثبَّت التدحرج: فالإطار المفتاحي معلن `forwards`، فالـ DOM في راحته يُظهر الرقم الجديد أصلاً حيث تضعه الخلية المثبَّتة، والعرض التالي يُصدر خلية المحرف العادية. ومسار احتياطي 350 ms يثبّت تدحرجاً لا يُطلق `animationend` أبداً — فمفتاح الحركة العام يوقف الإطار المفتاحي عند 0%، وبلا هذا المسار يبقى الرقم القديم مرئياً إلى الأبد.

والحركة لا تبلغ لقطة ساكنة، فمثال Rust أدناه يرسم قراءات مثبَّتة؛ وفي المتصفح يتدحرج الرقمان نفسهما حيث يختلفان.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## مفاتيح النسخ

يتتبّع نظير Rust محرف كل خلية السابق خارج العرض، بمفتاح `instance_key`؛ وبلا مفتاح تتشارك كل نسخة بلا مفتاح خانة واحدة، فرقمان متدحرجان يرسمان قيمتين مختلفتين قد يُظهر أحدهما محرف الآخر السابق لحظةً أثناء التدحرج. فمرّر مفتاحاً مميّزاً لكل رقم عندما يمكن أن يحدث ذلك. والمفتاح خاص بالنظير: فحالة Vue لكل نسخة مكوّن ولا تحتاج خاصية.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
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
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**الخصائص** — `RollingNumber`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## إمكانية الوصول

- الجذر `<span>` عادي والأرقام نص، فتقرأ التقنيات المساعِدة القيمة سلسلة واحدة (`1,234.56`)، لا إعلاناً لكل محرف. ولا شيء في DOM قابل للتركيز والمكوّن لا يُطلق أحداثاً.
- والتدحرج زخرفة فقط: فلا حالة تعيش في DOM تكشفها الحركة، والخلية المثبَّتة تحمل المحرف نفسه الذي ينتهي عليه التدحرج.
- و`prefers-reduced-motion: reduce` تُطفئ الإطار المفتاحي؛ ومسار التثبيت نفسه ينطبق، فالرقم الجديد على الشاشة في الحالين.
- فأعطِ الرقم تسمية في النص المحيط (تعليقاً، أو ترويسة جدول) — فالمكوّن لا يسمّي شيئاً بنفسه.

## المكوّنات ذات الصلة

- [HkPrice](./price.md) — ذرّة عرض المال، بأرقام جدولية وتحويل مرجعي اختياري.
- [HkShareBar](./share-bar.md) — شريط النسب لتفصيل "X of Y".
- [Comment](./comment.md) — كتلة التعليق المسلسلة للنص حول رقم.
- [HkProgressBar](./progress-bar.md) — نسبة محدودة مرسومة شريطاً لا أرقاماً.
- [HkSpinner](./spinner.md) — مؤشر "ما زال يعمل" غير المحدَّد، عندما لا يكون لرقم ما يعرضه بعد.
