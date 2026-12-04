---
title: DragDropTree شجرة السحب والإفلات (قديم)
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree شجرة السحب والإفلات (قديم)

`DragDropTree` واجهة ترحيل قديمة: سطح إعادة ترتيب الشجرة بالسحب بالفأرة في حزمة Rust. يرسم `div.hk-drag-drop-tree` من الصفوف (`div.hk-drag-node`، كلٌّ بمقبض `⋮⋮` وعنوان وأبنائه متداخلين مستوى أعمق)، ويحوّل ضغطةً وإفلاتاً عبر الصفوف إلى حدث إفلات. ولا تشحن `packages/vue/src` نظيراً؛ فسطح إعادة الترتيب في مكتبة Vue قائمة مسطّحة قابلة للسحب، لا شجرة.

`RenderDragNode`، صفّ العقدة المتكرّر، هو موطن الضغط والشبح وخطّ الإفلات — لكنه `#[component] fn` خاص، ليس جزءاً من الواجهة العامة: فبنية خصائصه `RenderDragNodeProps` معاد تصديرها وفي التمهيد، أما الدالة نفسها فلا يُسمَّى إلا من داخل الحزمة، فالمضيف لا يستطيع استدعاءها ولا لفّها.

- **هذه إيماءة فأرة، لا سحب HTML5 أصلي.** فالصفوف لم تعد تحمل `draggable`؛ وإعادة الترتيب مربوطة بـ `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (انظر "الإيماءة"). والتشغيل البيني للسحب الأصلي، وصورة السحب في المتصفح، وإعادة الترتيب باللمس — كلها ذهبت معه: نتائج موثقة، لا توصيلات ناقصة.
- الشجرة **عرض زائد إشعار بإعادة ترتيب**، لا محرّك تعديل بيانات: فهي لا تعيد كتابة `data` أبداً. المضيف يطبّق النقل ويعيد الرسم.
- لشجرة عادية بلا إعادة ترتيب استخدم [Tree](./tree.md)؛ ولترميز العقدة القديم [TreeNode](./tree-node.md).

## الاستيراد

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` دالة عادية، `DragDropTree(DragDropTreeProps { … })`. وداخل `rsx!` يمكن حذف كل خاصية إلا `data`: فـ `draggable` و`drop_allowed` افتراضياً `true`، وردود النداء الثلاثة `None`. و`DragTreeNodeData` بنية `#[define_props]` كل افتراضياتها فارغة، فيعمل `..Default::default()` حين لا تحتاج إلا `item_key` و`title`.

## الإيماءة

إعادة الترتيب إيماءة **من خطوتين**. فـ `mousedown` على صفّ لا يفعل إلا *تسجيل* الضغطة (`item_key`، `client_x`، `client_y`) في `thread_local` على مستوى الوحدة؛ ولا يُنشر السحب حتى يتجاوز المؤشر `DRAG_ARM_PX` (5px، أكثر من 5 تماماً) — فـ `drag_press_armed` هي القاعدة، وتُطلق من `mousemove` في الصف **أو** من `mouseenter`، لأن نقرة سريعة قد تخرج من صفّ المصدر قبل أن يهبط عليه حدث حركة. وفي تلك اللحظة فقط يظهر الشبح، ويُكتب المفتاح المسحوب، ويُطلق `allow_drag` بـ `(key, true)`.

و`mouseenter` على صفّ آخر يُبرزه (`hk-drag-node-drag-over`) ويرسم `div.hk-drop-line` تحته؛ و`mouseleave` يمسح الإبراز. و`mouseup` يلتزم: فيوقف الصف انتشار الحدث، ويتجاهل أي زر غير الرئيسي، ويستدعي `drag_commit_drop`، وهي — بشرط أن يكون الهدف صفاً **مختلفاً** (فـ `drag_drop_moves` يرفض `from == to`، فالإفلات على صفّ المصدر نقرة لا إعادة ترتيب) — تُطلق `allow_drop` ثم `on_drop` بـ `DropEvent`، وتُقاعد الإيماءة في كل الأحوال.

والإفلات على حشو الشجرة أو خارجها تُقاعده `mouseup` / `mouseleave` في الجذر، وهو أقرب حافة تملكها الحزمة إلى `pointerup` على مستوى المستند في Vue؛ و`drag_leave_action` هي القاعدة التي يقف خلفها مسار الخروج.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

اللقطة ساكنة: الصفوف ومقابضها تُرسم، ولا وجود لحالة إيماءة لأن لا معالج جرى.

## موضع الإفلات، وما يبلّغ عنه الإفلات فعلاً

