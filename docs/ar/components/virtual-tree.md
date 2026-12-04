---
title: VirtualTree (legacy) شجرة افتراضية (قديم)
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# VirtualTree (legacy) شجرة افتراضية (قديم)

`VirtualTree` سطح ترحيل قديم: منفذ تمرير في Rust وحده لشجرة كبيرة ممدَّدة مسبقاً. فهو يبسّط شجرة `data` كاملة إلى قائمة واحدة من أزواج `(node, depth)`، ويقايس مباعداً على `rows × item_height`، ويرسم الصفوف داخل نافذة التمرير وحدهما مع `overscan` صفوف إضافية فوق وتحت — كل صف مثبَّت عند `top: index × item_height` بـ `padding-left: depth × 24px`. و`packages/vue/src` لا يشحن ما يقاربه؛ فأقرب مُبسِّط قوائم في Vue عائلة مكوّنات أخرى.

- **وهو لا يطوي.** فكل عقدة ممدَّدة دائماً — `flatten` تتداخل في كل ابن بلا شرط، والمكوّن لا يملك مجموعة مفتوحة ولا سهماً ولا `on_toggle`. فهو أداة نوافذ لا عنصر تحكم بشجرة.
- ولشجرة حقيقية بالطيّ والتحديد ومؤشر لوحة مفاتيح استخدم [Tree](./tree.md)؛ ولحمولة JSON استخدم [JsonTree](./json-tree.md)؛ وللترميز القديم لكل عقدة [TreeNode](./tree-node.md).

## الاستيراد

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` دالة عادية، `VirtualTree(VirtualTreeProps { … })`. و`VirtualTreeNodeData` (نوع البيانات) **ليست** في الـ prelude — فخُذها من جذر الـ crate. وداخل `rsx!` يجوز حذف كل خاصية إلا `data`: فـ `height` افتراضيتها `"400px"`، و`item_height` `32`، و`overscan` `5`، و`on_scroll` `None`.

## النافذة وكيف تتحرّك

`height` سلسلة CSS لا رقماً: فيحفظها المكوّن حرفياً لمنفذ العرض ويحلّلها أيضاً بـ `parse::<f64>()` ليقيس كم صفاً يتّسع (`container_height / item_height`، مقرَّباً لأعلى). ولا تُحلَّل إلا سلسلة **بلا وحدة**، فـ `"400px"` — الافتراضية — ترجع إلى `400.0`، ومضيف يكتب `"60vh"` أو `"24rem"` ينال بصمت ارتفاع نافذة 400px نفسه، ونافذة `"240px"` ما زالت تعتقد أنها بارتفاع 400px. والمباعد مقاس من عدد الصفوف المبسَّطة، فشريط التمرير يعكس الشجرة كلها رغم أن نافذة صفوف فقط موجودة في DOM.

والتمرير هو الجزء المثير: فالموضع `use_signal(0.0)` ومعالج `onscroll` الذي يكتبه يُترجم **لـ `wasm32` وحده** (`#[cfg(target_arch = "wasm32")]`)، لأنه يقرأ موضع التمرير عبر مساعد المنصة `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`. وعلى أي هدف آخر جسم المعالج فارغ — فلا تتحرّك الإشارة أبداً، ولا تتقدّم النافذة، واللقطة تُظهر دائماً النافذة الأولى المتبوعة بـ `overscan`. و`on_scroll` تحمل `f64` وتُطلق في مسار wasm وحده.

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

اللقطة ساكنة: فبلا حدث تمرير من wasm تجلس النافذة عند الإزاحة 0، والصفان تحت الفتحة المرئية ببساطة لا يُبنيان.

## الصفوف والعمق وورقة الأنماط التي لا تطابق

الصف `div` يحمل الصنف **نفسه** الذي يحمله الجذر — `hk-virtual-tree` (رمز `VirtualScrollClass::VirtualTree`) — مع توضيع مطلق سطري وسمة `data-key` تحمل معرّف العقدة؛ وداخله `span.hk-tree-node-content` تحمل العنوان. فالجذر والصفوف يتشاركان اسم صنف واحداً ولا يتمايزان إلا بـ `overflow: hidden; height: …` السطريين في الجذر وبغياب `data-key` في الجذر. والعمق لا يبلغ إلا `padding-left` السطري، فالتنديد بصري. و`disabled` تضيف `hk-tree-node-disabled` — اسماً لا تعرفه ورقة الأنماط (انظر أدناه) — و**لا** تمنع الصف من الرسم: فلا معالج نقر على صف إطلاقاً، فالعقدة المعطَّلة لا تتمايز عن الممكَّنة إلا بذلك الصنف الخامل.

وبحث الصف يستحق المعرفة قبل وضع هذا أمام شجرة كبيرة: فلكل صف مرئي يبحث المكوّن في القائمة المبسَّطة كلها عن معرّف العقدة (`position(|(n, _)| n.id == item.id)`) ليستعيد فهرسه — مسح O(n) لكل صف مرئي في كل عرض، فالكلفة تنمو مع الشجرة، وهو بالضبط ما يُفترض أن يتجنّبه المكوّن.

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

