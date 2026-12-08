---
title: شجرة السحب والإفلات
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree` في Vue و`DragDropTree` في Rust هما سطح إعادة ترتيب الشجرة القديم نفسه على جانبَي حدود الـ crate:‏ `div.hk-drag-drop-tree` من الصفوف (`div.hk-drag-node`، كلٌّ بمقبض `⋮⋮` وعنوان وأبنائه متداخلين مستوى أعمق)، وضغطة وإفلات عبر الصفوف يتحوّلان إلى `DropEvent` واحد. ويشغّل النصفان **آلة الحالات ذاتها المقودة بالفأرة** — تُسجَّل الضغطة عند `mousedown`، وتُسلَّح بعد عتبة 5px، وتُبرَز صفاً صفًّا تحت المؤشر، وتُودَع عند الإفلات — ولا يستعمل أيٌّ من النصفين سحب HTML5 الأصلي. وسطح الخصائص هو الحقول السبعة نفسها (`data` و`draggable` و`dropAllowed` / `drop_allowed` و`class` ورداءات الإيماءة الثلاثة `allowDrag` / `allow_drag` و`allowDrop` / `allow_drop` و`onDrop` / `on_drop`)، ويصدّر النصفان حولها المصطلحات نفسها (`DropTarget` و`DropEvent` و`DropPosition` و`DRAG_ARM_PX` والقواعد النقية `dragPressArmed` / `drag_press_armed` و`dragLeaveAction` / `drag_leave_action` و`dragDropMoves` / `drag_drop_moves`).

- **هذه إيماءة فأرة لا سحب HTML5 أصلي.** الصفوف لا تحمل خاصية `draggable` في أيٍّ من النصفين؛ فإعادة الترتيب مربوطة بـ `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (انظر «الإيماءة»). والتعامل مع السحب الأصلي وصورة السحب في المتصفح وإعادة الترتيب باللمس غير متاحة — وهي عواقب موثَّقة لإعادة الربط في السطر L88 من نصف Rust، وتحفظها مرآة Vue بأمانة.
- الشجرة **عرض يتبعه إعلام بإعادة ترتيب**، لا مُبدِّل بيانات: فهي لا تعيد كتابة `data` أبداً. وتطبيق النقل والرسم من جديد من شأن المضيف.
- فشجرة عادية بلا إعادة ترتيب فاستعمل [Tree](./tree.md)؛ وترميز العقدة القديم فـ [TreeNode](./tree-node.md)؛ وقائمة مسطّحة بالقواعد نفسها فـ [HkDraggableList](./draggable-list.md) — فقاعدة مسافة التسليح عنده هي التي يتبعها `DRAG_ARM_PX`.

## الاستيراد

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

الصيغة في Rust دالة عادية، `DragDropTree(DragDropTreeProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية عدا `data`: فـ `draggable` و`drop_allowed` افتراضهما `true`، والرداءات الثلاثة افتراضها `None`. و`DragTreeNodeData` بنية `#[define_props]` افتراضاتها كلها فارغة، فتعمل `..Default::default()` إن لم تكن تحتاج إلا `item_key` و`title`. ومُصيّر الصفوف المتكرِّر خاص في نصف Rust (`RenderDragNode`، ليس جزءًا من السطح العام)؛ ونصف Vue يصيّر الصفوف بطريقة النفس عبر إغلاق داخلي، فلا يطلب أيٌّ من النصفين من المضيف أن يبني الصفوف.

## الإيماءة

إعادة الترتيب إيماءة من **خطوتين**، ويشغّل النصفان البوّابتين نفسين:

