---
title: مخطط Mermaid
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram مخطط Mermaid

`HkMermaidDiagram` يرسم نص مصدر mermaid مخططاً حقيقياً: فالتحليل يُنتج نموذج عُقد وحواف مُرتَبٌ بمواضعه، ويُطلَى هذا النموذج على سطح اللوح في المكتبة — كاميرا عالمية بتكبير وتحريك، وخريطة مصغّرة وعناصر تحكّم تكبير اختياريتين. وهو ينتمي إلى المركّب markdown-editor لأن [MarkdownRenderer](./markdown-renderer.md) يركّبه من أجل أسوار ` ```mermaid `.

المكوّن لا يحزِم المحلّل أبداً. فالمضيف الذي يريد مخططات يثبّت محرّكاً على `globalThis.hkMermaidParser` — وهي بالضبط الاتفاقية نفسها التي تمنح تلوين الصياغة عبر `globalThis.hljs` — ومحرّك من الدرجة الأولى متاح خلف المسار الفرعي `@celestia-island/hikari/mermaid`. ومع غياب المحرّك، أو فشل التحليل، أو نوع مخطط غير مدعوم، يسقط المصدر إلى كتلة كود عادية: لا سطح معطوب أبداً.

هذه الصفحة **خاصة بـ Vue**: فـ `packages/components/src` لا يعلن `#[component] pub fn MermaidDiagram`، فلا لقطة Rust لها. وكل مثال أدناه سياج TSX.

### متى يُستعمل

- اطلبه مباشرة حين يكون لدى المضيف نص mermaid يرسمه بذاته — مستند تصميم، أو عرض بنيوي — لا داخل جسم markdown.
- داخل markdown تحصل عليه مجاناً عبر العارض؛ ولا تحتاج إلا إلى معرفة ما يجب على المضيف تسجيله.
- الكاميرا وسلّم التكبير والخريطة المصغّرة كلها عقد اللوح، فمفردات التفاعل هي مفردات [Board](./board.md) نفسها؛ وهذه الصفحة تغطي الأجزاء الخاصة بالمخطط وحده.

