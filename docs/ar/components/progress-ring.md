---
title: ProgressRing حلقة التقدّم
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing حلقة التقدّم

`HkProgressRing` هي قوس التقدّم الدائري: حلقة مرسومة حول مركز اختياري، بمقاس بالبكسل، بحبر `success` / `exception`، ومسار خلفي اختياري، ونسبة مئوية موسَّطة، وفتحة لما يشاء المستدعي في الوسط.

- والنسبة التي تُقرأ طولاً — عمل بخطوات حقيقية، أو نقل ملف، أو تقسيم تخزين — هي [HkProgressBar](./progress-bar.md)، حيث يحكم العين على المسار المتبقي بنظرة.
- والعمل الذي لا كسر قابل للقياس له لا قوس يُرسم له: فاستخدم [HkSpinner](./spinner.md) بدل حلقة مجمَّدة عند الصفر.

## الاستيراد

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## القيمة والحجم والمتغيّر

`value` نسبة مئوية من 0 إلى 100؛ وتتجاوزها `pct` عندما يملك المستدعي رقماً مدوَّراً أصلاً. و`size` القطر الخارجي بالبكسل و`strokeWidth` سمك النطاق — والهندسة تُحسب من هذين، فأي زوج يرسم حلقة نظيفة. و`variant` تعيد تلوين القوس: `normal` (الافتراضية)، أو `success`، أو `exception`. وترسم `showTrack` الدائرة الخلفية؛ فأطفئها عندما تجلس الحلقة على قرصها الخاص.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## المركز

تطبع `showLabel` النسبة المئوية المدوَّرة بخُمس قطر الحلقة. والفتحة الافتراضية تستبدلها بمحتواك — رمز صحّ عند انتهاء النقل، أو عدّاد، أو تعليق — وهو الشكل الذي تمدّ إليه يدك عندما لا يقول الرقم وحده ما الذي تقيسه الحلقة. وفي نظير Rust تكون تلك الفتحة خاصية عنصر `overlay`، وتراكب موجود يكمت التسمية المدمجة تماماً كما في Vue.

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## المقاطع

ترسم `segments` قوساً واحداً لكل مدخل بدل ملء واحد: فكل قيمة نسبة من الحلقة كلها، وتُرصّ الأقواس رأساً إلى ذيل، ويُنحت فراغ واحدا بالمئة بين قوسين متجاورين فلا يتلامسان أبداً. وتُقيَّد القيم بما يتبقّى حتى 100%، وتُتجاوز الأقواس التي تنطوي إلى لا شيء. وتُتجاهل `value` و`pct` و`variant` في هذا النمط، ويصير المجموع الذي يمكن الوصول إليه مجموع المقاطع. واللون يركب `stroke` سطرياً، فتُحلّ `rgb(var(--x) / a)`.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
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
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**الخصائص** — `ProgressRing`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- الجذر `progressbar`: فينشر `aria-valuenow` (النسبة، أو مجموع المقاطع)، وأدنى 0 وأقصى 100، فلا تحتاج الحلقة تعليقاً منفصلاً لتُقرأ.
- والقوس يُقتطع من دائرة كاملة بإزاحة شرطة، فيبقى القيمة محفوظة عبر التكبير والطباعة بأي مقاس بكسل — فشيء في الحلقة لا يعتمد على اللون وحده لنقل الرقم.
- وفي نمط المقاطع يُدوَّر المجموع إلى خانة عشرية ويُقيَّد عند 100؛ والأقواس نفسها لا تُعلَن فرادى.
- والحلقة غير تفاعلية؛ فهي لا تأخذ تركيزاً ولا إدخال لوحة مفاتيح.

## المكوّنات ذات الصلة

- [HkProgressBar](./progress-bar.md) — النسبة نفسها كمسار، بمقاطع وسطر تعليق.
- [HkSpinner](./spinner.md) — مؤشر انشغال غير محدَّد حيث تُقرأ الحلقة متوقفة.
- [HkSkeleton](./skeleton.md) — الشكل النائب لما تقيسه الحلقة.
- [HkEmptyState](./empty-state.md) — اللوحة التي تُعرض عندما ينتهي الانتظار بلا شيء.
- [HkIconButton](./icon-button.md) — مشغّل أيقونة وحده، عندما يُقصد أن تجلس الحلقة داخل زر.
