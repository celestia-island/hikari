---
title: عارض الصور
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer عارض الصور

- زخرفة النظرة العامة والتكبير هي [Minimap](./minimap.md)، وتُركَّب تحت اللوحة بمجرد تحميل الصورة — الخريطة المصغّرة موجودة بينما يجلس العرض عند الملاءمة، مع زر إخفاء على شريط التكبير والبطاقة المطوية تُختزل إلى زر خريطة صغير؛
- نموذج الكاميرا نفسه (الملاءمة، وأرضية التكبير، وتقييد التحريك، والمؤشر) هو العقد الذي يتشاركه الجانبان، ويصدّره نظير Rust كدوال خالصة؛
- يستضيف [HkImageLightbox](./image-lightbox.md) هذا العارض من أجل حالة النافذة الكاملة، و[HkImagePreview](./image-preview.md) هو البلاطة التي تفتح واحداً.

- استعمله حين تهمّ البكسلات والحاوية أصغر من الصورة: لقطة شاشة، أو مسح ضوئي، أو مخطط، أو صورة يجب فحصها.
- أما صورة تنتمي إلى التخطيط فحسب فـ `<img>` هو العنصر الصحيح؛ والعارض يستحق كلفته بالتكبير والتحريك.
- فحالة عارض تكلّف الهندسة كلها: قياسات وإيماءات وخريطة مصغّرة. فشبكة مصغّرات لا ينبغي أن تركّب واحداً لكل خلية.

## الاستيراد

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue تتطلب `src`؛ و`alt` افتراضياً `""`. وصيغة Rust دالة عادية، `ImageViewer(ImageViewerProps { … })` و ـ بخلاف معظم النظائر ـ تأخذ الكاميرا كلها كخصائص، لأنها لا تملك أي حالة.

## الكاميرا: الملاءمة والتكبير والتحريك

`fit = min(1, cw / iw, ch / ih)` — ولا تُكبّر أبداً — هي تكبير السكون وأرضية التكبير معاً؛ و`MAX_ZOOM` (8) هو السقف. ويُقيَّد التحريك بحيث لا تكشف صورة مرسومة أكبر من المنطقة المرئية أي فجوة (إذ يجوز لها أن تتحرك بين `viewport - drawn` و`0`)، بينما تُوسَّط الصورة التي تتّسع. والحالة المستقرة هي تلك الملاءمة الموسَّطة، وموضع الملاءمة/التوسيط الأولي لا يتحرك أبداً: فيبقى انزلاق التحويل معطّلاً حتى يثبت كل تمركز يقوده التحميل.

