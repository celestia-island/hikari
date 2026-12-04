---
title: FilePickerField حقل منتقي ملفات
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# FilePickerField حقل منتقي ملفات

`HkFilePickerField` هو الشقيق ذو القيمة المسارية لـ[HkFileField](./file-field.md): شعار مجلّد، وحقل إدخال نصي قابل للتحرير، وزر Browse مثبَّت على الحافة اليمنى داخل صندوق مؤطَّر واحد، مع تعليق فوقه وسطر رسالة تحته. وحيث يعيد حقل الملف مداخل، يحمل هذا **سلسلة مسار** يستطيع المشغّل كتابتها بيده أيضاً.

- استخدمه حين تكون القيمة موضعاً لا حمولة: جذر مساحة عمل، أو دليل تصدير، أو مسار ملف إعداد.
- الحقل لا يفتح منتقياً بنفسه في جانب Vue أبداً — بل يطلب من خلفيتك أن تفتحه. وثلاث خلفيات تُعنون عبر `backend`: `hook` (المضيف يحلّ مساراً)، و`remote` ([HkFileBrowserDialog](./file-browser-dialog.md) المضمّن فوق مهايئ)، و`native` (منتقيات FS Access في المتصفح). و`auto`، الافتراضية، تحلّ من hook إلى remote إلى native بحسب الخصائص الحاضرة.
- لانتقاء ملف فعلي بكائنات ملفات استخدم [HkFileField](./file-field.md)؛ وللحوار وحده استخدم [HkFileBrowserDialog](./file-browser-dialog.md).

## الاستيراد

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية، `FilePickerField(FilePickerFieldProps { … })`. ويجوز حذف كل خاصية داخل `rsx!`. `[D]` والنظير يطوي الخلفيات الثلاث في قناة طلب واحدة: فـ`backend` لا تُعكس البتة، لأن كل خلفية تحتاج شيئاً لا يستطيعه هذا المضيف (انتظار وعد مضيف، أو تركيب مهايئ غير متزامن، أو نداء FS Access API). وما يبقى هو DOM نفسه — ضغطة تطلب من المضيف فتح أي منتقٍ لديه — و`directory` تنجو لأنها ما زالت تختار نص النص النائب وتقول للمضيف نوع الهدف المطلوب.

## أهداف الأدلّة والمسار المكتوب

`directory` افتراضياً `true`، وهي تقرّر شيئين: نص النص النائب ("Choose a folder…" مقابل "Choose a file…")، وفي الخلفية البعيدة في Vue خاصية `pickDirectory` في الحوار. والحقل نفسه نص حرّ بـ`spellcheck="false"`؛ وكل ضغطة مفتاح تُطلق القيمة كلها. و`mono` افتراضياً `true` ولا تنشر إلا علامة على الصندوق (`.hk-file-picker-box[data-mono]`)، تستخدمها الورقة المشتركة للوجه أحادي المسافة — فالمسارات شيفرة، فهي مطفأة إلا أن تطفئها.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

بطاقة Rust إطار جامد: يُظهر الحقلان `model_value` الخاصَين بهما، ونص الأدلّة على الأول، والنص النائب المخصّص على الثاني يغلب النص. لاحظ زري Browse: فالنظير يعطّل الواحد كلما لم يُوصَل معالج `on_browse`، ولا حقل في هذا السياج يوصّل واحداً، فيُصيَّر كلاهما معطّلاً هناك. تلك هي البوّابة الموثَّقة — يستعدّ الزر متى صار لدى المضيف ما يفتحه.

## الخلفيات وبوّابة Browse والحوار

