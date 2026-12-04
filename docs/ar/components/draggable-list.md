---
title: DraggableList قائمة قابلة للسحب
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList قائمة قابلة للسحب

`HkDraggableList` قائمة قابلة لإعادة الترتيب: عمود `role="list"` من صفوف، لكل صفّ مقبض على حافته الأمامية ومسار إجراءات لاحق، حيث تسلّم الضغط-والتحريك للمضيف ترتيباً جديداً بدل أن تحرّك ترتيباً بنفسها. تملك الإيماءة (العتبة، والشبح، وعلامة العنصر النائب، وحارس النقر) والترميز؛ ويبقى ترتيب الصفوف مصفوفة المضيف.

- استعن به حين تكون للكائنات ترتيب يستطيع المستخدم تغييره — سلّم عوامل، أو ترتيب أعمدة عرض محفوظ، أو قائمة انتظار مهام. ولقائمة لا يعيد أحد ترتيبها، [ListRow](./list-row.md) أو [Table](./table.md) أبسط؛ ولشبكة بلاطات تُعاد ترتيبها في بعدين، [DraggableGrid](./draggable-grid.md).
- المكوّن **لا يعيد ترتيب خصائصه أبداً**. فـ `reorder(fromIndex, toIndex)` طلب: يطبّقه المضيف على مصفوفته ويمرّر الجديدة عائدةً، فتكون كل إعادة ترتيب كتابة واحدة قابلة للتراجع.
- المرشّحات فوق القائمة تخصّ [FilterBar](./filter-bar.md) أو [FilterTrigger](./filter-trigger.md)؛ وهذه الصفحة تغطّي القائمة وحدها.

## الاستيراد

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

صيغة Rust دالة عادية، `DraggableList(DraggableListProps { … })`، تُغذّى بـ `DraggableListItem::new(key, content)` (زائد `.with_actions(…)`). وداخل `rsx!` يمكن حذف `items` و`locked_keys` و`class`؛ وخاصيتا السحب `Option`ان وافتراضهما "مستقرّة".

## الصفوف والمفاتيح ودورة حياة السحب

العنصر `{ key, locked?, … }`: `key` هو هوية الصفّ (مفتاح رقعته وما تبلّغ عنه المعالجات)، و`locked` تُقبل ولا تُقرأ أبداً — فالقفل يُعبَّر عنه بـ `lockedKeys` وحده. ومتن الصفّ ومسار الإجراءات يأتيان من فتحتي `item` و`actions` (`{ item, index, locked }` لكل منهما). والصفوف `role="listitem"` داخل `role="list"`، واسم القائمة الذي تقرؤه التقنيات المساعدة هو `label` (`aria-label`)؛ وبلاها تبقى القائمة قائمة، لكنها بلا اسم.

السحب يثبّت ثلاثة أشياء مرئية. **صفّ المصدر** يأخذ `data-dragging="true"` (خافتاً)؛ والجذر يأخذ `data-dragging=""` ما دامت الإيماءة حيّة؛ والصفّ **تحت العنصر النائب** يحمل `data-placeholder="before"` حين يقعد فوق المصدر و`after` حين يقعد تحته — والحافة هي الفجوة التي سينتقل إليها الصفّ. والصفوف المقفولة تأخذ `data-locked="true"` وتُخفي مقبضها (`data-hidden`)، مع إبقاء المسار محجوزاً فتبقى أعمدة المحتوى مصطفّة. وحين تكون كل الصفوف مقفولة يحمل الجذر `data-all-locked="true"` وتطوي الورقة المسار — فقائمة لا تستطيع إعادة الترتيب يجب ألا تعرض مقابض لا تفعل شيئاً.

ولا يتغيّر الترتيب إلا بكتابة المضيف: فـ `reorder(from, to)` يُطلق عند الإفلات، وفقط حين يتحرّك العنصر النائب عن صفّ المصدر.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**السحب نفسه لا يمكن إظهاره في بطاقة Rust.** فالنظير بلا محرّك مؤشر: اسحب صفوف TSX فتُعاد القائمة ترتيباً لأن المضيف طبّق `reorder`؛ أما بطاقة Rust فلقطة مستقرة للقائمة نفسها، و`rsx!` فيها لا يشغّل إيماءة أبداً. ويرسم جانب Rust *حالة* السحب من الخصائص (أدناه)، فما يمكنه أن يكون إلا معاينة ساكنة.

## صيغة Rust: نظير حالة، لا محرّك

يرسم `DraggableList` DOM نفسه الذي ترسمه `HkDraggableList` في منتصف السحب، لكن من الخصائص لا من إيماءة. فـ `dragging_index` هي `drag.fromIndex` في Vue، و`placeholder_index` هي `drag.placeholderIndex`، وترك `placeholder_index` غير مضبوطة يحفظ افتراضي Vue نفسه: يبدأ العنصر النائب على صفّ المصدر. وكل نقطة ترصدها Vue بقياس DOM هي إما دالة استدعاء أو دالة صرفة هنا — `on_drag_start` يُطلق من ضغط الصفّ، و`on_drag_over` من الصفّ الذي يدخله المؤشر (اختبار الاصطدام في المتصفح نفسه)، و`draggable_list_placeholder_for` تعيد تشغيل مسير منتصفات Vue من منتصفات مقيسة يورّدها المضيف. أما التقاط المؤشر، والشبح المستنسخ (فـ `div.hk-draggable-list-ghost` لا يُرسم — لكن قواعد ورقته مسجَّلة، فطبقة المضيف التي تشترك في الصنف تُرسم بالشكل نفسه)، وتباطؤ التسليح 5px (`draggable_list_armed`)، وابتلاع النقر 300ms (`draggable_list_swallow_click`، بالطابع الزمني الذي يحفظه المضيف) فمن المضيف، لأن أياً منها لا يستطيع أن يقيم في نظير لا يخزّن شيئاً.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

