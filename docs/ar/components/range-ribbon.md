---
title: شريط النطاق
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon شريط النطاق

`HkRangeRibbon` شلال شرائط تسلسلي في طبقتين مسقَطتين من تسلسل واحد يوفّره المضيف. والطبقة العليا (`data-layer="minimap"`) شريط مضغوط يرسم مقاطع كل ممر مقتطعةً على **النطاق** ولا يتبع النافذة أبداً، فيبقى المكان الذي تنظر إليه قابلاً للتحديد؛ وهي تملك سطح الفرك وإطار النافذة والستارتين الخارجيتين والمقبضين وأداة إعادة الضبط. والطبقة السفلى (`data-layer="detail"`) قائمة الممرات الأطول مركَّزة على النافذة المنتقاة، بمسار مقايس على تلك النافذة.

- فاستخدمه عندما يكون لتسلسل طويل بنية يجب الإشارة إليها — إطارات إعادة العرض، أو خانات جدول، أو هبوط ميزانية — ويجب على القارئ اختيار نطاق فرعي منه دون فقد الكل.
- والشريط لا يملك **أي مفردات محتوى**: فـ `lanes` بنية صفوفك، و`segments` أجزاؤها، و`domain` المحور المقيسة عليه (افتراضياً `[0, 1]`، أي 0%…100% المألوفة).
- ونمط `minimal` شريط النطاق العاري بمقبضين بلا صفوف ممرات ولا طبقة تفاصيل، لقيمة نموذج لا لمخطط. والمقدار التقدّمي العادي `HkProgressBar`؛ ومخطط السلاسل الزمنية [TrendChart](./trend-chart.md).

## الاستيراد

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` **لا نظير له في Rust**: فالـ crate لا يشحن `RangeRibbon`، فصفحة Rust تنال الشريط فقط باستضافة جزيرة Vue. والأقسام الثلاثة أدناه كلها سياجات TSX لهذا السبب.

## الممرات والمقاطع ومحور النطاق

الممر `{ key, label }` والمقطع `{ id, lane, start, end, label }` مع `tone` اختيارية (`success` / `secondary` / `warning` / `error` / `muted`)، و`status` (`pending` / `error`)، و`kind` حرّ يُمرَّر كـ `data-kind` لخطّافات التنسيق، وبطاقة `tip` (`{ title, lines? }`) تُعرض عند التحويم أو التركيز.

و`start` و`end` **إحداثيات مطلقة على محور نطاق المستدعي**، لا كسوراً من العرض المكبَّر أبداً. فنافذة `[0.35, 0.67]` تبدأ التفاصيل عند 0 وتنهيها عند 100% أيّاً كان موضع النطاق؛ وعلى المحور الافتراضي تكون تلك الإحداثيات 35%…67% المألوفة. والمحتوى خارج النطاق يُقتطع، والفراغ داخله الذي لا يملؤه المحتوى يبقى أبيض — فمقدّمة 10% ببساطة مقدّمة بيضاء.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` متحكَّم بها عندما تمرّرها وغير متحكَّم بها عندما تغفلها كلياً (`undefined`)، و`window === null` عرض كامل متحكَّم به. ولأن القيمة المُطلقة دائماً بإحداثيات النطاق، فتستطيع ترشيح قائمة صفوفك بها كما هي — بلا إعادة مقايسة على جانب المضيف.

## الفرك ولوحة المفاتيح وإعادة الضبط

اسحب على الشريط لتفريك نافذة جديدة، واسحب أي مقبض حافة لتغيير مقاسها، وأعد الضبط بزر إعادة الضبط، أو بنقرة مزدوجة على الشريط، أو بـ Escape في أي مكان داخل الشريط، أو بـ Home بينما يحمل سطح النطاق (الشريط أو المقبض أو زر إعادة الضبط) التركيز. والشريط نفسه `role="slider"` قابل للتركيز: فمفاتيح الأسهم تزلق النافذة وShift مع الأسهم تغيّر مقاسها، بخطوات 5% من امتداد المحور. وكل مقبض منزلق خاص به ويزحزح حافته وحدها.

