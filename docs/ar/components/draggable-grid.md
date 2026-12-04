---
title: DraggableGrid شبكة قابلة للسحب
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid شبكة قابلة للسحب

`HkDraggableGrid` شبكة قابلة لإعادة الترتيب: صفوف من الخلايا، كل خلية مقبض ومتن، حيث تُسقط الضغط-والتحريك خليةً في فتحة خلية حقيقية، أو في فتحة الإلحاق في صفّ، أو في صفّ شبحي بعد الأخير. وكأخيها في القوائم، تملك الإيماءة والترميز، ويملك المضيف المصفوفة — فـ `reorder(from, to)` يبلّغ عن عناوين، لا عن شبكة محوَّرة.

- استعن به حين تقعد الكائنات في فسيفساء يستطيع المستخدم ترتيبها — بلاطات لوحة معلومات، أو إطارات معرض، أو لوحة مثبّتة. ولعمود واحد القائمة هي [DraggableList](./draggable-list.md)؛ ولشبكة لا تُعاد ترتيبها أبداً، [Masonry](./masonry.md) أو [Table](./table.md).
- الصفوف متفاوتة: `rows` من نوع `GridItem[][]` وكل صفّ قد يحمل عدداً مختلفاً. والخليفة `{ key, … }`، و`key` هي هوية الخلية في الرقعة وفي حمولة السحب معاً.
- **فتحة الإلحاق جزء من العقد.** فقد يهبط الإفلات بعد آخر خلية في صفّ (فتُلحق الخلية بالصفّ) أو في صفّ شبحي بعد آخر صفّ حقيقي (فيظهر صفّ جديد حيث يختار المضيف وضعه).

## الاستيراد

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

صيغة Rust هي `DraggableGrid(DraggableGridProps { … })`، تُغذّى بـ `DraggableGridItem::new(key, content)` مبنيّة في `Vec<Vec<…>>`. وداخل `rsx!` لا تكون اختيارية كأعلام إلا خاصيتا السحب؛ أما `rows` و`locked_keys` و`class` فيمكن حذفها أيضاً.

## الخلايا والعناوين وفضاء الإفلات

العنوان هو `{ row, col }`. و**الخلية الحقيقية** حيث `col < row_len`؛ و**فتحة الإلحاق** لصفّ حيث `col == row_len`؛ و**الصفّ الشبحي** حيث `row == len(rows) && col == 0`. والأوليان هما ما يستطيع المؤشر إنتاجه، والثالث لا يظهر إلا بعد أن يعيد صفّ مكتمل توجيه العنصر النائب — فالصفّ المكتمل (`MAX_COLS = 3`) الذي لا يحمل المصدر يدفع العنصر النائب إلى أول فتحة في الصفّ التالي.

العلامات: خلية المصدر تأخذ `data-dragging="true"` بينما الجذر يحمل `data-dragging=""`؛ وخلية العنصر النائب ترسم حافتها اليسرى (`data-placeholder="before"`)، والصفّ الذي يهبط بعده يرسم حافته اليمنى (`data-placeholder-row="after"`)، ويُرسم الشبحي كـ `.hk-draggable-grid-row-phantom` بخلية هدف واحدة. وكل صفّ يحمل `data-cols` والخاصية المخصّصة `--hk-grid-cols` (1 على الأقل، فيبقى الصفّ الفارغ مقروءاً).

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**السحب لا يمكن أن يجري في لقطة.** حرّك خلية TSX بالفأرة: يتبع العنصر النائب المؤشر، وفتحة الإلحاق عند نهاية الصفّ قابلة للوصول، ويصل الإفلات إلى `reorder`. أما بطاقة Rust فترسم الشبكة نفسها مستقرة؛ وخصائصها تصف إطار منتصف السحب بدلاً من ذلك (القسم التالي)، ولا شيء في `rsx!` يبدأ إيماءة.

## صيغة Rust: عناوين من المفاتيح، وحالة من الخصائص

سحب النظير هو `dragging_key` (مفتاح خلية، يُحلّ إلى أول عنوان بترتيب الصفوف) زائد `placeholder` (`DraggableGridAddress`). وترك `placeholder` يحتفظ بعنوان المصدر، وهو قيمة Vue عند الضغط. و`on_drag_start` يُطلق من ضغط خلية ويبلّغ `DraggableGridDrag { from, key }`؛ و`on_drag_over` يبلّغ عن الخلية التي دخلها المؤشر؛ و`on_drop` يبلّغ `DraggableGridDrop { from, to }` — وهو الزوج نفسه الذي يُطلقه `reorder` في Vue — و`on_drag_end` يُغلق الإيماءة.