قائمة Rust الثانية هي الحالة التي لا تبلغها بطاقة TSX إلا بالسحب: الصفّ 0 هو المصدر الخافت والصفّ 2 يكتب `data-placeholder="after"`. وكلتا البطاقتين تعرضان **القائمة المستقرة نفسها أولاً**؛ وفي جانب Rust لا يتاح إلا نظير لقطة، فعلى القارئ الذي يقارن الاثنين أن يسحب قائمة TSX الأولى ويراقب قائمة Rust الثانية.

## القفل ومسار المقبض والصفوف بشكل المضيف

ثلاثة أشياء تحدّد ما يستطيع صفّ عرضه. `lockedKeys` هي قناة القفل الوحيدة (بمطابقة المفتاح)، وتغيّر ثلاثة أسطح دفعةً: `data-locked` للصفّ، ومقبضه المخفي، وعلامة الجذر لكل-مقفول. وفتحة `handle` تستبدل المقبض الافتراضي في كل صفّ — مرّرها لرسم رمز مختلف، لا لنقل المقبض، فمساره ثابت فتبقى الصفوف مصطفّة. وفتحة `actions` تُرسم في مسار بجانب المحتوى (لا داخله أبداً)، فيحتفظ الصفّ بمتن كامل العرض مهما كانت أزراره، وقد تحمل الصفوف المقفولة إجراءات مع ذلك.

`axis="horizontal"` يضع الصفوف في صفّ واحد لا يلتفّ ويقلب هندسة المؤشر وحدها — فالتسليح يقرأ `|dx|` بدل hypot، والشبح يتبع المحورين، والعنصر النائب يقارن المنتصفات الأفقية. والأدوار والفتحات والمسار المحجوز وعقد الالتزام عند الإفلات متطابقة على المحورين. و`class` تُلحَق بعد صنف الجذر الخاص بالمكوّن؛ ومسار المحتوى للمضيف أن ينمّطه.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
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
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**الخصائص** — `DraggableList`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

المسار اللاحق لكل عنصر في Rust (`DraggableListItem::actions`) حيث هو في Vue فتحة واحدة على مستوى المكوّن: املأ كل عنصر فيكون DOM متطابقاً بايتاً ببايت، واملأ لا شيء فيطابق مخرج Vue بلا فتحة، والحالة المختلطة — المستحيلة في Vue — ترسم المسار فقط حيث أُعطي. ولا مقابل لـ `axis` في Rust؛ فالنظير هو القائمة العمودية، وفتحة `handle` فيه هي المقبض الوحيد لكل صفّ.

## إمكانية الوصول

- الجذر `role="list"` وكل صفّ `role="listitem"`؛ فالبنية تُعلَن سواء سمّاها `label` أو لم يسمّها، فمرّر `label` ("Panel order") وأبقِ نصّ الصفوف نفسه ذا معنى.
- المقبض رسم لا عنصر تحكّم: لا دور ولا اسم ولا tabindex، وهو زخرفة `aria-hidden`. وإيماءة إعادة الترتيب بالمؤشر وحده — فمستخدم لوحة المفاتيح لا مقابل له في هذا المكوّن، فاكشف تغيير الترتيب نفسه عبر عناصر تحكّمك (أزرار نقل لأعلى / لأسفل في فتحة `actions`، أو مقبض سحب في ويدجت آخر) حين يكون الترتيب مهماً.
- حالة القفل تُعبَّر عنها بـ `data-locked` والمقبض المخفي، لا بـ `aria-disabled`؛ فإن كان القفل يجب أن يبلغ التقنيات المساعدة، قُلها في محتوى الصفّ أو في `aria-label` على عنصر تحكّم الصفّ نفسه.
- لا شيء عن السحب يُعلَن: فالشبح وحافة العنصر النائب وخفت المصدر حالة بصرية. وإعادة الترتيب تكتمل صامتة، فينبغي أن يعلن المضيف النتيجة (منطقة حيّة مهذّبة، أو إبقاء التركيز على عنصر تحكّم الصفّ المنقول نفسه).

## المكوّنات ذات الصلة

- [DraggableGrid](./draggable-grid.md) — الإيماءة نفسها على صفوف من خلايا، بفتحة إلحاق وصفّ شبحي.
- [ListRow](./list-row.md) — صفّ ساكن، حين لا شيء يُعاد ترتيبه.
- [Table](./table.md) — الحاوية الجدولية التي تغذّيها هذه القوائم.
- [FilterBar](./filter-bar.md) — صفّ المرشّحات الذي تقعد تحته عادةً قائمة قابلة لإعادة الترتيب.
