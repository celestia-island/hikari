---
title: جدول قابل للتحرير
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# EditableTable جدول قابل للتحرير

`HkEditableTable` هو صدَف التحرير المباشر **المؤسَّس على** [HkTable](./table.md): تبقى الشبكة وإيقاع الترويسة وتحويم الصف وأشرطة الأقسام وتسجيل التمرير وكل قرار بنيوي أو خاص بإمكانية الوصول في ذلك المكوّن الواحد، ويضيف هذا الصدَف الطبقة القابلة للتحرير فوقه — أي فتحة تصيّر خلية، وأين يقع إجراء الإزالة، وسطر تحقّق واحد لكل صف غير صالح، وشريط إضافة صف تحت الشبكة. ولذلك يصل أي تغيير في داخل `HkTable` إلى الشبكات القابلة للتحرير مجاناً بدل أن يوجب تفرّعها.

إنه **خاص بـ Vue وحده** — لا نظير له في Rust، فلا تحتوي هذه الصفحة على سياجات `hikari rust`؛ فعائلة النظير لا تحمل تنفيذاً ثانياً للشبكة، ومضيف Rust يريد التحرير يؤلّف المحرّرات داخل خلاياه أو يستخدم [Table](./table.md) للقراءة فقط.

وإنه **مُتحكَّم به بالكامل**: الصدَف لا يعدّل `rows` أبداً ولا يعدّل كائن صف أبداً. إنه يُطلق النية (`add` و`remove(row, index)`) ويطبّقها المضيف على مصفوفته التفاعلية الخاصة؛ والتحقّق دالة نقية يناديها الصدَف في كل عملية تصيير. وهذا ما يُبقي أكوام التراجع ومسوّدات الخادم وحُرّاس التغييرات غير المحفوظة ممكنة — وهو سبب أن تحرير خلية هو محرّرك *أنت* يطلق إلى بياناتك *أنت*، والصدَف لا يوفّر إلا المكان وتوصيف إمكانية الوصول.

- حين تكون الصفوف للقراءة فقط والمهمة هي التصفّح أو التحديد الجماعي، استخدم [HkTable](./table.md) مباشرةً — فهو أيضاً يحمل الميزات التي لا يعيد هذا الصدَف كشفها بقرار مقصود (الفرز والسحب والتحديد).
- حين يُقرأ كل سجل أفضل صفاً من عنوان وعنوان فرعي وأدوات لاحقة لا شبكة من الأعمدة، استخدم [HkCardList](./card-list.md).
- أدوات الإضافة والإزالة هنا أزرار أيقونات عارية؛ وإجراء "إنشاء" على مستوى الصفحة مكانه [HkButton](./button.md) في كروم الصفحة.

## الاستيراد

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## الأعمدة والصفوف وتعاقد الفتحات

شكل العمود نسخة مختصرة من شكل عمود `HkTable`: `key` و`title`، واختيارياً `width` و`align` و`headerLabel` (الاسم المخصّص لقارئ الشاشة في عمود يجري رسمه برمز). أما رايات الفرز والسحب والتحديد فلا تُعاد كشفها — فالصدَف لا يمرّرها.

تأتي خلايا الشبكة من **أزواج فتحات**، زوج واحد لكل مفتاح عمود:

- `cell-<key>` — **عرض** ذلك العمود. وإن أُغفل، ترك الصدَف لـ`HkTable` أن يصيّر `row[key]` نصاً.
- `edit-<key>` — **المحرّر**: أي عنصر يملكه المضيف (حقل إدخال خاص به، أو قائمة اختيار خاصة به، أو `contenteditable` عادياً). والمحرّر يغلب فتحة العرض **ما دام الجدول مُمكَّناً**؛ ومع ضبط `disabled` يعود الصدَف إلى فتحة العرض، فتحوّل راية `disabled` واحدة الشبكة كلها إلى شبكة للقراءة فقط من غير أن يعيد المضيف ربط أي فتحة.
- `row-error` — سطر رسالة واحد للصف غير الصالح.

تتلقى فتحتا الخلية الحمولة نفسها، `{ row, value, index, error, errorId, disabled }`. و`index` هو موضع **العرض** بدءاً من الصفر (المؤشّر نفسه الذي يستخدمه الصدَف في بحثه الخاص عن الصف)، و`error` هو رسالة ذلك الصف أو `null`، و`errorId` هو معرّف سطر الخطأ المُصيَّر — `null` حين يكون الصف سليماً، فيربطه المحرّر بـ`aria-describedby` فقط حين يكون هناك ما يُقرأ.

