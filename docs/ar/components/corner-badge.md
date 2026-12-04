---
title: CornerBadge شعار ركني
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge شعار ركني

`HkCornerBadge` هو العلامة المرتكزة: نقطة، أو عدد إشعارات بحدّ `N+`، أو تسمية مخصّصة قصيرة توضع على زاوية ما يقعد في الفتحة الافتراضية — أو بجانبه. وهو المكوّن الذي تقاربت إليه كل محاولة يدوية لـ "شعار على مُشغِّل"، وهو زخرفي افتراضياً: يجسّد بصرياً حالة تكشفها المرساة أصلاً، ولا تجعله يُعلن شيئاً إلا خاصية `label`.

- الفتحة هي **المرساة**، وليست نصّ التسمية أبداً. فتحميلها بأكثر من ذلك جعل نصّ كل طفل مرتكز يتسرّب إلى الشعار، وهو الخلل الذي يتقاعد هذا المكوّن على يديه.
- لحبّة حالة مستقلّة جزء من تدفّق المحتوى استخدم [Badge](./badge.md)؛ ولحبّة كيان قابلة للإخفاء استخدم [Tag](./tag.md).

## الاستيراد

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

يقعد نظير Rust تحت `hikari_components::theme` — فمكوّن هذه الصفحة في وحدة theme في الحزمة، لا في جذرها، لذا لا يجلب `use hikari_components::*;` الاسم `CornerBadge` إلى النطاق، ولا بدّ من استيراده من وحدته. وتنتقل معه تعدادا `CornerBadgeVariant` و`CornerBadgePlacement` من الوحدة نفسها، ويكرّر كل مثال أدناه ذلك الاستيراد لأن المثال يُصرَّف وحده.

كتلة مكوّن `rsx!` لا تقبل إلا معرّفاً، لا مساراً: فـ `theme::CornerBadge { … }` لا تُحلَّل نحوياً. لذا يجب أن يكون الاستيراد `use` على مستوى الكتلة قبل `rsx!` — وهو الشكل نفسه الذي تستخدمه الأمثلة.

وصيغة Rust دالة عادية، `CornerBadge(CornerBadgeProps { … })`. وداخل `rsx!` يمكن حذف كل خاصية، وأبناء المكوّن هم المرساة.

## الأعداد والحدود والنصّ المخصّص

`count` يرسم الرقم. و`0` يُخفي العلامة ما لم تكن `showZero` — بما يوافق دلالات الإشعارات — والعدد الذي يتجاوز `max` يُرسم `{max}+`؛ أما العدد المساوي لـ `max` فيُرسم كرقم عادي. وبلا عدد تكون `text` هي التسمية؛ والسلسلة الفارغة تُخفي العلامة. وصيغة العدد تغلب `text`.

العلامة نفسها `aria-hidden` ما لم تُعطَ `label`، ولهذا فإن العدد هنا ادّعاء بصري: لا يُعلن شيئاً حتى يسمّيه المضيف.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## النقاط

`dot` يرسم صيغة النقطة العارية — علامة إشارة المرور — بلا نصّ إطلاقاً. وهي تظهر كلما ضُبطت `dot`، حتى لو أخفى حلّ النصّ عدداً، وتكون العلامة حينئذ بهندسة النقطة نفسها.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## الموضع والإزاحة

الموضع الستة تنقسم إلى عائلتين. المواضع `top-right` و`top-left` و`bottom-right` (الافتراضي) و`bottom-left` **تتراكب** على المرساة: فتتمركز العلامة على الزاوية، ونصفها يعبر الحافة. أما `right` و`left` فتضع العلامة في تدفّق الغلاف بجانب المرساة، متمركزة رأسياً، فلا يُغطّى صندوق المرساة ولا نصّها أبداً — وهو الافتراضي لمجموعة الأزرار ولمُشغِّل التبويبات.

`offset` هو عدد بكسلات من الفراغ الإضافي. وعلى زاوية يدفع العلامة بعيداً عن الزاوية؛ وعلى جانب يضاف إلى الفجوة المشتركة. و`0` — الافتراضي — يعني "القعود على الزاوية"، ولا يكتب أي خاصية مخصّصة إطلاقاً.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**الخصائص** — `CornerBadge`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- بلا `label` تكون العلامة زخرفة `aria-hidden="true"`: تُتجاوز كلياً، وهو صحيح حين تكون المرساة تقول الشيء نفسه. ومرّر `label` حين لا يُعلَن العدد في مكان آخر — فتصير العلامة `role="img"` بتلك `aria-label`، وهو المسار الوحيد لوصول العدد إلى قارئة الشاشة.
- تضبط العلامة `pointer-events: none` وهي غير قابلة للتركيز، فلا تسرق نقرة ولا وقفة Tab من المرساة أبداً.
- موضع الجانب (`right` / `left`) يُقرأ بترتيب المستند بعد المرساة؛ والورقة تنقله أمام المرساة في `left` دون تغيير DOM، فاجعل التسمية ذات معنى بحدّ ذاتها.
- يجب أن تُقرأ التسمية عبارةً كاملة — "128 unread messages" بدلاً من "128"، التي تُعلَن رقماً مجرّداً بلا فاعل.

## المكوّنات ذات الصلة

- [Badge](./badge.md) — التسمية المستقلة المرمّزة بالنبرة، لتدفّق المحتوى لا لزاوية مرساة.
- [Tag](./tag.md) — حبّة الكيان القابلة للإخفاء.
- [HkAvatar](./avatar.md) — حبّة الهوية الدائرية التي تحمل هذه العلامة عادةً.
