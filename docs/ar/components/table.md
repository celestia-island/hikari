---
title: جدول
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table جدول

`HkTable` هو شبكة البيانات الوحيدة في المكتبة، وهو الأساس الذي تقف عليه بقية هذه المجموعة. تصف الجدول بـ **قائمة أعمدة** وتسلّمه مصفوفة **صفوف**؛ فيرسم صدفة `div.hk-table-host` ← `div.hk-table-wrapper` ← `table.hk-table` تُرسم ترويسة أعمدتها مرة واحدة بالضبط في الأعلى، ويكون متنها `<tbody>` مسطَّحاً واحداً أو `<tbody>` واحداً لكل مجموعة (نمط `sections`). وكل ما عدا ذلك — عمود مربّعات اختيار، أو عمود مقبض سحب، أو عمود ⋯ ختامي، أو نقر للترتيب، أو خلايا سطرية، أو حالة فارغة — طبقة اختيارية فوق ذلك الزوج.

- والشبكة التي خلاياها **قابلة للتحرير** هي [HkEditableTable](./editable-table.md): فهي هذا المكوّن مع محررات وعمود إزالة وتحقّق لكل صف، مدفوعةً عبر فتحات الخلية الموثَّقة أدناه.
- والقائمة العمودية للسجلات التي تُقرأ صفوفاً أفضل من أعمدة هي [HkCardList](./card-list.md)؛ والحبّة المتمرّرة التي تعدّ قائمة طويلة هي [HkScrollProgressDock](./scroll-progress-dock.md).
- وحبّات التصفية فوق سجل هي [HkFilterBar](./filter-bar.md) — وهذا المكوّن لا صف تصفية ولا مُقلِّب في ترميزه.

## الاستيراد

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

شكل Rust دالة عادية، `Table(TableProps { … })`، وهو **المكوّن نفسه** بشكله المتحكَّم به: فالأجزاء الثلاثة من الحالة التي تحفظها Vue في مراجع إغلاق (`sortKey` / `sortDirection` / `selectedRowKeys`) خصائص هناك (`sort_column` / `sort_direction` / `selected_keys`)، وكل انتقال يخرج عبر نداء. وداخل `rsx!` يجوز حذف كل خاصية إلا `columns`. و`SortDirection` و`SortConfig` و`ColumnAlign` ينشرها جذر الـ crate وحده — وهي **ليست** في الـ prelude، فالمضيف الذي يسمّيها يستوردها من جذر الـ crate (انظر كتلة الاستيراد أعلاه).

## الأعمدة والصفوف

عمود Vue هو `{ key, title }` مع سبعة حقول اختيارية (الجدول أدناه)، وجانب الصفوف أبسط شكل في المكتبة: فـ `rows` أي مصفوفة كائنات (`HkTableRow = object`، فتعمل الواجهة — وفهرستها يبقى شأن المكوّن؛ وحمولات الاتجاه الخارجي وحدها (`update:selectedRows`، و`manage`) تسلّمك `Record<string, unknown>`). وتُقرأ الخلية كـ `row[column.key]`، و**تُرسم القيمة كما هي**: فالنص أو الرقم يُطبع، وما عداه يتبع قواعد الأبناء المعتادة في Vue (خلية `false` / `null` / `undefined` لا تطبع شيئاً). ولرسم شيء منظَّم — شعار، أو حبّة، أو أزرار — استولِ على ذلك العمود بفتحة `cell-<key>`؛ وحمولتها `{ row, value, index }` حيث `index` فهرس **العرض** داخل المتن الحالي (محلي بالقسم في النمط المجمَّع).