**عدم تطابق الورقة (خلل في المصدر، ظاهر في اللقطة):** ورقة الأنماط التي يشحنها هذا المكوّن (`styles/components/virtual-scroll.scss`، مستوردة من `styles/index.scss`) تنسّق `.hk-virtual-scroll`، و`.hk-virtual-scroll-item` و`.hk-virtual-scroll-content` — أسماء استخدمها مكوّن *آخر* — بينما يرسم هذا المكوّن `hk-virtual-tree` / `hk-virtual-tree-viewport`. فلا قاعدة من الورقة تطابق، واسم صنف الجذر `hk-virtual-tree` يهبط أيضاً على كل صف؛ والمباعدات والتوضيع المطلق وهندسة الصفوف كلها من الأنماط السطرية وحدها. فاعتبر الرسم ترميز الحالة النهائية لا الورقة أعلاه.

## سلوك على المستدعي أن يخطّط له

- **كل عقدة مرئية.** فلا سبيل إلى ترشيح فرع أو طيّه أو إخفائه؛ ولعرض شجرة جزئية مرّر `data` مشذَّبة.
- **النافذة مقاسة قبل معرفة البيانات.** فـ `container_height` تحسب مرة واحدة من `height`، خارج الـ memos، فتغيير `height` وقت التشغيل لا يعيد اشتقاق العدد المرئي.
- **إشارة التمرير مبوَّبة بالهدف.** فمضيف غير wasm (وتشمل لقطة التوثيق المرسومة على الخادم) يرسم النافذة صفراً إلى الأبد — ولهذا لا مثال تفاعل في هذه الصفحة: لا شيء للتفاعل معه خارج المتصفح.
- **الإزاحات لكل عقدة لا لكل نافذة.** فالصفوف المرئية تُرسم من فهرسها المطلق في القائمة المبسَّطة، فالشريحة نافذة من **كل** الصفوف تبدأ قرب موضع التمرير — وصفوف `overscan` فوق البداية مشمولة في كل عرض، وهو المقصود، لكنه يعني أيضاً أن شجرة أقصر من النافذة تُرسم كاملة (وهو ما تُظهره كل لقطة هنا).
- **لا حالة تحميل ولا فارغة.** فـ `data` الفارغة ترسم الهيكل بمباعد بارتفاع صفر؛ وقاعدتا `.hk-virtual-scroll-empty` / `-loading` في الورقة تخصّان الأسماء الأخرى ولا تظهران أبداً.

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

- **الجذر ليس منطقة مسمّاة.** فالجذر `div.hk-virtual-tree` عادي بلا `role="tree"` ولا `aria-label` ولا `aria-multiselectable`؛ والصفوف كذلك لا تحمل `role="treeitem"` ولا `aria-level`. فما يناله قارئ الشاشة سلسلة `div`s تحوي نصاً، والتنديد معبَّر عنه بالتباعد وحده — والصفوف تتشارك اسم صنف الجذر، فلا يستطيع حتى محدد على جانب المضيف التمييز بينهما بلا `data-key`.
- **ومنفذ العرض منطقة تمرير لا يستطيع دخولها.** فالممرّر `div.hk-virtual-tree-viewport` بـ `overflow-y: auto` وبلا `tabindex`، فهو ليس محطة تركيز؛ ولا يستطيع مستخدم لوحة المفاتيح تمريره بالأسهم إلا أن يقرّر المتصفح ذلك، والصفوف التي لم ترسمها النافذة ليست في شجرة إمكانية الوصول إطلاقاً — فيتغيّر المحتوى المعلَن كلما مرّر مستخدم المؤشر.
- **لا صف قابل للتركيز ولا شيء محدَّد أو ممدَّد.** فلا `aria-selected` ولا `aria-expanded` ولا `aria-disabled` في مكان، و`disabled` محمولة باسم صنف خامل، فالعقدة المعطَّلة تُعلَن تماماً كالممكَّنة.
- والمباعد (`position:absolute; height: rows × item_height; pointer-events: none`) `div` فارغ؛ غير مؤذٍ للقارئ لكنه العنصر الوحيد الذي يقول للصفحة كم طول القائمة، وهو غير مكشوف.
- ولأن النافذة المرئية وحدها موجودة في DOM، **فالبحث داخل الصفحة و"اقرأ الكل" في قارئ الشاشة يريان كسراً من القائمة**. فلقائمة كبيرة يمكن الوصول إليها يحتاج المضيف أدواته (مرشّحاً، أو مُصفِّح صفحات) لا مُبسِّطاً خالصاً.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — الشجرة المدعومة بالطيّ والتحديد ومؤشر لوحة المفاتيح.
- [TreeNode](./tree-node.md) — ترميز العقدة القديم الذي يبسّطه هذا المكوّن.
- [JsonTree](./json-tree.md) — عارض JSON، بجذر `role="tree"` حقيقي.
- [DragDropTree](./drag-drop-tree.md) — سطح إعادة الترتيب القديم على فكرة بيانات الشجرة نفسها.
