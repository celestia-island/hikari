---
title: مخطط اتجاه
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart مخطط اتجاه

`HkTrendChart` يرسم سلاسل زمنية معنونة — ويسمّيها المكوّن *أقلاماً* — على نافذة زمنية متدحرجة، مع أدلة عتبات إنذار اختيارية. وكل قلم `{ label, data: [{ time, value }], thresholds? }` وكل مجموعة عتبات `hh` / `h` / `l` / `ll`، تُرسم أدلة أفقية متقطّعة ومنقّطة بألوان الإنذار.

- فاستخدمه عندما يكون السؤال "ماذا يفعل هذا المقياس الآن": المعالج، أو الكمون، أو عمق الطابور، أو معدّل الطلبات. والنافذة آخر `timeWindowMs` (خمس دقائق افتراضياً)، لا تاريخاً كاملاً.
- وهو **بلا تبعيات**: فلا ECharts، ولا لوحة، ولا واجهة قياس، ولا حركة. فالمكوّن شجرة SVG تصريحية مرسومة يدوياً، فأول عرض *هو* الإطار النهائي — واللقطة والمخطط الحيّ الترميز نفسه.
- والتفصيل الفئوي على نافذة واحدة [DonutChart](./donut-chart.md)؛ ومقارنة أعمدة عبر فئات `HkBarChart`. ولا واحد منهما يحمل محور زمن.

## الاستيراد

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

شكل Rust دالة عادية، `TrendChart(TrendChartProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية؛ ومخطط بلا `pens` يرسم إطاراً فارغاً. والإسقاط كله يعيش في دوال خالصة على الجانبين — `trend_geometry` في `data::trend_chart`، و`trendGeometry` في `trendGeometry.ts` — وطبقة الرسم تسلسل السلاسل وحدها.

## الأقلام والعينات والنافذة المتدحرجة

العينة `{ time: epochMs, value }`، وعينات القلم مفترض أن تكون بترتيب زمني تصاعدي؛ والمكوّن لا يرتّب شيئاً. والنافذة مغلقة من الطرفين، `now - timeWindowMs … now`، وكل ما هو أقدم أو أحدث يُسقط قبل الإسقاط. والعينات التي تنزل على x نفسه ما زالت ترسم مقطعاً حقيقياً، فالسلسلة الكثيفة خط كسر، والسلسلة بعينة واحدة لا ترسم شيئاً (فخط الكسر يحتاج نقطتين).

و`now` **خاصية على الجانبين**، وهي الساعة الوحيدة في المكوّن. فأغفلها فتجمد النافذة عند أحدث عينة عبر كل الأقلام، وهو ما يجعل عرضاً غير قابل للتمييز قابلاً للإعادة؛ ومرّر طابعاً زمنياً فتنتهي النافذة هناك. و`timeWindowMs` غير الموجبة تطوي النافذة إلى لحظة بدل القسمة على صفر.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

لا أحد الجانبين يرسم مفتاحاً: فتسميات الأقلام محمولة في البيانات ولا تُرسم أبداً، فالمضيف يكتب المفتاح بنفسه (وبطاقة TSX تفعلها بقائمة صغيرة تحت الإطار). وذلك بالقصد على الجانبين وليس فجوة تنسيق.

## أدلة العتبات

كائن `thresholds` للقلم يحمل أربع قيم على الأكثر: `hh` و`ll` الطرفان المتقطّعان، و`h` و`l` الحدّان اللطيفان المنقّطان. وكل قيمة حاضرة تصير خطاً أفقياً عند y المسقَط لها، يُرسم **قبل** الأقلام فيبقى القلم مقروءاً فوقه. والألوان ثابتة لا بسمة: فـ `hh` و`ll` هي `#FF1744`، و`h` هي `#FF6D00`، و`l` هي `#FFD600` — سلّم الإنذار الذي ورثه المكوّن من بناء ECharts الذي استبدله.

و`showThresholds` (الافتراضية `true`) مفتاح إيقافها كلها. والعتبة خارج مدى القيم المعروض تُقتطع لا تُقيَّد بالحافة، فالدليل الذي لا يمكن تجاوزه لا يُعرض ببساطة.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## الإضافات التي يحملها شكل Vue

يقبل `HkTrendChart` خصائص اختيارية تتجاوز إطار نظير Rust: `guides` مسمّاة على مستوى المخطط (خطوط طبقات متقطّعة بتسميات على الحافة اليسرى)، وحبر نقطة لكل عينة (`TrendPoint.fill` / `.hint`)، وأرقام خطوط شبكة المحور y (`yAxisFormat` مع قاعدة تصادم `yAxisClearancePx`)، وعلامات x الأساسية (`xTickCount` + `xTickFormat` + `xTickDomain`)، و`grid` خلفية باهتة، وإطار `plotPadding` قابل للضبط، ومدى y مدرَّجاً (`yDomain` مع `padToMultiple` / `minSpan` / `floorAtZero`) وتجاوزاً لـ `preserveAspectRatio`. **ومع غيابها كلها يكون الترميز متطابقاً بايتاً مع نظير Rust** — ولهذا تبدو الأمثلة المزدوجة أعلاه واحدة على الجانبين.

