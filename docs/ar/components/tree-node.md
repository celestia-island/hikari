---
title: عقدة شجرة
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

`HkTreeNode` في Vue و`TreeNode` في Rust هما صف الشجرة القديم نفسه على جانبي حدّ الـ crate: `<li class="hk-tree-node">` مُجمَّع يدوياً — خلية سهم، وشريط محتوى مزاح، وتسمية — بالإضافة إلى، ما دام مفتوحاً، `<ul class="hk-tree-node-children">` متداخلة من صفوف أبناء مبنية من نوع بياناته. وسطح الخصائص هو الحقول العشرة نفسها على النصفين (`nodeKey` / `node_key`، و`label`، و`nodeChildren` / `node_children`، و`icon`، و`disabled`، و`expanded`، و`selected`، و`level`، و`class`، وبلاغ الضغط: emit‏ `click` في Vue مقابل `onclick` في Rust)، وعلم الفتح داخلي في الاثنين — `expanded` تبذره مرة واحدة ولا يُقرأ أي تغيير لاحق للخاصية عائداً. وهو مرآة تكافؤ مع القديم: موجود كي ترسم صفحة Rust وصفحة Vue الصفوف نفسها، لا كي تختاره الأسطح الجديدة.

- والشجرة التي ينبغي أن تمتد إليها الأسطح الجديدة هي [Tree](./tree.md): مكوّن متحكَّم به يقوده البيانات، بـ `role="tree"` وطيٍّ وتحديد ومؤشر لوحة مفاتيح. و`TreeNode` لا يحمل أي من تلك الآلية.
- وحمولة JSON مرسومةً شجرةً هي [JsonTree](./json-tree.md)؛ وقائمة كبيرة جداً مسطّحةً ثم متداخلة هي [VirtualTree](./virtual-tree.md)؛ وإعادة ترتيب الصفوف بالمؤشر هي [DragDropTree](./drag-drop-tree.md).

## الاستيراد

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

وصيغة Rust أربع دوال عادية — `TreeNode(TreeNodeProps { … })` إضافة إلى القطع الداخلية الثلاث، كل واحدة تأخذ بنية خصائصها؛ وبنى الخصائص الأربع كلها في الـ prelude، أما نوع البيانات `TreeNodeData` فليس كذلك، فالمضيف الذي يبني واحدة يستوردها من جذر الـ crate. ولكل حقل في `TreeNodeProps` قيمة افتراضية إلا `node_key` و`label`، فداخل `rsx!` هما الخاصيتان المطلوبتان الوحيدتان. وصيغة Vue مكوّن واحد بالحقول نفسها بكتابة Vue، حيث تأخذ `nodeChildren`‏ `TreeNodeData[] | null` — فـ `null` هي `None` في Rust، و*المصفوفة الفارغة* ما زالت تصنع صفاً أباً.

## الصف، والحالة التي يحفظها بنفسه

يرسم النصفان الهيكل نفسه: الصف `li`‏ (Vue) / `li`‏ (Rust) بـ `role="treeitem"`، و`data-node-key`، و`data-level`، و`hk-tree-node-parent` المضافة عندما سُلِّمت له `node_children`، و`hk-tree-node-selected` / `hk-tree-node-disabled` من الأعلام. وشريط المحتوى داخله (`div.hk-tree-node-content`) يملك الضغطة: على أب يقلب إشارة الفتح ويبلّغ بالنقر (`click` / `onclick`)؛ وخلية السهم داخله تقلب الإشارة نفسها بـ `stop_propagation`، فضغطة السهم ليست ضغطة صف أبداً. والصف المعطَّل يبتلع الاثنين، وسهمه يُرسم `span.hk-tree-node-arrow-placeholder` فارغاً.