وكل ما تقيسه Vue هنا حساب: فـ `draggable_grid_row_for` يسير على منتصفات الصفوف، و`draggable_grid_col_for` يسير على منتصفات خلايا صفّ ويرجع إلى فتحة الإلحاق (`cell_mids.len()`)، و`draggable_grid_full_row_redirect` ينقل قاعدة السعة، و`draggable_grid_address_in_bounds` يبوّب عنصراً نائباً من المضيف قبل أن يصير هدف إفلات. أما الشبح والتقاط المؤشر وقسمة التكبير وجدولة الإطارات فمن المضيف — فالنظير يرسم قواعد الورقة الخاصة بـ `div.hk-draggable-grid-ghost` لا العقدة.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

شبكة Rust الثانية هي الصفّ الشبحي في حالته المفتوحة: العنصر النائب يقعد عند `(2, 0)` — بعد الصفّين الحقيقيين — فيُرسم `.hk-draggable-grid-row-phantom` تحت الشبكة. ولا خاصية TSX تستطيع طلب ذلك الإطار؛ فبطاقة TSX لا تبلغه إلا بالسحب بعد الصفّ الأخير.

## التعبئة وفتحة الإلحاق ودوال الهندسة المساعدة

تُملأ الصفوف بعدد خلاياها: صفّ من ثلاثة، واثنين، وواحد — فالشكل المتفاوت عليك بناءه، و`--hk-grid-cols` في الورقة تحفظ تمدّد كل صفّ أميناً. وفتحة الإلحاق هدف إفلات مشروع لكنها **ليست خلية**، فالمضيف الذي يسطّح الشبكة لواجهة خطية يجب أن يستخدم `draggable_grid_linear_index` (التي تُعيد `None` لفتحة) و`draggable_grid_address_at` (معكوسها على الصفوف المتفاوتة نفسها) بدل تخمين مسافة ثابتة.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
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
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**الخصائص** — `DraggableGrid`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

الصفّ الفارغ لا يزال يطالب بعمود واحد (`draggable_grid_col_count`) فيحفظ علامة إدراجه و`flex-basis` الخاص به مقروءاً؛ والصفّ الفارغ لا يملك فهرساً خطياً أيضاً، فـ `draggable_grid_address_at(&[[], [a]], 0)` هي `(1, 0)`. وفتحة `handle` تستبدل المقبض في كل خلية، و`class` تُلحَق بالجذر. ولا اختيار محور هنا — فالشبكة لها محوران.

## إمكانية الوصول

- الشبكة **تخطيط بصري صرف**: بلا `role` وبلا `aria-label`، والخلايا `div`s عادية مقبضها رسم. فترى قوارئ الشاشة محتوى الخلايا بترتيب DOM ولا شيء غيره، فإن كان ترتيب الخلايا يحمل معنى فاعكسه في ترميزك (قائمة متداخلة، أو عناصر تحكّم مسمّاة) بدل الاعتماد على هذا المكوّن.
- المقبض زخرفة بلا دور وبلا tabindex، وإيماءة إعادة الترتيب بالمؤشر وحده. وفّر مساراً بلوحة المفاتيح في محتوى خليتك — أزرار أعلى / يسار / يمين / أسفل، أو قائمة "نقل"، أو ترتيب بقائمة اختيار — حين تكون إعادة الترتيب شرطاً لا راحة.
- الخلايا المقفولة (`lockedKeys`) تُعلَّم بـ `data-locked` ومقبض مخفي فقط؛ والحالة لا تبلغ التقنيات المساعدة. قُلها في محتوى الخلية نفسه، أو عطّل عناصر التحكّم بالنقل بلوحة المفاتيح في الخلية أيضاً.
- السحب لا يُنتج إعلاناً — فالخفت والحوافّ والشبح بصرية. أعلِن الإفلات في منطقة حيّة إن كانت إعادة الترتيب جزءاً من مهمة، وأبقِ التركيز على عنصر تحكّم داخل الخلية المنقولة.
- تثبيت سعة الصفّ عند ثلاثة اصطلاح تخطيط، لا دلالة: فصفّ يحمل خلايا أكثر من `MAX_COLS` ببساطة لا يمكن تركه لإلحاق في الصفّ التالي، ولا يعمل توجيه الشبح له أبداً.

## المكوّنات ذات الصلة

- [DraggableList](./draggable-list.md) — النظير ذو العمود الواحد، بعلامة قفل تحوّلها القائمة إلى مسار مقبض مطويّ.
- [Masonry](./masonry.md) — فسيفساء ساكنة، حين لا تتحرّك البلاطات أبداً.
- [Table](./table.md) — حاوية الصفوف للبيانات الجدولية.
- [FilterBar](./filter-bar.md) — الشريط فوق لوحة أو كشف.
