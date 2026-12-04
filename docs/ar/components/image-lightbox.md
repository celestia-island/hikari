---
title: ImageLightbox عارض الصور بملء الشاشة
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox عارض الصور بملء الشاشة

`HkImageLightbox` هو العارض الغامر بملء الشاشة لصورة واحدة — السطح الذي يقف خلف النقر على مصغّرة لتكبيرها. وهو "حوار خاص" مبني كلياً من أجزاء قياسية: إطار [Modal](./modal.md)، مفتوحاً بـ `closable: false`، ويستضيف عارض صورة زائد حبّة إغلاق عائمة فوق مسرح يملأ النافذة.

- استعمله حين طلب المستخدم أن يرى الصورة نفسها: تكبيراً يتجاوز التخطيط، وتحريكاً حول لقطة شاشة. أما الصورة التي تعنّ التطبيق كله لا عنصراً واحداً فيه، فـ [Modal](./modal.md) هو المضيف الأوضح — فهو يقول لماذا وُجدت الصورة.
- العارض بالداخل يملك الكاميرا؛ وهذه الصفحة لا تغطي سوى الإطار وزخرفته وعقد إغلاقه.
- `ImageLightbox` في Rust هو الإطار نفسه في صيغة مكوّن، ويرسم **في المكان** — فالمقتطف يرسم الحالة المفتوحة بشكل ساكن، والكاميرا بُنية خصائص `viewer` متحكَّم فيها لا حالة داخلية.

## الاستيراد

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

