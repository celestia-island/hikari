---
title: جدول البيانات
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# جدول البيانات

`HkDataTable` هو شبكة الحقول ذات الأنواع — شكل Feishu/Airtable — **مركَّبة على** [HkTable](./table.md) لا منسوخة منه. تأتي الأعمدة من نموذج الحقول (`HkDataField`: نص، رقم، اختيار، اختيار متعدد، تاريخ، منطقي، حالة، صيغة، علاقة)، والصفوف سجلات ذات معرّف ثابت، وتُعنوَن الخلايا بمفتاح الحقل. تبقى الشبكة (إيقاع الرأس، أشرطة الأقسام، تسجيل التمرير، إمكانية الوصول) في HkTable؛ ويضيف هذا المكوّن رأس الحقل (slot باسم `header-<key>`)، وعرض الخلية بالنوع (`cell-<key>`)، والفرز، والتحرير، ووصلات الصيغة/العلاقة.

جانب Rust هو **مرآة للقراءة فقط** مركَّبة على Rust `Table`: تعرض السجلات ذات الأنواع بنفس رؤوس الرموز النوعية، بالترتيب الذي يسلّمه المضيف. لا تقيّم الصيغ أبدًا (خلية الصيغة تعرض القيمة التي حسبها المضيف مسبقًا) ولا تحمل تحريرًا ولا فرزًا ولا بحثًا ولا ترشيحًا — فهذه في مكوّن Vue. طبقة البيانات مجموعة دوال صرفة في `HkDataTable.ops.ts`. يوصّل مكوّن Vue مساعدات الفرز والترشيح والبحث والتحويل وإسقاط الصيغة، إضافةً إلى التجميع (`groupBy`) وترقيم الصفحات (`pageSize` / `page`) وملخصات الأعمدة (`summaries`) ونافذة إظهار جزئي بارتفاع صف ثابت (`virtual`). مساعدات CSV وحدها تبقى على جانب المضيف — لا شريط أدوات للاستيراد/التصدير.

## البدء
يحتاج الجدول إلى نموذج حقول وقائمة سجلات. التحرير مضبوط: `records` ملك للمضيف وهو يطبّق `update:records` (وإن تجاهله بقيت الخلية على قيمتها القديمة).

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## الحقول ذات الأنواع

الأقسام الثلاثة أدناه تصف مكوّن **Vue**. مرآة Rust تعرض نفس الخلايا لكنها لا تحمل أي سلوك تحرير أو فرز أو بحث أو ترشيح — لحدودها راجع «مرآة Rust» أدناه.

- تُعرض `text` / `date` / `select` / `status` / `multi-select` كنص؛ والمحرر حقل نص (الاختيار المتعدد يُقسَّم على الفواصل، وselect/status يُقلَّمان).
- يعرض `number` الرقم ويُحرَّر بحقل رقمي؛ الإدخال غير القابل للتحليل يبقى النص الخام بدل أن يصير صفرًا بصمت.
- يعرض `boolean` علامة صح عند الصدق ويُحرَّر بقيمة صدق/كذب محوَّلة.
- يعرض `formula` القيمة المحسوبة ولا يُحرَّر أبدًا.
- يعرض `relation` عبر خطاف المضيف أو معرّفات الهدف الخامة ؛ وتحت `editable` يُحرَّر كنص عادي (معرّفات الهدف بفواصل) — والمضيف الذي يريد منتقيًا يوفر slot `cell-<key>` الخاص به.

ويمكن للحقل أن يحمل أيضًا `width` (أي طول CSS) و`align` (`"left" | "center" | "right"`). كلاهما ينتقل مباشرة إلى نموذج الأعمدة في الجدول، فيمكن جعل عمود رقمي ضيقًا ومحاذى إلى اليمين دون ورقة أنماط من المستهلك؛ وغياب `width` يجعل العمود يقيس نفسه بحسب محتواه.

## الفرز والبحث والترشيح

كل خلية رأس تحمل عنصر فرز يدور تصاعدي ← تنازلي ← إيقاف ويطلق `sort-change` (يُبلّغ العمود الرئيسي في المكدّس). وعند عدم تمرير أي من خاصيتي الفرز يبقى الجدول أحادي العمود: العمود الجديد **يستبدل** العمود النشط.

`defaultSort` يزرع مكدّس أولوية غير متحكَّم به من `{ field, direction }` (`index 0` هو الرئيسي) وينقل الجدول إلى فرز متعدد الأعمدة؛ و`multiSort` هو الشكل المتحكَّم به (`v-model:multiSort`) فتملك المضيف المصفوفة وتتلقى `update:multiSort`. ويُطبَّق المكدّس كله معجميًا: كل رأس يحفظ دورته تصاعدي ← تنازلي ← إيقاف دون محو الأعمدة الأخرى، و`sorts-change` يُبلّغ المكدّس كاملًا بعد كل تبديل. و`search` مطابقة نص جزئي عبر الخلايا؛ و`filters` يربط مفاتيح الحقول بقيم متوقعة (تطابق تام لـ select / status / boolean، ونص جزئي متجاهل لحالة الأحرف فيما عداها). وكلها props — والمكوّن لا يملك شريط أدوات.

