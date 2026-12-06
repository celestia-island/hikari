---
title: حلقة القياس
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing حلقة القياس

`HkGaugeRing` يُكوّم حلقات نِسَب متمركزة — من الخارج إلى الداخل — حول قراءة مركزية اختيارية. كل حلقة هي `{ pct, color, trackColor }` وتُرسم قوساً من محيطها، فحلقة بنسبة 72% مسارٌ وعليه اكتساح بنسبة 72%. وهو سطح "ما مدى امتلاء هذا الرقم الواحد": استهلاك الحصة، والإنفاق من الميزانية، ومعدل إصابة الذاكرة المؤقتة، وتقدّم المهمة.

- استعمله حين تنتمي بضعة أنصبة مترابطة إلى بعضها ولا يكفي رقم وحده لإظهار مدى قربك من السقف. وينبغي أن تتشارك تلك الأنصبة محوراً واحداً — عادةً وحدة يعني فيها 100% "استُهلك".
- المقدار الخطي المفرد شريط تقدّم؛ وتفكيك إجمالي واحد إلى أجزاء هو [DonutChart](./donut-chart.md)؛ والقيمة عبر الزمن هي [TrendChart](./trend-chart.md).
- صيغة Rust هي المكوّن نفسه مع تسهيل إضافي واحد (`pct` / `color` / `trackColor` حين تكون `rings` هي `None`) وبلا حركة عند التركيب.

## الاستيراد

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

صيغة Vue هي `HkGaugeRing`؛ و`rings` مطلوبة فيها. ودالة Rust هي `GaugeRing(GaugeRingProps { … })` و`rings` فيها `Option<Vec<GaugeRingData>>`: القيمة `None` تأخذ تسهيل الحلقة الواحدة، و`Some(vec![])` تحاكي "لا حلقة على الإطلاق" في Vue. وداخل `rsx!` يجوز حذف كل خاصية أخرى فتأخذ القيمة الافتراضية في Vue.

## الحلقات وأنصاف الأقطار وحد الحلقات

تُوزَّع الحلقات من الخارج إلى الداخل. نصف القطر الأول هو `(size - strokeWidth) / 2`؛ وكل حلقة تالية تدخل بمقدار `strokeWidth + gap`، وتتوقف الحلقة **عند** أن يصبح نصف القطر التالي أصغر من نصف سُمك خط — فمقياس صغير يرسم حلقات أقل مما مرّرت بهدوء بدل أن يتراكب بعضها على بعض. و`size` هو القطر الخارجي والجذر بالضبط `size × size` على الجانبين.

تُقيَّد `pct` من الأعلى فقط (`Math.min(pct, 100)`)، لذا ترسم `120` حلقة كاملة وترسم `-20` إزاحة سالبة — فيختفي القوس خلف المسار بدل أن يرمي استثناءً. وهذا هو السلوك المُشحن على الجانبين، أُبقي عليه لا "أُصلح".

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

الحلقة الوسطى هي الموضع الوحيد الذي تُكتب فيه الصيغتان كتابة مختلفة: فـ Vue ليس لديها اختصار للحلقة الواحدة وتمرّر مصفوفة دائماً، بينما لا تُقرأ `pct` / `color` / `track_color` في Rust إلا حين تكون `rings` هي `None`. والمقياس الثالث يمرّر مصفوفة فارغة عمداً — فـ `Some(vec![])` هو `rings={[]}` في Vue، إطار فارغ مع قراءة وبلا حلقة.

## القراءة المركزية والأحجام والفواصل

`centerValue` هو العنوان (`.hk-gauge-ring-value`) و`centerLabel` العنونة تحته (`.hk-gauge-ring-label`)؛ وكلاهما غائب حين يكون فارغاً، وكتلة المركز كلها تختفي حين يغيب كلاهما. ولا توجد فتحة أخرى — فمقياس بداخله مخطط هو مكوّنان يُكوّمهما المضيف.

`strokeWidth` (الافتراضي 8) و`gap` (الافتراضي 6) بالبكسل ولا يُقاسان بـ `size`، لذا ينفد المكان من مقياس 44px بثلاث حلقات وفق حد الحلقات أعلاه. وأحجام الأمثلة أعلاه مختارة على هذا الأساس: إطار 120px يحمل حلقة واحدة مرتاحاً، لا ثلاثاً.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## الحركة، وما لا يحمله النظير

`animate` (الافتراضي true) هو الاكتساح: يرسم Vue الأقواس عند تقدّم `0`، ويقلبها إلى `1` في الإطار التالي عبر ناقل الحركة، ويُبقي على القوس انتقال `stroke-dashoffset` مدته `0.8s`. وتغيّر `rings` يعيد تشغيل التدرّج، فالقيمة الجديدة تكتسح من الصفر بدل أن تقفز.

**[D]** نظير Rust لا تدرّج له: يمرّر دائماً القيمة المستقرّة `1.0`، لأن تمريرة رسم هناك قد لا تحتفظ بحالة تفاعلية. والانتقال البالغ `0.8s` ما زال يُصدَر على القوس، فإعادة الرسم التي تسلّم `pct` جديدة تتحرك من إزاحتها السابقة؛ ولا يغيب سوى الاكتساح من الصفر عند التركيب. ويتولى ملف الأنماط معالجة `prefers-reduced-motion` على الجانبين.

الألوان تُحمَل **بإعلانات `style` المضمّنة فضلاً عن** سمة العرض `stroke`، في كلتا الصيغتين. وهذا مقصود وموثَّق في المصدرين: فمرجع `var()` داخل سمة عرض لا يُستبدل في كل محرّك، وكان Firefox سيتجاهل الإعلان ويرسم `stroke: none` — حلقة غير مرئية.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**الخصائص** — `GaugeRing`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

البطاقة الخاصة بـ Rust لهذا المثال ستكون الإطار التصريحي أعلاه بـ `pct` ثابتة؛ ولا يجد المقتطف مقبضاً يشغّله، لذا تبقى الأمثلة المزدوجة في القسمين الأولين.

## إمكانية الوصول

- لا يوجد دور ولا اسم مفيد في أي موضع من الترميز: فـ SVG رسم زخرفي، والقراءة `div`ان عاديان. لذلك لا تُتاح النسبة كنص إلا حين يمرّرها المضيف في `centerValue` — والمقياس الذي تعيش قيمته في القوس وحده صامت.
- تجلس `centerLabel` *بعد* القيمة في ترتيب DOM، فيقرأ قارئ الشاشة "72%" ثم "Tokens used". ضع الاسم أولاً في العنونة ("used: 72" مع `centerValue="used"`) إن كان ترتيب القراءة يهمّ.
- لا شيء قابلاً للتركيز ولا يمكن التركيز داخل أي شيء: لا مسار لوحة مفاتيح، ولا تلميح، ولا حالة تحويم. وعنصر تحكّم تفاعلي بالحصة يحتاج عنصر تحكّم حقيقياً بجانبه.
- لون المسار هو الشيء الوحيد الفاصل بين "بقية الحلقة" والصفحة، لذا مرّر `trackColor` نفسه الذي تستخدمه الأمثلة (`rgb(var(--color-text) / 8%)`) إلى مضيف يضبط سمة السطح.

## المكوّنات ذات الصلة

- [DonutChart](./donut-chart.md) — إجمالي واحد مقسوم إلى أجزاء، حين تهمّ الأجزاء لا مدى امتلاء الحلقة فقط.
