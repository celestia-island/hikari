---
title: StatusPill حبّة الحالة
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill حبّة الحالة

`HkStatusPill` هو مؤشر الصحة المضغوط لكل ما له حياة: اتصال محور، أو عقدة طرفية، أو محطة. فحبّة واحدة تحمل نقطة ملوّنة، وكلمة اختيارية بجانبها، وزمن استجابة ذهاباً وإياباً اختيارياً، وإصداراً اختيارياً — ولا شيء آخر، فتجلس سطرياً في ترويسة أو خلية جدول أو قائمة عقد.

- والحبّة تجيب "أهو حيّ، وكم يبعد"؛ وعندما تحتاج الصحة عنواناً وسطر حالة وإجراء ختامياً، فذلك الصف هو [HkStatusRow](./status-row.md).
- والحالة التي يجب أن تُعلَن بأدب تنتمي إلى `role="status"` في الحبّة؛ والحالة التي هي في الحقيقة عدّاد أو شعار تنتمي إلى تسمية، لا هنا.
- والنقطة وحدها لا تقول شيئاً لقارئ الشاشة: فأعطِ الحبّة `label` كلما كانت الحالة تهمّ.

## الاستيراد

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## الحالات

أربع حالات، و`unknown` افتراضياً: `ok` (تنبض النقطة الحيّة)، و`warn`، و`error`، و`unknown`. والحالة مُعدِّل CSS خالص على الجذر — فالحبّة لا تحمل حالة خاصة بها — فلون النقطة والنبض ومخرجه من الحركة المخفَّفة كلها تتبع الصنف.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## قراءتا زمن الاستجابة والإصدار

تلحق `latencyMs` رقم الذهاب والإياب بوحدة `ms`؛ ويلحق `version` إصدار الخدمة. وكلاهما مبوَّب على وجوده: فزمن استجابة `0` قراءة حقيقية ويُرسم، بينما زمن الاستجابة الغائب لا يرسم شيئاً إطلاقاً. و`label` أو `version` الفارغة لا ترسم span أيضاً.

والوحدة تأتي من جدول i18n (مفتاح Vue هو `hikari::statusPill.ms`، ومفتاح Rust هو `components.hk.statusPill.ms`)، وكلاهما يرجع افتراضياً إلى مسافة بادئة فيتشارك الرقم والوحدة span واحداً.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**الخصائص** — `StatusPill`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## إمكانية الوصول

- الجذر `span` مع `role="status"`، فيُعلَن تغيّر الحالة كتحديث منطقة حيّة لا كزخرفة.
- والنقطة `aria-hidden="true"`؛ والمحتوى الذي يمكن الوصول إليه هو التسمية وزمن الاستجابة ونص الإصدار، بهذا الترتيب.
- والحبّة بلا تسمية لا تعلن شيئاً إلا عبر تلك القراءات. وعندما تكون الحالة نفسها تهمّ مستخدم قارئ الشاشة، فمرّر `label` — فلون النقطة غير متاح له.
- ونبض `ok` حركة فقط: فاستعلام الحركة المخفَّفة يوقفه، وتبقى الحالة مقروءة كنقطة وتسمية ساكنتين.

## المكوّنات ذات الصلة

- [HkStatusRow](./status-row.md) — صف بطاقة الحالة الكامل: سكة، وحبّة، وعنوان مع سطر حالة وإجراء اختياري.
- [HkIconChip](./icon-chip.md) — الرمز البادئ الزخرفي المستخدم داخل الصفوف والبطاقات.
- [HkTagDotRow](./tag-dot-row.md) — الفكرة المضغوطة السطرية نفسها، لكن كعنصر تحكم للتبديل لا كقراءة.
