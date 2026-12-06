---
title: خريطة شجرية
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap خريطة شجرية

`HkTreemap` الخريطة الشجرية المربَّعة الأصلية في العائلة: خلايا مرسومة بـ DOM، بلا مكتبة مخططات وبلا `<svg>`. وتُرتَّب الخلايا بخوارزمية squarify (Bruls / Huizing / van Wijk) لتُقرأ التركيبة مساحةً — فأكبر ورقة أكبر صندوق، وكل صندوق يحمل تسميته وحصته بقدر ما يوجد متّسع.

وترتيب القراءة سلّم لا قطع: فخلية عالية تُظهر التسمية والقيمة والحصة؛ وأقصر تُظهر التسمية وحدها؛ وخلية أصغر من أن تحمل نصاً تبقى كتلة لون صامتة يحمل تلميحها الوصف الكامل. والملخّص المخفي بصرياً وتلميح التحويم يصفان كل ورقة دائماً أيّاً كان ما يتّسع على الشاشة.

- و**النسخة التفاعلية** — نقر مجموعة للنفاذ إليها، وتحريك وتكبير، ومسار تنقّل — هي [TreemapStage](./treemap-stage.md). وهذه الصفحة المخطط الساكن؛ وتلك السطح الذي تشغّله.
- والتركيبة التي هي نسبة لا تسلسل هرمي هي `DonutChart` أو `BarChart`؛ والخريطة الشجرية تُحمّل المساحة على شجرة.
- وشكل Rust، `Treemap`، يتشارك نواة التخطيط مع `TreemapStage` — الدوال الخالصة نفسها حرفياً في `data::treemap` — ويختلف عن Vue في ثلاثة مواضع موثَّقة (القياس، والتلميحات، والمنسّق).

## الاستيراد

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` هو التصدير الافتراضي للوحدة في البرميل (`HkTreemap`، و`HTreemap` اسماً بديلاً)، ويصدّر أيضاً النوعين الذي يحتاجهما المضيف: `HkTreemapNode` و`HkTreemapValueFormatter`. و`Treemap` دالة عادية عند جذر الـ crate، `Treemap(TreemapProps { … })`، و`TreemapNode` اسم عند جذر الـ crate **ليس** في الـ prelude (`TreemapProps` فيه).

## نموذج العقدة

العقدة `{ id, label, value, color?, children?, labelItalic? }`. والعقدة ذات **قائمة `children` غير الفارغة مجموعة**: فقيمتها `value` لا تُوثق أبداً، بل تُشتقّ من أسلافها، فمرّر `0` ودع التخطيط يجمع الأوراق. والعقدة بلا أبناء ورقة وقيمتها مساحتها.

و`color` لون sRGB معتم اختياري — `#rgb`، أو `#rrggbb`، أو `#rrggbbaa`، أو `rgb()` / `rgba()`، أو `hsl()` / `hsla()`. والخلايا مرسومة بـ DOM، فأي لون CSS سيعمل تقنياً وقت الرسم، لكن حبر تباين التسمية والمفتاح يحتاجان قيمة ملموسة قابلة للتحليل، فالألوان غير القابلة للتحليل أو الشفافة ترجع إلى لون اللوحة الموروث. والمحلِّل صارم على جانب Rust (فسلسلة بذيل مهملات مثل `"10x"` لا تُحلَّل فترجع، بينما كان `parseFloat` في JavaScript سيقتطعها).

و`labelItalic` تعلّم دلواً **مجهولاً** أو غير منسوب صراحةً — فترسم التسمية مائلة فلا يُقرأ الصندوق فئة عادية — وهي موروثة إلى الأسافل.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

مجموعة `api` أعلاه تعلن `value: 0` **بالقصد**: فوزنها الحقيقي (64) يأتي من ابنيها، والمفتاح ما زال يطبع `api 64 (64%)` لأن التخطيط يشتقّ المجموع. والبطاقتان بعرض 480px بالبناء — فبطاقة Vue تمرّر `height={240}` وتدع المخطط يقيس عرضه، وبطاقة Rust تُعطى `width: 480.0` صراحةً، وهو اختلاف القياس أدناه.

## التخطيط والمفتاح والسلّم

يرسم المخطط قائمة خلايا مسطَّحة واحدة في فضاء إحداثيات واحد: فالمجموعة تُسهم **صفيحة** لون (ملء المجموعة، `aria-hidden`)، و**نطاق ترويسة** (محدود بـ 22px، يحمل تسمية المجموعة مع قيمتها/حصتها) ثم أبناءها، وهم يركبون فوق الصفيحة بترتيب الرسم. وترتيب العمق هو ترتيب الرسم، فالخلايا المتداخلة لا تحتاج إلى إدارة z-index.

و`showLegend` (الافتراضية `true`) ترسم شريط مفتاح فئوي فوق المخطط: عنصر لكل **ورقة مرئية**، بالرقعة والتسمية والقيمة والنسبة. و`emptyText` (الافتراضية "No data") الحالة الفارغة. و`valueFormatter` من النوع `(value: number) => string`؛ وبلا واحدة يكون الافتراضي `String(value)` — والنظير يتهجّاها `Option<Callback<f64, String>>` و`None` هي الافتراضي نفسه بالضبط.