1. **التسليح** — إنّ `mousedown` على صف لا يسجّل الضغطة فحسب (المفتاح و`clientX` و`clientY`)؛ فالسحب لا يُنشر قبل أن يتجاوز المؤشر `DRAG_ARM_PX` (5px، أكبر تمامًا من 5 — قاعدة `dragPressArmed` / `drag_press_armed`، وهي العودة المبكرة نفسها `Math.hypot(...) <= ARM_PX` التي يشغّلها `HkDraggableList`). وينطلق التسليح من `mousemove` للصف **أو** من `mouseenter`، لأن رفّة سريعة قد تترك الصف المصدر قبل أن تهبط عليه حركة؛ فمفتاح المصدر يأتي دائمًا من الضغطة المعلَّقة، لا من الصف الذي دخل إليه المؤشر. وعند تلك اللحظة فقط ينهض الشبح، ويُكتب المفتاح المسحوب، وينطلق `allowDrag` مرة واحدة بـ `(key, true)` — إعلام لا حقّ نقض.
2. **الإيداع** — والإفلات على الصف التي بدأت عندها الضغطة نقرة CLICK لا إعادة ترتيب (`dragDropMoves` / `drag_drop_moves` يرفض `from == to`، وهو الرفض نفسه الذي تطبّقه قاعدة إعادة ترتيب منتقي الترويسة)، ويسحب الإيماءة **بلا** إصدار. والإفلات على صف مختلف ينطلق `allowDrop` ثم `onDrop` مع `DropEvent`، ويسحب الإيماءة في الحالين.

`mouseenter` على صف يبرزه (`hk-drag-node-drag-over`) ويرسم تحته `div.hk-drop-line` ما دامت `drop_allowed` مشتعلة؛ و`mouseleave` يمحو الإبراز. والإيداع للزر الأساسي وحده، والصف يوقف التسلسل فلا يستطيع صف متداخل أن يودع إفلاتًا ثانيًا.

ومغادرة السطح على طريق بديل `window pointerup` (`dragLeaveAction` / `drag_leave_action`): فالضغطة المعلَّقة تُسحب باتّهاء (لم يُسلَّح شيء)، والسحب المُسلَّح يُسحب ما لم ينجُ من الخروج هدف drag-over — وذلك ما يمحو شبحًا تركه إفلاتٌ فوق كروم النظام. و`mouseup` الجذر يسحب إفلاتًا هبط على حشوة الشجرة.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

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

اللقطة إطار ساكن: الصفوف ومقابضها ترسم، ولا وجود لحالة إيماءة لأن أي معالج لم يعمل.

## موضع الإفلات وما يبلغ عنه الإفلات فعلًا

لـ `DropPosition` ثلاث قيم (`Before` و`After` و`Inside`)، و`DropTarget` يحمل `{ targetKey, position }` / `{ target_key, position }` — لكن مسار الإيداع **يشفّر `Inside` حرفيًّا** لكل إفلات يُصدره، في النصفين. أما قيمتا التعداد الأخريان فلا يُنتَجان أبدًا، فلا يستطيع المضيف أن يبني «أدرج فوق / تحت» من `onDrop` وحده؛ فالموضع المُبلَّغ عنه يقول دائمًا «داخل الهدف». وينطلق `allowDrop` أولًا (وهو إعلام أيضًا — فمعالجه لا يملك حقّ النقض)، ثم `onDrop`.

ولـ `allowDrag` الشكل نفسه: فهو إعلام في لحظة التسليح لا فحص إذن. فالصف الذي يجب ألّا يبدأ سحبًا يرفضه `draggable: false` على الشجرة أو `disabled: true` على العقدة (معالج الضغطة يفحص الاثنين قبل أن يسجّل شيئًا)، لا عائد الرداء. و`drop_allowed: false` / `dropAllowed: false` تبوب **الإبراز وخط الإفلات فقط** — والإفلات يودَع رغم ذلك.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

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

مع `draggable: false` يزول المحرف `⋮⋮` من كل مقبض (إنه مبوّب على `draggable` وعلى كون العقدة غير `disabled`)، بينما الصفوف والأبناء يواصلون الرسم — فتُقرأ الشجرة الثانية قائمةً مسطّحة، وهي بالضبط الشكل الذي وُجدت له هذه الراية.

## الصفوف والمقابض والعمق

