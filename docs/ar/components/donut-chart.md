---
title: مخطط دائري
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart مخطط دائري

يرسم `HkDonutChart` حلقة دائرية مع مفتاح DOM مقسَّم: شرائح مسارات على viewBox مربّع (نصف قطر داخلي 40%، وخارجي 68%، تبدأ عند الساعة 12 وتسير مع عقارب الساعة بترتيب المدخلات)، وصفوف مفتاح تتكدّس في أعمدة بارتفاع ثابت وتُعرض فيها كل حصّة مضمَّنة، وتركيز تحويم مقترن يرفع شريحة وصفّ مفتاحها ويُبهت الباقي.

- استعن به حين يكون السؤال "ما حصّة الكلّ" — مجموعة أعداد تجمع بعضها ويجب مقارنتها ككسور.
- السلسلة التي يجب مقارنتها كمقادير لا كحصص هي [BarChart](./bar-chart.md)؛ فالحلقة الدائرية تُعيّر، والمخطط العمودي لا يفعل.
- الهندسة تعيش في وحدة صرفة (`donutSlices` في Vue، و`donut_slices` في Rust)، مثبَّتة باختباراتها، فتحسب الصيغتان أقواساً متطابقة من مدخلات متطابقة.

## الاستيراد

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` و`HkDonutSlice` يصدّرهما البرميل بالاسم. وفي Rust النظير دالة عادية، `DonutChart(DonutChartProps { … })`؛ والمدخل `DonutEntry { key, label, value, color, icon }`.

## المدخلات والحصص وسلّم التعبئة الافتراضي

`entries` مطلوبة. وكل مدخل `{ key, label, value, color?, icon? }`: `key` هو الهوية الثابتة المستخدمة لتركيز التحويم ولحمولة التحديد، و`label` هو الاسم المترجم، و`value` هو المقدار الخام. وتُحسب الحصص مقابل **المجموع المعروض**، فتُسقط المدخلات غير الموجبة وتُعاد تعيير الباقي. والمدخل الوحيد عند 100% يُقسَّم إلى نصفين بزاوية 180°، لأن قوس 360° الوحيد ينحلّ هندسياً.

والألوان محلولة مسبقاً: لون المدخل الخاص يغلب، والمدخل الذي بلا لون يسير على سلّم من عشر درجات من `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))` نازلاً من 100% — رمز صرف، فقلب السمة يعيد رسم الحلقة بلا أي JavaScript. ومرّر الأعداد ترتيباً تنازلياً للمظهر المقصود.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## المفتاح وأعمدته وتعليق الوسط

المفتاح `div.hk-donut__legend` يحوي أعمدة `div.hk-donut__legend-col` بـ `legendRows` صفوف لكل عمود (5 افتراضياً). وكل صفّ نقطة لون وتسمية والحصّة كنسبة مئوية صحيحة بعلامة `%`. و`showLegend` (افتراضياً `true`) يزيل المفتاح كلّه حين تُطفأ؛ والحلقة تحتفظ باسمها الذي تقرؤه التقنيات المساعدة في الحالتين.

النسبة في الصفّ هي **العدد الصحيح** `Math.round` للحصّة الخام، وهي العدد نفسه الذي يستخدمه تلميح الشريحة — فإعادة تقريب `percent` ذي العشريتين قد تخالف المفتاح، فالتنفيذ يقرّب مرة واحدة ويخزّن.

`centerValue` يرسم تعليقاً اختيارياً داخل الحلقة، مرتكزاً على منتصف الصندوق. وهو نصّ حرّ: لا شيء يُحسب فيه، فالمجموع أو العدد أو التسمية اختيار المضيف. و`size` (150 افتراضياً) هو العرض والارتفاع الجوهريان للحلقة المربّعة وviewBox الخاص بها، فالحلقة الأكبر رسم أكبر، لا رسم مكبَّر.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## الحالة الفارغة والتلميحات وتركيز التحويم

حين تكون كل المدخلات صفراً أو القائمة فارغة، يرسم المكوّن `div.hk-donut.hk-donut--empty` مع `emptyText` ("No data") ولا شيء غير ذلك — لا حلقة ولا مفتاح.

`hintOf` يبني نصّ التحويم لكل شريحة؛ والافتراضي `"{label} · {value} · {percentInt}%"`. وتستقرّ السلسلة في `aria-label` الشريحة و`data-hint` فيها وفي `data-hint` صفّ مفتاحها — فـ hikari لا يرسم فقاعة عنوان أصلية، ويقرأ تلميح المضيف السمة.

التحويم على شريحة أو صفّ مفتاحها يرفع الزوج (`is-hot`) ويُبهت الأشقّاء في الكتلة (`is-dim`) دون إعادة تعيير أي شكل. وتُمسح حالة التحويم المنعكسة كلما تغيّرت `entries`، لأن عنصراً محوَّماً عليه قد يزول من التركيب تحت مؤشر ممسوك بلا إطلاق `mouseleave` — وإلا لأبهت مفتاح ميت المخطط كلّه حتى يدخله المؤشر مجدداً بقرار منه.

والاختلافات الموثقة بين الصيغتين:

- **تركيز التحويم غير منعكس.** فالرفع المقترن يحتاج قيمة `hovered` تفاعلية لكل نسخة، وهذا ما تمنعه صيغة Rust؛ والأصناف تبقى في الورقة المنعكسة لكن النظير لا يصدرها أبداً.
- **`select` موصول على صفوف المفتاح وحدها.** فـ Vue يطلقه أيضاً من `<path>` كل شريحة؛ وتلك تعيش داخل كتلة `dangerous_inner_html` معتمة لا يستطيع أي مستمع في Rust الالتصاق بها. لذا مع `showLegend: false` لا يملك النظير **أي قناة نقر**.
- **فتحة `legendIcon` المحدودة النطاق تصير `DonutEntry::icon`**، عقدة اختيارية تُرسم مكان تسمية الصفّ النصّية — وتبقى نقطة اللون وتلميح الصفّ، تماماً كفتحة Vue.
- **`hintOf` في Rust `Callback<DonutSlice, String>`**؛ و`None` يستعيد افتراضي Vue. والمرور الشفّاف للسمات (`class` / `style`) غير منعكس.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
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
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `select` | `string` |

### Rust

**الخصائص** — `DonutChart`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

بطاقة Vue هي التفاعلية: فالنقر على شريحة أو على صفّ مفتاح يُطلق `key` المدخل. وبطاقة Rust هي المخطط نفسه بمنسّق تلميحات مخصّص؛ واللقطة لا تشغّل مؤشراً أبداً، فترسم بلا رفع تحويم وبلا تحديد.

## إمكانية الوصول

- الجذر div بـ `role="img"` و`aria-label`. وبلا `ariaLabel` صريحة يكون الاسم ملخّص المفتاح — كل شريحة كـ `"{label} {percentInt}%"`، موصولة بفواصل — وهو مقروء لحفنة شرائح وغير صالح لعشرة؛ فمرّر اسماً حقيقياً.
- يُعلَن المخطط الدائري **صورة واحدة**. فصفوف المفتاح ونقاط الألوان والنسب داخل الشجرة الفرعية نفسها غير قابلة للوصول منفصلةً: يحصل مستخدم قارئة الشاشة على الملخّص لا على الجدول. والمضيف الذي يحتاج تفصيلاً لكل شريحة يجب أن يرسم قائمته الخاصة بجانب المخطط.
- لكل مسار شريحة `tabindex="0"` وتلميحها كـ `aria-label`، فالشرائح وقفات Tab حتى وهي داخل حاوية `role="img"`. وهذا تناقض يستحق المعرفة: فالتركيز يدخل الشرائح لكن البنية المحيطة غير مكشوفة.
- تركيز الزوج لون وشفافية فقط (`is-hot` / `is-dim`)، بلا مقابل لما تقرؤه التقنيات المساعدة — فقارئة الشاشة لا تسمع أي تغيير حين يمرّ المؤشر على الحلقة.
- صفوف المفتاح divs بسمة `data-hint` ومعالج نقر، لا أزراراً: فهي غير قابلة للتركيز وبلا دور، فمسار `select` في المفتاح بالمؤشر وحده.
- سلّم التعبئة الافتراضي خليط من عشر درجات من الرمز الأساسي، وهو سلّم تدرّجات مرتّب لا لوحة أصناف — فالشرائح المتجاورة في وسط السلّم متقاربة في السطوع. مرّر `color` صريحاً لكل شريحة حين يجب تمييز الشرائح بلا المفتاح.

## المكوّنات ذات الصلة

- [BarChart](./bar-chart.md) — المجموع نفسه مرسوماً كمقادير قابلة للمقارنة بدل حصص.