## التجميع والصفحات والجداول الكبيرة

يضع `groupBy` الصفوف تحت أشرطة بعنوان ذلك الحقل (تُجمَّع حسب القيمة **المعروضة** — نتيجة الصيغة أو نص العلاقة، وهي القيمة نفسها التي يقرأها البحث والترشيح والفرز؛ وعنوان الشريط هو تلك القيمة، بترتيب أول ظهور). ويرسم `pageSize` مع `page` (`v-model:page`) مُرقِّم صفحات أسفل الشبكة؛ الصفحة ملك المضيف وهو يتلقى `update:page`. ويأخذ `virtual` القيمة `{ height, rowHeight, overscan }`: الارتفاع الموجب يجعل الجدول منفذ تمرير خاصًا ذا ارتفاع ثابت، ولا تُرسم إلا الشريحة المرئية بين فسحات. و`groupBy` يُطفئ تلك **النافذة** فقط لا منفذ التمرير: فالجدول المجمَّع يحتفظ بمنفذ التمرير نفسه ذي الارتفاع الثابت ويرسم كل الصفوف المجمَّعة، لأن شريط القسم يجب أن يبقى ملتصقًا بصفوفه. و`scrollDock` يركّب [HkScrollProgressDock](./scroll-progress-dock.md) فوق ذلك المنفذ (حبّته تعدّ الصفوف المحمَّلة — أو الصفوف المرئية فقط بينما قسم مطوي يُخفي صفوفاً) ويتركه يتولى شجرة الجدول الفرعية حتى تحت ميناء هيكل المستند. ويخصص `summaries` وضعًا للحقول الرقمية ويرسم صف تذييل على كل صفوف ما تركته عملية البحث والترشيح (كل الصفحات)؛ وفتحة `footer-<key>` تستبدل خلية واحدة. `collapsibleSections` و`collapsedSections` (`v-model:collapsedSections`) و`defaultCollapsedSections` و`sectionCells` تُمرَّر إلى HkTable، وكذلك فتحات `section` / `band-label` / `section-<key>`؛ وتُعاد بثّ `update:collapsedSections` و`section-toggle`.

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

يُطلق `visible-range` (`{ r1, r2 }`، صفوف عامة) عندما تعرض نافذة افتراضية نطاق صفوف **جديدًا**؛ التمرير داخل النطاق نفسه لا يُطلق شيئًا، والنافذة الفارغة لا تُطلق شيئًا. وهو مستقل عن `rangeSelect`: يخدم مضيفًا يجلب ورقة كبيرة عند الطلب ليحمّل النطاق المذكور مسبقًا.

## الصيغ

يحمل حقل `formula` نص التعبير الذي يقيّمه محرك hikari-wasm-formula عبر `useFormula`. تُعالج السجلات دفعةً عبر `evalFormulaBatch` وتُسقَط على مجال قيم المحرك بواسطة `toFormulaCells` (المصفوفات تُدمج بفواصل، والكائنات تُقرأ فراغًا). خطأ المحرك يلوّن الخلية بلون تحذيري ويضع `code` / `detail` في title.

## مرآة Rust

`DataTable` على Rust للقراءة فقط تُركَّب على Rust `Table`: سجلات ذات أنواع، نفس رؤوس الرموز النوعية، بالترتيب المعطى. خلية الصيغة تعرض القيمة التي حسبها المضيف مسبقًا؛ وخلية العلاقة تصل معرّفاتها (أو شرطة طويلة عندما لا يكون لها أعضاء)؛ والقيمة المنطقية تخرج الكلمة المترجمة. لا تحرير ولا فرز ولا بحث ولا ترشيح في هذا الجانب — رتّب السجلات قبل تسليمها.

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## العلاقات

تخزّن خلية العلاقة معرّف السجل الهدف فقط. والمكوّن لا يحلّ جدولًا آخر أبدًا: مرّر `relationDisplay(field, value)` ليقوم المضيف ببحثه الخاص؛ وبدونه تُدمج المعرّفات الخامة بفواصل.

## التحرير

