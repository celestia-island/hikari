---
title: شريط صور متحرّك (قديم)
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel شريط صور متحرّك (قديم)

`Carousel` هو مُنزلق الصور / المحتوى في حزمة Rust: مسار يمرّ أفقياً بأبناء يمرّرهم المستدعي، وزوجا أزرار سهم، ونقاط مؤشر أو خط، ومؤقّت تشغيل تلقائي اختياري مع زر إيقاف مؤقت. وهو مكوّن عرض الشرائح الوحيد في الحزمة.

تصف هذه الصفحة **سطح نقل قديم**. فقد استقرّ `Carousel` في حزمة Rust قبل وجود صفحات المكوّنات و**لا نظير له في Vue** — فـ `packages/vue/src` لا تشحن `HkCarousel`، ومن ثمّ لا يصدّره شيء في برميل Vue. والمكوّن موثَّق كي يظل مضيف Rust قادراً على استخدامه، وكي يكون لخلفه عقد صريح ينقل منه؛ فاعتبر شكله مجمَّداً لا نمط البيت لعروض الشرائح الجديدة.

- نموذج الشريحة هو "أبناء المسار، شريحة لكل ابن": فـ `total` هو عدد الأبناء في الجزء، والابن الذي ليس عنصراً (عقدة نص، أو جزء متداخل) يكسر العدّ. وهذا يجعله أساساً خاطئاً لمعرض مدفوع بالبيانات — فالمضيف الذي لديه مصفوفة صور أوْلَى به أن يرسم الشريط بنفسه.
- الصورة الساكنة الواحدة التي يجب أن تصمد أمام تحميل بطيء أو معطوب هي [ImagePreview](./image-preview.md)؛ والصورة الساكنة الواحدة المفتوحة على كامل الشاشة فوق الصفحة هي [ImageLightbox](./image-lightbox.md). وشريط من البطاقات مرتّب في ممرات هو [Kanban](./kanban.md).
- النصفان الصوتي والمرئي من عائلة الوسائط القديمة نفسها هما [AudioPlayer (legacy)](./audio-player.md) و[VideoPlayer (legacy)](./video-player.md).