`rowKey` مطلوبة: فهي هوية الصف لمفاتيح الشبكة ولأسطر الخطأ. والصف الذي يغيب حقله `rowKey` يعود إلى مؤشّر عرضه، تماماً كما يفعل `HkTable`.

تُعطى الخلايا فتحات، ودالة الفتحة تتلقى العمود مفتاحاً لكائنها، فيُكتب الاسم مفتاحاً بين علامتي اقتباس: `v-slots={{ "edit-name": … }}`. ومن غير أي `cell-<key>` أو `edit-<key>` لعمود، يبقى ذلك العمود خلية النص الخاصة بـ`HkTable`.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

ثمة تفصيلان جديران بالقراءة من تلك البطاقة: الصف الثاني يبدأ باسم فارغ، فسطر رسالته تحت الشبكة **قبل** أن يلمسه أحد — فحقل مطلوب في صف موجود سابقاً غير صالح من أول رسم، ولهذا يسمّي السطر الافتراضي الصف ("الصف 2: …"). كما أن `canRemove` يعيد `false` متى بقي صف واحد، فيُصيَّر زر سلة المهملات في الصف الأخير معطّلاً بدل أن يختفي.

## أسطر التحقّق ومفتاح القراءة فقط

تُنادى `validate(row, rows)` **لكل صف في كل عملية تصيير**، ولا تُخزَّن مؤقتاً بين التغييرات أبداً: فالمضيف الذي يعدّل حقلاً متداخلاً في مكانه (عبر `v-model` على `row.email`) يحصل مع ذلك على رسائل طازجة، لأن هوية المصفوفة هي الحقيقة. ونتيجة `null` أو سلسلة فارغة أو غير سلسلة تُعدّ سليمة؛ وأي شيء آخر غير صالح.

يملك الصدَف *أين* تذهب الرسائل و*أي معرّفات تحمل*، لا صياغتها. كل صف غير صالح يحصل على `<li>` واحد في منطقة حيّة مؤدّبة تحت الشبكة، مفتاحها هوية الصف وموسومة بالمعرّف المعطى للخلايا بوصفه `errorId`؛ والنص الافتراضي هو "الصف N: الرسالة" المترجَم (بدءاً من واحد، فالصف الأول هو "الصف 1")، وتستبدله فتحة `row-error` بنص المضيف الخاص. كما يحمل غلاف زر الإزالة السمة `data-row-invalid` لذلك الصف، فيستطيع ورقة أنماط تلوين الخلية اللاحقة — أما الشبكة نفسها فلا طلاء لديها للصفوف غير الصالحة.

`disabled` مفتاح واحد للشبكة كلها: كل فتحة محرّر تعود إلى فتحة عرضها، وتصير أزرار الإزالة وشريط الإضافة خاملة، ويحمل الجذر السمة `data-disabled`. ولا حاجة إلى إعادة ربط أي فتحة.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

تلك الشبكة معطّلة من طرف إلى طرف، ومع ذلك تُظهر كل ما يحتاجه القارئ: تُصيَّر المحرّرات في حالتها المعطّلة، ويعلن `DATABASE_URL` سطر تحقّقه الخاص (معاد كتابته بواسطة فتحة `row-error`)، وشريط الإضافة وأزرار الإزالة موجودة لكنها خاملة. لاحظ شكل الصفوف هنا — فـ`value` هي الخلية التي يعدّلها المضيف عادةً، فاحتفظ بفتحة عرض إلى جانب المحرّر: الشبكة التي تخلو من `cell-value` تعود إلى `row[key]` نصاً عادياً من HkTable في *أي* وقت، وهذا الاحتياط يفقد كل تنسيق أضافته فتحة العرض.

## الإضافة والإزالة والعمود اللاحق