كل عقدة `div.hk-drag-node` (بالإضافة إلى `hk-drag-node-dragging` / `-drag-over` / `-disabled`)، تحوي `div.hk-drag-handle` → المحرف `⋮⋮` (فقط إذا `draggable` ولم تكن `disabled`) → `div.hk-node-content` بالعنوان، وأثناء السحب `div.hk-drag-ghost`. والأبناء يدخلون في `div.hk-node-children`، مزاحين بـ `--hi-drag-indent` من الورقة (24px). ويشحن النصفان لهذا الكروم الورقة نفسها — فنصف Rust يترجم ورقة المرآة المنسوخة نفسها (`vue-mirror/components/HkDragDropTree.scss`؛ وورقة `styles/components/drag.scss` القديمة تقاعدت مع موجة المرايا)، ونصف Vue يستورد الورقة عينها التي يرآتها — فيرسم الشبح وخط الإفلات وجدار التعطيل على نحوٍ مطابق.

والتداخل يحمله `depth`، لكن لا شيء مرئي يستهلكه: فالورقة تزحزح عبر أغلفة `.hk-node-children` المتداخلة، و`depth` نفسه ينحدر في العودية فقط. والعقدة `disabled` تخفت، وتنال `cursor: not-allowed`، ثم — بقاعدة الورقة — `pointer-events: none`، وهو ما يخرج من مدى المؤشر شجرتها الفرعية كلها، لا العقدة وحدها.

والشجرة لا تُسطَّح ولا تُطوى: فكل عقدة تصيّر أبناءها بلا شرط، فالشجرة الكبيرة تُرسَم كاملةً ولا يمكن طيّها.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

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

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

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

- **السطح كله بالمؤشر وحده، في النصفين.** الصفوف `div`s: بلا `tabindex`، وبلا دور، وبلا ربط مفاتيح، وبلا مقابل لـ «انقل لأعلى / لأسفل». ولا يستطيع مستخدم لوحة المفاتيح أو قارئ الشاشة إعادة ترتيب شيء، ولا حتى أن يعلم أن لإعادة الترتيب وجودًا.
- **لا دلالة شجرة.** فالجذر `div.hk-drag-drop-tree` بلا `role="tree"`، والصفوف بلا `role="treeitem"` ولا `aria-level`، ولا يوجد `aria-grabbed` / `aria-dropeffect` (وكلاهما مهجور، وغائب هنا أصلًا). والتداخل لا يُعلَن شيئًا.
- **لا إعلان حيّ للإيماءة.** فالشبح وخط الإفلات والإبراز `div`s بأصناف فقط — بلا نص، وبلا منطقة `aria-live` — فتغيّر هدف الإفلات غير مرئي لقارئ الشاشة حتى لو كان الصف قابلًا للتركيز.
- والمقبض `⋮⋮` نص عادي في `span` بلا تسمية: يُقرأ قوسين قطع عموديين بلا تفسير، وهو الدليل الوحيد الذي يقول «هذا الصف يُنقل».
- والعقدة `disabled` خافتة وخاملة للمؤشر، لكن لا شيء يعلن الحالة؛ فالصنف `hk-drag-node-disabled` هو الحامل الوحيد.
- وللإيماءة أيضًا **افتتاح للمؤشر وحده**، لا مفرّ منه: فالتسليح يتطلب `mousemove` يتجاوز 5px، وشاشة اللمس لا تنتج `mousemove` أصلًا، فإعادة الترتيب غير متاحة على أجهزة اللمس. والمضيف الذي يحتاج إعادة ترتيب باللمس يحتاج سطحًا آخر.

## المكوّنات ذات الصلة

- [Tree](./tree.md) — الشجرة المدعومة، بالطي والانتقاء ومؤشر لوحة مفاتيح.
- [TreeNode](./tree-node.md) — ترميز العقدة القديم، بلا إيماءة إعادة الترتيب.
- [VirtualTree](./virtual-tree.md) — منفذ التسطيح القديم للشجرات الكبيرة.
- [HkDraggableList](./draggable-list.md) — سطح إعادة الترتيب في Vue لقائمة مسطّحة؛ فقاعدة مسافة التسليح عنده هي التي يتبعها `DRAG_ARM_PX`.
