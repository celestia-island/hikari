---
title: Image Preview معاينة الصورة
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview معاينة الصورة

`HkImagePreview` هو بلاطة المصغّرة بحالاتها الثلاث المدمجة: عنصر تركيب متلألئ بدوّارة ما دامت الصورة تُحمَّل، والصورة نفسها بمجرد أن تُحمَّل، ولوحة صورة معطوبة بزر إعادة المحاولة حين تفشل. ومع `zoomable` (مفعّلة افتراضياً) تكون البلاطة زراً يفتح العرض بالحجم الكامل، والبلاطة كلها لا تحمل أداة التكبير إلا حين ترتفع البكسلات فعلاً.

- استعمله حيثما يمكن أن تفشل مصغّرة — مسارات بعيدة، وملفات يرفعها المستخدم، وخلفيات السمة — فالصورة المعطوبة تتدرّج إلى لوحة صادقة بدل صندوق فارغ.
- أما صورة هي جزء من التخطيط فحسب (صورة رمزية أو شعار) فاستخدم [HkImage](./image.md)؛ ولفتح نافذة عارض كاملة فوق معرض استخدم [HkImageLightbox](./image-lightbox.md).
- Vue تحزم عارض ملء الشاشة خاصاً بها داخل البلاطة؛ ونظير Rust يبلّغ عن الطلب بدلاً من ذلك — انظر ملاحظات `[D]` أدناه.

## الاستيراد

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

صيغة Rust دالة عادية، `ImagePreview(ImagePreviewProps { … })`. ويجوز حذف كل خاصية داخل `rsx!`؛ و`src` و`alt` افتراضياً سلسلتان فارغتان هنا، لأن خصائص Rust يجب أن تكون قابلة للبناء بلا وسائط (Vue تعلن `src` مطلوبة).

`[D]` الحالات متحكَّم فيها في Rust. فـ Vue تحفظ `status` و`attempt` الخاص بإعادة المحاولة في refs؛ ولا تملك tairitsu 0.5.22 حالة مكوّن لكل مثيل، فيأخذ النظير `status: ImagePreviewStatus` كخاصية، ويبلّغ عن حادثتي `load` / `error` الخاصة بالصورة عبر `on_load` / `on_error`، ويتيح للمضيف قلبها.

## التحميل والمحمَّل والخطأ

الحالة الابتدائية `loading`: فعنصر `<img>` مركَّب لكنه معلَّم `.is-pending` (باهت)، ويُظهر الغلاف الدوّارة الصغيرة فوق الهيكل الذي يرسمه ملف الأنماط. وعند `load` تنتقل البلاطة إلى `loaded` — فيُسقط صنف الانتظار، ومع تفعيل `zoomable` تصير البلاطة `role="button"` بـ `tabindex="0"`. وعند `error` يُزال `<img>` من الشجرة كلياً، فلا تكون إعادة المحاولة إعادة تشغيل للعنصر المعطوب: فمحرف الصورة المعطوبة ونص "Couldn't load image" المترجم وزر Retry الشفاف تحلّ محله، ويُطلق `error` مرة واحدة لكل فشل.

`ratio` قيمة `aspect-ratio` في CSS تُشكّل البلاطة (`16 / 9` افتراضياً)، و`objectFit` إما `cover` (الافتراضية) أو `contain`. وتغيير `src` يعيد الحالة إلى `loading`؛ والبلاطة غير `zoomable` لا تصير زراً أبداً ولا تفتح شيئاً.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

بطاقة Rust مرسومة من الخصائص التي تمرّرها: الأولى `Loaded` (والأولى زر أيضاً، والثانية ليست كذلك)، والثالثة `Error` وتُظهر لوحة إعادة المحاولة بلا `<img>` على الإطلاق. ولا شيء يُجلب أثناء الرسم ولا معالج يعمل — وهذا بالضبط ما يجعل المقتطف حتمياً.

## إعادة المحاولة وقناة إعادة التحميل

في Vue تعيد Retry ضبط الحالة إلى `loading` وتزيد عدّاد `attempt` الداخلي؛ وعنصر `<img>` مفتاحه `src` زائد ذلك العدّاد، فيُدمَّر ويُعاد إنشاؤه، وهذا يجعل المتصفح يعيد طلب المسار بدل إعادة تشغيل الفشل المخزَّن. وهذه التفصيلة مهمة: فإعادة المحاولة بعد فشل شبكي عابر لا تعمل إلا لأن العنصر جديد.