إيماءات Vue نفسها: العجلة تُكبّر حول المؤشر، والنقر المزدوج يقفز بين الملاءمة و`min(MAX_ZOOM, fit * 3)`، والسحب يحريك، والقرص بإصبعين يُكبّر حول المنتصف. وكلها تكتب أرقام الكاميرا الثلاثة نفسها.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` يأخذ النظير الكاميرا كخصائص لأنه لا يملك أي حالة: فـ `scale` من نوع `Option<f64>` حيث `None` (الافتراضية) تعني "كاميرا Vue المستقرة" — أي تكبير الملاءمة — و`Some(zoom)` طلب صريح يُقيَّد داخل `[fit, 8]` وقت الرسم. و`loading` هي **عكس** `loaded` في Vue، لأن خاصية Rust لا تستطيع أن تكون افتراضياً `true` دون أن تكذب بشأن الرسم الأول: فـ `loading: true` (الافتراضية) هي الحالة الابتدائية في Vue. وصندوقا المنطقة المرئية والمحتوى خصائص أيضاً — فـ Vue تقيس `clientWidth` و`naturalWidth`، وهو ما لا يستطيع مكوّن فعله في ذلك المضيف — وجود الصفر على أي جانب يعني "مجهول"، فيرتد إلى `fit = 1` وتحريك غير مقيَّد.

## التحميل والمؤشرات والدوران

يُركَّب `<img>` فوراً ويحمل `.is-loading` حتى تُطلق حادثة `load` الخاصة به؛ وتجلس دوّارة فوقه في الأثناء. ومؤشر منطقة الصورة مُشتق لا منمَّق يدوياً: `zoom-in` عند الملاءمة، و`grab` بمجرد التكبير، و`grabbing` أثناء السحب. ويُمرَّر نص `alt` حرفياً، فعرض فوق معرض يمنح كل إطار وصفه الخاص.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

الزوج في Rust يحسب الكاميرا كما تفعل `setZoom` + `clampPan`، فيُظهر الإطار عرضاً بالضعف مرتكزاً عند الزاوية المقيَّدة لا عند إزاحة اعتباطية. و`rotation_turns` امتداد من جانب Rust: `0` (الافتراضية) يُنتج سلسلة التحويل الخاصة بـ Vue بايتاً ببايت، والربع دورة غير الصفري يدوّر الصورة المرسومة **و** صندوق الملاءمة/التحريك معها، وهو ما تحتاجه صورة تحمل علامة EXIF أو تبديل الاتجاه. وVue لا تملك خاصية دوران.

## عناصر تحكّم المضيف والخريطة المصغّرة

في Vue يرسم العارض [Minimap](./minimap.md) تحت اللوحة بمجرد تحميل الصورة ويغذّيها بالكاميرا وحدود المحتوى. وتبقى البطاقة كاملة طوال الجلسة — الخريطة المصغّرة موجودة حتى عند الملاءمة، حيث يغطي مستطيل المنطقة المرئية المتقطّع المصغّرة كلها ببساطة (توجيه مستخدم 2026-12-30، ناقضًا صيغة الشريط وحده عند الملاءمة السابقة: أراد المستخدم ملاحًا مقيمًا لا مطويًا افتراضيًا) — وهي `collapsible`: خانة نهاية السطر في شريط التكبير تخفيها، والحالة المطوية هي زر الخريطة الصغير الذي يعيدها. ويعطي العارض الخريطة المصغّرة `overpan={0}`: فملاحة الصورة لا تحتاج أبدًا إلى متّسع خارج الصورة — فالتحريك مقيَّد بها، فلا يستطيع مستطيل منفذ العرض مغادرتها — وبلا فيض التحريك التاريخي البالغ نصف المحتوى تملأ الصورة المصغّرة بطاقة 200×110 بدل ربعها.

ونظير Rust لا يركّب الخريطة المصغّرة بنفسه — فذلك التوصيل من عمل Vue، وهو يقرأ الحاوية بقياسات حيّة لا يستطيعها مكوّن بلا حالة — فيعرض بدلاً منها فتحة `controls`: يركّب المضيف فيها أي متصفّح يريده في الموضع نفسه. وحساب الكاميرا الذي يحتاجه المضيف مُصدَّر — `image_viewer_wheel_scale`، و`image_viewer_anchor_pan`، و`image_viewer_double_click_target`، و`image_viewer_transform` — فيستطيع المضيف تنفيذ الإيماءات وإرجاع الأرقام.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```
## الطبقة العلوية: الرسم في فضاء الصورة

فتحة `overlay` هي حيث يرسم المضيف **ببكسلات الصورة نفسها**—— مقابض التحديد والخطوط والعلامات—— دون إعادة تنفيذ الكاميرا. غلافها يركب التحويل نفسه الذي يركبه `<img>` (سلسلة محسوبة واحدة: نفس الإزاحة، نفس التكبير، نفس الانزلاق المُسلَّح)، فكل ما ترسمه الفتحة يتبع البكسلات التي تُعلِّقها عبر كل إيماءة. تتلقى الفتحة `{ width, height, zoom }`: الحجم الطبيعي هو إطار الإحداثيات، و`zoom` هو مقياس الكاميرا—— بتحجيم الزخارف عند `1 / zoom` تبقى المقابض والخطوط ثابتة على الشاشة.

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

عقد المؤشر: الغلاف **شفاف للمؤشر**. مؤشر فوق منطقة غير مرسومة يصل إلى الصورة ويتحرك (pan) كما كان تمامًا؛ محتوى الفتحة يشترك عبر `pointer-events: auto`، والمؤشر الذي يهبط على محتوى مشترك **لا يحرّك العارض أبدًا ولا يلتقطه العارض أبدًا** (إلا إذا أعاد المحتوى المنطقة — انظر أدناه)—— تلك الإيماءة ملك المستهلك—— بينما يظل التكبير بالعجلة والتكبير بالنقر المزدوج والقرص بإصبعين يعملان من أي مكان (مستهلك في منتصف خط يرى `pointerdown` الثاني ويمكنه إلغاء خطه). لا تُركَّب الطبقة إلا بعد تحميل الصورة (إطار بلا أبعاد لا إحداثيات له)، وتُزال عند تغيّر `src` حتى تُحلّ الصورة الجديدة.

 يتتبّع الغلاف المؤشرات المشتركة في **مرحلة الالتقاط**، لذا يجوز للمستهلك إيقاف الانتشار على محتواه الخاص — فـ `pointerup` المبتلع لا يترك إصبعًا شبحيًا — والالتقاط الذي يأخذه المستهلك ويطلقه يبقى ملكه: العارض لا يُزل مؤشرًا لم يلتقطه قط. يُستدعى الفتحة من جديد عند كل إطار رندر للكاميرا ( كل إطار إزاحة / تكبير يمرّر إليها خصائص جديدة )، فاحتفظ بحالة الرسم في مكوّنات فرعية أو خارج الفتحة لا في إغلاق الفتحة؛ و`pointerdown` الثاني الذي ينتظره مستهلك يلغي خطه يُرى من حاوية العارض فصاعدًا — ومن عنصر المستهلك نفسه حين يهبط الإصبع عليه؛ والعنصر الذي ليس على مسار الحدث (محتوى فتحة لم يصبه الإصبع) لا يراه.

