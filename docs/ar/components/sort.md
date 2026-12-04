---
title: Sort ترتيب
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort ترتيب

`Sort` سطح ترحيل قديم: شريط الترتيب في crate الخاص بـ Rust — `<button>` واحد لكل عمود قابل للترتيب من قائمة `columns`، يطبع كل منها عنوان العمود ورمز اتجاه، بالإضافة إلى زر "Clear" لا يظهر إلا ما دام اتجاه مضبوطاً. وهو يرسم عناصر التحكم ويُبلِّغ بحالة الترتيب التالية؛ ولا يرتّب شيئاً بنفسه أبداً، ولا يرسم جدولاً.

ولا ينبغي للكود الجديد أن يرتّب إلا عبر `HkTable`، الذي يجعل ترويسة العمود نفسها عنصر الترتيب: فـ `sortable` على الجدول أو على عمود واحد تُسلّحه، وتنقل الترويسة تصاعدي ← تنازلي ← إيقاف، وتُعاد ترتيب الصفوف في المكوّن.

- استخدم `Sort` أثناء ترحيل صفحة Rust جدولُها مرسوم يدوياً وتحتاج الشريط بجانبه؛ أما في جدول جديد فاستخدم `sortable` من `HkTable`.
- و`Sort` شريط من الأعمدة؛ أما الترتيب في `HkTable` فيسكن الترويسات. ولا يتعايش الاثنان في جدول واحد.
- و*مرشِّح* ترتيب فوق السجلات لا شريط أعمدة هو [FilterBar](./filter-bar.md)؛ والمنتقي الواحد هو `HkSelect`.

## الاستيراد

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` دالة عادية، `Sort(SortProps { … })`. وداخل `rsx!` قيمة `column` الافتراضية `""`، و`direction` هي `SortDirection::None`، و`columns` قائمة فارغة، و`class` هي `""`، و`on_sort_change` هي `None` — فشريط بلا أعمدة قانوني ويرسم `div.hk-sort` فارغاً. و`SortProps` موجودة في الـ prelude؛ أما `SortDirection` و`SortConfig` و`ColumnDef` فليست كذلك، فيأخذها المضيف الذي يسمّيها من `hikari_components` (وقيم التعداد المكتوبة داخل `rsx!` لا تحتاج إلى استيراد).

## الشريط

الحاوية `div.hk-sort` (صف flex يلتفّ بفراغ 8px)، وتُلحَق `class` بعدها. ولا يحصل على زر إلا العمود الذي علم `sortable` فيه مفعّل — `hk-sort-button`، بالإضافة إلى `hk-sort-active` عندما يكون ذلك العمود هو النشط والاتجاه ليس `None`. ويحمل كل زر `span.hk-sort-title` (وهو `title` الخاص بالعمود) و`span.hk-sort-indicator`، وهو الرمز.

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## الاتجاه وزر Clear

يظهر الاتجاه كمحرف، لا كأيقونة: `⇅` عندما لا شيء مرتَّب، و`↑` للتصاعدي، و`↓` للتنازلي — فيحصل مؤشر العمود النشط على السهم، ويحتفظ كل عمود آخر بـ `⇅`. وعندما تكون `direction` غير `None` يُلحَق `button.hk-sort-clear` في النهاية، يحمل النص "Clear" وصليباً صغيراً SVG؛ ويُبلِّغ بعمود فارغ مع `SortDirection::None`.

و`SortDirection::toggle` تسير `None → Ascending → Descending → None`، و`SortDirection::icon` هي ما يُنتج الرموز الثلاثة. وما زالت `SortDirection::class` المهجورة موجودة للتوافق مع المصدر لكنها تعيد `hk-sort-asc` / `hk-sort-desc`، ولا مكوّن يصدرها ولا ورقة تنسّقها.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## بما يُبلِّغ الضغط

`on_sort_change` من النوع `EventHandler<SortConfig>`، حيث تحمل `SortConfig` الحقلين `column` و`direction`. وضغط العمود النشط يستدعي `SortDirection::toggle`؛ وضغط عمود مختلف يبدأ دائماً عند `SortDirection::Ascending`. وزر Clear يستدعيها بعمود فارغ و`SortDirection::None`. ثم يطبّق المضيف الترتيب ويعيد تغذية `column` / `direction` الجديدتين؛ ولا يحفظ المكوّن حالة خاصة به، واللقطة لا تُشغّل المعالج أبداً.

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `Sort`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- كل عنصر تحكم `<button>` حقيقي، فهو في ترتيب التبويب، ويُفعّله Enter وSpace، ويعلن قارئ الشاشة زراً مسمّى بنصّه ("Name"، "Qty"، "Clear").
- يحمل الاتجاه رمزاً (`⇅` / `↑` / `↓`) قد يقرأه قارئ الشاشة رمزاً أو يتجاوزه؛ ولا يُكتب `aria-sort` في أي موضع، ولا يحصل الزر النشط على `aria-pressed`. فالمستخدم الذي لا يرى الرمز لا يعلَم أي عمود مرتَّب أو بأي اتجاه.
- الحالة النشطة صنف (`hk-sort-active`) يُستعمل للون المؤشر؛ أما رموز الأعمدة غير النشطة وعناوينها فمتطابقة في غير ذلك، فلا يختلف الحالتان إلا باللون والسهم.
- اسم زر المسح هو نصه المرئي "Clear"، بلا سياق إضافي — ففي شريط أعمدة لا يقول أي ترتيب يمسح. فوضعه بجانب الشريط بنص المضيف نفسه عندما لا يكون المعنى بيّناً.
- الأعمدة غير المعلَّمة `sortable` لا تُنتج زراً إطلاقاً، فالغياب لا يعلنه شيء.

## المكوّنات ذات الصلة

- `HkTable` — جدول Vue الذي تكون ترويسات أعمدته عنصر الترتيب، والترتيب مطبَّق من أجلك.
- [Cell](./cell.md) — خلايا البيانات التي يرتّبها الشريط.
- [Selection](./selection.md) — عمود الاختيار الذي يُوضع عادةً بجانب الأعمدة المرتَّبة.
- [FilterBar](./filter-bar.md) — تضييق قائمة لا ترتيبها.
- [Table](./table.md) — صفحة المكوّن لجدول Rust الذي كُتب هذا الشريط من أجله.