صيغة Rust دالة عادية، `ImageLightbox(ImageLightboxProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية؛ و`open` افتراضياً `false`، وعارض مغلق لا يرسم شيئاً على الإطلاق.

## الحالة المفتوحة ومسلكا الإغلاق

`modelValue` هي الحالة الوحيدة في Vue (`open` في Rust). وحبّة ✕ تُطلق `update:modelValue` بالقيمة `false`؛ ولا شيء آخر يفعل ذلك. وبخلاف [Modal](./modal.md) يُفتح الإطار بـ `closable={false}`، فيكون القناع ومعالج الإطار الخاص بـ Escape خاملين — فالنقرة العابرة على المساحة الداكنة حول الصورة لا تطرد العارض.

يقرن Vue ذلك بمستمع `keydown` على مستوى `window` يُثبَّت ما دامت `modelValue` صحيحة ويُزال عند الإغلاق وعند فكّ التركيب. وهو يقرأ `event.defaultPrevented` قبل أن يعمل، فيحتفظ به عنصر تحكّم متداخل استهلك Escape أصلاً — وهي قاعدة الأولوية نفسها التي توثّقها [Modal](./modal.md).

**[D]** صيغة Rust لا تملك مستمعاً عاماً للصفحة على الإطلاق: فطبقة المنصة لا تعرض سوى مستمعات مقصورة على العناصر، ولا خطاف لفكّ التركيب يُسحب به مستمع على مستوى النافذة. لذا لا يحمل `on_close` سوى ✕، ومضيف Rust يغلق بـ Escape من سطحه الخاص.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

البطاقتان ترسمان الإطار المفتوح بشكل ساكن: فالمقتطف لا يشغّل مسار الإغلاق أبداً، فحبّة ✕ ترسم هناك فقط. وفي بطاقة TSX لا شيء يجيب الضغط ما دام المقتطف يُرسم — وصّل `onUpdate:modelValue` بـ `ref` (انظر مثال التفاعل) فيغلقها الحبّة وEscape معاً.

## الإطار: العرض والتخطيط الغامر وحبّة الإغلاق

الإطار هو [Modal](./modal.md) بـ `contentClass="hk-image-lightbox"` (وفي Rust: `content_class`)، و`width="min(96vw, 80rem)"`، وبلا صف عنوان، و`surfaceTitle` مضبوطة على "Image viewer" المترجمة — فالسطح بلا رأس يحتاج إلى اسم مفيد رغم ذلك. ويسطّح ملف الأنماط سلسلة جسم الحوار إلى flex خالص ليملأ المسرح النافذة، وصنف المسرح `hk-image-lightbox-stage` يستضيف العارض وحبّة الإغلاق.

تحمل الحبّة طقمَي أصناف في آن واحد: زخرفة `.hk-window-close` المشتركة، وصنف الموضع والحبر الخاص بالعارض `hk-image-lightbox-close`. وحبرها يأتي من [IconButton](./icon-button.md) (32px، ghost)؛ والمحرف `close` بحجم 16px. ولا يوجد ✕ في رأس (غائب)، لأن الحوار غير قابل للإغلاق.

**[D]** صيغة Rust لا تأخذ وصلة `class`: فصنف الزخرفة الغامرة يلزم أن يسير مع إطار الحوار، وVue تكتب ذلك ثابتاً أيضاً، فإعادة الأنماط تمرّ عبر متغيّرات ملف الأنماط نفسها أو عبر خصائص `viewer` المتداخلة، لا عبر صنف من المضيف.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

الإطار متطابق في البطاقتين — مسرح داكن بملء الشاشة والصورة مُلائمة وحبّة الإغلاق عائمة قرب الزاوية العلوية عند نهاية السطر. وأما ما تفعله الكاميرا داخله فهو القسم التالي.

## العارض تحت الإطار، ومن يملك الكاميرا

Vue تكتب `<HImageViewer src alt />` ثابتاً وتترك العارض يملك كاميرته: فالتكبير والتحريك وحالة التحميل تعيش داخله. ونظير Rust لا يستطيع ذلك — فالمكوّن في هذا الإصدار لا يملك حالة لكل مثيل — لذا يسافر `ImageViewerProps` كـ**خاصية متحكَّم فيها**. و`ImageLightboxProps.viewer` يحمل الكاميرا (`scale` والإزاحات وعلم السحب) وأعلام التحميل وتفويضات الإيماءات؛ ويركّب العارض بـ `src` / `alt` الخاصين به محقونَين فوقها، فيبقى العارض مصدر الصورة الوحيد حتى لو احتفظت البُنية المتداخلة بمسار متقادم.

وهذا يعني أيضاً أن النظير لا يستطيع إعادة تحميل الصورة بنفسه: فـ `viewer.loading` افتراضياً `true` (حالة ما قبل التحميل في Vue)، ومضيف يريد زوال الدوّارة يكتب `viewer: ImageViewerProps { loading: false, ..Default::default() }`. والمقتطف يُظهر الحالة التي تصفها الخصائص — فالبطاقة الأولى أعلاه ما قبل التحميل، والتي تحتها صورة محمَّلة مكبَّرة.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

بطاقة TSX تفتح عارضاً حقيقياً (اضغط "Open viewer"، ثم تغلقه ✕ أو Escape)؛ وعارضها يحمّل الصورة بنفسه ويملك التكبير. وبطاقة Rust تعلن الإطار نفسه في حالته المحمَّلة وتترك الكاميرا عند الملاءمة المستقرة — وأما سطح خصائص العارض نفسه (الكاميرا والإزاحات وأعلام التحميل) فموثَّق في `packages/components/src/display/image_viewer.rs`.

## التفاعل

يحفظ المثال التفاعلي علم الفتح في `ref`؛ و`update:modelValue` هي القناة الوحيدة للخروج من المكوّن، فالمضيف يقرّر دائماً هل الصورة على الشاشة. وجانب Rust من هذه البطاقة هو الشكل التصريحي أعلاه: فالمقتطف لا يشغّل أي معالج.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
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
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**الخصائص** — `ImageLightbox`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## إمكانية الوصول

- الإطار `role="dialog"` مع `aria-modal="true"`، و`aria-label` الخاصة به هي "Image viewer" المترجمة (`surfaceTitle` في Vue، والنص نفسه في Rust) — فعارض ملء الشاشة بلا عنوان مرئي، وتلك التسمية هي الاسم الوحيد.
- حبّة الإغلاق زر حقيقي بـ `aria-label` هي "Close" (مترجمة). وهي الفعل الوحيد الذي تبلغه لوحة المفاتيح داخل الإطار؛ و[IconButton](./icon-button.md) يمنحها حلقة التركيز.
- القناع خامل بالبناء: فمع `closable={false}` هو ليس مسلك إغلاق، فالنقر حول الصورة بلا أثر لمستخدمي لوحة المفاتيح والمؤشر على حدٍّ سواء.
- ينتقل تركيز Tab إلى الإطار عند الفتح ويعود إلى الفاتح عند الإغلاق — وذلك مصيدة تركيز [Modal](./modal.md)، لا شيفرة هذا المكوّن. وفي Rust لا مصيدة ولا إدارة تركيز: المضيف يضع التركيز ويعيده.
- `alt` مطلوبة في Vue وافتراضياً `""` في Rust. مرّر الجملة التي سيأخذها القارئ المبصر من الصورة؛ و`alt` الفارغة لا تصحّ إلا لصورة زخرفية محضة — وعارض فُتح من مصغّرة مباشرةً يجد عادةً نص alt الخاص بالمصغّرة نفسه ليعيد استخدامه.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار الذي بُني عليه هذا السطح، بمصيدة التركيز ونطاق z.
- [Image](./image.md) — الصورة المضمّنة، ونقطة الدخول إلى خصائص العارض نفسه.
- [IconButton](./icon-button.md) — زخرفة حبّة الإغلاق وحبرها.
- [Drawer](./drawer.md) — البديل الراسي على الحافة حين لا ينبغي للعارض أن يغطي الصفحة.
