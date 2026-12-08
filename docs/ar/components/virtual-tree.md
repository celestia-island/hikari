---
title: شجرة افتراضية
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree` في Vue و`VirtualTree` في Rust هما أداة النوافذ القديمة نفسها على جانبي حدّ الـ crate: منفذ تمرير لشجرة كبيرة ممدَّدة مسبقاً. ويبسّط النصفان شجرة `data` كاملة إلى قائمة واحدة من أزواج `(node, depth)`، ويقايسان مباعداً على `rows × item_height`، ويرسمان الصفوف داخل نافذة التمرير وحدها مع `overscan` صفوف إضافية فوق وتحت — كل صف مثبَّت عند `top: index × item_height` بـ `padding-left: depth × 24px`. وسطح الخصائص هو الحقول الستة نفسها (`data`، و`height`، و`itemHeight` / `item_height`، و`overscan`، و`class`، وتقرير التمرير: خاصية `onScroll` في Vue مقابل `on_scroll` في Rust). وهو مرآة تكافؤ مع القديم: موجود كي ترسم صفحة Rust وصفحة Vue النافذة نفسها، لا كي تختاره الأسطح الجديدة.

- **وهو لا يطوي.** فكل عقدة ممدَّدة دائماً — مشي البسط يتداخل في كل ابن بلا شرط، والمكوّن لا يملك مجموعة مفتوحة ولا سهماً ولا مبدّلاً. فهو أداة نوافذ لا عنصر تحكم بشجرة.
- ولشجرة حقيقية بالطيّ والتحديد ومؤشر لوحة مفاتيح استخدم [Tree](./tree.md)؛ ولحمولة JSON استخدم [JsonTree](./json-tree.md)؛ وللترميز القديم لكل عقدة [TreeNode](./tree-node.md).

## الاستيراد

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` دالة عادية، `VirtualTree(VirtualTreeProps { … })`. و`VirtualTreeNodeData` (نوع البيانات) **ليست** في الـ prelude — فخُذها من جذر الـ crate. وداخل `rsx!` يجوز حذف كل خاصية إلا `data`: فـ `height` افتراضيتها `"400px"`، و`item_height` `32`، و`overscan` `5`، و`on_scroll` `None`. وشكل Vue يأخذ الحقول نفسها بإملاء Vue ويشترط `data`.

## النافذة وكيف تتحرّك

`height` سلسلة CSS لا رقماً: يحفظها النصفان حرفياً لنمط منفذ العرض السطري ويحلّلانها أيضاً ليقيسا كم صفاً يتّسع (`container_height / item_height`، مقرَّباً لأعلى). والتحليل هو `height.parse::<f64>().unwrap_or(400.0)` لشكل Rust، ونصف Vue يرآة **قواعد `f64` الكاملة**: عدد عشري **بلا وحدة** (مع أس اختياري) يُحلَّل، وكذلك `inf` / `infinity` / `nan` (بلا حساسية لحالة الحروف، وقابلة للإشارة) — `"NaN"` تُحلَّل إلى NaN و`"inf"` إلى ±Infinity؛ وكل ما عداه — الافتراضية `"400px"`، وكل سلسلة تحمل وحدات (`"60vh"` و`"24rem"`)، والسلسلة الفارغة — يُخفق في التحليل ويرجع إلى `400.0`. وما بعده يرآة تشبع Rust `as usize`: العدد الناتج عن NaN/±Inf يتشبع، فارتفاع `"NaN"` لا يُبقي مرئياً إلا صفوف `overscan` الاحتياطية، وارتفاع `"inf"` يوسّع النافذة إلى الشجرة كلها. ونصف Vue يشغّل القواعد والتشبع نفسين، فالنافذتان تتحركان متطابقتين حتى على هذه القيم الغريبة. والمباعد مقاس من عدد الصفوف المبسَّطة، فشريط التمرير يعكس الشجرة كلها رغم أن نافذة صفوف فقط موجودة في DOM.

والتمرير حيث يبلغ النصفان الرقم نفسه بأسلاك مختلفة: فالموضع إشارة/ref والمعالج الذي يكتبه حدث تمرير منفذ العرض. ومعالج Rust يُترجم **لـ `wasm32` وحده** (يقرأ الإزاحة عبر مساعد المنصة `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`)، فعلى أي هدف آخر لا تتقدّم نافذته أبداً؛ ونصف Vue يربط حدث `scroll` الأصلي ويقرأ `scrollTop` مباشرة، فالاستدعاء نفسه (`onScroll` / `on_scroll`، حامل الإزاحة) يعمل في أي متصفح ولا يُطلق في الخادم ببساطة أبداً. وحسابتا النافذتين هما الأسطر الثلاثة نفسها: `start = floor(scrollTop / item_height)`، والعدد المرئي `ceil(window / item_height)`، وصفوف `overscan` تُلحق بالطرفين.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

واللقطة ساكنة: فبلا تمرير تجلس النافذة عند الإزاحة 0، والصفوف تحت الفتحة المرئية ببساطة لا تُبنى.

## الصفوف والعمق والورقة التي تطابق أخيراً

الصف `div` يحمل الصنف **نفسه** الذي يحمله الجذر — `hk-virtual-tree` — مع توضيع مطلق سطري وسمة `data-key` تحمل معرّف العقدة؛ وداخله `span.hk-tree-node-content` تحمل العنوان. فالجذر والصفوف يتشاركان اسم صنف واحداً ولا يتمايزان إلا بـ `overflow: hidden; height: …` السطريين في الجذر وبغياب `data-key` في الجذر. والعمق لا يبلغ إلا `padding-left` السطري، فالتنديد بصري. و`disabled` تضيف `hk-tree-node-disabled` و**لا** تمنع الصف من الرسم: فلا معالج نقر على صف إطلاقاً، فالعقدة المعطَّلة لا تتمايز عن الممكَّنة إلا بالرسم.