**مضبوط بالكامل**: انقر نقرًا مزدوجًا على خلية (أو ركّز عليها واضغط Enter / F2)، وEnter أو فقدان التركيز يثبّت، وEscape يلغي. يأخذ المحرر التركيز لحظة فتحه. يستهلك المحرر Enter وEscape — فلا يُرسل نموذج المضيف حول الجدول ولا يُغلق حوار محيط. يطلق المكوّن `update:records` (مصفوفة جديدة) و`cell-change` ولا يعدّل مصفوفة المضيف أبدًا — والمضيف الذي يتجاهل `update:records` يحتفظ بالقيمة القديمة. النسخ سطحي: السجل المعدَّل وخلاياه `cells` كائنات جديدة، والسجلات الأخرى تحتفظ بمراجعها، والمصفوفات المتداخلة مشتركة.

## تحديد النطاق

يحوّل `rangeSelect` الشبكة إلى أداة تحديد نطاق كي يعيد المضيف تعيين التحديد إلى إحداثياته الخاصة (ملاحظة جدول على `Sheet1!B2:D5` مثلًا). مرّر `{ mode }` حيث `mode` هو `cells` أو `rows` أو `cols` أو `any`؛ يُبلَّغ التحديد عبر `v-model:range` بصيغة `HkDataRange` — `{ r1, c1, r2, c2, kind }`، شامل ومُطبَّع، في **فضاء فهرس العرض**: الصفوف عبر كل الصفحات بالترتيب بعد الفرز والتصفية، والأعمدة بترتيب `fields`. الضغط على خلية يثبّت مستطيلًا يوسّعه السحب — السحب الذي يخرج من الجدول يُستأنف عندما يعود المؤشر، والافلات في أي مكان ينهي الإيماءة؛ Shift+ضغط على ترويسة يحدد أعمدة كاملة (الضغط العادي يفرز، واختيار العمود لا يفرز أبدًا)؛ والضغط على شريط رأس الصف — يظهر عندما يمكن تحديد الصفوف — يحدد صفوفًا كاملة. Shift+ضغط على خلية يوسّع من المرساة الحالية. خلية المرساة تأخذ التركيز: الأسهم تحرّكها، Shift+أسهم توسّع المستطيل، Escape يمسح؛ الصفوف والأعمدة تُحدد بالمؤشر. النقر المزدوج على خلية قابلة للتحرير يحتفظ بمعناه. المضيف الذي يفرز أو يصفّي بنفسه يمسح التحديد. في جدول مقسّم إلى صفحات أو بنافذة، تتجاوز حركة لوحة المفاتيح الصفوف المرسومة فتقلب الصفحة (`update:page` — يطبّقها المضيف) أو تمرّر النافذة قبل أن تأخذ المرساة التركيز؛ المضيف الذي يتجاهل `update:page` يبقي التحديد لكن المرساة تبقى غير مرسومة.

## الفتحات والحمولة

فتحة `header-<key>` من المستهلك تستبدل عنصر الفرز الافتراضي وتستلم `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }` — حالة الفرز **الحية لهذا الجدول** (لا يُفعَّل فرز HkTable الخاص هنا أبدًا): `sortKey`/`sortDirection` يتحدثان عن ذلك العمود، بينما `sorts` هو مكدّس الأولوية كله و`sortIndex` موضعه بدءًا من 0 (-1 عندما يكون العمود غير نشط). فتحة `cell-<key>` تستلم `{ row, value, index }` من HkTable حيث `row` هي خلايا السجل مضافًا إليها مفتاح داخلي `__id` (هوية الصف)؛ لذا فإن حقلًا اسمه حرفيًا `__id` محجوز ويُستبدل. يجب أن تكون معرّفات السجلات فريدة وغير فارغة — فهي مفاتيح الصفوف. `colIndex` هو الفهرس داخل `fields`. slot باسم `footer-<key>` من المستهلك يستبدل خلية ملخص واحدة (بحمولة `{ col, colIndex }`)، وكما في HkTable تُرسم صفوف التذييل متى وُجد أي slot تذييل، مع `summaries` أو بدونها.

## إمكانية الوصول

اسم عنصر الفرز مترجم ويعكس حالته (تصاعدي / تنازلي)؛ وعند فرز عدة أعمدة يسمّي كل رأس نشط اتجاهه، ورسم رقم الأولوية زخرفي. خلية منطقية صحيبة أيقونة مع نص مخفي؛ الخلية القابلة للتحرير قابلة للتركيز وتفتح المحرر من لوحة المفاتيح؛ وللمحرر اسم. يُعرض خطأ الصيغة كرسم تحذيري مع `code: detail` في title الخلية (عند التحويم فقط).

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**الخصائص** — `DataTable`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## حدود معروفة
- مساعدات CSV في طبقة البيانات لا في شريط أدوات: المضيف يوصّل استيراده/تصديره بنفسه. السجل الفارغ تمامًا في جدول بعمود واحد لا يعود سليمًا من الرحلة (لا يمكن تمييزه عن سطر فارغ في النص).
