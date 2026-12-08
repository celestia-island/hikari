---
title: عقدة شجرة (قديمة)
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode (legacy) عقدة شجرة (قديمة)

`TreeNode` سطح ترحيل قديم: **صف شجرة مُجمَّع يدوياً** في crate الخاص بـ Rust. فاستدعاء واحد يرسم `<li class="hk-tree-node">` — خلية سهم، وصف محتوى مزاح، وتسمية — بالإضافة إلى، ما دام مفتوحاً، `<ul class="hk-tree-node-children">` متداخلة من `TreeNode`s أبناء مبنية من نوع بياناته. وقطعها الداخلية الثلاث مكوّنات منفصلة أيضاً: `TreeNodeArrow` سهم الفتح/الإغلاق، و`TreeNodeContent` الشريط المزاح القابل للنقر، و`TreeNodeLabel` زوج الأيقونة مع النص.

و`packages/vue/src` لا يشحن نظيراً — فأقرب كتابة في Vue هي [HkTree](./tree.md)، التي تملك فكرة الصفوف المتداخلة نفسها بمصفوفة بيانات بدل نداءات مكوّنات متداخلة. وينبغي للكود الجديد في Rust أن يستخدم [Tree](./tree.md)؛ وهذه الصفحة تُبقي الصفحات القائمة قابلة للبناء وتوثّق ما تفعله القطع الأربع فعلاً.

- **ليست نظيراً لـ `Tree`.** فـ `TreeNode` يحمل نوع بياناته (`TreeNodeData`: `key` / `label` / `children` / `disabled`)، ويملك حالة فتحه، وليس له حالة تحديد، ولا صبغة حالة، ولا نوع أيقونة، ولا دعم لوحة مفاتيح. و`Tree` البديل المتحكَّم به الذي يعكس Vue — انظر [Tree](./tree.md) للاختلافات.
- والقطع الداخلية الثلاث ليس لها صفحات خاصة بها؛ وتُوثَّق هنا مع المكوّن الذي يرتّبها.

## الاستيراد

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

كل منها دالة عادية تأخذ بنية خصائصها: `TreeNode(TreeNodeProps { … })`، و`TreeNodeArrow(TreeNodeArrowProps { … })`، و`TreeNodeContent(TreeNodeContentProps { … })`، و`TreeNodeLabel(TreeNodeLabelProps { … })`. وبنى الخصائص الأربع كلها في الـ prelude؛ أما نوع البيانات `TreeNodeData` فـ**ليس** كذلك، فالمضيف الذي يبني واحدة يستوردها من جذر الـ crate. ولكل حقل في `TreeNodeProps` قيمة افتراضية إلا `node_key` و`label`، فداخل `rsx!` هما الخاصيتان المطلوبتان الوحيدتان.

## الصف، والحالة التي يحفظها بنفسه

يرسم `TreeNode` عنصر `li` بـ `role="treeitem"`، و`data-node-key`، و`data-level` (دائماً `"0"` — انظر ملاحظة الخلل أدناه)، وثلاث سلاسل ARIA مكتوبة كسمات يُصدرها العارض **بشرطات سفلية** لا بشرطات: `aria_expanded` (علم الفتح، أو `"false"` لورقة)، و`aria_selected`، و`aria_disabled` — فلا ترى أي تقنية مساعِدة أنها ARIA (انظر ملاحظة الخلل أدناه). ويضيف أيضاً `hk-tree-node-parent` عندما تُسلَّم له `node_children`، و`hk-tree-node-selected` / `hk-tree-node-disabled` من الأعلام.