| الحقل | ما يفعله |
| --- | --- |
| `key` | حقل الصف الذي تقرأه الخلية؛ وهو اسم الفتحة (`cell-<key>`) ومفتاح الترتيب أيضاً |
| `title` | التسمية المرئية للترويسة |
| `headerLabel` | `aria-label` على خلية الترويسة، بجانب أي `title` مرئي لها (أو بلا أي) — ومهمته الموثَّقة تسمية عمود الرموز / ⋯ بينما تبقى الترويسة المرئية فارغة؛ ولا يرسم نصاً أبداً ولا ينضم إلى الترتيب |
| `width` | يُكتب حرفياً في `style="width: …"` لخلية الترويسة |
| `sortable` | تسلّح النقر للترتيب لهذا العمود حتى و`sortable` على مستوى الجدول مطفأة |
| `align` | `left` / `center` / `right`؛ تُصدر مساعد `hk-text-*` في الورقة على الترويسة والخلايا معاً |
| `copyable` | `false` تُخرج هذا العمود من طبقة النسخ بالنقر (أعمدة عناصر التحكم وحدها، والمعاينات القابلة للتحرير) |
| `singleLine` | أعمدة الهوية/الأسماء تشغل سطراً واحداً — ما يتجاوز `width` يُقتَطع بعلامة اختصار بدل الالتفاف — title عند التمرير يحمل القيمة الكاملة دائماً (بلا ضرر عندما لا يوجد قص)؛ استخدمها مع `width` التي تحدّ حدود القص. مرآة Rust تقبل أيضاً كتابة `width` العمود كإعلان كامل (`"width:12rem"` — صيغة التمرير القديمة) وتطبّعها إلى القيمة العارية. |
| `minWidth` | الحد الأدنى لعمود `singleLine` (`min-width` على رأسه وخلاياه) ليظل العمود مقروءاً مع القيم القصيرة |
| `sticky` | `"start"` / `"end"` تثبّت هذا العمود على حافة **منطقية** من منطقة التمرير الأفقي (ينعكس تلقائيًا في مضيف RTL). الأعمدة المثبّتة المتتالية على الحافة نفسها تتراكم بعرض `width` (بصيغة `px` فقط)؛ اجعل `width` لا يقل عن أعرض محتوى للعمود. يحتاج حاوية تمرير في المضيف تعمل في **المحورين** (انظر قسم الرأس المثبّت) |

وصفوف النظير **خلايا نصية موضِعية** لا كائنات: فـ `TableRow::new(vec!["Ada", "36"])` تقترن بالفهرس مع قائمة الأعمدة، والصف القصير يترك خلاياه الختامية فارغة ببساطة. وتوجد بانيَتان للحقول التي تحملها Vue على الصف: فـ `.key("…")` قيمة `rowKey` في Vue، و`.manage(TableManageMode::Disabled)` حكم كل صف الذي يتحوّل إليه قسم إجراءات الصفوف لاحقاً.

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```

عمود `state` خلية نصية على الجانبين — فوجه Rust لا فتحة لكل خلية في هذه الموجة، فيطبع النظير `healthy` / `degraded` حيث ترسم بطاقة TSX شعاراً. وذلك أكبر فرق واحد بين الشكلين، وهو بنيوي لا فجوة تنسيق: فالمحتوى المنظَّم الوحيد الذي يرسمه النظير هو الرموز التي يرسمها بنفسه (صحّ مربّع الاختيار، وسهم الترتيب، ومقبض السحب، ومشغّل ⋯).

## التحديد

يضيف `selectable` عمود مربّعات اختيار بادئاً بعرض 40px. ومربّع **الترويسة** يحدّد كل صف معروض أو يمسحه دفعة واحدة؛ ومربّع الصف يقلب مفتاحاً واحداً. وتحفظ Vue تلك الحالة في `Set` محلية وتُبلِّغ بها عبر `update:selectedRows` (الصفوف لا المفاتيح)، فالمضيف الذي يريد قيادتها يحفظ مصفوفته ويمرّر النتيجة عائدةً. وهوidentity الصف قيمة حقل `rowKey` عندما يكون ذلك الحقل غير فارغ، وفهرس العرض في غير ذلك — فجدول بلا مفاتيح يعيد **تعريف** صفوفه كلما تغيّر الترتيب، وهذا يهمّ بحظة نشاط ترتيب.

و`v-model:selectedRows` هو الربط المستخدم: فـ `HkTable` تُطلق `update:selectedRows` ولا تعلن خاصية `selectedRows` خاصة بها، فشكل `v-model` هو ما يسلكه المرمِّز — وتمرير زوج `selectedRows` / `onUpdate:selectedRows` عارٍ إلى المكوّن هو `TS2322`.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```

