---
title: مخطط أعمدة
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart مخطط أعمدة

يرسم `HkBarChart` عموداً لكل مجموعة على SVG تصريحي مكتوب يدوياً — دون أي مكتبة مخططات — مع خطوط دلالة عند الصفر والمنتصف وحد أقصى مُقرَّب، وتسمية على المحور x تحت كل عمود، وتلميحات تحويم تمر عبر قناة التلميح الخاصة بالمستهلك. وهو غبي بالتصميم: المستدعي هو من يجمع المجموعات وينقل إليه مجموعات نهائية.

- استعمله حين يجب تقريب مسلسلة من مقادير مسمّاة بنظرة واحدة — وقت اللعب في اليوم، أو الأعداد لكل فئة، أو الطلبات في الساعة.
- التوزيع كنسبة من الإجمالي للأرقام نفسها هو [DonutChart](./donut-chart.md)؛ فمخطّط الأعمدة يجيب عن "ما حجم كل عنصر"، والحلقة الدائرية تجيب عن "أي كسر من الكل".
- تعيش كل الأشكال الهندسية في وحدة تخطيط خالصة (`barLayout` في Vue، و`bar_layout` في Rust)، ومثبَّتة كلتاهما باختباراتهما الخاصة، ومن ثمّ يرسم الشكلان مسارات متطابقة من قيم متطابقة.

## الاستيراد

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

نوع المجموعة في Vue (`HkBarChartBar`) **لا** يُعاد تصديره من البرميل؛ عرِّف مصفوفتك الخاصة `{ label: string; value: number; hint?: string }` ودعه يستنبط، أو استورد النوع من وحدة المكوّن نفسه. أما في Rust فنظيره دالة عادية، `BarChart(BarChartProps { … })`؛ والمجموعة هي `BarDatum { label, value, hint }`.

## المجموعات والإطار وسلّم المحور

`bars` مطلوبة: مجموعات بترتيب المحور (الأقدم ← الأحدث في اتجاه زمني). و`width` و`height` هما viewBox الخاص بـ SVG، و640×220 افتراضياً؛ وCSS يُحجّم الرسم، فالإطار نسبة لا ميزانية بكسلات.

المقياس الرأسي ليس الحد الأقصى الخام: فـ `nice_max` يقرّب الذروة صعوداً على سلّم 1-2-5، فتكون ذروة الـ 3 محوراً إلى 5، والذروة 3.7 محوراً إلى 4 — محوراً يُقرأ "4" لا "3.7". والقيم الصفرية والسلبية و`NaN` تعود إلى `1`، فالمخطّط دائماً محوراً معقولاً. وتُرسم خطوط الدلالة الثلاثة عند 0 والمنتصف والحد الأقصى المُقرَّب، ولكل منها قيمته تسميةً على المحور.

الأعمدة فتحات متساوية: عرض الفتحة `(width − 2 × 44) / n`، والعمود داخلها 62% من الفتحة بحد أقصى 36px، والزوايا العليا وحدها مستديرة (مقيَّدة بحيث لا يقلبها عمود قصير أبداً).

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## القيم والتلميحات والحالة الفارغة

يحوّل `formatValue` كل رقم يكتبه المخطّط — خطوط الدلالة، والتسميات الاختيارية فوق الأعمدة، والاسم المتاح المشتق — إلى نص؛ والافتراضي هو `String(Math.round(v))` في Vue والتقريب إلى عدد صحيح نفسه في النظير. مرّر دالة تنسيق حين لا تكون المقادير أعداداً مجرّدة (مدة، أو نسبة مئوية، أو عملة).

يهبط `hint` الخاص بالمجموعة في `aria-label` الخاص بالعمود **وكذلك** في سمة `data-hint`؛ والافتراضي هو `"{label}: {formatted value}"`. ولا يرسم Hikari أي فقاعة تلميح أصلية — فمضيف المكوّن يقرأ `data-hint`، ولذلك تخدم السلسلة نفسها الغرضين.

حين تكون كل المجموعات صفراً أو تكون القائمة فارغة، لا يرسم المكوّن شيئاً سوى `div.hk-bar-chart.hk-bar-chart--empty` يحمل `emptyText` ("No data"). والمجموعة الصفرية داخل مخطّط غير فارغ لا ترسم عموداً إطلاقاً: لا شريحة غير مرئية للتحويم، فلا شيء للنقر أو التركيز هناك.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## الثنائي الخافت وعلامات الفتحات وسطح الاختلاف