وبحث الصف يستحق المعرفة قبل وضع هذا أمام شجرة كبيرة: فلكل صف مرئي يبحث المكوّن في القائمة المبسَّطة كلها عن معرّف العقدة ليستعيد فهرسه — مسح O(n) لكل صف مرئي في كل عرض، فالكلفة تنمو مع الشجرة، وهو بالضبط ما يُفترض أن يتجنّبه المكوّن. والمعرّفات المكرَّرة تنهار على فتحة أول ظهور، في النصفين.

**تاريخ الورقة:** ورقة الـ crate نفسه (`styles/components/virtual-scroll.scss`) كانت تنسّق أسماء `hk-virtual-scroll-*` التي لا يُطلقها هذا المكوّن أبداً — عدم تطابق ترك صفوف Rust بلا رسم. تلك الورقة القديمة تقاعدت مع موجة المرايا، ونصف Rust اليوم يترجم ورقة المرآة المنسوخة (`vue-mirror/components/HkVirtualTree.scss`) مباشرةً من السجل: الورقة التي تطابق الترميز وقت التشغيل هي مصدر الرسم الوحيد للعائلة، ومنها يرسم النصفان معاً.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

## سلوك على المستدعي أن يخطّط له

- **كل عقدة مرئية.** فلا سبيل إلى ترشيح فرع أو طيّه أو إخفائه؛ ولعرض شجرة جزئية مرّر `data` مشذَّبة.
- **النافذة مقاسة قبل معرفة البيانات — وعند التغيير يفترق النصفان.** في نصف Rust تُثبَّت `container_height` مرة واحدة (لا تعيد الـ memo قراءة `height` أبداً)، فتغيير `height` وقت التشغيل لا يعيد اشتقاق العدد المرئي؛ ونصف Vue يعيد تحليل `height` تفاعلياً (`computed`)، فالتغيير نفسه يحرّك نافذته.
- **تقرير التمرير مبوَّب بالبيئة.** فنصف Rust يُبلِّغ تحت wasm وحده؛ ونصف Vue يُبلِّغ عند كل حدث تمرير حقيقي. واللقطة الساكنة ترسم النافذة صفراً في النصفين — ولهذا لا مثال تفاعل في هذه الصفحة.
- **الإزاحات لكل عقدة لا لكل نافذة.** فالصفوف المرئية تُرسم من فهرسها المطلق في القائمة المبسَّطة، فالشريحة نافذة من **كل** الصفوف تبدأ قرب موضع التمرير — وصفوف `overscan` فوق البداية مشمولة في كل عرض، والشجرة الأقصر من النافذة تُرسم كاملة.
- **لا حالة تحميل ولا فارغة.** فـ `data` الفارغة ترسم الهيكل بمباعد بارتفاع صفر في النصفين.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

### Rust

**الخصائص** — `VirtualTree`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- **الجذر ليس منطقة مسمّاة.** فالجذر `div.hk-virtual-tree` عادي بلا `role="tree"` ولا `aria-label`؛ والصفوف كذلك لا تحمل `role="treeitem"` ولا `aria-level`. فما يناله قارئ الشاشة سلسلة `div`s تحوي نصاً، والتنديد معبَّر عنه بالتباعد وحده — والصفوف تتشارك اسم صنف الجذر، فلا يستطيع حتى محدد على جانب المضيف التمييز بينهما بلا `data-key`.
- **ومنفذ العرض منطقة تمرير لا يدخلها مستخدم لوحة مفاتيح.** فالممرّر `div.hk-virtual-tree-viewport` بـ `overflow-y: auto` وبلا `tabindex`، فهو ليس محطة تركيز؛ والصفوف التي لم ترسمها النافذة ليست في شجرة إمكانية الوصول إطلاقاً — فيتغيّر المحتوى المعلَن كلما مرّر مستخدم المؤشر.
- **لا صف قابل للتركيز ولا شيء محدَّد أو ممدَّد.** فلا `aria-selected` ولا `aria-expanded` ولا `aria-disabled` في مكان، و`disabled` محمولة باسم صنف خامل، فالعقدة المعطَّلة تُعلَن تماماً كالممكَّنة.
- والمباعد (`position:absolute; height: rows × item_height; pointer-events: none`) `div` فارغ؛ غير مؤذٍ للقارئ لكنه العنصر الوحيد الذي يقول للصفحة كم طول القائمة، وهو غير مكشوف.
- ولأن النافذة المرئية وحدها موجودة في DOM، **فالبحث داخل الصفحة و"اقرأ الكل" في قارئ الشاشة يريان كسراً من القائمة**. فلقائمة كبيرة يمكن الوصول إليها يحتاج المضيف أدواته (مرشّحاً، أو مُصفِّح صفحات) لا مُبسِّطاً خالصاً.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — الشجرة المدعومة بالطيّ والتحديد ومؤشر لوحة المفاتيح.
- [TreeNode](./tree-node.md) — ترميز العقدة القديم الذي يبسّطه هذا المكوّن.
- [JsonTree](./json-tree.md) — عارض JSON، بجذر `role="tree"` حقيقي.
- [DragDropTree](./drag-drop-tree.md) — سطح إعادة الترتيب القديم على فكرة بيانات الشجرة نفسها.