يشحن النظير **مفاتيح** لا صفوفاً (`on_selected_change: Option<EventHandler<Vec<String>>>`)، ويرسم حالة لا ترسمها Vue أبداً: فعندما يُؤشَّر **بعض** الصفوف المعروضة فقط يحمل حقل الترويسة `aria-checked="mixed"`، حيث ترسم Vue مربّع اختيار ثنائياً. كما لا يستطيع مفتاح متقادم محفوظ في `selected_keys` أن يقلب قلبة الترويسة — فالنظير يسأل الحالة الثلاثية، لا "أمجموعة المساوية لعدد الصفوف".

## الترتيب

النقر للترتيب **ثلاثي الحالات**، والنقرة الثالثة هي المقصود: تصاعدي ← تنازلي ← غير مرتَّب، فيُعاد الترتيب الذي سلّمه المضيف. والعمود الجديد يبدأ تصاعدياً دائماً، وعمود واحد يرتّب في وقت واحد. والعمود يأخذ النقرات عندما تكون `sortable` على مستوى الجدول مفعّلة **أو** `sortable` الخاصة بذلك العمود صحيحة؛ والترويسة المرتَّبة تحمل رمز `ChevronUp`، مدوَّراً نصف دورة في الحالة التنازلية.

والترتيب **مشتق** — فـ Vue لا تعيد ترتيب مصفوفتك أبداً. والمقارن يقرأ قيم الخلايا الخام: فالأرقام تُقارن عددياً، والنصوص معجمياً، والقيم المختلفة تُقارن عبر تحويل `<` / `>` في JavaScript نفسه، فعمود أرقام يحمل أرقاماً يُرتَّب كأرقام والعمود نفسه وهو يحمل **سلاسل** رقمية يُرتَّب كنص. والخلية الغائبة (`null` / `undefined`) تغرق إلى **الأسفل في الاتجاهين**، لأن أذرع الصفر تجري قبل مضاعف الاتجاه.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```

`sort_column` + `sort_direction` في النظير **متحكَّم بهما**، ومعالج النقر يستدعي `on_sort_change` بـ `SortConfig` التالية — القيمة التي *كانت* دورة الحالات الثلاث ستنتجها (`table_next_sort`)، لا حالة يخزّنها المكوّن. وتحتها انحراف موثَّق واحد: فصفوف Rust سلاسل، فمقارن النظير يحلّل الخليتين عددياً أولاً ولا يرجع إلى ترتيب النص إلا حينئذ. وفي المثال أعلاه يجعل ذلك الترتيب التنازلي `1204, 311, 96` في النظير — بينما شكل Vue، وخلاياه أرقام حقيقية، يرتّب الصفوف الثلاثة نفسها بالطريقة نفسها؛ ولا يفترق الشكلان إلا عندما يحمل عمود **سلاسل** تبدو عددية، حيث تقارنها Vue نصاً ويقارنها النظير أرقاماً.

## المتون المجمَّعة (الأقسام)

يستبدل `sections` الـ `rows` بقائمة مجموعات `{ key, label, rows }`، ويصير المتن **`<tbody>` واحداً لكل قسم**، يترأّسه صف نطاق (`<th scope="rowgroup">`، بـ `colspan` على كل عمود). وترويسة الأعمدة ما زالت مرسومة مرة واحدة في الأعلى. والترتيب يجري *داخل* كل قسم ولا يعيد ترتيب الأقسام نفسها أبداً؛ والتحديد يشمل الجدول كله (فمربّع الترويسة يبلغ كل قسم)؛ والسحب لإعادة الترتيب مقيَّد بقسم الصف المضغوط. والقسم الفارغ يحفظ نطاقه — وهذا هو مقصود النمط — وعندما تكون كل الأقسام فارغة يبقى صف "no data" الختامي مرسوماً تحت النطاقات.

ومفاتيح الأقسام (`key`) يجب أن تكون فريدة: فهي مفاتيح Vue لمتون الأقسام وطريقة حلّ محرّك السحب لشريط مقيَّد.

`collapsibleSections` يحوّل كل نطاق إلى عنصر نشر (زرّ `<button>` حقيقي يحمل `aria-expanded` وشِفرونًا زخرفيًا): القسم المدرج في `collapsedSections` (`v-model:collapsedSections`) أو المبدوء عبر `defaultCollapsedSections` يُبقي نطاقه ويُخفي صفوفه، بينما تبقى مساحة الفهارس المسطّحة التي يستعملها التحديد و`reorder` (بما فيها إزاحات الأقسام) على حالها. يحمل `update:collapsedSections` قائمة مفاتيح الطيّ التالية كاملةً، ويحمل `section-toggle` القيمة `{ key, collapsed }`. يرسم `sectionCells` النطاق خليةً لكل عمود محاذية تحت ترويسات الأعمدة بدل خلية ترويسة واحدة بـ `colspan`: العمود البياني الأول يحمل عنصر النشر + التسمية، إلا إذا استولت فتحته `section-<key>` على الخلية؛ وكل فتحة `section-<key>` تتلقى `{ section, index, col, collapsed, toggle }` — مقعد تجميع لكل عمود. وتستبدل فتحة `band-label` (بحمولة `{ section, index, collapsed }`) محتوى تسمية النطاق داخل عنصر النشر؛ فتحة `section` تستولي على النطاق كله في نمط النطاق (بحمولة `{ section, index, collapsed, toggle }`) أو على أول خلية نطاق في نمط `sectionCells` (تحمل الحمولة أيضاً `col`، وفتحة `section-<key>` لتلك العمود تغلب عند تقديم الاثنين). بينما القسم المطوي يُخفي صفوفاً، يكون مقام حبّة تقدّم التمرير هو عدد الصفوف المرئية. أبقِ محتوى `band-label` في مستوى العبارة — عندما يكون القسم قابلاً للطيّ فهو يركب زرّ النشر.

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```