لـ `DropPosition` ثلاث قيم (`Before`، `After`، `Inside`، وأولها الافتراضي)، ويحمل `DropTarget` `{ target_key, position }` — لكن مسار الالتزام **يثبّت `DropPosition::Inside` ثابتاً** في كل إفلات يُطلقه. فلا يُنتج هذا المكوّن المتغيّران الآخران في التعداد أبداً، فلا يستطيع المضيف بناء "إدراج فوق / تحت" من `on_drop` وحده؛ فالموضع المُبلَّغ عنه يقول دائماً "داخل الهدف". و`allow_drop` يُطلق أولاً (إشعار — فمعالجه يُعيد وحدة، فلا يستطيع الاعتراض)، ثم `on_drop`.

و`allow_drag` بالشكل نفسه: إشعار عند التسليح، لا فحص إذن. فالصفّ الذي يجب ألا يبدأ سحباً يُرفض بـ `draggable: false` على الشجرة أو `disabled` على العقدة (فمعالج الضغط يفحص كليهما قبل تسجيل أي شيء)، لا بالعودة من دالة الاستدعاء.

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

اللقطة ساكنة: تعرض الصفوف نفسها والإيماءة معطّلة. فمع `draggable: false` يغيب رمز `⋮⋮` من كل مقبض (فهو مشروط بـ `draggable` وبألا تكون العقدة معطّلة)، بينما تظلّ الصفوف والأبناء تُرسم — فتُقرأ الشجرة الثانية قائمة عادية، وهو بالضبط الشكل الذي وُجد هذا العلم لأجله.

## الصفوف والمقابض والعمق

كل عقدة `div.hk-drag-node` (مع `hk-drag-node-dragging` / `-drag-over` / `-disabled`)، تحوي `div.hk-drag-handle` ← رمز `⋮⋮` (فقط حين `draggable` وليست `disabled`) ← `div.hk-node-content` بالعنوان، وأثناء السحب `div.hk-drag-ghost`. والأبناء يذهبون إلى `div.hk-node-children`، مُزاحاً بمقدار `--hi-drag-indent` من الورقة (24px).

التداخل يحمله `depth`، لكن لا شيء مرئي يستهلكه: فالورقة تُزيح عبر أغلفة `.hk-node-children` المتداخلة، و`depth` نفسه لا يسافر إلا نازلاً في التكرار (ولا يُكتب في الترميز). والعقدة `disabled` تخفت، وتأخذ `cursor: not-allowed` — وبقاعدة الورقة — `pointer-events: none`، وهو ما يخرج شجرتها الفرعية كلها من متناول المؤشر، لا العقدة وحدها.

الشجرة لا تُسطَّح ولا تُطوى: فكل عقدة ترسم أبناءها بلا شرط، فشجرة كبيرة تُرسم بكاملها ولا يمكن طيّها.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `DragDropTree`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- **السطح كله بالمؤشر وحده.** فالصفوف `div`s: بلا `tabindex` ولا دور ولا ارتباطات مفاتيح، ولا مقابل لـ "انقل لأعلى / انقل لأسفل". فمستخدم لوحة المفاتيح أو قارئة الشاشة لا يستطيع إعادة ترتيب أي شيء، ولا أن يعلم أصلاً أن إعادة الترتيب موجودة.
- **لا دلالات شجرة.** فالجذر `div.hk-drag-drop-tree` بلا `role="tree"`، والصفوف بلا `role="treeitem"` ولا `aria-level`، ولا `aria-grabbed` / `aria-dropeffect` (وكلاهما مهمَل، وغائب هنا على أي حال). والتداخل لا يُعلَن عن شيء.
- **لا إعلان حيّ للإيماءة.** فالشبح وخطّ الإفلات والإبراز `div`s بأصناف فقط — بلا نصّ وبلا منطقة `aria-live` — فتغيير هدف الإفلات غير مرئي لقارئة الشاشة حتى لو كان الصفّ قابلاً للتركيز.
- مقبض `⋮⋮` نصّ عادي في `span` بلا تسمية: فيُقرأ كقوسين راسيين بلا تفسير، وهو العنصر الوحيد الذي يقول "هذا الصفّ يتحرّك".
- العقدة `disabled` خافتة وميتة للمؤشر، لكن لا شيء يُعلن الحالة؛ وصنف `hk-drag-node-disabled` هو الحامل الوحيد.
- للإيماءة أيضاً **انفتاح بالمؤشر وحده** لا مفرّ منه: فالتسليح يشترط `mousemove` يتجاوز 5px، وشاشة اللمس لا تُنتج `mousemove` إطلاقاً، فإعادة الترتيب غير متاحة على أجهزة اللمس.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — الشجرة المدعومة بالطيّ والتحديد ومؤشر لوحة مفاتيح.
- [TreeNode](./tree-node.md) — ترميز العقدة القديم، بلا إيماءة إعادة الترتيب.
- [VirtualTree](./virtual-tree.md) — منفذ التسطيح القديم للأشجار الكبيرة.
- `HkDraggableList` — سطح إعادة الترتيب في Vue، لقائمة مسطّحة؛ وقاعدة مسافة تسليحه هي ما يتبعها `DRAG_ARM_PX`.