## الاستيراد

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` نص mermaid الخام، وهو المدخل الوحيد المطلوب؛ والمكوّن يحلّله عند كل تغيير. وسجل المحرّكات غير تفاعلي — فسجّل عند الإقلاع، قبل رسم أول جسم، على الطريقة التي يوصل بها المضيف `hljs` — وبذلك يبقى المخطط المركَّب قبل وجود المحرّك في حالة تحميله حتى تستقرّ وحدة المحرّك، ثم يحلّل من تلقاء نفسه.

## المصدر والمحرّكات وسلّم الاحتياط

يجري التحليل عبر `getMermaidEngine()`، الذي يقرأ القيمة العامة. والنتيجة إما مستند محلَّل (عُقد وحواف وأصناف وملاحظات ومجموعات فرعية)، وإما `null` من تحليل فاشل، وإما `null` لأن المحرّك لم يكن موجوداً بعد — والحالتان الأخيرتان تُعاملان معاملة مختلفة عن قصد. فما دامت وحدة المحرّك قيد التحميل يعرض المكوّن دوّارة بدل النص الخام؛ فعرض النص الخام سيكون معاينة غير صادقة لمخطط على وشك الظهور. ولا يسقط إلى كتلة الكود إلا الفشل **المستقرّ**.

وحين يعمل الاحتياط فعلاً يُرسم ملاحظة مؤطّرة (أو ملاصقة) تحوي المصدر حرفياً، فلا يضيع المحتوى أبداً — يرى القارئ المصدر بدل صندوق فارغ.

والمحرّك يُحمَّل لا متزامناً، فحقبة تفاعلية تعيد تشغيل التحليل متى استقرّ؛ ولولاها لخزّن التحليل الأول الفشل إلى الأبد.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## اللوح الذي يُطلَى عليه

يصير النموذج المُرتَب عُقد لوح وحوافَه: فالأشكال تحمل رسّامي حدودها الخاصة — صناديق مستديرة، ومعيّنات، وحبّات، وإجراءات فرعية، وأسطوانات، وسداسيات، ومتوازيات أضلاع، وشبه منحرفات، وأعلاماً، ودوائر مزدوجة — والحواف تحمل نمطها ومراسيها وشرطاتها ورؤوس أسهمها وتسمياتها، بما فيها تعدّديات الأصناف. وحبر الحواف مضبوط على 62% من اللون الأساسي لا على القيمة المخفّفة الافتراضية للوح، لأن حواف المخطط *هي* محتواه ولا بد أن تقع في نطاق المقروئية نفسه الذي تقع فيه حدود العُقد.

`height: "auto"` (الافتراضي) يستخدم الارتفاع المقترح من التخطيط، محدوداً بـ `maxHeight` (الافتراضي `40vh`؛ و`"none"` يلغي الحد). والقيمة الصريحة، رقماً كانت أو طول CSS، تحلّ محلّ كليهما. والافتراضيات مقروءة عن قصد: فالرسم البياني الطويل يتحرّك عند حدّ أدنى 50% بدل أن يتلاءم تلقائياً فيصير صورة مصغّرة غير مقروءة، و`fitCap: 1` يمنع تكبير مخطط صغير إلى ما يتجاوز حجمه الطبيعي.

و`framed` (الافتراضي true) يمنح المخطط المستقل إطاره الخاص؛ أما البطاقة المضمَّنة فتمرّر `false` كي يملك الإطار الخارجي الإطار الوحيد. و`grid` مطفأ افتراضاً — فالمخطط ليس خريطة.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## الزخرفة والتفاعل والمضيفان الذين له

`interactive` يحكم إيماءات اللوحة القماشية — السحب والتكبير بالعجلة — أما النقر على العُقد فيبقى عاملاً في الحالين. و`minimap` يشغّل نظرة اللوح الكاملة (خريطة العُقد، ومستطيل منفذ العرض الحيّ، وإيماءة التحريك، وعناصر تحكّم التكبير)؛ و`minimapCollapsible` يتيح لتلك الخريطة أن تنطوي في زر أيقونتها القياسي، و`minimapFitReserve` يمنع الكاميرا الافتراضية من إراحة العُقد تحت النظرة العامة.

وحكم التكبير سلّم نِسب مئوية لا مقياس مجرّد: فـ `minZoomPercent` (50) و`maxZoomPercent` (200) و`zoomStepPercent` (5) هي الدرجات، و`fitCap` (1) هو سقف الملاءمة التلقائية.

وهناك مدخلان يختلفان. **مستقلاً**، يركّب المضيف هذا المكوّن ويملك كل خاصية. **وداخل markdown**، يركّبه [MarkdownRenderer](./markdown-renderer.md) من أجل كل سور ` ```mermaid ` بـ `minimap: false` و`interactive: true` — فسياق التقرير لوح قراءة ضيّق تكون فيه النظرة العامة ضجيجاً — وهو *يعيد استعمال* مخطط مركَّب حين يصادف تحليلٌ جديدٌ سوراً متطابقاً بايتاً ببايت، فبثّ جسم لا يعيد ترتيب كل مخطط فوق الفقرة المتنامية.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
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
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## إمكانية الوصول

- المخطط المرسوم `role="img"` باسم ميسَّر يُبنى من نوع المخطط وأول سطر غير تعليق في مصدره (`mermaid graph diagram: graph TD`)، فيحصل مستخدم قارئ الشاشة على هوية للصورة ولا تُعلَن كتلة الكود كومةَ تسميات.
- حالة التحميل `role="status"` باسم "Loading mermaid diagram" وتحوي دوّارة، فيُعلَن الانتظار بدل أن يظهر صندوقاً فارغاً.
- والاحتياط `role="note"` يحمل المصدر داخل `<pre><code>`، فيُعلَن كوداً ويبقى مقروءاً بالكامل — ففشل التحليل يتدهور إلى نص لا إلى لا شيء.
- واللوحة القماشية أداة مؤشّر: فالسحب والتكبير إيماءتا سحب وعجلة بلا مقابل بلوحة المفاتيح، وعناصر التكبير التي تتيحها الخريطة المصغّرة أزرار حقيقية بأسماء ("Zoom in" و"Zoom out" و"Reset view"). والقارئ الذي لا يستطيع استعمال مؤشّر يبقى قادراً على بلوغ تسميات العُقد نصاً عبر طبقة التسميات في DOM الخاصة باللوح.
- وضمن جسم markdown يُركَّب المخطط تطبيقاً فرعياً قائماً بذاته داخل HTML المرسوم، فتشارك تسمياته شجرة إمكانية الوصول في الصفحة مثل أي محتوى آخر؛ وروابط العارض نفسها وعُقد المخطط مساران تفعيلاً متمايزان.

## المكوّنات ذات الصلة

- [MarkdownRenderer](./markdown-renderer.md) — العارض الذي يركّب هذا المكوّن من أجل أسوار mermaid، والصفحة التي توثّق تسجيل المحرّك الذي يؤدّيه المضيف مرة واحدة.
