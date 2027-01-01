---
title: شجرة JSON
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree شجرة JSON

`HkJsonTree` هو **عارض JSON** التفاعلي: أعطِه سلسلة JSON خامة (`text`) أو كائناً محلَّلاً أصلاً (`value`)، فيرسم شجرة قابلة للتوسيع من المحتوى — صف واحد لكل مفتاح، وقيم مصبوغة حسب النوع (`null` / `boolean` / `number` / `string`) مع تلميح نوع بجانبها، والحاويات ملخَّصة في سطر واحد مقتطع وهي مغلقة ومنطوية إلى شعار `{n}` / `Array(n)` وهي مفتوحة. والمدخل غير الحاوي يرسم **لا شيء** على الإطلاق، فيمكن تغذية المكوّن بأي خرج أداة دون حارس.

- عرض الصفوف المتداخلة العام — بتسميات وأيقونات وحالات اعتباطية بدل محتوى JSON — هو [Tree](./tree.md)؛ وكلاهما يتشارك قواعد نحوية الشيفرون القابل للتبديل والأبناء المزاحة، ولا شيء غير ذلك.
- شجرة JSON **للقراءة فقط** افتراضياً وهي *تمنع تحديد النص* عمداً (انظر "النسخ والتحديد والحركة")؛ ويُستخرج المحتوى عبر أداة النسخ الخاصة به بدلاً من ذلك.
- نمط `editable` في Vue (تحرير المفتاح/القيمة المبنيّ على القوائم) خاص بـ Vue وحده؛ ولا مسار تحرير للنظير — انظر "ما ليس لدى النظير".

## الاستيراد

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

صيغة Rust دالة عادية، `JsonTree(JsonTreeProps { … })`. و`JsonTreeProps` وحده في الـ prelude؛ وأما `JsonValue` و`JsonNode` (ومساعدات المحلّل `json_*`) فتأتي من جذر الحزمة. ويصدّر برميل Vue المكوّن بـ**الشكلين** — `HkJsonTree` والاسم المستعار `HJsonTree` — زائد `buildJsonTree` ونوع `HJsonNode`؛ وأي من الاسمين يُترجم.

## تغذيته بمحتوى

يقرأ Vue `value` أولاً ويرتد إلى `text`؛ ومسار `text` يشغّل `JSON.parse` ويحفظ الكائنات والمصفوفات فقط، فالقيمة العددية العارية أو خطأ نحوي يرسم لا شيء. و`maxDepth` (الافتراضي 8) يحدّ من عمق **بناء** الشجرة — فالحاويات الأعمق ما زالت تُرسم، لكن بلا أبناء تحتها.

ويأخذ النظير `text` (يُحلَّل داخلياً، الحاويات فقط) أو `value` محلَّلة سلفاً تتقدّم عليها، وينفّذ قارئ RFC 8259 الخاص به لأن الحزمة لا تعتمد على `serde_json`. وذلك القارئ يقبل كتابات غير صارمة يرفضها `JSON.parse` (`1.` و`+1`)، ويحفظ مفاتيح الكائنات المكررة بترتيب المصدر حيث يحفظ `JSON.parse` القيمة الأخيرة ويعيد ترتيب المفاتيح ذات الأرقام أولاً، ويخطئ عند فيضان مثل `1e999` حيث يُنتج `JSON.parse` القيمة `Infinity`، ويحدّ التداخل عند 128 مستوى.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## الطيّ: مجموعة المفتوح، وتوأمه المتحكَّم فيه في النظير

يبذر Vue مجموعة التوسيع بـ**الجذر زائد حاوياته المباشرة** ويعيد ضبطها كلما أُعيد بناء الشجرة (معرفات عقد جديدة)؛ وكل طيّ لاحق حالة داخلية، ولا يُطلق المكوّن شيئاً بشأنه — وإطلاقه الوحيد `update:value`، ولا يستخدمه إلا مسار التحرير.

ويأخذ النظير المجموعة كخاصية `expanded`: فـ `None` يحاكي المجموعة الابتدائية في Vue (`json_initial_expanded`)، ويُبلَّغ عن التبديل عبر `on_toggle` بمعرف العقدة. والمعرفات مرحَّلة بعد العودية (بترتيب لاحق) بالضبط كما ترقّمها Vue، فالمضيف الذي يريد طيّ عقدة بعينها سلفاً عليه أن يمشي في `JsonNode.children` لا أن يخمّن فهرساً. و**السلسلة الطويلة** (أكثر من 72 محرفاً، `JSON_STR_PREVIEW_LEN`) تُعامَل كحاوية لأغراض الطيّ: فمغلقة تُظهر أول 72 محرفاً وتلميح `string (n)`، ومفتوحة تُظهر صفاً لكل سطر.

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

المقتطفان أعلاه ساكنان: فصيغة Rust ترسم حالة الطيّ التي تُسلَّم إليها ولا تشغّل شيئاً.

## النسخ والتحديد والحركة

الضغط على صف **طرفي** ينسخ المحتوى في Vue ويُطلق `on_copy` بـ JSON الخام في النظير (فلا حافظة على هدف wasm). والضغط على صف **أب** يبدّل بدلاً من ذلك ولا ينسخ أبداً — فمعالج الضغط على الجذر يتخطى أي `.s-jt-row[data-parent]`. و`selectable` يُدخل المضيف في تحديد نص الصفوف؛ وبلا ذلك يمنع ملف الأنماط التحديد حتى لا تترك نقرة قصدها التبديل أو النسخ نصف محتوى محدَّد خلفها، ويُحفظ سحب تحديد بدأ داخل شجرة اختارها صراحةً بدل أن يُطلق معالجه.

