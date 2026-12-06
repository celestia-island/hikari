---
title: مسرح الخريطة الشجرية
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage مسرح الخريطة الشجرية

`HkTreemapStage` خريطة شجرية **تنقرها لتنزل داخلها**. فنقر خلية مجموعة ينفذ إليها — فيُعاد تخطيط أبنائها على اللوحة كاملة، فتجد الخلايا التي كانت شرائح رقيقة مساحةً للتسميات والبيانات والبنية المتداخلة أخيراً — ويظهر مسار تنقّل وأداة عودة عائمة لتصعد من جديد. أما نقر ورقة فيُطلق تحديداً بدل النفاذ.

والمسرح ليس راسماً ثانياً: فهو يعيد استخدام تخطيط `HkTreemap` الخالص (squarify، وملاط السمة) ومظهر خلاياه حرفياً، ويستورد `HkTreemap` دائماً لا العكس. وذلك الاتجاه مقصود وغير معتاد: فأجزاء المكتبة المركّبة عادةً **يركّبها** أبوها، أما هنا **فالمسرح يعتمد على المخطط**، لأن المسرح هو المخطط مع كاميرا ومسار نفاذ. ولا صفحة تضبط `parent` على الأخرى — انظر الملاحظة في آخر القسم الأول.

- والمخطط الساكن، بلا نفاذ ولا كاميرا ولا خلايا قابلة للتنشيط بلوحة المفاتيح، هو [Treemap](./treemap.md). استخدمه عندما تُقرأ التركيبة لا تُشغَّل.
- والتسلسل الهرمي الذي يريد شجرة بصفوف قابلة للتمديد بدل ترميز بالمساحة هو `Tree` / `DragDropTree`.
- وشكل Rust، `TreemapStage`، يحفظ التخطيط ومظهر الخلايا نفسيهما؛ وتصير الكاميرا ومسار النفاذ خصائص متحكَّم بها، ولا نظير للخريطة المصغّرة وشريط التكبير.

## الاستيراد

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` هو التصدير الافتراضي للوحدة في البرميل (الاسم البديل `HTreemapStage`)؛ ويأخذ شكل `HkTreemapNode` نفسه الذي يأخذه المخطط، وهو العلامة على مستوى الاستيراد للاعتماد الموصوف أعلاه. و`TreemapStage` دالة عادية عند جذر الـ crate، `TreemapStage(TreemapStageProps { … })`، و`TreemapStageProps` في الـ prelude أما `TreemapNode` فلا.

## النفاذ والمعاينة ومسار التنقّل

كل خلية عنصر تحكم قابل للتنشيط: فالمجموعات **تنفذ** بالنقر، والأوراق **تحدَّد** (`select` بمعرّف الورقة). والمسارَان متاحان على لوحة المفاتيح أيضاً — فالخلية `role="button"` بـ `tabindex="0"` وتتولّى Enter وSpace بـ `preventDefault`، فتفاعل النفاذ كله له مقابل لوحي.

والمجموعة الكبيرة بما يكفي للتقسيم ترسم أبناءها **في موضعها** معاينةً غير تفاعلية، فيرى المشغّل جزءاً من التركيبة قبل اختيار النفاذ. والحدود نفسها على الجانبين: ترسم المجموعة معاينتها من 120×90 بكسل مكبَّرة، وتتداخل تحت 90×70، وتتوقف عند العمق 3 وتفرض حداً أدنى 2px — والمعاينة تستخدم سلّم الوعي بالتكبير نفسه الذي تستخدمه التسميات، فالمجموعة التي تكبر عند درجة تكبير أعلى تكشف داخلها أيضاً.

وعند الجذر **لا ترويسة ولا عنوان**. وبعد النفاذ تظهر `header` بمسار `nav`: زر جذر مسمّى بـ `ariaLabel`، ثم `span` لكل قفزة يحوي فاصلاً وزراً لتلك القفزة، بـ `data-last` و`aria-current="page"` على الأخيرة. وضغط أي فتات يقتطع المسار إلى ذلك العمق. وأداة العودة العائمة في عنقود أسفل اليمين (بجانب الخريطة المصغّرة) تصعد مستوى واحداً.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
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
    <HkTreemapStage nodes={nodes} />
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
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

البطاقتان عند مستوى **الجذر**، وذلك حدّ اللقطة الأمين: فشكل Rust صورة ساكنة، فلا يستطيع إظهار مستوى منفَذ إليه إلا أن يمرّره المضيف. وما يُظهره هو المعاينة — فخلية مجموعة `api` ترسم ابنيها داخلها أصلاً ككتل `hk-treemap-stage__nested-cell` عند `data-depth="0"` — وتلك المعاينات هي بالضبط ما يجعل المجموعة تبدو قابلة للنفاذ قبل نقرها. وفي بطاقة TSX، ضغط `api` ينتقل إلى ذلك المستوى ويظهر مسار التنقّل.

## الكاميرا: التكبير والتحريك والخريطة المصغّرة

الكاميرا تقايس طبقة الخلايا وتنقلها. وشريط التكبير يتدلّى من الخريطة المصغّرة القابلة للطيّ في الزاوية السفلى اليمنى ويدرج بين 50% و200% بدرجات 10%؛ وسحب الخريطة يحريك؛ والعجلة تكبّر حول نقطة المؤشر المحلية على اللوحة. والدرجات الأكبر تكبّر الخلايا، وهو ما يدفع المزيد منها فوق أرضيات سلّم التسمية/البيانات — فـ "تظهر التفاصيل عندما تكبّر" خاصية في التخطيط لا في راسم منفصل.

والخريطة المصغّرة **مطويّة** افتراضياً إلى زرها المثلث نصف الشفاف (والتحويم يجعله معتماً)، وزر التصغير في شريط تكبيرها يعيدها مطويّة. وكل من `zoomPercent` و`minimapCollapsed` متحكَّم به اختيارياً: فمرّرهما لتقود الكاميرا من الخارج، أو أغفلهما فيملك المكوّن الحالة ويظلّ يُطلق `update:zoomPercent` / `update:minimapCollapsed`.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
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
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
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
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```
## إمكانية الوصول