`grid` (خطأ افتراضيًا) يرسم الحبر الباهت **فقط** عند مواضع العلامات التي تحددها إضافات المحاور: تحتاج الخطوط الأفقية إلى `yAxisFormat` (ثلاثة — الأسفل والوسط والأعلى)، وتحتاج العمودية إلى `xTickCount` مع `xTickFormat`. لا علامات فلا شبكة.

`plotPadding` خريطة هوامش جزئية `{ top?, right?, bottom?, left? }` بوحدة px للـ viewBox: الجانب المُغفَل يحتفظ بهامش الإطار كامل الحجم (30 أعلى / 20 يمين / 40 أسفل / 50 يسار)، فيستطيع بطاق مركّز أن ينفق ارتفاعه على الرسم بدل أن يرث ممرات مخطط كامل الحجم — و`HkMetricCard` يمرر `{ top: 4, right: 8, bottom: 20, left: 32 }`.

`xTickDomain` (`"data"` افتراضيًا) يختار ما تغطيه علامات المحور x. `"data"` يحفظ القاعدة القديمة: تتوزع العلامات على العينات **المعروضة** ويُقص عددها إلى عدد العينات الموجود، فصفحة بعينة واحدة تُسطّح المحور. أما `"window"` فيوسم نافذة `timeWindowMs` المتدحرجة كاملة، فتبقى العلامات في مواضعها بينما تصل العينات واحدة واحدة — وكل تسمية تنسَّق بـ `xTickFormat` كما هي.

والترميز نفسه متاح أيضاً سلسلة خالصة بلا تركيب Vue: فـ `renderTrendChartSvg(pens, options)` مصدَّرة من جذر الحزمة، فيستطيع المضيف تضمين تصدير ساكن أو ضبطه عنوان `data:`. و`trendGeometry`، و`trendPenColor`، و`trendWindowEnd` وثوابت `TREND_CHART_*` مصدَّرة إلى جانبها.

**[D]** ونظير Rust يتوقف عند ذلك الإطار المشترك: يسجّل `grid` و`plotPadding` و`xTickDomain` في خصائصه دون تنفيذها، وليس لديه `guides` ولا نقاط ولا نص محور ولا `yDomain` ولا `preserveAspectRatio`، ويرسم دائماً ملء المساحة تحت كل خط — وإطار Vue الافتراضي يفعل ذلك أيضاً، فالصورتان الأساسيتان تتطابقان، لكن الإضافات موجودة على جانب Vue وحده. وتمرير سمات المضيف (`class` / `style` على `<HkTrendChart>`) لـ Vue وحده أيضاً؛ فغلّف مخطط Rust في `div` عندما يحتاج توضيعاً.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**الخصائص** — `TrendChart`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

مداخل `guides` أعلاه مكتوبة سطرياً لا عبر تعليق نوع `TrendGuide[]` بالقصد: فـ `HkTrendChart.tsx` تعيد تصدير `TrendGuide` و`TrendYDomain` من موديولها، لكن `packages/vue/src/index.ts` تتوقف دون هذين الاسمين — فـ `import { type TrendGuide } from "@celestia-island/hikari"` هي `TS2305` اليوم، بينما `TrendPen` و`TrendPoint` و`AlarmThresholds` تأتي عبر البرميل.

## إمكانية الوصول

- الجذر `div` بلا دور وبلا اسم يمكن الوصول إليه على **الجانبين**، وتسميات الأقلام لا تُرسم أبداً. فقارئ الشاشة لا ينال شيئاً من المخطط، فعلى المضيف توفير البديل النصي: تسمية، أو زوج `figure` / `figcaption`، أو جدول مجاور بالأرقام نفسها.
- وكل طبقة حبر زخرفة: فـ `<svg>` يحمل ما يعادل `aria-hidden` فقط لأن لا نص فيه — فأدلة العتبات وملء المساحات وخطوط الكسر مسارات بلا محتوى يمكن الوصول إليه.
- ولا شيء تفاعلي. فلا قراءة بالتحويم ولا شعريرة ولا تلميح ولا مسار لوحة مفاتيح؛ والمكوّن لا يطالب بالتركيز أبداً. ومخطط يجب أن يستجوبه المستخدم يحتاج الأرقام منشورة إلى جانبه.
- وسلّم الألوان (أساسي السمة ← success ← warning ← error ← info، بترتيب القلم) وألوان الإنذار الثابتة القناة الوحيدة التي تفصل قلماً عن آخر، فمضيف بأكثر من قلمين في إطار واحد ينبغي أن يميّزها بشيء غير الصبغة أيضاً.

## المكوّنات ذات الصلة

- [DonutChart](./donut-chart.md) — نهج SVG نفسه بلا تبعيات لتفصيل حصة من مجموع لا لمحور زمن.