تحمل خاصيتان اختياريتان حاجات المدرّج الطبقي. يرسم `showValues` القيمة المنسَّقة تسميةً صغيرة فوق كل عمود — والمجموعة الصفرية لا تحصل على تسمية، فلا يُظهر فتحة غير ملاعَبة "0" شاردة. أما `activeIndex` فهو رأس **ثنائي خافت**: يحتفظ العمود عند ذلك الفهرس بارتفاعه عند التحويم (`data-hot`) وتخفت كل الأعمدة الأخرى (`data-dim`، بشفافية نحو 0.45). ويوصله المضيف من أحداث `hover`؛ و`null` لا يرسم ثنائياً.

يستبدل `icon` الخاص بالمجموعة تسمية المحور x المرئية بعلامة — نجمة supership — تُوضَع من صندوق lucide ذي 24 وحدة على علامة ذات 12 وحدة موسَّطة على المركز البصري للتسمية. والسلسلة المتاحة ما زالت تستخدم `label` الخاص بالمجموعة.

الاختلافات الموثَّقة بين الشكلين:

- **`select` غير منقول في النظير.** أعمدة Vue مسارات `<path>` قابلة للنقر كلٌّ على حدة وتُطلق `select(index)`؛ أما علامات النظير فتعيش داخل كتلة `dangerous_inner_html` معتمة لا يمكن ربط أي مستمع Rust بها، ومن ثمّ لا يُظهر النظير `on_select` بدل أن يُظهر واحداً لا يمكن أن يُطلق أبداً. ويحتفظ كل عمود بـ `data-hint` / `aria-label` / `tabindex="0"` كما في Vue، فيستطيع المضيف التفويض بفهرس المجموعة بنفسه.
- **`formatValue` من نوع `Callback`.** تأخذ Vue دالة عادية؛ ويأخذ النظير `Option<Callback<f64, String>>`، و`None` يعيد إنتاج الافتراضي في Vue.
- **تمرير السمات غير منقول في النظير.** جذر النظير مضيف خامل `display: contents`، لا جذر `<svg>` كما في Vue، فلا يجد أي `class` / `style` يُمرَّر إلى `<BarChart>` مكاناً يهبط فيه.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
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
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**الخصائص** — `BarChart`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

بطاقة Vue هي التفاعلية: التحويم أو التركيز أو النقر على عمود يكتب `activeIndex` من المضيف فيتبع الثنائي الخافت. وبطاقة Rust هي المخطّط نفسه بدالة تنسيق من نوع `Callback` — ولقطة الشاشة لا تشغّل تحويماً أبداً، فترسم دون ثنائي إطلاقاً.

## إمكانية الوصول

- يحمل الـ svg الدور `role="img"` و`aria-label`. ومع غياب `ariaLabel` صريح يُشتق الاسم بضمّ كل مجموعة على هيئة `"{label} {formatted value}"`، وهو بديل مقبول لعدد قليل من الأعمدة وغير مقروء لثلاثين منها — فمرّر اسماً حقيقياً.
- كل عمود مسار بـ `tabindex="0"`، فأعمدة المخطّط بلوغة من لوحة المفاتيح و`aria-label` لكل منها هو تلميحه. ومن ثمّ فمحتوى المخطّط المتاح هو مجموع الأعمدة، لا بنية بصرية — وهو المقايضة الصحيحة لمسلسلة مسطّحة.
- لأن `aria-label` على المسار يستبدل محتوى المسار نفسه، فإن تلميح التحويم **هو** الاسم المتاح؛ فيجب أن يبقى التلميح البصري للمضيف والنص المنطوق متزامنين، ولهذا كلاهما من السلسلة نفسها.
- الثنائي الخافت لون وشفافية فحسب: فـ `data-dim` يخفض شفافية العمود إلى نحو 45% بلا مقابل متاح، فيسمع قارئ الشاشة التسميات نفسها سواء كان ثنائي نشطاً أم لا.
- المحاور وتسميات x عقد نص داخل `<svg role="img">` نفسه، أي أن قارئ الشاشة يأخذ اسم الصورة و**لا** يمرّ على عقد النص المفردة. فلا تعوّل على نُطق تسميات المحور.
- تستجيب أعمدة Vue للنقر بحسب `select`؛ ولا يوفّر أي من الشكلين مكافئاً من لوحة المفاتيح لـ "تفعيل هذا العمود"، فالتعمّق بالنقر وحده يعمل بالمؤشر فقط.

## المكوّنات ذات الصلة

- [DonutChart](./donut-chart.md) — حلقة النسبة من الإجمالي لشكل التجميع نفسه.