## الاستيراد

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel` دالة عادية، `Carousel(CarouselProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `Carousel { … }`. وأبناؤه هم الشرائح — الفتحة الافتراضية — فعدد الأبناء الذي تمرّره *هو* عدد الشرائح.

## الشرائح والمسار

الجذر `div.hk-carousel` (بوضع relative، و`overflow: hidden`، ونصف قطر صغير، وخلفية حاوية)؛ وداخله `div.hk-carousel-track` صف مرن نمطه المضمّن `translateX` قيمته `-100% × currentIndex`. فكل ابن من أبناء المسار شريحة بعرضه **إن كان الابن نفسه يملأ المسار** — فالمكوّن لا يضبط عرضاً على أي شريحة، وهي الفخّ الذي يحوّل قائمة `<div>` ساذجة إلى كومة كتل بعرض كامل لا إلى صف بطاقات. أعطِ كل ابن عرضاً صريحاً أو `flex: 0 0 100%`.

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

مع `autoplay: 0` لا يتسلّح المؤقّت أبداً، فلا يُرسم زر الإيقاف المؤقت كذلك (`show_pause && autoplay > 0 && total > 1`).

## الأسهم والمؤشرات وزر الإيقاف المؤقت

يرسم `show_arrows` (افتراضياً `true`) زرّين دائريّين موضوعةً موضعاً مطلقاً، `‹` و`›`، بعرض 40px، كل منهما على 16px من جانبه وموسَّط رأسياً. ويكون كلاهما `disabled` حين تكون هناك شريحة واحدة على الأكثر. ويختار `indicator_type` إما `Dots` (صف موسَّط من نقاط بحجم 8px على 16px من الأسفل)، أو `Line` (شريط بعرض كامل بارتفاع 4px)، أو `Hidden`؛ ويسمّي `indicator_position` الموضع `Bottom` / `Top` / `Left` / `Right`، لكن الأسفل والأعلى وحدهما يبلغان الورقة فعلاً — فالأيسر والأيمن يطويان المؤشر إلى مخفي، لأن أصناف المؤشر هي صف النقاط أو الخط السفلي، ومفتاح الموضع لا CSS له في الحالتين الرأسيتين.

النقاط عناصر زر حقيقية تحمل `aria-label="Slide {n}"`، و`disabled` حين تكون هناك شريحة واحدة على الأكثر، وتأخذ النشطة `hk-carousel-dot-active`. وضغطة كل نقطة تكتب الفهرس مباشرة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## التشغيل التلقائي و`infinite` و`initial_paused`

`autoplay` **فاصل بالمللي ثانية** (`5000` افتراضياً؛ و`0` يعطّله). والمؤقّت `set_timeout` لمرة واحدة يُعاد تسليحه عبر `use_effect`: كل نبضة تنطلق بعد `autoplay` مللي ثانية، ويعيد التأثير تشغيل نفسه فقط حين يتغيّر الفاصل أو علم الإيقاف أو عدد الشرائح — و**لا** يعيد تشغيل نفسه حين يتغيّر الفهرس، فالمؤقّت يُسلَّح مرة واحدة والشريحة التي يتقدّم إليها هي ما يكون عليه الفهرس في تلك اللحظة.

يقرّر `infinite` ما يحدث في النهاية: مع `infinite` يلتف الفهرس التالي، وبدونه تتوقف الحركة عند الشريحة الأخيرة — لكن المؤقّت يظل يعيد تسليح نفسه، فالشريط المتشغّل تلقائياً وغير اللانهائي يشغل الساعة إلى الأبد بعد أن يبلغ النهاية. اضبط `autoplay: 0` لمعرض غير دوّار.

يزرع `initial_paused` علم الإيقاف؛ وزر الإيقاف المؤقت (يظهر فقط مع `show_pause && autoplay > 0 && total > 1`) يقلبه وينتقل بين رسم التشغيل ورسم الإيقاف المؤقت بـ `aria-label` "Play" / "Pause".

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Carousel`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

تُظهر لقطة الشاشة الحالة الموقوفة: زر الإيقاف المؤقت يحمل رسم التشغيل والتسمية "Play". ولقطة الشاشة لا تشغّل المؤقّت أبداً، فالشريحة التي يستقرّ عليها هي الأولى مهما قال الفاصل.

## ملاحظات المصدر: ما يجب ألا يرثه النقل

- **الشريحة بلا عرض.** المسار صف مرن من أبنائك، والمكوّن لا يمنح أياً منهم عرض شريحة؛ والابن الذي لا يملأ المسار ينحرف عن حساب `translateX`. وهذا أكبر سبب واحد لبناء معرض بدل تغليف واحد.
- **`indicator_position` ساكن جزئياً.** فـ `Top` و`Bottom` كلاهما يُقابلان قائمة أصناف صف النقاط نفسها، و`Left` / `Right` يطويان المؤشر إلى `hk-carousel-indicators-hidden` لأن الورقة لا قاعدة مؤشر رأسية فيها.
- **إضافات من نوع `show_slider` غير موجودة هنا** — لكن الفجوة المكافئة موجودة: لا خاصية `class` ولا `style` على الشريط، فلا يستطيع المضيف تحجيم الجذر أو تنسيقه دون محدِّد سلف.
- **المؤقّت يعيد تسليح نفسه بصرف النظر عن النهاية.** بدون `infinite` يتوقف الفهرس عن التقدّم عند الشريحة الأخيرة بينما يظل المهلة تُجدول.

## إمكانية الوصول

- الأسهم تحمل رسماً فقط (`‹` / `›`) وبلا `aria-label`، فيعلن عنها قارئ الشاشة "زر" مرتين. أما النقاط فلديها أسماء ("Slide 1"، "Slide 2")، وهو ما يجعل صف النقاط أداة التحكّم الأكثر صلاحية للاستخدام.
- لا `role="region"`، ولا `aria-roledescription="carousel"`، ولا منطقة حيّة: فتغيير الشرائح لا يعلن شيئاً، والمستخدم الذي لم يكن ينظر إلى الشريط لن يعرف أنه تحرّك.
- التشغيل التلقائي مصدر حركة وتغيّر محتوى لا يراعي تفضيل تقليل الحركة، ولا يوقف نفسه عند التحويم أو التركيز. وتمرير `initial_paused: true` (أو `autoplay: 0`) هو الافتراضي الآمن الوحيد إلى أن يوصل المضيف إيقافاً خاصاً به.
- كل شريحة هي ما رسمته أنت: فإن كانت صورة فأعطها نصاً بديلاً حقيقياً؛ فالشريط لا يضيف أي نص.
- محتوى الشرائح في الـ DOM سواء كانت على الشاشة أم لا (فالمسار مُزاح لا مُرشَّح)، فيقرأ قارئ الشاشة كل شريحة ويمرّ ترتيب التنقّل بها كلها.

## المكوّنات ذات الصلة

- [ImagePreview](./image-preview.md) — مربّع الصورة الواحدة بحالات التحميل والخطأ وإعادة المحاولة، لصورة واحدة لا لشريط.