و`minWindow` أرضية عرض النافذة بوحدات النطاق (افتراضياً `0.02`)، مقيَّدة بامتداد المحور. و`windowEnabled={false}` مفتاح الإيقاف: فيصير الشريط عرضاً ساكناً للنطاق كامل، وتُتجاهل أي نافذة مُمرَّرة، وتختفي كل أدوات النافذة — المقابض والستائر وإعادة الضبط.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

المقطع `role="button"` بـ `tabindex={0}` يُطلق `select` عند النقر وعند Enter أو Space، فالقناتان التي يحتاجهما القارئ — انتخب نطاقاً، وانتخب مقطعاً — موجودتان. و`selectedId` ملك المضيف: فأعد تمرير المعرّف فيُرسم المقطع منتقى.

## المحور و`headroom` ونمط minimal

`domain` المحور المقيس عليه كل شيء. وهو مُنقَّى: رقمان محدودان بامتداد موجب، والزوج المنعكس يُرتَّب، وأي شيء آخر (غير مصفوفة، أو أعضاء غير محدودة، أو عرض صفر) يرجع إلى محور الوحدة. وهكذا تُعبَّر ميزانية 200% (`[0, 2]`)، أو محور موسَّط (`[-0.5, 1.5]`)، أو نافذة اهتمام مكبَّرة (`[0.2, 0.8]`).

و`headroom` الاختصار **المهجور** لحالة المحور الختامي: فقيمة موجبة تعني أن المحور `[0, 1 + headroom]`، فقراءة "110%" هي `headroom={0.1}`، و`domain` صالحة تغلب عليها. وهو متوافق مع الخاصية القديمة في المصدر لكنه **غير** متوافق معها في السلوك بالقصد: فلا تقييد ذيل خاص، والشريط كله يقرأ `[0, 1 + headroom]` نظام إحداثياته، فيصير الذيل المحجوز القديم محوراً قابلاً للانتقاء ونهاية المحور — لا محتوى 100% — هي حالة إعادة الضبط. وعلى الكود الجديد تمرير `domain`.

و`minimal` تكتم صفوف ممرات الخريطة المصغّرة وطبقة التفاصيل كاملة مع حفظ الشريط العاري في حاوية النظرة العامة. و`segments` و`selectedId` تُتجاهلان في ذلك النمط — فلا DOM مقاطع يُنتقى منه — والمقابض تُرسم فقط لنافذة غير فارغة، فقراءة متحكَّم بها "الكل منتقى" تريد `window={[0, 1]}` على المحور الافتراضي.

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## إمكانية الوصول

- الشريط `role="slider"` بـ `aria-orientation="horizontal"`، و`aria-valuemin` / `aria-valuemax` / `aria-valuenow`، و`aria-valuetext` تسمّي طرفَي النافذة ("35% – 67%")، مسمّى بـ `aria-label` ("Observation range") وموصوفاً بعنصر تلميح يحمل تعليمة السحب. ومع `windowEnabled={false}` يصير `aria-disabled="true"` ويهبط `tabindex` إلى `-1`.
- ومقبضا الحافتين `role="slider"` خاصّان بهما، مسمّيان "Window start" و"Window end"، ولكل منهما min / max / now الخاصة به فلا يمكن تحريك الزوج أحدهما عبر الآخر بصمت.
- والمقاطع `role="button"` وتأخذ التركيز: فـ Enter وSpace يُطلقان `select`، والتحويم أو التركيز على مقطع يُعوّم بطاقة تلميحه `role="tooltip"`. والتلميح زخرفة — وتسمية المقطع نفسها هي الاسم الذي يمكن الوصول إليه.
- وEscape تُسلَّم إلى المضيف عندما لا نافذة للشريط ولا سحباً حيّاً، فيظلّ حوار فوق الشريط يُغلق بأول Escape. وHome تعيد الضبط فقط بينما يحمل سطح النطاق نفسه التركيز، فتبقى دلالة Home الأصلية للمقطع المركَّز سليمة.
- وعمود التسميات مقيس بـ JS ومنشور كمتغيّر CSS على الجذر، فتبدأ الطبقتان عند x السطري نفسه؛ ومضيف ينسّق فوق التسميات يحفظ المحاذاة ما دام لا يخفيها.

## المكوّنات ذات الصلة

- [TrendChart](./trend-chart.md) — فكرة النافذة نفسها كمخطط، عندما يحتاج القارئ شكل القيم لا بنية التسلسل.