يُصيَّر `canAdd` فعل الإضافة القياسي تحت الشبكة — زر أيقونة زائد شبحي بحجم 24px (الاسم المتاح من addLabel)؛ والضغط عليه يُطلق `add` بلا حمولة، فيضيف المضيف صف مسوّدته الخاص. أما `canRemove` فهي **بوّابة لكل صف**: مجرد توفيرها يصيّر عموداً لاحقاً تركيبياً (عرضه 48px، محاذى لليمين، رأسه وسم "إجراءات الصف" مخصّص لقارئ الشاشة)، ويحصل كل صف على زر سلة مهملات شبحّي ما لم تعِد البوّابة `false` له. وزر الإزالة معطّل ما دام الجدول كله معطّلاً، ويوقف انتشار الحدث كي لا ترى طبقة النسخ في `HkTable` ولا معالجات الصفوف الضغطة أبداً، ويُطلق `remove(row, index)` بالصف الذي صُيِّر لأجله — فيستطيع المضيف الترشيح بالهوية بدل الثقة بالمؤشّر.

`addLabel` و`emptyText` و`caption` والسلاسل الافتراضية مترجَمة عبر جدول i18n الخاص بالمكتبة (`hikari::editableTable.*`)؛ وتمرير `emptyText` هو سبيل الشبكة إلى قول شيء أدقّ من "لا صفوف بعد".

كما يُظهر المثال الثالث دورة حياة الصدَف نفسه: الشبكة الفارغة تحتفظ بترويسة، فحالة الفراغ خلية لا سطح فارغ.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

ما زالت البطاقة الفارغة تحمل ترويستها وتعليقها؛ والضغط على شريط الإضافة يضع صف مسوّدة يرفع عنوانه الفارغ سطر التحقّق فوراً، ومن غير بوّابة `canRemove` ليس للشبكة عمود لاحق البتة — فأداة الإزالة اختيارية لا افتراضية.

## إمكانية الوصول

- الشبكة هي `HkTable`، فدلالاتها دلالات الجدول: `<table>` حقيقي بترويسة `<thead>` واحدة، وعناوين أعمدة لكل عمود، و`caption` المخصّص لقارئ الشاشة اسماً للجدول. والشبكة الفارغة تصيّر مع ذلك صف ترويستها إضافةً إلى خلية "لا صفوف"، التي يملؤها الصدَف بـ`emptyText` لا بالافتراضي الخاص بـHkTable.
- رسالة كل صف غير صالح هي `<li>` داخل منطقة `aria-live="polite"` تحت الشبكة، وكل واحدة تحمل المعرّف المولَّد المُعطى لفتحات الخلية بوصفه `errorId`. اربط ذلك المعرّف بـ`aria-describedby` الخاصة بالمحرّر فيسمع مستخدم قارئ الشاشة الرسالة مع الحقل لا بعد مغادرته فقط. والمعرّف `null` في الصف السليم، فاربطه شرطياً.
- زر الإزالة اللاحق اسمه المتاح "`Remove row` + رقم الصف بدءاً من واحد"، وخلية ترويسة العمود اللاحق تحمل "Row actions" في `aria-label` (بلا نص ظاهر) — فأداة الإزالة مسمّاة في الاتجاهين.
- فعل الإضافة هو زر الأيقونة الزائد الشبحي القياسي بحجم 24px موسوم بـ`addLabel` ("إضافة صف" مترجَم افتراضياً)، فهو بلوغه بالترتيب الطبيعي لمفتاح Tab بعد الشبكة ويعلن ما يضيفه.
- `disabled` ليست حالة بصرية فقط: المحرّرات تزول (تحلّ فتحات العرض محلها)، وتحمل أزرار الإزالة سمة `disabled` الأصلية فتخرج من ترتيب Tab، وكذلك يفعل زر الإضافة. لا تعطّل شبكة للتعبير عن "غير قابلة للتحرير بعد" لصف واحد — استخدم حالة محرّر الصف نفسه بدلاً من ذلك.

## المكوّنات ذات الصلة

- [HkTable](./table.md) — الشبكة التي يؤلّف عليها هذا الصدَف؛ الفرز والسحب والتحديد وإجراءات الصفوف تسكن هناك.
- [HkInput](./input.md) — المحرّر الذي تستخدمه معظم الخلايا، بتوصيله الخاص للتسمية والتلميح والخطأ.
- [HkButton](./button.md) — إجراء الإنشاء على مستوى الصفحة الذي ليس شريط الإضافة.
- [HkCardList](./card-list.md) — البديل المصفوفي للسجلات التي تُقرأ أفضل أسطراً لا أعمدة.