يحفظ النظير حالة الطيّ لا الحركة: فالشيفرون في النظير الساكن يدور من `open` الأصلية (مجموعات div في Vue تدور من `data-open`)، و**طيّ الارتفاع خاص بـ Vue** (انتقال يقيسه JS؛ فراسم tairitsu لا يملك آليات انتقال)، وVue إضافةً إلى ذلك تلفّ كل عقدة في `.s-jt-group` في الحالتين ليكون لانتقال طيّها موضع مستقر. ويحترم طيّ Vue أيضاً تقليل الحركة ومفتاح الحركة العام بالانتقال الفوري بدل التحريك. والطي الأصلي لـ `<details>` يحرّك الشيفرون ويظهر الأبناء أو يخفيها فقط: شارة summary أو المعاينة المقصوصة تبقى كما رسمت أول مرة (لا يشغّل النظير أي كود لإعادة كتابتها).

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## ما ليس لدى النظير

- **لا `editable`.** تحرير Vue المبنيّ على القوائم (`Editable` في جدول API) يفتح قائمة سياق لكل صف، ويحوّلها إلى محرّر مضمّن، ويعيد كل تنفيذ عبر `update:value`. ولا يملك النظير الخاصية ولا إطلاق `update:value`: فإشاراته الصادرة الوحيدة `on_toggle` و`on_copy`.
- **لا انتقال.** لا شيء ينطوي بمرور الوقت في جانب Rust؛ والحالة النهائية هي ما يُرسم.
- **محتوى نسخ مختلف من أجل `value`.** Vue تسلسل `value` بإزاحة سطرين (`JSON.stringify(value, null, 2)`)؛ والنظير يسلسلها **مضغوطة** بـ `json_serialize`.
- **مضيف رسم مختلف.** يحتفظ الجذر بصنف `s-tool-json-tree` القديم لأن المضيفين يستهدفونه، وهو محدود بارتفاع أقصى 320px وبممرّر تغطية خاص به؛ والنظير يجمع ملف الأنماط نفسه، فالسقف وأشرطة التمرير متطابقان.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:value` | — |

### Rust

**الخصائص** — `JsonTree`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- الجذر `role="tree"` ويحمل `aria-label` من `ariaLabel` / `aria_label` — فالسلسلة الفارغة لا تكتب سمة في أي من الصيغتين، فسمِّ الشجرة كلما وُجد أكثر من واحدة على الصفحة.
- **المجموعات القابلة للطي هي `<details>/<summary>` أصلية.** صفوفها `summary.s-jt-row` (صفوف الأوراق تبقى `div.s-jt-row`)، وما زالت بلا `role="treeitem"` ولا `aria-level`، فالهيكل المُعلَن يبقى "شجرة تحوي نصاً عادياً"؛ ويحصل قارئ الشاشة على نص المفتاح/القيمة بينما الموضع وحالة الطيّ على المجموعة. والحالة المفتوحة دلالية: خاصية `open` في `details` والشيفرون المدوَّر، وصيغة Vue تعلّم المجموعات المفتوحة بـ `data-open`. والطي الأصلي لا يعيد كتابة نص summary — فالشارة أو المعاينة المعروضة هي حالة وقت العرض.
- **المجموعات القابلة للطي تدعم لوحة المفاتيح من البداية.** الحاويات ومجموعات السلاسل الطويلة صفوف `summary.s-jt-row`، والمتصفح يوفر أصلاً التركيز بـ Tab والطيّ بـ Enter/Space؛ ونسخ الصفوف الطرفية يبقى بالمؤشر وحده، والشجرة نفسها بلا `tabindex` ولا مؤشر متجول، فالمضيف الذي يحتاج وصولاً صفاً بصف يقود `expanded` من عناصر تحكّمه.
- أداة النسخ ضغطة على صف طرفي بلا زر ولا تسمية ولا إعلان — فلا يستطيع مستخدم قارئ الشاشة بلوغها. وإن كان النسخ مهمّاً، ضع زراً حقيقياً بجانب الشجرة واستدعِ مسار الشيفرة نفسه (`on_copy` في النظير هو الوصلة لذلك).
- السلاسل الطويلة والحاويات **مقتطعة عمداً** (`.s-jt-clamp` / `.s-jt-preview`): فالنص المنطوي ليس القيمة كاملة، فلا تعامل المرئي أبداً كمحتوى.
- التحديد ممنوع افتراضياً، وهذا يسلب القيمة أيضاً من قارئ يريد نسخ جزء؛ و`selectable` هو الاشتراك المقصود ولا يغيّر شيئاً تعلنه التقنية المساعدة.
- اللون الإشارة الوحيدة إلى نوع القيمة (`.s-jv-null` / `bool` / `num` / `str`)، فيُكتب النوع أيضاً نصاً عادياً بجانب القيمة (`s-jt-type`)، وهو الجزء الذي ينجو بلا ملف أنماط.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — عرض الصفوف المتداخلة العام بالتسميات والأيقونات والحالات.
- [TreeNode](./tree-node.md) — العقدة القديمة، معكوسة على النصفين (`HkTreeNode` / `TreeNode`): طرف واحد بترميز سهمه ومحتواه وتسميته.
- `HkToolBlock` — لوحة خرج أدوات المحادثة التي تستهلك هذا العارض لنتائج JSON الخاصة بها.
- [Collapse](./collapse.md) — الطيّ المتحرك القديم، إن أراد مضيف انتقال ارتفاع لا تملكه شجرة JSON في Rust.
