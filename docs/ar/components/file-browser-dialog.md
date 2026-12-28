---
title: حوار متصفّح الملفات
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# FileBrowserDialog حوار متصفّح الملفات

`HkFileBrowserDialog` هو النصف البعيد من عائلة منتقي الملفات: حوار عريض يتصفّح نظام ملفات عبر `RemoteFsAdapter` — شريط مسار بمسار تنقّل مع زر نسخ المسار، وحبّات روابط سريعة، وشريط أدوات بعمليات إدارة ملفات، ومقلّب تخطيط قائمة/شبكة، ومرشّح نوع بالامتداد، وتذييل إلغاء/تأكيد. والمهايئ هو مصدر البيانات الوحيد؛ ولا شيء مزيّف في الداخل.

- لجأ إليه حين تكون القيمة **مساراً بعيداً** — شجرة أدلّة على الخادم، أو سرد مخزن كائنات، أو مشاركة جهاز آخر — وعلى المشغّل أن يتنقّل إليه لا أن يكتبه.
- ولا يُركَّب عادةً يدوياً: [HkFileField](./file-field.md) يركّبه في الوضع البعيد، و[HkFilePickerField](./file-picker-field.md) يركّبه خلفاً له في الـ`remote`. ركّبه مباشرة حين يكون الزناد في موضع آخر أو حين تريد حمولة `confirm` الخاصة بالحوار دون حقل حولها.
- لمنتقي ملفات محلي لكائنات `File` حقيقية استخدم [HkFileField](./file-field.md)؛ وصيغة الحوار في Rust موثّقة أدناه وهي سطح قراءة وانتقاء فقط.

## الاستيراد

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية، `FileBrowserDialog(FileBrowserDialogProps { … })`. ويجوز حذف كل خاصية داخل `rsx!`؛ والافتراضي المغلق لا يصيّر شيئاً البتة. `[D]` وأكبر اختلاف في العائلة هنا: **المهايئ زال** والمضيف يوفّر السرد. فأخذ Vue هو `RemoteFsAdapter` وينتظر `adapter.list(path)` في حالته الخاصة؛ وtairitsu لا يستطيع انتظار وعد مضيف، فيصل السرد `entries` مع حالة الجلب (`loading` و`load_error`)، وكل قطعة من حالة Vue الداخلية (`currentPath` و`selected` و`viewMode` و`filterExt`) تصير خاصية مُتحكَّم بها يُبلَّغ عنها عبر `on_navigate` و`on_selection_change` و`on_view_mode_change` و`on_filter_change`. فإعادة ضبط الجلسة عند مراقبة الفتح في Vue تصير أيضاً من مهمة المضيف: فالنظير لا يعيد ضبط أي خاصية أبداً.

## التصفّح: شريط المسار والروابط السريعة والتخطيط والانتقاء نفسه

تعاقد المهايئ طريقة مطلوبة واحدة، `list(path)`، تعيد `path` المطبَّع و`entries` الخاصة به؛ أما `mkdir` / `rename` / `copy` / `move` فاختيارية، وتبقى كل عملية في شريط الأدوات معطّلة إلى أن يوجد معالجها المطابق، فالمضيف للقراءة فقط يحصل على متصفّح للقراءة فقط. والأدلة تُفرز أولاً ثم بالأسماء؛ وصف الدليل يتنقّل إليه، وصف الملف يحدّده (`multiple` تبدّل، والنقرة الثانية في الاختيار المفرد تُلغي). والنقر المزدوج على ملف يؤكّده وحده ويغلق، حتى في وضع التعدّد.

تحوّل `pickDirectory` الحوار كله إلى منتقي أدلّة: فالصفوف تتنقّل فقط والتأكيد يعيد الدليل المسرود حالياً، واسمه الطرفي اسماً للعرض (`/` يبقى `/`). و`accept` تزرع مرشّح النوع — فامتداداتها تصير خيارات المرشّح، ويجب أن ينتهي الملف بالخيار المختار، بينما تجتاز الأدلة دائماً. و`quickLinks` حبّات مفضّلة للقفز بنقرة واحدة، وزر النسخ في شريط المسار يكتب المسار الحالي في الحافظة مع تنبيه عابر.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

البطاقتان لقطتان جامدتان. بطاقة Vue تسرد فعلاً عبر مهايئها حين تُصيَّر؛ وبطاقة Rust ترسم السرد الذي سلّمتها إياه، بـ`contract.pdf` محدَّداً مسبقاً، ولا تنفّذ شيئاً — فاللقطة لا تشغّل معالجات الصفوف أبداً. ومرشّح النوع في لقطة Rust عنصر `<select>` أصلي يحمل `All` و`.csv` و`.pdf`.

## مجموعة Rust الفرعية: قراءة وانتقاء بقيادة المضيف

