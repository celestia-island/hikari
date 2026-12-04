---
title: CopyBadge شعار نسخ
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge شعار نسخ

`HkCopyBadge` هو المعيار المعتمد في هذه المكتبة للوسوم التفاعلية: شعار لا يحدّد النصّ أبداً وينسخ عند النقر، مع تلميح "Click to copy". تحديد النصّ معطّل على كل شعار؛ وهذا يضيف النصفين الآخرين من العقد — تلميح التحويم والنسخ نفسه، عبر مسار الحافظة-مع-التنبيه العابر المشترك، فيؤكّد كل مضيف بالتنبيه العابر المترجم نفسه.

- التسمية المرسومة هي الحمولة الافتراضية؛ مرّر `value` حين تكون السلسلة الجديرة بالنسخ مختلفة عن المعروضة (مثل معرّف عرض قصير تسنده هوية أطول).
- الوسم الذي ليس إلا تسمية هو [HkTag](./tag.md)؛ وقراءة الحالة هي [HkStatusPill](./status-pill.md). وشعار النسخ هو الذي يكون *زراً*.
- تستبدل `action` سلوك النقر كلياً (فتح لوحة، أو الانتقال إلى سجل). وهذا لا يكون صادقاً إلا حين يتوقف التلميح عن ادّعاء النسخ — فمرّر `tooltip` معه.

## الاستيراد

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

استيراد Rust مكتوب عمداً بالصيغة الطويلة: `CopyBadge` معلَنة في `theme/copy_badge.rs` وجذر الحزمة لا يعيد تصديرها — فـ `theme/mod.rs` يعيد تصدير عناصر الوحدة، لكن `pub use theme::{ … }` في الجذر نفسه يسرد واجهة theme فقط، فلا `use hikari_components::*` ولا `use hikari_components::theme::CopyBadge` يجلب المكوّن. وصيغة Rust بلا حالة ولا تملك حافظة: يتلقى `on_copy` الحمولة المحلولة، والمضيف يكتبها ويُصدِر التنبيه العابر المؤكِّد.

## وجه النسخ

النقرة توقف الانتشار أولاً — فالوسم داخل صفّ قابل للتحديد ينسخ دون تحديد الصف — ثم تنسخ. ومسار لوحة المفاتيح هو Enter أو Space، ويُمنع به التنقّل وتُوقَف وصوله إلى الصف، ثم يأتي التنشيط نفسه. و`value` تحتفظ بمسافاتها حرفياً؛ و`value` فارغة لا تنسخ شيئاً، وبلا `value` تكون التسمية المشذَّبة هي الحمولة.

سياج TSX وحده يستطيع عرض التفاعل حياً؛ انقر الشعار أدناه فتُنسخ الحمولة عبر مسار الحافظة-مع-التنبيه العابر المشترك.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

سياج Rust يرسم أوجه الشعار الساكنة: فالصورة الساكنة لا تستطيع تنفيذ نقرة، لذا مسار النسخ هناك هو مصرف `on_copy` — يوصّله المضيف ويملك كتابة الحافظة وإطلاق التنبيه العابر.

## تشريح الشعار

`variant` و`size` من رموز `HkBadge` نفسها (`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`، و`sm` / `md`)، فتطابق الحبّة الشعارَ المجاور لها. و`mono` يحوّل التسمية إلى وجه الخط أحادي العرض، و`uppercase` يُحوّل حروفها إلى كبيرة، و`pill` (مفعّلة افتراضياً) يُدوّرها كاملاً، و`dot` يضيف نقطة الحالة في المقدمة — وهي، بلا تسمية، تنطوي إلى شعار بحجم النقطة فقط. و`color` و`bgColor` و`borderColor` تتجاوز النبرة عبر متغيّرات CSS الخاصة بالشعار.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## وجها التعطيل والإجراء

`disabled` يُسقط التفاعل كلياً: لا تلميح ولا مؤشر يد ولا دلالات زر — فيُرسم وجه الشعار الخامل العادي، مع إزالة صنف النسخ وحده حتى لا تنطبق قواعد المؤشر والتركيز في الورقة أيضاً. و`action` يستبدل النسخ بدالة استدعاء ويجب أن يأتي مع `tooltip` خاص به، وإلا ظلّ تلميح التحويم يدّعي النسخ.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**الخصائص** — `CopyBadge`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## إمكانية الوصول

- الوسم زر حقيقي: `role="button"` و`tabindex="0"`، وEnter / Space كلاهما يمنع السلوك الافتراضي ويوقف الانتشار قبل التنشيط، فالوسم داخل صفّ قابل للتحديد لا يحدّد الصف ولا يمرّره أبداً.
- النقرة توقف الانتشار قبل أن تنسخ؛ لذا لفّ الوسم في بطاقة قابلة للنقر آمن.
- ما دام التلميح ظاهراً، يرتبط منبثقته بالشعار عبر `aria-describedby` في Vue، فيُعلَن التلميح عند التركيز؛ أما `Tooltip` في نظير Rust فيملك ذلك الربط على مستوى الغلاف بدلاً من ذلك.
- وجه التعطيل لا يحتفظ بدلالات زر ولا بتلميح، فلا يُعلَن قابلاً للتنفيذ — وعلى الصياغة أن تحمل الحالة.
- `.hk-badge` تمنع تحديد النصّ في أساسها، فلا يمكن لسحب يبدأ في النثر المحيط أن يحدّد شعار نسخ تحديداً نصفياً أبداً.

## المكوّنات ذات الصلة

- [HkTag](./tag.md) — الحبّة نفسها بلا عقد النسخ، للمرشّحات والتحديدات التي يُلغيها المستخدم.
- [HkStatusPill](./status-pill.md) — قراءة صحة مدمجة بنقطة وكلمات.
- [HkShareBar](./share-bar.md) — صفّ النسب؛ ونظيره في Rust يأخذ درزة `on_copy` نفسها.
- [Comment](./comment.md) — كتلة التعليق، حيث يقعد عادةً مقبض قابل للنسخ بجانب الكاتب.