`sections` في Vue وحدها. ويُسقطها النظير، والسبب مسجَّل في ترويسة المصدر: فرسم النطاق غير محمول في هذه الموجة، والنصف *المؤشر* المقيد بالقسم وحده كان سيحتاج حالة DOM لكل قسم — والنصف اللوحي يُصدر فهارس مسطَّحة أصلاً. فصفحة Rust تحتاج نطاقات ترسم عدة `Table`s (أو ترميز مضيف) بدلاً منها؛ والعيّنة المسطَّحة أعلاه هي النظير الأمين للصفوف، بلا النطاقين.

## إجراءات الصفوف ومقابض السحب وخلايا النسخ

يضيف `manageable` عموداً ختامياً بعرض 36px يحمل مشغّل ⋯ واحداً لكل صف (`HkRowActions` في نمط مشغّله)، والضغط يُطلق `manage(row, opener)` — وعنصر الفاتح موجود ليتمكّن قائمة المضيف من إعادة التركيز عند الإغلاق. وتأخذ الخاصية **بوابة** أيضاً: كدالة ترجع `true` (يُرسم المشغّل)، أو `false` (خلية فارغة — وهو عرف السجل: صف بلا إجراءات لا ⋯ له، لا زر ميت)، أو `"disabled"` (تبقى الأداة مرئية وترفض الضغط، للصفوف للقراءة فقط).