- اللوحة `role="application"` مسمّاة بـ `ariaLabel` (الافتراضية "Treemap"). وذلك دور قوي — يقول للتقنيات المساعِدة إن المضيف يملك نموذج التفاعل — وهو صادق هنا، لأن المسرح يعترض الأسهم وEnter وSpace فعلاً بدل تركها لدلالات تمرير المتصفح وأزراره.
- وكل خلية `role="button"` بـ `tabindex="0"`، واسمها نص الخلية كاملاً (`label: value · percent`)، وEnter / Space تنشّطها بـ `preventDefault`. فالمجموعات تنفذ والأوراق تحدَّد، والاثنان لا يتمايزان من الخارج — فيُقال لمستخدم قارئ الشاشة "api: 64 · 64%, button" ولا تكشف النتيجة إلا أي نوع كان.
- وكتل المعاينة المتداخلة داخل خلية المجموعة `aria-hidden="true"` على الجانبين، فالمعاينة لا تضاعف إعلان الأبناء الذين أنت على وشك النفاذ إليهم أبداً.
- ومسار التنقّل `nav` بـ `aria-label` "Drill path"؛ والفواصل `aria-hidden`، وفتات المستوى الحالي يحمل `aria-current="page"`. وكل فتات زر حقيقي، فالصعود مسار Tab-و-Enter معتاد وأداة العودة إضافة لا الطريق الوحيد للخروج.
- وأداة العودة زر اسمه الوحيد `aria-label` "Back"؛ ورمز السهم زخرفي.
- والحالات الفارغة نص: `.hk-treemap__empty` عندما لا بيانات إطلاقاً، و`.hk-treemap-stage__empty` على مستوى المسرح عندما يفرغ مستوى منفَذ إليه (مجموعة اختفى أبناؤها كلهم بعد تحديث). ويُعلَن الاثنان نصاً عادياً.


