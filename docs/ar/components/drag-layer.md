---
title: طبقة السحب
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer` في Vue و`DragLayer` في Rust هما المكوّن نفسه على جانبَي حدود الـ crate: تراكب مثبَّت يغطّي منفذ العرض كاملاً لا يرسم إلا ما دام سحب جارياً — بطاقة معاينة عائمة متمركزة عند المؤشر، مع تلميح «أفلِت هنا» مركزي اختياري. وسطح الخصائص هو الحقول الخمسة نفسها في النصفين (`dragItem` / `drag_item`، و`position`، و`isDragging` / `is_dragging`، و`showDropZones` / `show_drop_zones`، و`class`)، ولا يملك أيٌّ من النصفين الإيماءة: فالمضيف يحسب الإحداثيات والراية ويمرّرهما، والطبقة ترسمهما.

- قائمة قابلة لإعادة الترتيب ترسم تغذية سحبها الراجعة في مكانها هي [HkDraggableList](./draggable-list.md) — فهي تملك الضغطة والعتبة والشبح وعلامة الإدراج، فلا حاجة إلى بطاقة عائمة.
- وشبكة يقع إفلاتها في خانة حقيقية أو في صف إضافة هو [HkDraggableGrid](./draggable-grid.md)؛ فعقد علاماته يحلّ محل الإحداثيات التي تطلبها هذه الطبقة.
- وحين تكون حاجتك إلى التموضع لا إلى تصوير سحب، فـ [HkFloatingLayer](./floating-layer.md) هو الشريط المثبَّت على منفذ العرض والنافذ للمؤشر — فكرة الطبقية نفسها بلا بطاقة معاينة ولا راية سحب.

## الاستيراد

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

الصيغة في Rust دالة عادية، `DragLayer(DragLayerProps { … })`، ولكل حقل قيمة افتراضية، فيجوز داخل `rsx!` حذف كل خاصية. وتأخذ صيغة Vue الحقول نفسها بكتابة Vue: فـ `dragItem` و`isDragging` و`showDropZones` هي الصيغة الحرفية الكبيرة لـ `drag_item` و`is_dragging` و`show_drop_zones`، وحقول العنصر نفسه هي `id` و`label` و`itemType` مقابل `id` و`label` و`item_type` في Rust.

## بطاقة المعاينة والموضع

مع تفعيل الراية وتسليم عنصر يصير العنصر بطاقةً واحدة: `label` في السطر الأول و`itemType` تحته، وكلاهما نص عادي بمقاسي 14px و12px. وتُوضَع البطاقة من زوج `position`، مكتوباً في العقدة كـ `left: {x}px; top: {y}px` مع `translate(-50%, -50%)` خاص بها، فالزوج هو نقطة المؤشر التي تتدلّى منها البطاقة لا زاويتها العليا اليسرى. ويكتب النصفان الإحداثيات حرفياً — فالطبقة لا تقرأ المؤشر أبداً، ولا تقيس صفاً، ولا تحوّل شيئاً، فالمضيف الذي يحسب بكسلات منفذ العرض يمرّر بكسلات منفذ العرض.

`id` حقل سجلات المضيف؛ يُحمل في العنصر ولا يُرسم أبداً. والبطاقة تحمل حركة دخول بتلاشٍ وقياس (150ms)، وهي ما لا تُظهره اللقطة أدناه ويدفعها الإيماء الحي مرة واحدة عند كل بدء سحب.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

البطاقة إطار ساكن: فاللقطة تركّب الطبقة والراية مفعّلة أصلاً، فالإحداثيات ثابتة ولا شيء يتبع مؤشراً.

## تلميح الإفلات

`showDropZones` تضيف كتلة ثانية داخل التراكب نفسه: حاوية منطقة تغطّي كل شيء وتحوي صندوقاً واحداً متقطّعاً «أفلِت هنا»، مركزاً بنمطه السطري الخاص، بإطار متقطّع من اللون الأساسي وصبغة فاتحة وقاعدة تحويم. وذلك الصندوق **تلميح حضور، لا هدف إفلات** — فجذر التراكب `pointer-events: none`، فالصندوق خامل للمؤشر وقاعدة `:hover` الخاصة بالورقة لا يمكن أن تنطلق أبداً. والمضيف الذي يحتاج أهداف إفلات حقيقية ينفّذها ويوصلها خارج هذه الطبقة.

ونص التلميح هو السلسلة الوحيدة التي ليست خاصية، ويملؤها النصفان بطريقتين: فVue تقرأ مفتاح الكتالوج `hikari::dragLayer.dropHere`، فيتبع التلميح لغة الصفحة؛ أما Rust فيكتب النص الحرفي `"Drop here"`. فمرّر جملة مترجمة عبر نسختك الخاصة إن كان على جانب Rust أن يطابق، أو أبقِ التلميح مطفأً وأعلن الهدف الصالح بنفسك.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## المفتاح وخطاف الصنف

المكوّن كله شرطي، مرتين: فـ `isDragging` تبوّب التراكب، و`dragItem` / `showDropZones` تبوّبان الكتلتين داخله. فيجوز للصفحة أن تركّب الطبقة بلا شرط ولا تدفع شيئاً ما دام لا سحب جارياً — فVue تعيد `null`، وRust تعيد `VNode::empty()`، ولا يُصدر أيٌّ منهما غلافاً. و`class` تُلحَق بقائمة أصناف الجذر المثبَّت نفسها (`hk-drag-layer`) وهي خطاف المضيف: فنصف Vue يُسقط سلسلة فارغة بدل إلحاقها، ونصف Rust يُلحق معها المسافة اللاحقة، ولا يظهر أيٌّ من الفرقين.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## معاينة منفصلة مقابل تغذية داخل السطح

الزوج الذي حلّ محل معظم مواضع استدعاء هذا المكوّن يرسم تغذيته **داخل** سطح المصدر: صف مخفَّت، وحافة إدراج، وصف شبحي، مدفوعة بسمتَي `data-dragging` و`data-placeholder` على الصفوف نفسها. وتلك المكوّنات تقيس نقاط المنتصف لا البكسلات، فيسلّمها المضيف فهرساً لا زوج إحداثيات.

وما لا يقدّمه الزوج الأحدث للصفحة هو معاينة منفصلة عن القائمة. فإن احتاجت صفحة إليها بحق، فهذا هو الشكل المشحون لها — والبطاقة رقيقة بقصد: سطران من النص وبلا أي تفاعل، لأن كل ما يهمّ في الإيماءة يبقى عند المضيف. وتراكب يبنيه المضيف ويشترك في صنف الشبح المنعكس (`hk-draggable-list-ghost` أو `hk-draggable-grid-ghost`) يرسم بقواعد الورقة نفسها التي يعمل بها وقت التشغيل في Vue، وهو الجواب المدعوم الآخر.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## إمكانية الوصول

- التراكب لا يُعلن شيئاً. فهو طبقة مثبَّتة من `div`s عادية ونص بلا أدوار، وبلا منطقة حيّة، وبلا تركيز، فلا يتعلّم مستخدم قارئ الشاشة شيئاً عند بدء السحب ولا عند انتهائه.
- والتلميح نص زخرفي داخل طبقة `pointer-events: none`: ليس زراً، وغير قابل للتركيز، ولا يُعلَن هدفاً. فلا تعتمد عليه أبداً لإبلاغ أن الإفلات صالح.
- ولا يُبلغ أيٌّ من النصفين بلوحة المفاتيح، وسطرا البطاقة لا يُقرآن إلا إن انتقل المستخدم إلى الطبقة، وهو ما لا يستطيعه عادةً.
- ولأن المضيف يملك الإيماءة فهو يملك المسار المتاح أيضاً: أعلن بدء السحب ونتيجة الإفلات في منطقتك الحيّة، ووفّر بديلاً بلوحة المفاتيح (أزرار نقل، أو قائمة إعادة ترتيب) حيثما كان الترتيب يهمّ.
- والقيد نفسه ينطبق على الزوج داخل السطح — فمقابضه زخرفة وإعادة ترتيبه بالمؤشر وحده — فالانتقال إليهما يضيّق السطح لكنه لا يمنحك مسار لوحة مفاتيح بذاته.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**الخصائص** — `DragLayer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## المكوّنات ذات الصلة

- [HkDraggableList](./draggable-list.md) — القائمة الحالية القابلة لإعادة الترتيب، بتغذية سحب راجعة داخل السطح.
- [HkDraggableGrid](./draggable-grid.md) — الشبكة الحالية القابلة لإعادة الترتيب، بفتحة إضافة وصف شبحي.
- [HkFloatingLayer](./floating-layer.md) — كروم مثبَّت على منفذ العرض ونافذ للمؤشر، بلا بطاقة معاينة.
- [HkDragDropTree](./drag-drop-tree.md) — سطح إعادة ترتيب الشجرة في Rust، الذي يحمل أهداف إفلات حقيقية.
