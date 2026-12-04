---
title: FileUpload رفع ملف
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# FileUpload رفع ملف

`FileUpload` سطح قديم في Rust: صندوق إفلات متقطّع الإطار حول `<input type="file">` أصلي شفاف، برمز رفع كبير، وسطر نص، وقائمة اختيارية بالأسماء المنتقاة. وأُبقي كي تظل صفحات Rust القائمة تُبنى — والشيفرة الجديدة يجب أن تلجأ إلى [HkFileField](./file-field.md)، الذي له نظير في Vue وكروم الحقل الكامل.

- لجأ إليه فقط أثناء ترحيل صفحة Rust ترسم هذا الشكل أصلاً. وفي سطح جديد استخدم [HkFileField](./file-field.md): تعليق، وسطر رسالة، وزر محو، والحقل الأصلي المخفي نفسه، بسلوك موثَّق في الجانبين.
- **لا نظير له في Vue**: فـ`HkFileUpload` غير موجود في برميل Vue، فلا مثال TSX حيّاً في هذه الصفحة ولا نصف Vue يُقارَن به مكوّن Rust.
- الأداة تقول "Click or drag file to upload"، لكن نصف النقر وحده حقيقي اليوم — انظر ملاحظة الإفلات أدناه.
- لسلسلة مسار بدل ملف استخدم [HkFilePickerField](./file-picker-field.md).

## الاستيراد

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

المكوّن دالة عادية، `FileUpload(FileUploadProps { … })`، ويجوز حذف كل حقل داخل `rsx!`. وهو لا يأخذ `id` ولا `label` ولا سطر رسالة — فالنص داخل الصندوق هو `upload_text`، وقناتا الإبلاغ الوحيدتان `on_files` و`on_error`.

## الصندوق والنص وقائمة المعاينة

الصندوق هو `.hk-file-upload` (إطار متقطّع بسماكة 2px، وحشو 2rem، ومحتوى متمركز) داخل `.hk-file-upload-wrapper` يأخذ العرض كاملاً؛ و`class` و`style` تُضافان إلى ذلك الغلاف لا إلى الصندوق. والمحتوى `Icon { MdiIcon::Upload }` بمقاس 32، وسطر `upload_text`، — وما دام `show_preview` مطفأة والأسماء مسجَّلة — صف `.hk-file-upload-file` لكل اسم.

`accept` سلسلة عادية على الحقل الأصلي (فارغة افتراضياً، فلا مرشّح)، و`multiple` تُمرَّر إلى الحقل، و`max_size` (10 MB افتراضياً) معلنة في الخصائص لكن لا تُقرأ أبداً: لا شيء في المكوّن يقارن حجماً. والأسماء في المعاينة هي بالضبط ما احتوته قيمة `change` للحقل، مقطّعةً على الفواصل.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

البطاقة إطار جامد، فقائمة المعاينة غائبة: فالأسماء يسجّلها معالج التغيير، واللقطة لا تشغّله أبداً. وما تُظهره البطاقة هو السطر الذي ينتجه النص.

## معدّد الحالة وقناة التقرير

لـ`FileUploadStatus` خمسة متغيّرات — `Idle` (الافتراضي) و`Dragging` و`Uploading` و`Success` و`Error` — وكل واحد يُسقط إلى صنف معدِّل على الصندوق (`.hk-file-upload-dragging` و`-uploading` و`-success` و`-error`). وواحد منه فقط يبلغه المكوّن نفسه أبداً: تغيير غير فارغ يضبط `Success`. أما `Uploading` و`Error` و`on_error` الخاصة بالأصل فسطح معلن لا يكتبه أي مسار شيفرة، فاعاملها غير بلوغة إلى أن يضبطها شيء.