ويضيف `draggable` عمود مقبض بادئاً مقبضه `span[role="button"]` — لا `<button>` بالقصد، لأن الضغط على زر تنشيط وعلى محرّك إعادة الترتيب أن يقرأه سحباً. والمسار اللوحي من الدرجة الأولى: فالمقبض المركَّز يأخذ ArrowUp / ArrowDown ويُطلق `reorder(from, to)` بـ **فهارس في `rows` عندك** (دلالات `moveTo` في حقل الوسوم: يحلّ المدخل محل الهدف وينزاح كل ما بينهما خانة واحدة). وإعادة الترتيب **خاملة ما دام ترتيب عمود نشطاً** — فالمقابض تُرسم معتَّمة وترفض الضغطات وتُسقط توأمها اللوحي — لأن فهرسين لا يستطيعان وصف نقل داخل ترتيب مشتق؛ والنقرة الثالثة على الترويسة المرتَّبة (عودةً إلى غير مرتَّب) هي طريقة المضيف في استعادة السحب.

و`copyCells` (الافتراضية **مفعّلة**) عقد 2026-10-18 "الخلايا ليست نثراً": فنقرة على نص خلية عادي تنسخه عبر مسار الحافظة مع التنبيه في المكتبة، والتحديد بالسحب على الجدول ميت (`data-copy-cells` تحصر نمط منع التحديد). ولا تنسخ إلا **أوراق النص** — فالنقر على غلاف تخطيط حول حبّات لا يفعل شيئاً بدل أن يكنس نص كل الأبناء — والأبناء التفاعليون (أزرار، وروابط، وحقول إدخال، و`[data-no-copy]`) يحفظون نقراتهم.

ويحمل النظير أعلام الأعمدة (`copyable`، و`align`، و`width`، و`sortable`، و`singleLine`، و`minWidth`) وعلامات `data-copy-cell` / `title` بأمانة، لكن مفتاحه `copy_cells` **قيمته الافتراضية `false`** لأن وقت تشغيل حافظة غير موصول بجانب Rust في هذه الموجة: فـ `True` يعطي المضيف أداة Vue (الخلايا الممنوعة من التحديد وتلميح `title`)، وبعدها سلوك النسخ الفعلي من عمل المضيف. وفتحات `cell-<key>` لا نظير لها كذلك؛ ولا نظير إلا لفتحة `empty`.

ومشغّل ⋯ في النظير هو `IconButton` المنعكسة (ghost، بحجم 28، و`DotsHorizontal`) — الزر نفسه الذي ترسمه `HkRowActions` — و`on_manage` تسلّم المضيف **مفتاح** الصف المحلول بدل كائن الصف مع الفاتح. أما محرّك السحب **بالمؤشر** (نسخة الشبح المرفوعة، وإزاحة FLIP للجيران، وقياس الشريط الحيّ) فغير منعكس: فهو يعتمد على مراجع لكل نسخة وقياس تخطيط لا يستطيع الإطار التعبير عنهما هنا، فعمود المقبض في Rust نصفه اللوحي وحده. وبوابة Vue — دالة *لكل صف* — لا تكون حقل خصائص أيضاً، ولهذا انتقل الحكم إلى الصف.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

## الفارغ والتسمية

