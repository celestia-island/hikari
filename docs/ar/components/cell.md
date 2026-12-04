---
title: Cell خلية
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell خلية

`Cell` سطح ترحيل قديم: خلية الجدول الواحدة في crate الخاص بـ Rust. فتُصدر `<td>` تُقرأ قائمة أصنافها من `ColumnDef` التي يمرّرها المضيف (`hk-cell` مع محاذاة العمود)، وتطبع فهرسي الصف والعمود كسمات `data-*`، وإما تطبع `value` أو تسلّمها إلى عارض يوفّره المضيف. ولا ترسم ترويسة عمود، ولا صفاً، ولا جدولاً، ولا `thead` — فالمضيف يجمع تلك.

ولا ينبغي للكود الجديد أن يبني متناً من `Cell`. فسطح Vue يشحن `HkTable`، الذي يملك الجدول كله: يأخذ مصفوفة `columns` واحدة ومصفوفة `rows` واحدة، ويرسم `<thead>` / `<tbody>` / `<caption>` بنفسه، ويضيف المقاس والتخطيط والتحويم والترتيب والاختيار وإجراءات الصف والنسخ التي يجب على الصفحة المبنية من خلايا متفرقة أن تعيد اختراعها.

- فاستخدمه أثناء ترحيل صفحة Rust ترسم هذا الشكل أصلاً فقط. وعلى سطح جديد استخدم `HkTable` — فالخلية هناك قيمة في كائن صف، لا مكوّن.
- ويعطي `HkTable` أيضاً كل خلية ترويسة `scope="col"` ويتيح تعليم عمود قابلاً للترتيب؛ و`Cell` تشحن علم `sortable` على عمودها، لكن الخلية نفسها لا ترسم أداة ترتيب أبداً (`Sort` هو الشريط المنفصل الذي يفعل — انظر [Sort](./sort.md)).
- وعمود مربّعات اختيار بادئ واحد، بدل خلايا بيانات، هو [Selection](./selection.md) أو [RowSelection](./row-selection.md)؛ والصفوف فوق الخلايا هي [ListRow](./list-row.md).

## الاستيراد

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` دالة عادية، `Cell(CellProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية إلا `column`، الحقل المطلوب الوحيد (`ColumnDef` تنفّذ `Default`، فـ `column: ColumnDef::default()` تُترجم — لكنها ترسم خلية بـ `data-key` فارغة ومحاذاة يسار فقط). و`CellProps` و`ColumnProps` في الـ prelude؛ أما `ColumnDef` و`ColumnAlign` و`CellRenderer` و`create_cell_renderer` فليست كذلك، فيأخذها المضيف الذي يسمّيها من `hikari_components`، كما يفعل سطر الاستيراد أعلاه. ويُغلَّف إغلاق `render` بالدالة الحرة `create_cell_renderer`، وهي البانية العامة الوحيدة للنوع.

## خلية واحدة

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

تُبنى قائمة الأصناف من العمود لا من الخلية: `hk-cell`، ثم `hk-align-left` / `hk-align-center` / `hk-align-right` من `ColumnDef::align`، ثم `hk-cell-hover` على كل نسخة، ثم `hk-cell-editable` عندما تكون `editable` مفعّلة، ثم أي `class` يضيفها المضيف. وتحمل `<td>` دائماً `data-row-index`، و`data-col-index` (وكلاهما `"0"` ما لم يُعطَ)، و`data-key` (`column_key` الخاصة بالعمود)، و — في المسار الافتراضي وحده — `data-editable`.

## عارض مخصّص

تأخذ `render` قيمة `CellRenderer`، وهي `Rc<dyn Fn(&str, usize, usize) -> Element>`؛ وتبني `create_cell_renderer` واحدة من إغلاق يستقبل `value` والفهرسين. ومع عارض يعيد المكوّن `td` **قبل** تشغيل المسار الافتراضي، فلا تُطبع `data-editable` ولا تصل `editable` إلا إلى قائمة الأصناف. وما زالت الخلية لا تطبع غلافاً خاصاً بها: فما يعيده الإغلاق يستقرّ مباشرةً داخل `<td>`.

والعارض ليس جزءاً من `PartialEq` على `CellProps` (فلا تُقارن إلا `value` و`column` والفهرسان و`class` و`editable`)، فاستبدال إغلاق مختلف بالقيم نفسها لا يُحدث إعادة عرض.

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Cell`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## ملاحظات على الشكل

- الـ `title` في `ColumnDef` **لا** ترسمها `Cell`: فهو نص ترويسة يضعه `HkTable` في `<th>` أو `Column`. فالخلية المبنية بعمود معنون ما زالت لا تُظهر إلا `value`.
- و`width`، و`min_width`، و`max_width`، و`fixed`، و`sortable`، و`filterable`، و`resizable`، و`class` الخاصة بالعمود لا يقرؤها أحد داخل `Cell`؛ فقائمة الأصناف تأتي من `align` و`class` الخاصة بالمضيف وحدهما.
- و`class` تُلحَق بعد أصناف اللوحة بلا مسافة فاصلة خاصة بها، فالأعمدة المبنية على `..Default::default()` و`class` فارغة تُبقي المسافة الختامية التي تتركها بانية اللوحة — تجميلية في الترميز، غير مؤذية في CSS.

## إمكانية الوصول

- يصدر المكوّن `<td>` حقيقية، فيرث دلالات أي جدول يغلّفه المضيف حولها — لكنه لا يكتب `scope` ولا ربط ترويسة ولا `role`. و`HkTable` تُصدر `<th scope="col">` لكل ترويسة؛ أما الجدول المكتوب يدوياً فعليه أن يوفّر صف الترويسة و`scope` بنفسه.
- وفهارس `data-*` خطافات لـ CSS واختبارات المضيف لا للتقنيات المساعِدة: فموضع الصف والعمود لا يُعلَن منها أبداً.
- و`editable` صنف و(في المسار الافتراضي) سمة `data-editable` فقط. فلا `<input>` ولا `contenteditable` ولا `aria-readonly`، فالخلية المعلَّمة قابلة للتحرير ما زالت نصاً عادياً — وأداة التحرير على المضيف بناؤها.
- والنص هو متن الخلية؛ ومخرج العارض المخصّص يُدرَج كما هو داخل `<td>` ومن ثمّ فمسؤولية الاسم والدور على المضيف.

## المكوّنات ذات الصلة

- `HkTable` — جدول Vue الذي يستبدل متناً مجمَّعاً يدوياً من خلايا: تعريفات الأعمدة، والترتيب، والاختيار، وإجراءات الصف في مكوّن واحد.
- [Sort](./sort.md) — شريط الترتيب الذي ينتمي إلى مجموعة أعمدة، لا أداة على خلية واحدة.
- [Selection](./selection.md) و[RowSelection](./row-selection.md) — عمود الاختيار البادئ ومربّع اختيار كل صف.
- [ListRow](./list-row.md) — شكل الصف لقائمة، عندما لا تكون البيانات شبكة.
- [Table](./table.md) — صفحة المكوّن لجدول Rust الذي كُتبت هذه الخلية من أجله.