يحفظ النظير سطح التصفّح — بُربَات وفتات وشريط أدوات وصفوف أو بلاطات والمؤشر الدوّار وشريط الخطأ مع Retry وتلميح الفراغ والتذييل — ويُسقط عمليات إدارة الملفات: فالقص والنسخ واللصق وإعادة التسمية كلٌّ منها يحتاج تحويراً غير متزامن في المهايئ مع حالة تدريج (مدخل الحافظة، ومطالبة إعادة التسمية المضمّنة وتحقّقها)، وتبقى منطقة العناصر للقراءة فقط مع عملية Refresh وحدها المتاحة دائماً. ويهبط مرشّح النوع إلى `<select>` الأصلي داخل صندوق المرشّح نفسه، لأن `Select` المعكوس سيحتاج خاصيتين مُتحكَّم بهما إضافيتين. ولم يبق نسخ المسار يكتب في الحافظة: إنه يبلّغ عن المسار عبر `on_copy_path` ومضيفك (وتنبيهه العابر) هو من يقرّر.

و`formatModified` لا تستطيع التوطين أيضاً — فVue تصيّر ميلي ثانية الحقبة عبر `formatDateTime`، والنظير يمرّر سلسلتك كما هي، فسلّمه سلاسل عرض مُنسَّقة. وإغلاق الكروم بلا تنبيه عابر يركب [HkModal](./modal.md) المعكوس: فالـ✕ والطبقة وEscape كلها تنتهي إلى `on_close`، والإطار غير قابل للإغلاق البتة حين لا يكون `on_close` موصولاً.

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

هنا ينقلب نص التذييل إلى صياغة الأدلّة ("Choose this folder") ويُجهَّز زر التأكيد بلا تحديد البتة، لأن الدليل المسرود هو الجواب. أما تأكيد البطاقة الأولى فيُجهَّز بخاصية `selected`.

## التفاعل

الحوار مُتحكَّم به بالكامل في Vue أيضاً: `modelValue` هي حالة الفتح الوحيدة، والـ✕ والطبقة وEscape وإلغاء كلها تُطلق `false` عبر قناة `update:modelValue` واحدة. والتأكيد يُطلق `confirm` بمداخل `{ name, path, size }` ويغلق نفسه؛ وانتقاء دليل يُطلق مدخلاً واحداً.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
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
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**الخصائص** — `FileBrowserDialog`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->

جانب Rust من تلك الحلقة هو الخصائص التي سُلِّمها: `current_path` و`entries` و`selected` و`loading` و`load_error` هي حالة المضيف، تُكتب عائدة في `on_navigate` / `on_selection_change` / `on_confirm`. والإطار الجامد لا ينفّذ أيّاً منها، فتعرض البطاقة الحالة التي مرّرتها.

## إمكانية الوصول

- الحوار هو إطار `Modal` المعكوس: `role="dialog"` و`aria-modal="true"`، والاسم المتاح يعود من `title` إلى "Browse files" / "Browse folders" المترجَمين. وVue إضافةً إلى ذلك تحبس Tab وتنقل التركيز إلى الداخل عند الفتح وتعيده عند الإغلاق؛ `[D]` أما إطار Rust فلا يشحن أي إدارة تركيز، وعلى المضيف أن يضع التركيز ويعيده بنفسه.
- شريط المسار `<nav aria-label="Current path">` أسلافه أزرار ومقطعه الحالي `<span data-current>`؛ وزر نسخ المسار مسمّى "Copy path".
- كل صف ملف زر حقيقي بـ`aria-pressed`، فيعلن قارئ الشاشة حالة التحديد؛ ورأس العمود `aria-hidden="true"`، والقيم تسافر مع كل صف.
- في Vue عمليات شريط الأدوات ومقلّب التخطيط كلاهما على شرائط مجموعة الأيقونات القياسية — كل عنصر يحمل `aria-label`، وعنصر التخطيط النشط يضيف `aria-checked`، ونص التحويم تملكه التلميحات لا `title`. `[D]` أما شريط أدوات Rust فلا يحمل إلا Refresh، ومرشّح نوعه `<select>` أصلي بوسم "All" — عنصر نموذج عادي بدل `HkSelect`.
- مطالبة إعادة التسمية تبتلع Enter وEscape فلا يبلغان إغلاق الحوار على Escape أبداً؛ وVue وحدها تحمل تلك المطالبة، لأن حوار Rust لا يعكس عمليات إدارة الملفات.
- فشل التحميل شريط `role="alert"` بزر Retry — وهو الموضع الوحيد الذي يعلن فيه الحوار نفسه من غير تغيير تركيز.

## المكوّنات ذات الصلة

- [HkFileField](./file-field.md) — الحقل من نوع مداخل، الذي يركّب هذا الحوار في الوضع البعيد.
- [HkFilePickerField](./file-picker-field.md) — حقل المسار الذي يركّب هذا الحوار خلف `remote`.
- [File Upload](./file-upload.md) — صندوق الانتقاء المتقطّع العار على النصفين، حين يكون الهدف ملفاً محلياً.
- [HkModal](./modal.md) — إطار النافذة الذي يضع فيه كلا التنفيذين هذا السطح.
- [HkInput](./input.md) — حقل النص العادي لمسار لا يحتاج تصفّحاً.
- [HkSliderField](./slider-field.md) — الصف المؤطَّر في عائلة الحقول، حين يكون مدخل الحوار إعداداً رقمياً.

- [HkSliderField](./slider-field.md) — صفحة شقيقة في عائلة الحقول بالسطح ذي الوجهين نفسه.