قد يعيد المحتوى المشترك منطقة **إلى العارض**: عنصر (أو سلف حتى الغلاف) يحمل `data-hk-viewer-pan`. والمؤشر الذي يهبط هناك يتحرك (pan) ويُلتقط تمامًا كما لو هبط على الصورة — فاليد تمسكه — بينما يظل المستهلك يرى الضغطة المتصاعدة (ويجوز له إلغاء التحديد بها). ويلبس الغلاف مؤشر الصورة نفسه (`zoom-in` عند الملاءمة، و`grab` مع التكبير، و`grabbing` أثناء التحريك)، فيُقرأ محتوى الفتحة الذي يترك المؤشر يرثه كالسطح نفسه؛ وأداة `select` في [ImageAnnotator](./image-annotator.md) تعلّم فراغها بهذه الطريقة.

`[D]` الطبقة العلوية موجودة في Vue فقط: مرآة Rust ليس لديها فتحة لها بعد—— سطح `controls` في المرآة هو مقعد الخريطة المصغّرة، وليس طبقة رسم.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**الخصائص** — `ImageViewer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

الزوج في Rust يركّب نظير **[Minimap](./minimap.md)** في فتحة `controls` — وهو المتصفّح الوحيد الذي له توأم في Rust — وهذا بالضبط ما يفعله المضيف ليحاكي تركيب Vue. `[D]` ومعالجة المؤشر تختلف في موضع واحد يجدر معرفته: فالنظير يربط سلسلة `pointerdown` / `pointermove` / `pointerup` / `pointercancel` الحقيقية ويمرّر الحادثة مطبوعة النوع، لكن الإفلات **خارج** اللوحة لا يجد `pointerup` هناك (فلا التقاط من جهة المكوّن)، فيُستعاد من أول `pointermove` يبلّغ عن `buttons == 0` — ولا إلا ما دام المضيف يبقي `dragging: true`، وهي عقيدة العمل التي تجعل تلك الاستعادة ممكنة.

**حدّ المقتطف.** سياج Rust يرسم الكاميرا الساكنة التي سُلّمت إليه: فـ `<img>` حاضر بتحويله ومؤشره، والدوّارة غائبة بمجرد `loading: false`، ولا معالج إيماءة يعمل أبداً في المقتطف.

## إمكانية الوصول

- يحمل `<img>` نص `alt` حرفياً، فمحتوى العارض المفيد هو بالضبط الوصف الذي كتبه المضيف — و`alt` الفارغة تجعله زخرفياً، وهو الخيار الصحيح داخل عارض ملء شاشة يسمّي الصورة في مكان آخر أصلاً.
- اللوحة غير قابلة للتركيز والإيماءات مؤشَّرة: فلا يستطيع مستخدم لوحة المفاتيح تحريكها أو تكبيرها. وأزرار الخريطة المصغّرة ([Minimap](./minimap.md)) هي مسار التكبير المتاح بلوحة المفاتيح، والمضيف الذي يحتاج تحريكاً بلوحة المفاتيح عليه إضافة عناصر تحكّمه الخاصة.
- دوّارة التحميل بلا تسمية نصية؛ وإعلان الصورة بلا بكسلات بعد هو الحالة الصادقة، والخطأ لا يُرسم كسطح مستقل كذلك — فمعالج `error` يبلّغ عن الفشل والمضيف يقرّر ما يُعرض.
- المؤشر المشتق أداة إشارة بصرية فقط — لا يصير الاسم المفيد لأي شيء أبداً — فلا شيء في الإيماءة يغيّر ما يقرؤه قارئ الشاشة.
- يُعبَّر عن التكبير بصرياً وفي قراءة الخريطة المصغّرة المئوية؛ ولا `aria-valuenow` على اللوحة نفسها، فيتعلّم مستخدم قارئ الشاشة مستوى التكبير من تسمية المتصفّح لا من الصورة.

## المكوّنات ذات الصلة

- [Minimap](./minimap.md) — زخرفة النظرة العامة والتكبير التي يركّبها هذا العارض تحت لوحته، والمتصفّح الوحيد الذي يستطيع مضيف Rust إدراجه بنفسه.
