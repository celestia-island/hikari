---
title: تدفّق الاستخدام
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow تدفّق الاستخدام

`HkUsageFlow` مخطط سانكي من ثلاث مراحل — المستدعي ← المنبع ← النموذج — مرسوم على نافذة استخدام واحدة، مع جدول مفتاح لكل نموذج مسجَّل تحته. وهو يجيب عن "إلى أين ذهب المرور": أي مفتاح دفع أي خلفية إلى أي نموذج، وأي النماذج مسجَّل لكنه خامل. والمكوّن **بليد بالقصد**: فالمضيف يجمّع الصفوف، ويختار المقياس (رموز، أو طلبات، أو كلفة)، ويوفّر سلاسل اللغة؛ وهذا المكوّن يرتّب الأرقام المستقرّة.

- فاستخدمه في سطح إدارة أو طرفية يجب أن يُظهر توزّعاً على ثلاثة أبعاد معروفة دفعةً واحدة. والتخطيط مستقلّ عن المقياس — فالصفوف نفسها تُرسم لأي مقدار.
- والشرائط مملوءة بلون عقدة **الهدف**، فيُقرأ التدفّق دائماً "إلى ذلك الشريط".
- والتفصيل من مستويين [DonutChart](./donut-chart.md) مع مفتاح؛ والقيمة عبر الزمن [TrendChart](./trend-chart.md). وهذا المكوّن يملك البعد الثالث.

