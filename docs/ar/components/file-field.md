---
title: FileField حقل ملف
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# FileField حقل ملف

`HkFileField` هو حقل إدخال الملف المرئي: تعليق، وصندوق مؤطَّر، وزر يقول ما يفعله الضغط عليه (رمز ملف-زائد مع النص النائب أو التحديد الحالي)، وزر محو متى اختير شيء، وسطر الرسالة تحت الصندوق، وفي الوضع المحلي حقل `<input type="file">` الأصلي المخفي الخاص به. ولم يعد المضيفون يصيّرون حقل ملف عارياً مجدداً

- `modelValue` قائمة بالملفات المنتقاة، فالحقل واحد سواء جاز مدخل واحد أو عديدة (`multiple`). وكل مدخل يحمل `name`، وفي الوضع البعيد مساراً بعيداً `path`؛ والمدخل في Vue يحمل أيضاً كائن `File` الخاص بالمتصفح حين أُنتقي محلياً.
- الحقل يسمّي التحديد ولا ينقله: فVue تسلّمك كائنات `File`، وFileUpload (القديم، انظر [File Upload (legacy)](./file-upload.md)) يرسم منطقة نقر/إفلات متقطّعة، وسلسلة مسار يستطيع المشغّل كتابتها أيضاً مكانها [HkFilePickerField](./file-picker-field.md).
- ولشجرة أدلّة على نظام الملفات البعيد، يركّب الوضع البعيد للحقل [HkFileBrowserDialog](./file-browser-dialog.md) بنفسه.

## الاستيراد

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية، `FileField(FileFieldProps { … })`. ويجوز حذف كل خاصية داخل `rsx!`، والافتراضيات المحذوفة تطابق افتراضيات Vue: لا تحديد، و`mode: FileFieldMode::Local`، و`multiple: false`. والتحديد مُتحكَّم به في الجانبين — فVue تُطلق `update:modelValue` والنظير ينادي `on_files` — وضغطة الزناد قناة منفصلة، `on_pick` في Rust. `[D]` وترويسة النظير تقولها صراحةً: Vue تفتح منتقيها الخاص (نداء `click()` على الحقل الأصلي، أو حواراً مركَّباً داخلياً)، والنظير لا يستطيع، فزناد Rust لا يبلّغ إلا عن الضغطة وعلى المضيف فتح أي منتقٍ لديه.

## الوضع المحلي: المنتقي الأصلي وملخّص التحديد

في وضع `local` تنادي الضغطة `click()` على `<input type="file">` الخاص بالحقل، الذي يحتفظ به المكوّن داخل الصندوق. والحقل `tabindex="-1"` و`aria-hidden="true"`، فلا تحطّ عليه التقنيات المساعدة ولا ترتيب Tab أبداً؛ والزناد المرئي هو الأداة. وحين يصل التغيير، تُسقط Vue `input.files` على مداخل (`name` و`size` و`file`)، وتحتفظ بالأول ما لم تكن `multiple`، وتعيد ضبط قيمة الحقل كي يُطلق اختيار الملف نفسه مرتين ثانيةً.

نص الزناد هو النص النائب ما دام لا شيء منتقى وملخّصاً مختصراً بعده: اسم واحد كما هو، وعدة أسماء كـ`first +N`. و`accept` تذهب مباشرةً إلى الحقل الأصلي — مرشّح المتصفح نفسه، والمكوّن لا يرشّح شيئاً.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

بطاقة Rust إطار جامد: لا شيء عليها يعمل، ونص الزناد هو النص العادي للخصائص الحالية مع تنسيق الورقة.

حقل حالة الفراغ على اليسار ليس خللاً — فالإطار الجامد لا حدث تغيير لديه يبلّغ عنه. `[D]` وفي النظير يبلّغ حدث `change` على الحقل الأصلي عن سلسلة المسار المزيّف التي يبنيها المتصفح لا عن قائمة `File` — و`picked_files_from_change_value` تستعيد الأسماء الطرفية (`C:\fakepath\a.csv` → `a.csv`، والمداخل الموصولة بفواصل تُفصَّل) وتُسقط الحجم والمسار اللذين لا تراهما. أما Vue فتقرأ `input.files` وتحتفظ بكليهما.

## المسارات البعيدة والحالات وسطر الرسالة

`mode="remote"` تغيّر ثلاثة أشياء في Vue: يكتسب الزناد `aria-haspopup="dialog"`، وينقلب النص النائب إلى النص البعيد، ويفتح الضغط [HkFileBrowserDialog](./file-browser-dialog.md) فوق `adapter` الخاصة بك مزروعاً بـ`quickLinks` و`initialPath` و`dialogTitle`. ويصير `confirm` الخاص بالحوار تحديد الحقل الجديد `{ name, path, size }`، والمحو الخارجي (إعادة ضبط نموذج يكتب `[]`) يغلق الحوار أيضاً. والحقل البعيد بلا `adapter` خامل بقصد — فالضغطة لا تفعل شيئاً بدل أن تفتح حواراً لا يستطيع السرد.