الحالة الفارغة صف واحد يشمل كل الأعمدة (`colspan` = الأعمدة + أعمدة الاختيار / السحب / الإدارة الاختيارية)، وهو الصف الوحيد الذي يرسمه المتن عندما لا توجد صفوف معروضة — فجدول مرتَّب إلى لا شيء أو مصفّى إلى لا شيء ما زال يُظهر ترويسته. وتتجاوز فتحة `empty` النص؛ وقيمة `emptyText` الافتراضية `""`، والسلسلة الفارغة ترجع إلى "No data" المترجمة، فالافتراضي ليس خلية فارغة أبداً.

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```

## الأحجام والكثافة وتمرير المضيف

تختار `size` درجة الكثافة (`sm` / `md` / `lg`، والافتراضية `md`) وهي المِقود المتري الوحيد: فتكتب `hk-table-{size}` على جذر `table.hk-table`، وتملك الورقة ارتفاع الصف وتباعد الخلايا ودرجة الخط لكل واحدة. ويرسم `bordered` خطوط الشبكة والصندوق الخارجي، ويصبغ `striped` الصفوف المتناوبة، ويضيف `hover` غسيل الصف — والثلاثة منطقيات مستقلة، و`HkTable.scss` المرفقة هي الورقة التي يترجمها الوجهان، فجدول Vue وجدول Rust بالأعلام نفسها يبدوان متطابقين.

والمنزلق الأفقي من المكوّن لا من المضيف: فالجذر `div.hk-table-host` والعنصر الوحيد بـ `overflow-x: auto` هو `div.hk-table-wrapper` داخله، ولهذا يتمرّر جدول عريض عند حافته بدل أن يمدّ الصفحة. الترقيم صفحة مكوّن منفصل. كلا التثبيتين يعيش في المكوّن: `stickyHeader` يُبقي صف الرأس عند أعلى الجدّ القابل للتمرير، و`sticky: "start" | "end"` للعمود يثبّته على حافة منطقية (انظر قسم الرأس المثبّت أدناه).

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

تختلف البطاقتان في أعلام الكثافة وحدها، والخلية الأولى الطويلة هي ما يجعل تمرير الغلاف نفسه مرئياً في الاثنتين — فإطار 420px لا يتّسع أبداً. و`total` في الجدول الثاني تكامل في Vue وحده: ولا معنى لها إلا تحت ميناء تقدّم تمرير محيط (انظر أدناه).

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```
### رأس مثبّت وأعمدة مثبّتة (قرار المستخدم 2026-12-19)

التثبيتان يعيشان في **المكوّن** بدل أن تنسخهما ورقة أنماط المضيف: `stickyHeader` يُبقي صف الرأس عند أعلى الحاوية القابلة للتمرير، و`sticky: "start" | "end"` للعمود يثبّته على حافة **منطقية** (`inset-inline-start` / `inset-inline-end`، فينعكس تلقائيًا في مضيف RTL). الأعمدة المثبّتة المتتالية على الحافة نفسها **تتراكم** بعرض `width` (بصيغة `px` فقط)، فيُثبَّت بلوك الهوية ككتلة واحدة؛ ترتيب حافة `end` معكوس (العمود الأول عند الحافة اليمنى). خلفية الخلية المثبّتة معتمة و`border-box` — والمقابل المقبول أنها لا تُظهر تظليل الصف أو تخطيطه.

يحتاج التثبيتان إلى حاوية تمرير يوفّرها المضيف وتتمرّر في **المحورين** (`HkScrollContainer axis="both"` أو لوحة `overflow: auto`): غلاف المكوّن نفسه يتمرّر أفقيًا فقط وارتفاعه يساوي الجدول، لذا لن يتحرك `top: 0` فيه أبدًا. الجدول ذو الرأس المثبّت يتنازل عن دور التمرير إلى ذلك السلف (`overflow-x: visible` عند `:has(> .hk-table-sticky-header)`). وبدون سلف كهذا يكون المفتاح بلا أثر (ويختفي التمرير الأفقي معه). وأعطِ `sticky` عرضًا بـ `px` لا يقل عن أعرض محتوى للعمود، وإلا فسيغطي العمود المثبّت التالي على الحافة نفسها العمود السابق.

### صفوف ممتدة (قرار المستخدم 2026-12-19)

بعض الصفوف لا تنتمي إلى نموذج الأعمدة: صف «لا ينطبق» في جدول المقارنة أو صف ملخص الطائرات يطوي مجموعة أعمدة كاملة في ملصق واحد. ضع علامة على كائن الصف بالثابت المُصدَّر `HkTableRowSpanField` (القيمة `true`) لجعله **صفًا ممتدًا**: يعرض **كل أعمدة `sticky: "start"`** (كتلة الهوية المجمدة تبقى محاذاة ومثبّتة، والخلايا الفارغة مشمولة) ويطوي الباقي في خلية `colspan` واحدة يغذيها slot باسم `span-row` (الحمل `{ row, index }`).

الصف الممتد **خامل**: لا يشارك في التحديد ولا في إعادة الترتيب بالسحب ولا في طبقة النسخ؛ مع تشغيل `selectable` / `draggable` / `manageable` يظل يعرض تلك الخلايا الافتتاحية **فارغة** حفاظًا على محاذاة الأعمدة دون وعد بأي إجراء. مرآة Rust لا تحمل الصفوف الممتدة بعد (delta خاص بـ Vue إلى جانب `sections`).