## الاستيراد

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` **لا نظير له في Rust** في هذا الإصدار: فالـ crate لا يشحن `UsageFlow`، فصفحة Rust إما ترسم الأرقام جدولاً أو تستضيف جزيرة Vue. وكل ما أدناه عقد Vue، والأقسام الثلاثة كلها سياجات TSX لهذا السبب.

## الصفوف والسجل وإطار التخطيط

`rows` مدخل واحد لكل ثلاثية `{ source, middle, target }` متمايزة بالمقياس `value`. والمكوّن لا يجمّع: فإن سلّمته الثلاثية نفسها مرتين رُسم الصفان. والصف الذي قيمته ليست عدداً موجباً لا يُسهم بشيء، ومجموعة **بلا** صفوف موجبة ترسم الوجه الفارغ لا محوراً بلا أشرطة.

و`models` السجل *الكامل* المسجَّل. فترتيب السجل يحدّد خانة لون كل نموذج، فنموذج بلا مرور يحفظ رقعته ويظهر صف مفتاح معتَّم `--idle` بدل أن يختفي. والنماذج التي خدمت مروراً بلا مدخل في السجل تُلحق بعد السجل — فالمخطط يُظهر ما حدث، والمفتاح يُظهر ما هو موجود.

و`width` / `height` هما `viewBox` لـ SVG بوحدات التخطيط لا بكسلات CSS: فيقايس المخطط حاويته بـ `preserveAspectRatio="xMidYMid meet"`، ونص التسمية مقاس بالوحدات نفسها، فالمضيف يختار عرضاً يطابق عموده بدل مطاردة نقاط الانكسار.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

تُسقط التسمية داخل الشريط عندما يكون قصيراً بما لا يحمل نصاً مقروءاً (`labelVisible`)، فلا تتكدّس السلاسل فوق بعضها في ذيل كثيف؛ وحمولة `data-hint` وصف المفتاح ما زالا يسمّيان تلك العقدة.

## طيّ الذيل الطويل

تحصر `maxNodes` العقد في كل عمود وتطوي الذيل في دلو واحد معنون بـ `othersLabel` — فمرّر سلسلة مترجمة ("Others"، "其他"). والحد يُقيَّد بـ `2` على الأقل وبما يستطيع الإطار تكديسه فعلاً، فلا يستطيع مضيف طلب تخطيط لا يتّسع. والدلو يحفظ شكل العقدة العادي، فيتلمّح ويُدرج في المفتاح كأي عقدة أخرى.

و`labelMaxChars` ميزانية اقتطاع تسمية العقدة بوحدات المحارف، مع احتساب CJK مرتين — فمعرّف مفتاح بخطوط مختلطة لا ينال ضعف مساحة اللاتيني. والتحويم ما زال يعطي السلسلة كاملة عبر `data-hint`.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

مع `maxNodes={2}` يحفظ عمود المنبع أكبر شريطين ويطوي `edge-apac` في "Others"؛ وعمود النماذج يفعل الشيء نفسه، والمفتاح ما زال يدرج النماذج الأربعة المسجَّلة جميعاً بالمرور الذي حمله كل منها فعلاً.

## الأرقام والألوان والوجه الفارغ

تنسّق `formatValue` كل رقم في المفتاح وكل تلميح؛ واتركها فتستخدم `toLocaleString()` للغة وقت التشغيل، ولهذا يمرّر مضيف يثبّت لغةً منسّقه. وعمود النسبة في المفتاح يأتي من `formatFlowPercent` على الحصة **غير المدوَّرة**، فتُجمع الصفوف من جديد بلا انحراف.

و`colors` تتجاوز السلّم الدلالي المدمج (تعبيرات رموز السمة). فرقعة المفتاح وملء الشريط وملء الشريط الحريري كلها تقرأ من اللون المحلول نفسه، فتجاوزه مرة واحدة يكفي. و`showLegend={false}` تُسقط الجدول وتحفظ الاسم الذي يمكن الوصول إليه للمخطط — الذي يرجع عندئذ إلى سلسلة ملخّص الحصة في المفتاح.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

سلّمها `rows={[]}` فيتحوّل المكوّن إلى `hk-usage-flow--empty`: سطر `emptyText`، مع جدول السجل عند توفيره فيبقى "كل النماذج المسجَّلة" قابلاً للإجابة. وذلك الفرع يقرأ كل صف `0%` و`--idle`، وهي الحالة الصادقة لا خطأ. ويحجز الوجه الفارغ مساحة بنسبة أبعاد الرسم البياني نفسها (المساحة التي يشغلها الرسم عند عرض الحاوية)، وتلتف وسيلة إيضاح السجل تحته.

## إمكانية الوصول

- عندما توجد بيانات، يكون `<svg>` على غرار الرسم الدائري `role="img"` ويملك الاسم الذي يمكن الوصول إليه: `ariaLabel` عند إعطائها، وإلا ملخّص حصة مبنيّاً من المفتاح ("sonnet 71%, embed 0%"). و`aria-label`s لكل شريط غائبة بالقصد — فشجرة فرعية بدور `img` عرضية، فكانت ستكون ترميزاً ميتاً.
- وجدول المفتاح تحت المخطط نص حقيقي (صفوف `ul` / `li` بتسمية وقيمة ونسبة) و**هو** التفصيل الذي يمكن الوصول إليه. فأبقِ `showLegend` مفعّلة إلا أن يرسم المضيف الأرقام نفسها في مكان آخر.
- وفي الوجه الفارغ يكون الجذر `role="group"` بـ `ariaLabel` (أو بلا اسم إطلاقاً) و`emptyText` داخله؛ وصفوف المفتاح ما زالت تدرج كل نموذج عند `0`.
- وتلميحات التحويم تركب `data-hint`، وهو اصطلاح العائلة — فلا فقاعة `title` أصلية ولا مكتبة مخططات، فلا شيء يُفتح بنفسه ولا شيء يحبس التركيز.
- ولا شيء قابل للتركيز: فلا شريط ولا صف مفتاح يأخذ التركيز، فيقرأ مستخدم لوحة المفاتيح الجدول لا المخطط.

## المكوّنات ذات الصلة

- [DonutChart](./donut-chart.md) — تفصيل الحصة من مستويين، عندما يكون البعد الثالث أكثر مما تستطيع الصفحة قراءته من مخطط.