هذا الزوج هو حالة النفاذ التي لم يستطع الزوج الأول إظهارها. فبطاقة Rust تُسلَّم `drill_path: ["api"]`، فترسم المستوى المنفَذ إليه: الـ `header` بمسار التنقّل (فتات الجذر "Treemap"، ثم فتات `api` بـ `aria-current="page"`)، والابنان المُعاد تخطيطهما على اللوحة كاملة، وزر العودة العائم. وتحفظ بطاقة TSX البيانات نفسها بـ **تكبير متحكَّم به خارجياً** لإظهار البروتوكول الآخر — فـ `v-model:zoomPercent` يسلّم الكاميرا للمضيف، و`onSelect` يُبلِّغ بتنشيط ورقة.

**[D] الكاميرا ومسار النفاذ خصائص في Rust ومراجع في Vue.** فـ Vue تملك `drillPath` و`zoom` و`pan` داخلياً ولا تُطلق إلا بروتوكولَي التكبير والطيّ؛ والنظير بلا حالة إشارة في الـ crate كله، فالمضيف يملكها والمكوّن يكشف حدود التنشيط: `on_drill` (نُشِّطت مجموعة — ألحق هذا المعرّف بـ `drill_path`)، و`on_select` (نُشِّطت ورقة)، و`on_pop` (طلبت فتات أو زر العودة `drill_path[..len]`). والمساعدات الخالصة `treemap_stage_resolve_drill`، و`treemap_stage_rescale_pan`، و`treemap_stage_step_zoom` و`treemap_stage_clamp_zoom` تتيح لمضيف إعادة إنتاج سلوك Vue بالضبط، بما في ذلك قاعدة "تحديث أزال قفزة يقتطع المسار ويعيد ضبط الكاميرا" — التي تصير قراراً صريحاً للمضيف لا مراقباً.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**الخصائص** — `TreemapStage`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## ما يتركه النظير للمضيف

ثلاث قطع من المسرح بلا نظير في Rust، وكل واحدة غياب مقصود لا سهو:

- **لا خريطة مصغّرة ولا شريط تكبير.** فـ `HkMinimap` غير منعكسة في هذه الموجة، وإيماءة العجلة تحتاج `drawnScale` وهندسة مؤشر لا يملكها الـ crate. فـ `minimap_collapsed` تقود **الإدراج المنطقي لزر العودة** وحده (`12 + (30|160) + 8`)، فينال مضيف يركّب عنقود تحكمه في تلك الزاوية توضيع Vue نفسه؛ والدرجات مصدَّرة كـ `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM`.
- **لا واجهة قياس.** فـ Vue تقيس اللوحة (`clientWidth` / `clientHeight`)؛ والنظير يأخذ الصندوق كخاصيتَي `width` / `height` (320 لكل منهما افتراضياً). فمرّر العرض المرسوم الحقيقي.
- **لا تلميح لكل خلية.** فـ Vue تلفّ كل خلية بـ `HkTooltip`؛ و`Tooltip` المنعكسة لا تصلح إطاراً مطلقاً للخلية، فتحمل الخلية `title` أصلية بجانب `aria-label` — النص نفسه، وعرض المنصة.

ومفاتيح i18n تتبع النمط نفسه في بقية الطبقة: فـ Vue تقرأ `hikari::treemap.drillPath` / `hikari::treemap.back`، والنظير يقرأ `components.hk.treemap.*` بالبدائل الإنجليزية نفسها ("Drill path"، و"Back").

- والتكبير والتحريك بلا مقابل لوحي في أي تنفيذ — فشريط التكبير والخريطة المصغّرة أدوات مؤشر، والعجلة للمؤشر وحده. ومستخدم لوحة المفاتيح يستطيع النفاذ والعودة، لكنه لا يستطيع تغيير الكاميرا؛ فإن اعتمدت صفحة على درجة معيّنة لتُقرأ، فاضبط `zoomPercent` من المضيف بدل مطالبة المستخدم بالتمرير.

## المكوّنات ذات الصلة

- [Treemap](./treemap.md) — المخطط الساكن الذي يُبنى عليه هذا المسرح: نواة التخطيط نفسها، ومظهر الخلايا نفسه، وملخّص aria الذي يرثه.