### رؤوس أعمدة مخصّصة (قرار المستخدم 2026-12-20)

قد يحتاج المستهلك المركِّب إلى خلية رأس لا تعرف الجدول كيف ترسمها: أيقونة نوع الحقل، قائمة للعمود، علامة إلزامي. يستحوذ slot باسم `header-<key>` على **التسمية فقط**: يبقى كل شيء آخر (`<th>` وأصنافه وإزاحة التثبيت وقابلية الترتيب) للجدول، فيظل العمود مثبّتًا وقابلًا للترتيب بينما يرسم المستهلك ما يحتاج.

حِمْلُه هو `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`؛ ويشغّل `toggleSort()` ترتيب الجدول نفسه ويكون بلا فعل إن كان `canSort` كاذبًا. `sortKey` / `sortDirection` هما حالة الترتيب **الحيّة للجدول**، لذا يقارن مؤشر كل عمود `sortKey` بـ `col.key` ولا يقرأ `sortDirection` إلا حينها. يعدّ `colIndex` **الأعمدة** لا خلايا DOM: فقد تتقدّم أعمدة الأدوات (الاختيار، السحب، إجراءات الصف) على أعمدة البيانات.

الضغط على عنصر تحكم **داخل** الـ slot يخص ذلك العنصر — ولا يتصاعد أيضًا إلى ترتيب (القاعدة نفسها التي تطبّقها طبقة النسخ على محتوى الخلايا). أما المحتوى غير المتحكَّم الذي يريد نقرته الخاصة فيضع عليه `data-no-copy` فلا يبتلعه الترتيب أيضًا.

يستبدل الـ slot الغلاف السطري للتسمية: قد يدفع جذر بمستوى كتلة سهم ترتيب الجدول إلى سطر ثانٍ، ويرث نص الـ slot خصائص الرأس uppercase / nowrap / `user-select: none`. وعلى الرأس المعتمد على الأيقونة فقط تعيين `Column.headerLabel` — فالإزالة تذهب بالاسم النصي الوحيد لـ `<th>`، ويتولى `aria-label` الاسم المتاح (وهو أيضًا يتقدّم على نص الـ slot المرئي عند وجود الاثنين).

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**الخصائص** — `Table`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->

ثلاثة أشياء لا تستطيع الجداول المولَّدة أعلاه إظهارها، لأنها ليست إعلانات خصائص:

- **الفتحات.** `cell-<key>`, `header-<key>` (بحمولة `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`), `span-row` (بحمولة `{ row, index }`)، و`section` (بحمولة `{ section, index, collapsed, toggle }`) و`empty` فتحات هذا المكوّن في Vue: مرّرها ككائن الأبناء (`{{ "cell-state": … , empty: () => … }}`)، لا كخصائص أبداً — فلا واحدة منها تظهر في جدول الخصائص. slot باسم `footer-<key>` يرسم خلية تذييل عموده (بحمولة `{ col, colIndex }`): ووجود أي فتحة تذييل يجعل الجدول يرسم صف `<tfoot>` (والخلايا الأخرى فارغة). فتحة `band-label` (بحمولة `{ section, index, collapsed }`) تسمّي تسمية عنصر النشر؛ وفتحة `section-<key>` (بحمولة `{ section, index, col, collapsed, toggle }`، و`<key>` مفتاح العمود) تملأ خلية نطاق واحدة في نمط `sectionCells`.
- **حقول الأعمدة.** واجهة `Column` (`key`، و`title`، و`headerLabel`، و`width`، و`sortable`، و`align`، و`copyable`، و`singleLine`، و`minWidth`) نوع العناصر في `columns`؛ والجدول يسرد الخاصية لا شكل عنصرها — والشكل هو قسم «الأعمدة والصفوف» أعلاه.
- **لا خاصية `selectedRows`.** فالمكوّن يعلن `update:selectedRows` وحدها في `emits`، فالربط المدعوم `v-model:selectedRows`؛ وزوج `selectedRows` / `onUpdate:selectedRows` الحرفي يفشل في التحقّق النوعي بـ `TS2322` (مجرَّب على مثال هذه الصفحة نفسه).

