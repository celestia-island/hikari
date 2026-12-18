---
title: شريط التقدّم
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar شريط التقدّم

`HkProgressBar` هو مسار التقدّم الأفقي: ملء واحد داخل سكة مستديرة، بثلاثة أحبار حالة، وثلاثة ارتفاعات سكة، وسطر تعليق اختياري، ونمط مقسَّم لأشرطة تبيّن كيف يُقسَّم الكل لا كم بلغ عمل واحد.

- والنسبة الواحدة داخل بلاطة مستديرة — درجة، أو شعار حصة، أو حلقة رفع في شريط أدوات — هي [HkProgressRing](./progress-ring.md)، التي تُقرأ بمقاسات يكون فيها المسار شريحة رقيقة.
- والعملية ذات المدة المجهولة يعلنها [HkSpinner](./spinner.md) أو متن [HkLoadingVeil](./loading-veil.md)؛ والشريط بلا `value` يرسم بالفعل المسح غير المحدَّد، لكنه لا يقول شيئاً عن ما يحدث.

## الاستيراد

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## القيمة والقيمة الثانوية والحالة

تُقرأ `value` مقابل `max` (الافتراضية `100`) وتُقيَّد عند 0–100%، فيستطيع المستدعي تمرير بايتات أو صفوف أو دقائق ويترك الشريط للحساب. وترسم `secondary` ملئاً مخزَّناً خلف الأساسي — شكل الرفع، حيث الملء الفاتح هو ما أكّده الخادم. وتختار `status` الحبر: `loading` (الافتراضية)، أو `done`، أو `error`. وتُظهر المرحلة الأخيرة أيضاً `size="md"` — إحدى درجات ارتفاع السكة الثلاث (`xs`، و`sm` الافتراضية، و`md`)، مفصَّلة تحت «الأحجام» أدناه.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## الأحجام وسطر التسمية

تضبط `size` ارتفاع السكة: `xs`، و`sm` (الافتراضية)، و`md`. ومع `showLabel` يجلس سطر تعليق فوق المسار — النسبة المئوية المدوَّرة افتراضياً، أو ما تقوله `label`، وهكذا يدخل اسم عمل أو "12 of 20 files". واترك `value` غير مضبوطة فيجري المسار المسح غير المحدَّد بدلاً منها (المرحلة الأخيرة أدناه).

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## المقاطع

تحوّل `segments` المسار إلى كتل: فكل مدخل نسبة من الكل، موضوعة من اليسار إلى اليمين بالترتيب المعطى، بأي لون CSS — بما في ذلك صيغة المسافة `rgb(var(--x) / a)` لحلّ متغيّرات CSS. ولا يجوز أن يتجاوز مجموع المداخل 100. والنمط المقسَّم يتجاهل `status` وليس له قيمة واحدة تُطبع، فلا يُعرض إلا `label` صريحة. وفي Rust ما زال المتجه الفارغ يختار النمط، تماماً كالمصفوفة الفارغة في Vue.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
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
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `ProgressBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## إمكانية الوصول

- لا يكشف المسار أي دور ARIA خاص به: فالشريط الحامل لرقم يجب أن يقول ذلك نصاً. فاستخدم `showLabel` مع `label` من عندك ("12 of 40 files") بدل الاعتماد على عرض الملء.
- ولا تتّكئ على حبر الحالة وحده: فـ `done` و`error` ينبغي أن يُذكرا أيضاً في النص المحيط أو التعليق، لأن لون الملء هو الفرق الوحيد.
- والمسح غير المحدَّد لا يقول شيئاً عن التقدّم أو المدة — فاقرنه بسطر نص قصير يقول ما هو جارٍ.
- والمقاطع شرائح زخرفية لكل واحد؛ فأعطِ الشريط تعليقاً يسمّي المجموع، لأن التقنيات المساعِدة لا تستطيع جمع عروض الكتل.

## المكوّنات ذات الصلة

- [HkProgressRing](./progress-ring.md) — النسبة نفسها كقوس دائري، للشعارات والبلاطات المضغوطة.
- [HkSpinner](./spinner.md) — مؤشر الانشغال السطري لعمل لا عرض قابل للقياس له.
- [HkLoadingVeil](./loading-veil.md) — تراكب حاجب عندما تنتظر صفحة كاملة.
- [HkSkeleton](./skeleton.md) — الشكل النائب للمحتوى الذي ما زال يُحمَّل.
- [HkEmptyState](./empty-state.md) — ما تعرضه المنطقة عندما ينتهي التحميل بلا شيء فيه.
