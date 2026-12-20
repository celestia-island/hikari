---
title: جدول البيانات
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkDataTable
---

# جدول البيانات

`HkDataTable` هو شبكة الحقول ذات الأنواع — شكل Feishu/Airtable — **مركَّبة على** [HkTable](./table.md) لا منسوخة منه. تأتي الأعمدة من نموذج الحقول (`HkDataField`: نص، رقم، اختيار، اختيار متعدد، تاريخ، منطقي، حالة، صيغة، علاقة)، والصفوف سجلات ذات معرّف ثابت، وتُعنوَن الخلايا بمفتاح الحقل. تبقى الشبكة (إيقاع الرأس، أشرطة الأقسام، تسجيل التمرير، إمكانية الوصول) في HkTable؛ ويضيف هذا المكوّن رأس الحقل (slot باسم `header-<key>`)، وعرض الخلية بالنوع (`cell-<key>`)، والفرز، والتحرير، ووصلات الصيغة/العلاقة.

إنه **لـ Vue فقط** — لا نظير له في Rust، لذا لا تحمل هذه الصفحة أسوار `hikari rust`. طبقة البيانات مجموعة دوال صرفة في `HkDataTable.ops.ts` (فرز، ترشيح، بحث، تحويل، CSV، تجميع، ترقيم صفحات، ملخصات، نافذة إظهار جزئي، مساعدات العلاقة)؛ والمكوّن قشرة رقيقة فوقها.

### الحقول ذات الأنواع

- تُعرض `text` / `date` / `select` / `status` / `multi-select` كنص؛ والمحرر حقل نص (الاختيار المتعدد يُقسَّم على الفواصل، وselect/status يُقلَّمان).
- يعرض `number` الرقم ويُحرَّر بحقل رقمي؛ الإدخال غير القابل للتحليل يبقى النص الخام بدل أن يصير صفرًا بصمت.
- يعرض `boolean` علامة صح عند الصدق ويُحرَّر بقيمة صدق/كذب محوَّلة.
- يعرض `formula` القيمة المحسوبة ولا يُحرَّر أبدًا.
- يعرض `relation` عبر خطاف المضيف أو معرّفات الهدف الخامة ؛ وتحت `editable` يُحرَّر كنص عادي (معرّفات الهدف بفواصل) — والمضيف الذي يريد منتقيًا يوفر slot `cell-<key>` الخاص به.

### الفرز والبحث والترشيح

كل خلية رأس تحمل عنصر فرز يدور تصاعدي ← تنازلي ← إيقاف ويطلق `sort-change`. و`search` مطابقة نص جزئي عبر الخلايا؛ و`filters` يربط مفاتيح الحقول بقيم متوقعة (تطابق تام لـ select / status / boolean، ونص جزئي متجاهل لحالة الأحرف فيما عداها). كلاهما props — والمكوّن لا يملك شريط أدوات.

### الصيغ

يحمل حقل `formula` نص التعبير الذي يقيّمه محرك hikari-wasm-formula عبر `useFormula`. تُعالج السجلات دفعةً عبر `evalFormulaBatch` وتُسقَط على مجال قيم المحرك بواسطة `toFormulaCells` (المصفوفات تُدمج بفواصل، والكائنات تُقرأ فراغًا). خطأ المحرك يلوّن الخلية بلون تحذيري ويضع `code` / `detail` في title.

### العلاقات

تخزّن خلية العلاقة معرّف السجل الهدف فقط. والمكوّن لا يحلّ جدولًا آخر أبدًا: مرّر `relationDisplay(field, value)` ليقوم المضيف ببحثه الخاص؛ وبدونه تُدمج المعرّفات الخامة بفواصل.

### التحرير

**مضبوط بالكامل**: انقر نقرًا مزدوجًا على خلية، وEnter أو فقدان التركيز يثبّت، وEscape يلغي. يطلق المكوّن `update:records` (مصفوفة جديدة) و`cell-change` ولا يعدّل مصفوفة المضيف أبدًا — والمضيف الذي يتجاهل `update:records` يحتفظ بالقيمة القديمة.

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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