## إمكانية الوصول

- الجدول `<table>` حقيقي بـ `<thead>` / `<tbody>`، فتُعلَن ترويسات الأعمدة لكل عمود. و`caption` تصير `<caption>` (بتنسيق للقارئ الشاشة وحده) وهي الاسم المقصود لجدول لا عنوان لصفحته المضيفة.
- والترويسة القابلة للترتيب `<th>` قابلة للنقر بلا `aria-sort` في أي من الشكلين: فالاتجاه الحالي يحمله الرمز (`ChevronUp`، مدوَّراً عند التنازلي) وصنف `hk-table-header-sorted`. ولا شيء يُعلَن عن التغيّر — فالترويسة ليست زراً ولا حالة ضغط — فجدول يُرتَّب على الخادم ينبغي أن يبلّغ بترتيبه نصاً (سطر تعليق، أو صف حالة) بدل الاعتماد على السهم.
- ومربّعات الاختيار حقول أصلية داخل `<label>`s، فمربّع الترويسة ومربّعات الصفوف يُوصل إليهما ويُقلبان كأي مربّع اختيار. ويضيف النظير `aria-checked="mixed"` للحالة الجزئية؛ ومربّع ترويسة Vue ثنائي، فالتحديد الجزئي يُقرأ غير محدَّد هناك.
- والعمود الرمزي وحده يأخذ اسمه الذي يمكن الوصول إليه من `headerLabel` (في Vue وحده — فـ `TableColumn` في النظير لا حقل له، فعنوان فارغ ترويسة بلا اسم حقاً هناك). وترويسة عمود ⋯ `sr-only` باسم "Row actions" على الجانبين، وترويسة عمود السحب `aria-hidden`.
- ومقبض السحب قابل للتركيز (`tabindex="0"`، و`role="button"`)، مسمّى "Reorder …" من أول خلية في الصف، ويعلن `aria-keyshortcuts="ArrowUp ArrowDown"`. وما دام ترتيب نشطاً فهو `aria-disabled` ويرفض المؤشر والمفاتيح معاً، فتُعلَن الحالة الخاملة بدل أن تسكت.
- والنسخ بالنقر تحسين على الوجهين، ويحتاج العلم الذي يُفعّله: فـ Vue تُفعّل `copyCells` افتراضياً وتعلّم الخلية الناسخة مؤشر `pointer` وتلميح `title` مترجماً؛ ومفتاح `copy_cells` في النظير **مطفأ** افتراضياً (فوقت تشغيل حافظة غير موصول)، فجدول Rust لا ينسخ شيئاً إطلاقاً إلى أن يضبطه المضيف — ثم تظهر `data-copy-cells` وعلامة الخلية وتلميح `title` معاً ببعبارة Vue الشرطية نفسها. والأبناء التفاعليون يحفظون تنشيطهم على الوجهين، فزر داخل خلية منسوخة ما زال زراً.
- والغلاف صندوق `overflow-x: auto`: وهو ليس منطقة تمرير قابلة للتركيز بذاته، فالتمرير اللوحي يبلغه عبر خلية مركَّزة لا كمحطة تبويب. وشريط التمرير التراكبي في شكل Vue مظهر سحب بالمؤشر فوق ذلك.

## المكوّنات ذات الصلة

- [HkEditableTable](./editable-table.md) — الجدول نفسه بمحررات وعمود إزالة وتحقّق لكل صف.
- [HkCardList](./card-list.md) — سجلات تُقرأ صفوفاً أفضل من أعمدة.
- [HkFilterBar](./filter-bar.md) — حبّات التصفية فوق سجل.
- [HkScrollProgressDock](./scroll-progress-dock.md) — الحبّة المتمرّرة التي تعدّ قائمة طويلة.