وسمات الحالة هي الموضع الوحيد الذي يختلف فيه النصفان بوضوح حتى اليوم — خلل يحمله نصف Rust ولا يعيد إنتاجه نصف Vue: يكتب Rust السمات الثلاث عبر مفاتيح `rsx!` تبقى **snake_case**، فالترميز يحمل `aria_expanded` / `aria_selected` / `aria_disabled`، ولا تقرؤها التقنيات المساعِدة. وكان `aria_hidden` على السهم يحمل المشكلة نفسها وقد **أُصلح** في [#1833](https://github.com/celestia-island/hikari/pull/1833)، فالسهم اليوم يختفى عن التقنيات المساعِدة تماماً كما يفعل نظيره في نصف Vue. أما `data-level` فلم تكن يوماً جزءاً من الخلل: كاتب السمات يمرِّر `usize` عبر مسار الأعداد الصحيحة ويُصدر العمق **الحقيقي** حرفياً — الصف الابن يحمل `data-level="1"` — وهو العمق الحقيقي نفسه الذي يكتبه نصف Vue في `data-level` (مُتحقَّق منه على اللقطة المُصيَّرة). لذا فقناة العمق والإزاحة مشتركة بين الاثنين: `data-level` مع `padding-left: level * 24px` السطري لشريط المحتوى. فاعتبر الكتابات الثلاث المسطَّرة خللًا يُصلَح في ذلك المكوّن، لا عقداً.

وعلم الفتح **داخلي**: فـ `expanded` تبذره (`use_signal(|| props.expanded)` في Rust، و`ref(props.expanded)` في Vue) والسهم وشريط المحتوى يقلب كلٌّ الخلية نفسها — فالمضيف يستطيع ضبط الحالة الابتدائية لكنه لا يستطيع قراءتها عائدةً، ولا حدث يبلّغ بطيٍّ. والأبناء يُبنون من `node_children` عند `level + 1`، والتكرار لا يحمل إلا حقول البيانات: فـ `icon` الأب و`expanded` و`selected` وبلاغ الضغط تُسقط، فالصف المتداخل مغلق دائماً إلى أن ينقره أحد.

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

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

واللقطة ساكنة: `expanded: true` ترسم الحالة المفتوحة ولا ضغطة تُشغَّل.

## الأيقونة والتسمية والقطع الداخلية الثلاث

و`icon` تأخذ عنصراً مرسوماً في Rust (`Option<Element>`) ومكوّناً في Vue (`PropType<Component>`)؛ وفي الحالين تهبط داخل `span.hk-tree-node-icon` قبل التسمية. و`TreeNodeLabel` — نصف التسمية — **شظية** من spanين: خلية الأيقونة (فقط عند تمرير أيقونة) و`span.hk-tree-node-label` بالنص. فلا تُسهم بغلاف خاص بها، ولا النصفان يخترعان واحداً.

و`TreeNodeArrow` خلية السهم: ممكَّناً يرسم `span.hk-tree-node-arrow` (مع `hk-tree-node-arrow-expanded` وهو مفتوح) يحمل سهم 14px — يشير **إلى الأسفل** وهو مفتوح و**إلى اليمين** وهو مغلق، وهي التي ترسمها ورقة Vue دوراناً للرمز نفسه — ويضع `"aria-hidden": "true"` على الـ span (وكتابته المسطَّرة هذه **أُصلحت** في [#1833](https://github.com/celestia-island/hikari/pull/1833))، ويوقف الانتشار قبل القلب. ومعطَّلاً يرسم النصفان span البديل ولا يوصلان معالجاً إطلاقاً، ولهذا لا سهم في صف معطَّل ينقر عليه. و`TreeNodeContent` شريط الصف: `div.hk-tree-node-content`، و`padding-left: {level * 24}px`، و`hi-tree-node-disabled` وهو معطَّل (وبادئة `hi-` هي كتابة المصدر نفسها لا خطأ مطبعي هنا — مرآة Vue تحمل الصنف الحرفي نفسه على الشريط).

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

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

## استعمال القطع وحدها (نصف Rust)

المكوّنات الداخلية الثلاثة عامة وقابلة للبناء وحدها في Rust — فالمضيف الذي يريد قواعد صف مختلفة (إزاحة أثقل، أو تسمية بلا سهم) يستطيع جمع `TreeNodeContent` + `TreeNodeLabel` بنفسه. ومرآة Vue ترسمها سطريةً ولا تصدّر قطعاً منفصلة، فهذا مسار Rust وحده. وشيئان يجب معرفتهما قبل ذلك:

- `TreeNodeContent.onclick` و`TreeNodeArrow.onclick` **غير اختياريتين**: فـ `EventHandler<MouseEvent>` بلا `Option`، فنداء `rsx!` يجب أن يمرّر معالجاً **عارياً** — `onclick: noop.clone()` لا `Some(…)`. ولكل نوع أيضاً `Default` مكتوب يدوياً يثبّت معالجاً فارغاً، فـ `..Default::default()` يملأهما.
- و`TreeNodeContent.children` اختيارية، و`TreeNodeLabel.label` **مطلوبة** — فصف تسمية بُني بدونها لا يُترجم.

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

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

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

- الـ `li` هو `role="treeitem"` لكن حاويته ترميز المضيف: فلا النصفان يُصدران `role="tree"` خاصة بهما، و`ul` الأبناء `role="group"` فقط وهو مفتوح. فغلّف المستوى الأعلى بنفسك وضع `aria-label` على ذلك الغلاف، لأن شيئاً في المكوّن لا يسمّي الشجرة.
- **النصفان يختلفان فيما يراه قارئ الشاشة.** نصف Vue يكتب `aria-expanded` / `aria-selected` / `aria-disabled` صحيحة؛ ومفاتيح سمات نصف Rust تنحطّ إلى `aria_expanded` / `aria_selected` / `aria_disabled`، فلا تقنية مساعِدة تقرأ حالته. أما `aria_hidden` على السهم فقد **أُصلح** في [#1833](https://github.com/celestia-island/hikari/pull/1833)، فلم يعد الرمز يتسرب كعنصر بلا وسم. و`data-level` يحمل العمق الحقيقي في **النصفين** معاً (Rust يُصدر `usize` حرفياً — الصف المتداخل يُقرأ `data-level="1"`)؛ ولا يكتب `aria-level` أيٌّ منهما.
- و`data-node-key` المقبض الثابت الوحيد الذي يملكه المضيف على صف، لأن النصفين لا يكتبان `id`؛ وتوصيل بنمط `aria-activedescendant` مستحيل للسبب نفسه.
- **لا مسار لوحة مفاتيح موجود على أي من النصفين.** فالـ `li` غير قابل للتركيز وشريط المحتوى `div` عادي بمعالج نقر: لا `tabindex`، ولا ربط مفاتيح، ولا مؤشر متجول. و`Tree` تضيف ذلك بالضبط (`role="tree"`، و`tabindex="0"`، و`aria-activedescendant`، ومفاتيح الأسهم)؛ والترحيل هو طريق الحصول على وصول لوحة المفاتيح.
- والتعطيل لا يُعلَن في أي مكان: يبقى الصف قابلاً للنقر بمعنى DOM — فالمعالجات تفحص العلم لا المتصفح — و`pointer-events: none` في ورقة Vue على الشريط صبغٌ لا دلالة.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — الشجرة المدعومة باللغتين؛ وجهة الترحيل لهذا المكوّن.
- [JsonTree](./json-tree.md) — حمولة JSON كشجرة قابلة للتمديد.
- [VirtualTree](./virtual-tree.md) — شجرة التسطح القديمة لمجموعات البيانات الكبيرة.
- [DragDropTree](./drag-drop-tree.md) — سطح إعادة الترتيب القديم بالمؤشر لصفوف الشجرة.
