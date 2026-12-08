---
title: رفع ملف
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload` في Vue و`FileUpload` في Rust المكوّن نفسه: صندوق متقطّع الإطار حول `<input type="file">` أصلي شفاف، برمز رفع، وسطر نص واحد، وقائمة اختيارية بالأسماء المنتقاة. فالصندوق هو منطقة الإصابة، والحقل تحته هو عنصر التحكم، والسلوك الوحيد عند أي من النصفين هو مسار التغيير — فالضغطة تفتح منتقي المتصفح والأسماء المُبلَّغ عنها تعود كقيمة الحقل الخام، مقطّعةً على الفواصل. ويأخذ النصفان الحقول التسعة نفسها، وكلاهما **لا** يعالج إفلاتاً بقصد (انظر «الحالة، والإفلات الذي أُزيل»).

- حين يحتاج الصندوق إلى أن يتصرّف كحقل — تعليق، وسطر رسالة، وزر محو، وأسماء طرفية مستعادة من مسار المنتقي المزيّف — فمدّ يدك إلى [HkFileField](./file-field.md)؛ فهو يغطّي الحقل نفسه بكروم حقل حقيقي في النصفين.
- وحين تكون القيمة سلسلة مسار لا ملفاً، استخدم [HkFilePickerField](./file-picker-field.md).
- وحين يعيش الملف على نظام ملفات بعيد، استخدم [HkFileBrowserDialog](./file-browser-dialog.md).

## الاستيراد

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية، `FileUpload(FileUploadProps { … })`، ويجوز حذف كل حقل داخل `rsx!`. وهو لا يأخذ `id` ولا `label` ولا سطر رسالة — فالنص داخل الصندوق هو `uploadText` / `upload_text`، وقناتا الإبلاغ الوحيدتان هما `onFiles` / `on_files` و`onError` / `on_error` المعلنة بلا استعمال. وكتابة Vue هي الصيغة الحرفية الكبيرة لحقول Rust: `maxSize`، و`showPreview`، و`uploadText`، و`onFiles`، و`onError`.

## الصندوق والغلاف والنص

الصندوق هو `.hk-file-upload` (إطار متقطّع بسماكة 2px، وحشو 2rem، ومحتوى متمركز) داخل `.hk-file-upload-wrapper` يأخذ العرض كاملاً. و`class` و`style` تحطّان على ذلك **الغلاف**، لا على الصندوق المتقطّع، فعلى جلد المضيف أن يصل إلى الصندوق بمحدِّد سليل. وفي الداخل رمز الرفع، وسطر `uploadText`، — وما دام `showPreview` مفعّلة والأسماء مسجَّلة — صف `.hk-file-upload-file` لكل اسم.

`accept` سلسلة عادية تُمرَّر مباشرةً إلى الحقل الأصلي (فارغة افتراضياً، أي بلا مرشّح — ولا تحقّق في أي من النصفين)، و`multiple` تُمرَّر إلى الحقل. و`maxSize` (10 MB افتراضياً) معلنة في النصفين و**لا تُقارَن أبداً**: فلا شيء في أي من المكوّنين يقيس ملفاً، فالمضيف الذي يحتاج حدّاً يفحصه في معالج `onFiles` الخاص به.

والنص الافتراضي هو النص الإنجليزي الحرفي للـ crate نفسه في الجانبين (`"Click or drag file to upload"`)، لا مفتاح كتالوج — فتمرير `uploadText` مترجمة عمل المستدعي، والحكم على ما إذا كان ينبغي للجملة أن تعِد بسحب أصلاً حكمُه هو.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

والبطاقة إطار ساكن، فقائمة المعاينة غائبة: فالأسماء يسجّلها معالج التغيير، واللقطة لا تشغّله أبداً.

## مسار التغيير وقائمة المعاينة

الحقل الشفاف يغطّي الصندوق — موضَّعاً بإحداثيات مطلقة، بـ`opacity: 0`، و`cursor: pointer` — والمنطقة المرئية تحته `pointer-events: none`، فضغطة في أي موضع من الصندوق تحطّ على الحقل وتفتح المنتقي. وحين تصل القيمة يفعل النصفان الشيء نفسه: يقطّعان على الفواصل، ويقلّمان كل جزء، ويُسقطان الفراغات، ويحفظان القائمة، ويبلّغان عنها عبر `onFiles` / `on_files`، ويضبطان الحالة إلى `Success`. والقيمة الفارغة تعود مبكراً — لا شيء يُسجَّل، ولا شيء يُبلَّغ عنه.

والسلاسل المُبلَّغ عنها هي بالضبط ما احتوته `value` الحقل: مسار المتصفح المزيّف (`C:\fakepath\\…` على بعض المنصات، واسم مسبوقاً بدليل على غيرها)، لا الأسماء الطرفية. فعلى المضيف الذي يحتاج الأسماء وحدها أن يحلّلها، وهو ما يفعله [HkFileField](./file-field.md) لك.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

ونصف Rust لقطة، فالمعالج معلَن ولا يُستدعى أبداً؛ ونصف Vue حيّ والقراءة تتغيّر متى انتُقي ملف.

## الحالة، والإفلات الذي أُزيل

لـ`FileUploadStatus` خمسة متغيّرات — `Idle` (الافتراضي)، و`Dragging`، و`Uploading`، و`Success`، و`Error` — وكل واحد يُسقط إلى صنف معدِّل على الصندوق (`.hk-file-upload-dragging` و`-uploading` و`-success` و`-error`). ولا يُكتب واحد منها إلا من المكوّنين: فالتغيير غير الفارغ يضبط `Success`. أما `Dragging` و`Uploading` و`Error` و`onError` / `on_error` فسطح معلن **لا يكتبه أي مسار شيفرة** — ولا يكشف أي prop الحالة كذلك: فالعلم خاصّ في النصفين، لذا لا يمكن لأي مضيف قيادة هذه الحالات عبر السطح المعلن إطلاقاً. تُبقي متغيّرات التعداد وأصناف التعديل لشكلها المستقر. فاعاملها غير بلوغة إلى أن يضبطها شيء آخر.

ونصف الإفلات غائب بقصد من النصفين، والسبب جدير بالمعرفة لأن النص ما زال يعد به. كان الصندوق يربط `dragover` / `dragleave` / `drop`، لكن صمغ المتصفح يوجّه كل حدث `drag*` عبر قناة عامة لا تحمل حمولتها إلا سلسلة النوع: فالمعالجات المطبوعة لم تعمل أبداً، و`DataTransfer.files` — المصدر الوحيد للأسماء المُفلَتة — ليس على تلك القناة إطلاقاً. وأُعيد رفض إحياء الإبراز وحده، لأن منطقة تدعو إلى إفلات لا تستطيع الوفاء به تعلن أداة لا يستطيع المكوّن تلبيتها، وقبول الإفلات كان سيعني ابتلاع الافتراضي في المتصفح نفسه (الانتقال إلى الملف المُفلَت) لإسقاط ملف المستخدم صامتاً. وانتقاء الملفات ما زال يعمل: فحدث `change` الخاص بالحقل قناة مطبوعة.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

ومع `showPreview: false` يحفظ الصندوق الرمز والسطر وحدهما، وهو الشكل الذي تستخدمه حين تكون القائمة خارج المكوّن.

## إمكانية الوصول

- `<input type="file">` الأصلي هو العنصر التفاعلي: إنه يغطّي الصندوق عند `opacity: 0`، فهو بلوغ بـ Tab وEnter وSpace بدلالات منتقي الملفات الخاصة بالمتصفح.
- ولا عنصر `label` ولا تعليق ولا `aria-label` في ترميز أي من النصفين. فالنص الظاهر `<p>` خارج الحقل، والتقنيات المساعدة لا تنال **اسماً** لعنصر التحكم — فاقرن الصندوق بـ`<label for>` مرئي خاص بك أو بـ`aria-label`.
- والمنطقة المغطّاة `pointer-events: none`، وهذا يحفظ الضغطة على الحقل؛ فالرمز والنص ليسا هدفين منفصلين.
- والرمز زخرفي: فنصف Vue يوسمه `aria-hidden="true"`، ونصف Rust يمرّر الصنف والمقاس نفسيهما إلى `Icon` بلا تسمية. وصفوف المعاينة `div`s عادية بلا دلالات قائمة.
- والنص الافتراضي يعد بإفلات لا يعالجه المكوّن. وهذه مشكلة صياغة بقدر ما هي مشكلة سلوك: فمرّر `uploadText` الخاصة بك إن كان الوعد يهمّ.
- ولا إعلان خطأ ولا تلميح ولا انشغال: فـ `onError` ومتغيّرا `Uploading` و`Error` غير بلوغة، ولا شيء يكتب `aria-live`.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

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

## المكوّنات ذات الصلة

- [HkFileField](./file-field.md) — الحقل نفسه بتعليق وسطر رسالة وزر محو.
- [HkFilePickerField](./file-picker-field.md) — حين تكون القيمة مساراً لا ملفاً.
- [HkFileBrowserDialog](./file-browser-dialog.md) — حين يعيش الملف على نظام ملفات بعيد.
- [HkInput](./input.md) — حقل النص العادي، حين لا يُرفع شيء.