تُعتّم `disabled` الصندوق، وتعطّل الزناد والحقل الأصلي، وتنزع زر المحو. و`error` تصبغ الصندوق أحمر وتحلّ محل `hint` في سطر الرسالة؛ والسلسلة الفارغة في أي منهما لا تصيّر سطراً البتة. و`required` تُلحق `*` بالتعليق وتُظهر `required` على عنصر التحكم.

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## التفاعل

تحفظ بطاقة Vue التحديد في `ref` وتجيب القناتين: فالانتقاء يكتب المداخل عائدة، وزر المحو يُطلق القائمة الفارغة. والفقرة تحت الحقل قراءة صريحة للمرجع نفسه، فتُظهر البطاقة أن الخاصية المُتحكَّم بها هي الحالة الوحيدة فعلاً — والمكوّن لا يحفظ أي حالة خاصة به.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**الخصائص** — `FileField`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->

قناة Rust بالشكل نفسه: `on_files` تتلقّى التحديد التالي (تغييراً أصلياً، أو القائمة الفارغة من زر المحو) و`on_pick` تتلقّى الضغطة. والإطار الجامد لا ينفّذ أياً منهما، فيقرأ مضيف Rust `model_value` حقيقةً ويكتب الاستدعاءين العكسيين في حالته. وواحد منهما وحده يجوز أن يكتب: فالنظير لا يحفظ شيئاً، فالمضيف الذي يتجاهل الاستدعاء العكسي يُظهر التحديد المتقادم إلى الأبد.

خلل في الشيفرة جدير بالمعرفة قبل توصيل الزناد: زر المحو في النظير هو `IconButton` المشترك، الذي يصيّر `<button>` الخاصة به، وفئة `hk-file-clear` تُسلَّم إلى ذلك العنصر الداخلي. فأداة المحو تصل ملفوفة (`span.hk-icon-button-icon > .hk-file-clear`) لا زر الصندوق الشقيق الذي تصيّره Vue، فقاعدة `.hk-file-box > .hk-file-clear` الخاصة بك لن تطابقها.

وثانٍ أصغر: علامات الحالة الحاضرة تُكتب **قيم** سمات لا قيماً منطقية عارية: فالمُصيّر يكتب المفتاح في خانة القيمة، فيقرأ الترميز `data-filled="data-filled"` حيث تكتب Vue `data-filled` بلا قيمة. ومحدِّدات الحضور (`[data-filled]`) تطابق الحالتين؛ أما قاعدة مكتوبة على قيمة محدّدة فلا.

## إمكانية الوصول

- التعليق `<label>` حقيقي مربوط بالزناد: فVue تولّد المعرّف بـ`useId()` حين تُغفل `id`، فيعمل `label` مع `for` دون عناء. `[D]` أما النظير فيكتب `for` فقط حين تمرّر `id` — فمرّر واحداً كلما وجب ربط تعليق بزناده برمجياً.
- الزناد `<button type="button">` مسمّى بنصه (النص النائب أو ملخّص التحديد)، فالنص المرئي هو الاسم المتاح. و`aria-haspopup="dialog"` لا تُصدر إلا في الوضع البعيد، حيث تفتح الضغطة حواراً فعلاً.
- الحقل الأصلي ليس هدفاً ثانياً: فـ`tabindex="-1"` و`aria-hidden="true"` يُبقيانه خارج ترتيب Tab وخارج شجرة إمكانية الوصول. ومستخدمو لوحة المفاتيح يبلغون الزناد وزر المحو، وكلاهما زر عادي.
- زر المحو هو `HkIconButton` مسمّى بمفتاح i18n `hikari::filePicker.fieldClear` ("Clear selection")؛ وهو حاضر فقط ما دام شيء منتقى والحقل مُمكَّناً.
- `error` نص ظاهر تحت الصندوق لا منطقة حية: اقرنه بـ`aria-describedby` الخاصة بك إن وجب أن ينجو الإعلان من إعادة التصيير، وأبقِ `required` على الحقل كي يُعلَن الشرط.

## المكوّنات ذات الصلة

- [HkFilePickerField](./file-picker-field.md) — الشقيق ذو المسار النصي: الكروم نفسه حول مسار مكتوب.
- [HkFileBrowserDialog](./file-browser-dialog.md) — المتصفّح البعيد الذي يركّبه هذا الحقل في الوضع البعيد.
- [File Upload (legacy)](./file-upload.md) — منطقة الإفلات المتقطّعة القديمة في Rust؛ فضّل هذا الحقل في الشيفرة الجديدة.
- [HkImagePreview](./image-preview.md) — حين يكون الملف المنتقى صورة يلزم معاينتها في مكانها.
- [HkInput](./input.md) — حقل النص العادي بالتعليق وسطر الرسالة نفسيهما.
- [HkSliderField](./slider-field.md) — الصف المؤطَّر الآخر في عائلة الحقول: منزلق حيّ بدل زناد ملف.