`[D]` **نصف الإفلات أُزيل من هذا المضيف بقصد.** كان المنطقة يربط `dragover` / `dragleave` / `drop`، لكن صمغ المتصفح يوجّه كل حدث `drag*` عبر القناة العامة، التي لا تحمل حمولتها إلا سلسلة النوع — فلم تعمل المعالجات المطبوعة أبداً، و`DataTransfer.files`، المصدر الوحيد للأسماء المُفلَتة، ليس على تلك القناة. وإزالته كانت القرار: فالإبراز الذي يدعو إلى إفلات لا يستطيع الوفاء به يعلن أداة لا يستطيع المكوّن تلبيتها، والافتراضي في المتصفح (الانتقال إلى الملف المُفلَت) أصدق على الأقل. ولهذا `FileUploadStatus::Dragging` وقاعدة `.hk-file-upload-dragging` غير بلوغتين، ولهذا ما زال النص الافتراضي يقول "Click or drag file to upload".

قناة التقرير هي `ChangeEvent` واحد: تُقطَّع القيمة على الفواصل وتُقلَّم وتُرشَّح، ثم تُسلَّم إلى `on_files` بوصفها `Vec<String>` في النفس نفسه الذي تُحفظ فيه قائمة المعاينة. والتغيير بقيمة فارغة يعود مبكراً — لا شيء يُسجَّل، ولا شيء يُبلَّغ عنه.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

مع `show_preview: false` يحفظ الصندوق الرمز والسطر وحدهما، وهو الشكل الذي تستخدمه حين تكون قائمتك الخاصة خارج المكوّن.

## التفاعل والبديل

لا شيء تفاعلي يُعرض في هذه الصفحة — فالمكوّن **لا** نصف له في Vue، ولقطة Rust لا تنفّذ شيئاً، فسياج TSX هنا لا شيء يُترجَم أمامه. والسلوك الجدير بالمعرفة هو مسار `change`: يضغط المشغّل الصندوق (فيملؤه الحقل الشفاف)، ويفتح المتصفح منتقيه، وتصل قيمة التغيير مساراً مزيّفاً، ويبلّغ المكوّن عن تلك السلاسل الخام لا الأسماء الطرفية. `[D]` و[HkFileField](./file-field.md) يغطّي الأرض نفسها أفضل: إنه يستعيد الأسماء الطرفية من المسار المزيّف (`picked_files_from_change_value`)، ويرسم تعليقاً وسطر رسالة، ويعرض زر محو وملخّص تحديد، وله نظير في Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `FileUpload`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

الصندوق الثاني في البطاقة هو البديل جنباً إلى جنب — الحقل الأصلي المخفي نفسه تحت حقل موثَّق.

## إمكانية الوصول

- `<input type="file">` الأصلي هو العنصر التفاعلي: إنه موضَّع بإحداثيات مطلقة كي يغطّي الصندوق عند `opacity: 0`، فيُبلغ بـTab وEnter وSpace بدلالات منتقي الملفات الخاصة بالمتصفح. ولا عنصر `label` ولا تعليق ولا `aria-label` في الترميز — فالنص الظاهر `<p>` خارج الحقل، والتقنيات المساعدة لا تنال منه اسماً.
- المنطقة التي يغطّيها `pointer-events: none`، وهذا يحفظ النقرة على الحقل؛ فالرمز والنص ليسا هدفين منفصلين.
- رمز الرفع `Icon` بلا بديل نصي، وصفوف المعاينة `div` عادية بلا دلالات قائمة.
- النص يوعد بإفلات لا يعالجه المكوّن، وهذه مشكلة صياغة بقدر ما هي مشكلة سلوك — فمرّر `upload_text` الخاصة بك إن كان الوعد يهمّ.
- لا إعلان خطأ ولا تلميح ولا انشغال: فـ`on_error` و`Uploading` و`Error` غير بلوغة، ولا شيء يكتب `aria-live`.

## المكوّنات ذات الصلة

- [HkFileField](./file-field.md) — البديل: معكوس، وبتعليق، وبسطر رسالة وزر محو.
- [HkFilePickerField](./file-picker-field.md) — حين تكون القيمة مساراً لا ملفاً.
- [HkFileBrowserDialog](./file-browser-dialog.md) — حين يعيش الملف على نظام ملفات بعيد.
- [HkInput](./input.md) — حقل النص العادي، حين لا يُرفع شيء.