**خللان في المصدر، معروضان في اللقطة:** تُكتب السمات الثلاث **بشرطات سفلية**. فوضع السمات في `rsx!` لا يحوّل مفتاح snake_case إلى شرطة، فالترميز يحمل `aria_expanded` / `aria_selected` / `aria_disabled`، والتقنيات المساعِدة لا تقرؤها — فلا يعلن المكوّن أي حالة إطلاقاً. ولـ `TreeNodeArrow` كانت المشكلة نفسها بـ `aria_hidden`، وقد **أُصلحت** في [#1833](https://github.com/celestia-island/hikari/pull/1833). وبشكل منفصل، تُكتب `data-level` من `usize` عبر `"data-level": level`، التي يُصدرها كاتب السمات كـ **فهرس السلسلة** `"0"` لكل قيمة؛ والعمق الحقيقي ما زال يبلغ الإزاحة لأن `level` يُمرَّر أيضاً إلى `TreeNodeContent` عدداً صحيحاً. ولا واحد من ذلك سلوك تستطيع هذه الصفحة وعده — فاعتبر الاثنين خللين يُصلحان في المكوّن، لا عقداً.

وعلم الفتح **داخلي**: فـ `expanded` تبذر إشارة (`use_signal(() => props.expanded)`) والسهم وصف المحتوى يقلبان الإشارة نفسها — فالمضيف يستطيع ضبط الحالة الابتدائية لكنه لا يستطيع قراءتها عائدةً، ولا حدث يُبلِّغ بقلب. و`level` تُكتب في `data-level` وحده؛ والإزاحة عمل `TreeNodeContent` الداخلي، الذي يضرب `level` في 24px.

والأبناء يُبنون من `node_children`، وهي `Vec<TreeNodeData>`، عند `level + 1` — نداء تكراري بـ `key` الابن، و`label`، و`children`، و`disabled`. ولاحظ ما **لا** يحمله التكرار: فـ `icon` الأب و`expanded` و`selected` و`onclick` تُسقط، فالصف المتداخل مغلق دائماً إلى أن ينقره أحد ولا يرث معالج ضغط أبيه أبداً.

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

اللقطة ساكنة: `expanded: true` ترسم الحالة المفتوحة ومعالجات الضغط لا تُشغَّل أبداً.

## القطع الداخلية الثلاث

`TreeNodeArrow` خلية السهم. وممكَّناً يرسم `span.hk-tree-node-arrow` (مع `hk-tree-node-arrow-expanded` وهو مفتوح) يحمل `Arrow` بمقاس 14px — رمز السهم في الـ crate نفسه، يشير **إلى الأسفل** وهو مفتوح و**إلى اليمين** وهو مغلق — ويضبط `"aria-hidden": "true"` على الـ span (أُصلحت في [#1833](https://github.com/celestia-island/hikari/pull/1833))، ويوقف الانتشار قبل استدعاء `onclick` الخاص به، فمعالج الصف لا يرى ضغطة السهم أبداً. ومعطَّلاً يرسم `span.hk-tree-node-arrow-placeholder` فارغاً بدلاً منه ولا يوصل معالجاً إطلاقاً، ولهذا لا سهم في صف معطَّل ينقر عليه.

و`TreeNodeContent` شريط الصف: `div.hk-tree-node-content`، و`padding-left: {level * 24}px`، و`hi-tree-node-disabled` وهو معطَّل (وبادئة `hi-` هي كتابة المصدر نفسها لا خطأ مطبعي هنا)، و`onclick` الخاص به مبوَّب على العلم نفسه. و`TreeNodeLabel` **شظية** من spanين — `span.hk-tree-node-icon` (فقط عند تمرير عنصر `icon`) و`span.hk-tree-node-label` بالنص — فلا تُسهم بغلاف خاص بها.

وقراءة الثلاثة معاً تشرح توصيل الخصائص في `TreeNode`: فالعقدة الخارجية تسلّم `TreeNodeContent`‏ `onclick` يقلب إشارة الفتح (لأب فقط) ثم يستدعي `onclick` المضيف؛ وتسلّم `TreeNodeArrow` معالجها الذي يقلب ويوقف الانتشار. فعقدة معطَّلة تبتلع الاثنين — فصف المحتوى يفحص `!disabled` قبل استدعاء أي شيء، والسهم يُرسم بديلاً.

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## استعمال القطع وحدها

المكوّنات الداخلية الثلاثة عامة وقابلة للبناء وحدها — فالـ crate لا يمنع ذلك، والمضيف الذي يريد قواعد صف مختلفة (إزاحة أثقل، أو تسمية بلا سهم) يستطيع جمع `TreeNodeContent` + `TreeNodeLabel` بنفسه. وشيئان يجب معرفتهما قبل ذلك:

- `TreeNodeContent.onclick` و`TreeNodeArrow.onclick` **غير اختياريتين**: فـ `EventHandler<MouseEvent>` بلا `Option`، فنداء `rsx!` يجب أن يمرّر معالجاً **عارياً** — `onclick: noop.clone()` لا `Some(…)`، وهو الشكل الذي تسلّمه `TreeNode` نفسها. ولكل نوع `Default` مكتوب يدوياً يثبّت معالجاً فارغاً، فـ `..Default::default()` يملأهما، وقيمة المعالج قابلة للنسخ، فإغلاق واحد يخدم نداءات عدة (والمثال أدناه يفعل ذلك بالضبط).
- و`TreeNodeContent.children` اختيارية، و`TreeNodeLabel.label` **مطلوبة** — فصف تسمية بُنيت بدونها لا يُترجم.

والنتيجة ليست `TreeNode` بعد: فصنف الأب، و`data-node-key`، و`data-level`، وسمات ARIA الثلاث تأتي من `<li>` الخارجي، فالصف المبني يدوياً يفقدها كلها ومعها القليل من الدلالات الذي كان للمكوّن.

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `TreeNode`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**الخصائص** — `TreeNodeArrow`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**الخصائص** — `TreeNodeContent`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**الخصائص** — `TreeNodeLabel`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- الـ `li` هو `role="treeitem"` لكن حاويته ترميز المضيف: فالمكوّن لا يُصدر `role="tree"` خاصة به، و`ul` الأبناء `role="group"` فقط وهو مفتوح. فالمضيف الذي ينضّد عقداً بلا سلف `role="tree"` يُنتج دور عنصر يتيم — فغلّف المستوى الأعلى (وضع `aria-label` على ذلك الغلاف، لأن شيئاً في `TreeNode` لا يسمّي الشجرة).
- **سمات الحالة لا تقرؤها التقنيات المساعِدة.** فـ `aria-expanded` / `aria-selected` / `aria-disabled` تصل DOM كـ `aria_expanded` / `aria_selected` / `aria_disabled` (متحقَّقاً في اللقطة المرسومة)، وقد **أُصلح** `aria-hidden` على السهم في [#1833](https://github.com/celestia-island/hikari/pull/1833). فقارئ الشاشة يرى `treeitem` بلا حالة تمدّد أو تحديد أو تعطيل، ورمز السهم مكشوفاً عنصراً سطرياً بلا تسمية. وإصلاح مفاتيح السمات تغيير في المكوّن لا إعداد مضيف.
- و`aria-level` لا تُكتب إطلاقاً، و`data-level` — بديلتها — تُرسم `"0"` على كل صف (انظر ملاحظة الخلل أعلاه)، فلا البنية المعلنة ولا سمة البيانات تحمل عمقاً. ولا يقول أين يجلس الصف إلا التنديد وإزاحة 24px لكل مستوى.
- و`data-node-key` المقبض الثابت الوحيد الذي يملكه المضيف على صف، لأن المكوّن لا يكتب `id`؛ وتوصيل بنمط `aria-activedescendant` مستحيل للسبب نفسه.
- **لا مسار لوحة مفاتيح موجود.** فالـ `li` غير قابل للتركيز وصف المحتوى `div` عادي بمعالج نقر: لا `tabindex`، ولا ربط مفاتيح، ولا مؤشر متجول. فشجرة `TreeNode` لا تُفتح إلا بمؤشر. و`Tree` تضيف ذلك بالضبط (`role="tree"`، و`tabindex="0"`، و`aria-activedescendant`، ومفاتيح الأسهم)؛ والترحيل هو طريق الحصول على وصول لوحة المفاتيح.
- والتعطيل لا يُعلَن في أي مكان (فسمة `aria-disabled` لا تنجو من الشرطة السفلية)، ويبقى الصف قابلاً للنقر بمعنى DOM — فالمعالج يفحص العلم لا المتصفح: لا سمة `disabled` ولا إزالة من ترتيب التبويب (ولا شيء فيه أصلاً).

- والقطع الداخلية الثلاث ليس لها صفحات خاصة بها؛ وتُوثَّق هنا مع المكوّن الذي يرتّبها.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — الشجرة المدعومة باللغتين؛ وجهة الترحيل لهذا المكوّن.
- [JsonTree](./json-tree.md) — حمولة JSON شجرة قابلة للتمديد.
- [VirtualTree](./virtual-tree.md) — شجرة التسطح القديمة لمجموعات البيانات الكبيرة.
- [DragDropTree](./drag-drop-tree.md) — سطح إعادة الترتيب القديم بالمؤشر لصفوف الشجرة.