`[D]` لا تملك tairitsu تحديد فروق أبناء بالمفتاح ليفرض إعادة الإنشاء تلك، فيأخذ النظير `attempt` كخاصية ويلحق بالمسار معامل استعلام `hk-retry` — النية نفسها "اجلبها فعلاً من جديد"، مرئية في DOM. والمسارات المعتمة (`data:`، و`blob:`، وقطعة `#` عارية) لا تحمل معامل استعلام وتُترك دون مساس، فلا يمكن إعادة محاولة مسار data عبر هذه القناة. و`on_retry` يبلّغ عن الضغط؛ والمضيف يزيد `attempt` ويعيد `status` إلى `loading`.

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

تُظهر البلاطة الثانية لوحة الخطأ، والمسار الذي *كانت سـ*تطلبه هو `src` زائد `&hk-retry=2` — فحالة الخطأ تخفي `<img>`، فالمعامل لا يُرى إلا حين يعيد المضيف `status`. و`ratio` تُمرَّر قيمة CSS خاماً، والقيمة الفارغة تحذف سمة style كلياً (فـ Vue لا ترسم إعلاناً لـ `aspect-ratio: ""`).

## التفاعل

النقر على بلاطة محمَّلة وقابلة للتكبير يفتح عارض ملء الشاشة المحزوم في Vue ويُطلق `open`؛ وEnter وSpace يفعلان الشيء نفسه من لوحة المفاتيح، وكلاهما يستدعي `preventDefault` أولاً. والبطاقة أدناه تحفظ حالة التكبير في الأب حتى يكون الإطلاق مرئياً: فالبلاطة نفسها تطلب فقط.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**الخصائص** — `ImagePreview`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->

`[D]` بلاطة Rust لا تركّب عارض ملء شاشة: فالنظير لا يستطيع أن يملك حالة `lightboxOpen` التي تحفظها Vue بجانب البلاطة. والمساران المحروسان (النقر، وEnter/Space، وكلٌّ منهما مشروط بـ `zoomable && status == Loaded`) يبلّغان عبر `on_open`، ومضيفك يركّب [HkImageLightbox](./image-lightbox.md) بـ `open` الخاص به. وأما زخرفة البلاطة نفسها — المؤشر والدور و`tabindex` و`aria-label` وحلقة التركيز — فخارج هذا الخلل.

## إمكانية الوصول

- لا تصير البلاطة زراً إلا حين تصير قابلة للتكبير فعلاً: `role="button"` و`tabindex="0"` والاسم المفيد من مفتاح الترجمة `hikari::imagePreview.enlarge` ("View larger") حاضرة في حالة `loaded` مع تفعيل `zoomable`، وغائبة فيما عداها. ونظير Rust يُصدرها من الحارس نفسه، فالبلاطة ذات `zoomable: false` لا تترك وراءها دوراً ولا محطة tab ولا اسماً.
- يُعالَج Enter وSpace صراحةً على البلاطة وكلاهما يستدعي `preventDefault` قبل الفتح، فلا يقوم المتصفح بالتمرير أيضاً عند Space.
- `alt` هي البديل النصي للصورة ويجب أن تكون ذات معنى — فاسم البلاطة هو تسمية "View larger"، لكن `<img>` بالداخل ما زال يحمل `alt` للتقنية المساعدة. و`alt` الفارغة تجعل الصورة زخرفية ولا تترك سوى اسم الزر.
- تغييرات الحالة مرئية لا منطوقة: فالدوّارة ولوحة الخطأ لا تحملان `aria-live`، فلا يُعلَن فشل التحميل إلا إذا كان المستخدم يستكشف البلاطة أصلاً. أعلِن الفشل بنفسك (تنبيه أو سطر حالة) عندما يهمّ.
- إعادة المحاولة زر حقيقي داخل البلاطة — تبلغه Tab بمجرد أن تُظهر البلاطة حالة الخطأ، وعندها لم تكن البلاطة نفسها زراً بعد.

## المكوّنات ذات الصلة

- [HkImage](./image.md) — عنصر الصورة العادي، حين لا توجد زخرفة تحميل أو خطأ يملكها.
- [HkImageLightbox](./image-lightbox.md) — العارض بالحجم الكامل الذي تُسلّم إليه بلاطة Rust الخاصية `on_open`.
- [HkFileField](./file-field.md) — الحقل الذي يختار الملف الذي تعرضه معاينة الصورة بعده.
- [HkSkeleton](./skeleton.md) — عنصر تركيب البديل الأولي خلف حالة التحميل.
- [HkSpinner](./spinner.md) — المؤشّر الصغير الذي يرسمه غلاف التحميل.
- [HkSliderField](./slider-field.md) — صف عائلة الحقول الحيّ، حين تجلس المعاينة بجانب قيمة قابلة للتحرير.

- [HkFilePickerField](./file-picker-field.md) — صفحة شقيقة في عائلة الحقول بالسطح ذي الوجهين نفسه.
- [HkFileBrowserDialog](./file-browser-dialog.md) — صفحة شقيقة في عائلة الحقول بالسطح ذي الوجهين نفسه.