في Vue تشغّل ضغطة التصفّح الخلفية المحلولة: `hook` تنتظر `pick()` الخاصة بك وتكتب السلسلة المحلولة عائدة إن كانت صادقة؛ و`remote` تفتح [HkFileBrowserDialog](./file-browser-dialog.md) وتكتب `path` الخاص بالمدخل المؤكَّد؛ و`native` تنادي `showDirectoryPicker` / `showOpenFilePicker` ولا تستطيع إلا قراءة الاسم الطرفي للمقبض — وهذا حسن لهدف نسبي وعابث لهدف مطلق، ولهذا تستخدم المثبّتات hook. والمنتقي الأصلي المُغلَق يُبتلع صامتاً.

زر Browse معطّل ما دام الحقل معطّلاً **أو** الخلفية المحلولة لا تستطيع العمل (`canBrowse`): فـhook بلا `pick`، والخلفية البعيدة بلا `adapter`. والنظير يحفظ تلك البوّابة بعينها مع `on_browse` قائمةً مقام "لديه خلفية".

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

حقل Rust الأول هو الوحيد الذي يُصيَّر زر Browse فيه مستعدّاً — فهو الوحيد الذي لديه `on_browse`. والاثنان الآخران معطّلان للسببين المختلفين اللذين للبوّابة: قناة غائبة، وحقل معطّل.

## التفاعل

الكتابة والتصفّح كلتاهما تنتهي إلى الخاصية نفسها. تحفظ بطاقة Vue المسار في `ref`؛ وخطّاف `pick` أدناه يقوم مقام حوار مضيف حقيقي، فالضغط على Browse يكتب مساراً في الحقل مباشرة دون أي حوار من المكوّن نفسه.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**الخصائص** — `FilePickerField`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->

قناة Rust هي الكتابتين نفسيهما: `oninput` تحمل نص الحقل كله، و`on_browse` تبلّغ عن الضغطة، والمضيف يفتح منتقيه ويكتب الجواب عائداً عبر `model_value`. ولا شيء داخل النظير يحفظ مساراً.

## إمكانية الوصول

- التعليق `<label>` حقيقي يشير إلى الحقل: فVue تولّد المعرّف بـ`useId()` حين تُغفل `id`. `[D]` أما النظير فيكتب `for` فقط حين تمرّر `id`، فمرّر واحداً كلما وجب ربط التعليق برمجياً.
- شعار المجلّد زينة `aria-hidden="true"` — فهو يكرّر ما يقوله التعليق والنص النائب أصلاً، واسم الحقل ما زال يأتي من الوسم.
- زر Browse هو زر الحزمة المعياري (شبح، صغير) يعرض نص i18n `hikari::filePicker.browse` ("Browse…")، فهو عنصر تحكم بلوغ بلوحة المفاتيح في ترتيب Tab مباشرةً بعد الحقل؛ وحالته المعطّلة تقول لمستخدم قارئ الشاشة أنه لا منتقي متاح.
- تشترك `error` و`hint` في صنف فقرة واحد؛ والمتغيّر الخطئي هو الذي يحمل `data-error`. وليس أي منهما منطقة حية — وصّل `aria-describedby` الخاصة بك إن وجب إعلان الرسالة عند التغيّر.
- يحفظ الحقل `spellcheck="false"`، وهذا يمنع المتصفحات من وضع خط أحمر تحت مسارات ليست كلمات.

## المكوّنات ذات الصلة

- [HkFileField](./file-field.md) — الشقيق ذو المداخل: كائنات ملفات بدل سلسلة مسار.
- [HkFileBrowserDialog](./file-browser-dialog.md) — سطح التصفّح البعيد الذي يركّبه خلف `remote`.
- [File Upload (legacy)](./file-upload.md) — منطقة الإفلات المتقطّعة القديمة في Rust حول حقل ملف أصلي.
- [HkInput](./input.md) — حقل النص العادي حين لا حاجة إلى شعار ولا زر Browse.
- [HkSliderField](./slider-field.md) — الصف المؤطَّر بعنصر تحكم حيّ داخله، لقيمة رقم لا مسار.

- [HkSliderField](./slider-field.md) — صفحة شقيقة في عائلة الحقول بالسطح ذي الوجهين نفسه.