والسلّم يُحسب لكل خلية من عرضها المرسوم وارتفاعها إزاء أرضيات ثابتة (24px حداً أدنى للعرض لتسمية، و56×40 للقيمة والحصة). فصندوق أكبر يكشف أكثر، وسطر البيانات يُقرأ دائماً `value · percent`.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```


## القياس والتلميحات ونص الأرقام

ثلاثة اختلافات تهمّ عند مقارنة الشكلين، وكلها بنيوية لا تجميلية.

- **لا واجهة قياس في Rust.** فـ Vue تقيس عنصر المخطط (`ResizeObserver` ← `clientWidth` / `clientHeight`) وتخطّط في الصندوق المقيس، فالمخطط متجاوب ويملأ أباه. والنظير بلا واجهة كهذه: يأخذ صندوق اللوحة كخاصيتَي `width` / `height` (320 لكل منهما افتراضياً) ويكتب `height` على `.hk-treemap__body`. وعلى المضيف تمرير العرض الذي يرسم فيه فعلاً، وإلا خُطّطت الخلايا في مستطيل خاطئ.
- **لا تلميح لكل خلية في Rust.** فـ Vue تلفّ كل خلية بـ `HkTooltip` غلافها *هو* إطار الخلية المطلق، فتحويم صندوق يُظهر وصفاً عائماً. و`Tooltip` المنعكسة بلا خاصية `style` وبغلاف `position:relative`، فلا تصلح لذلك الإطار؛ فيضع النظير نص التلميح نفسه في `title` الأصلية لكل خلية بدلاً منها. فالمعلومة واحدة، والعرض عرض المنصة.
- **`summary_id` تصير شأن المضيف.** فـ Vue توزّع معرّف فقرة الملخّص المخفية بصرياً بـ `useId()`، فريداً لكل نسخة وآمناً مع SSR. والنظير يرجع إلى `hk-treemap-summary` حرفياً، فـ **خريطتان في صفحة واحدة تتشاركان معرّفاً** إلا أن يمرّر المضيف قيم `summary_id` متمايزة — والمعرّفات المكرَّرة تعني أن `aria-describedby` للمخططين معاً يشير إلى الفقرة الأولى. فمرّر واحداً لكل مخطط.

ونص الأرقام يختلف أيضاً عند الحدود: فـ `toFixed(1)` يقرّب النصف بعيداً عن الصفر، و`{:.1}` في Rust يقرّب النصف إلى الزوجي، و`1e21` تُطبع مختلفة. وللقيم العادية التي يحملها مخطط يتفق الاثنان؛ ونسبة منتصف بالضبط قد لا تتفق.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**الخصائص** — `Treemap`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## إمكانية الوصول

- منطقة المخطط `role="img"` واحدة مسمّاة بـ `ariaLabel` (الافتراضية "Treemap")، و`aria-describedby` تشير إلى فقرة الملخّص المخفية كلما وُجدت بيانات. فينال مستخدمو قارئ الشاشة اسم المخطط ووصفاً نصياً كاملاً لكل ورقة مرئية — `api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)` — بدل أن يمشوا في عشرات صناديق بلا تسمية.
- وكل خلية مرسومة تحمل أيضاً `role="img"` و`aria-label` خاصة بها (`label: value · percent`) مع `title` مطابقة. ولأن المنطقة الأم صورة بوصف أصلاً، فهذه الأسماء المتداخلة تكرار في الغالب لقارئ الشاشة ومفيدة لتحويم المؤشر؛ وهي غير مؤذية لا حاملة.
- وصفيحة لون المجموعة `aria-hidden="true"` — فهي الملء خلف الأبناء لا محتوى.
- وعلامة `labelItalic` **بصرية فقط**: لا شيء في الترميز أو في الاسم الذي يمكن الوصول إليه يقول "مجهول". فإن كان التمييز يهمّ، فاجعله في نص التسمية ("unattributed") كما يفعل المثال أعلاه.

- والمفتاح المرئي `<ul>` عادية من عناصر `<li>` بالاسم نصاً؛ وهي مقروءة ورقّتها `aria-hidden`. وهي تكرار لمعلومة الملخّص، فيلقى قارئ الشاشة الأرقام نفسها مرتين — فاقبل ذلك، أو اضبط `showLegend={false}` عندما يكون الملخّص الوصف الوحيد الذي تريده.
- والألوان مدخل المضيف، والحبر مشتقّ من لمعان كل صفيحة معتمة (تباين WCAG)، ويرجع إلى الأسود الصافي عندما لا يجتاز الأبيض ولا الأسود القريب في العائلة مستوى AA. واللون **شبه الشفاف** لا يُقاس — فيرجع إلى رمز نص السمة — فملء منخفض الألفا قد ينتج تسميات منخفضة التباين؛ فمرّر ألواناً معتمة.
- ولا شيء في المخطط الساكن قابل للتركيز: فلا خلية زر، ولا محطة تُضاف إلى ترتيب التبويب، ولا سبيل لوحي لبلوغ تلميح خلية معيّنة. وذلك ما وُجد [TreemapStage](./treemap-stage.md) من أجله — فخلاياها أزرار حقيقية.

## المكوّنات ذات الصلة

- [TreemapStage](./treemap-stage.md) — الشقيق التفاعلي: نواة التخطيط نفسها، مع نفاذ وتحريك/تكبير وخلايا قابلة للتنشيط بلوحة المفاتيح.
