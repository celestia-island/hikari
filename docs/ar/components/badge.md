---
title: Badge شعار
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge شعار

`HkBadge` هو الملصق الصغير المُرمَّز بالنبرة: حبّة (أو مربّع، أو نقطة مجرّدة) تعلّم قطعة محتوى بحالة — عدد، أو إصدار، أو "beta"، أو مؤشر حيّ — دون أن تلتقط أي نقرة. ونموذجه اللوني مدفوع بالمتغيّرات: `variant` يضبط قنوات النص والخلفية والحدود على نحو متّسق، ويُلغي `color` / `bgColor` / `borderColor` أي قناة بمفردها.

- الحبّة القابلة للإزالة التي تُشغّل × الإزالة — رمز، أو مرشِّح، أو تحديد — هي [Tag](./tag.md).
- العدد أو النقطة المثبَّتة على ركن عنصر آخر هي [HkCornerBadge](./corner-badge.md).
- حبّة الهوية التي تحمل صورة شخص أو حرفه الأولي هي [HkAvatar](./avatar.md).

## الاستيراد

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

الشكل الـ Rust دالة عادية، `Badge(BadgeProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية، وأبناء المكوّن هم نص الشعار — أي أن `Badge { "Beta" }` يرسم الترميز نفسه الذي يرسمه `<HkBadge>Beta</HkBadge>`.

## الأنماط

سبع نبرات: `default` (الحبّة المحايدة العادية)، و`primary`، و`success`، و`error`، و`warning`، و`info` و`muted`. كل نبرة تضبط القنوات اللونية الثلاث كلها دفعة واحدة، وكل نبرة تسير على لوحة المظهر، فيعيد المضيف ذو المظهر تلوينها معاً.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## الحجم والشكل والطباعة

يحمل `size` درجتين، `sm` و`md` (الافتراضية)، عبر `data-size`. وقيمة `pill` افتراضياً صحيحة؛ أما `pill={false}` فيعطي الحبّة مربّعة الأركان. ويحوّل `mono` التسمية إلى عائلة الخط أحادي العرض، ويحوّل `uppercase` الحروف إلى كبيرة مع تباعد إضافي قليل — وهو مفيد لوسم إصدار أو لكود.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## النقطة وإلغاءات اللون

يضع `dot` علامة دائرية صغيرة قبل النص، ومع غياب أي محتوى ينكمش الشعار إلى النقطة وحدها — فيُسقط الشعار حشوته وحدوده وخلفيته بحيث يبقى ما هو المؤشر، لا نقطةً داخل حبّة فارغة. وفي شكل Vue يحرّك `pulse` تلك النقطة (حالة حيّة / قيد التنفيذ)؛ ولا يسري ذلك إلا مع `dot`، ويحصل المضيف الذي يفضّل `prefers-reduced-motion` على النقطة الساكنة.

خصائص الألوان الثلاث تكتب الخصائص المخصّصة `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border`، ومن ثمّ تُلغي قناة واحدة فقط من النمط وتترك القناتين الأخريين على حالهما.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**الخصائص** — `Badge`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- الشعار عنصر `<span>`: لا يحمل دوراً، ولا يقبل التركيز، ولا يلتقط أي نقرة، ومن ثمّ لا يدخل ترتيب التنقّل أبداً.
- النص هو المحتوى المتاح — لا لون النمط أبداً. فالشعار الذي يقول "Success" بالنبرة الخضراء وحدها يُنطق كلمة "Success" ولا شيء أكثر، فاحرص على حمل المعنى في النص.
- النقطة الخالية من النص ترسم علامة فارغة، وهي زخرفية؛ فلا تنطق شيئاً، وذلك متعمَّد. وإن كانت النقطة الناقل الوحيد للحالة، فضع الحالة في النص المحيط.
- `uppercase` تحويل بصري فحسب: عقدة النص تحتفظ بحروفها الأصلية للأدوات المساعدة وللنسخ واللصق.

## المكوّنات ذات الصلة

- [Tag](./tag.md) — الحبّة القابلة للإزالة، بزر إغلاق اختياري.
- [HkCornerBadge](./corner-badge.md) — نقطة أو عدد مرتكز على ركن عنصر آخر.
- [HkAvatar](./avatar.md) — حبّة الهوية الدائرية.
