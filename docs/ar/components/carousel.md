---
title: العرض الدوّار
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel` في Vue و`Carousel` في Rust هما المكوّن نفسه على جانبي حدود الـcrate: شريط تمرير للصور/المحتوى — مسارٌ يُزاح أفقيًا يحمل الأبناء الذين تمرّرهم، وزرّي سهم دائريين، ومؤشر نقطي أو خطي، ومؤقّت تشغيل تلقائي بمفتاح إيقاف مؤقت. إنه مكوّن عرض الشرائح الوحيد في الـcrate، وهو مرآة إرث بمواءمة: وُجد ليَرسم صفحة Rust وصفحة Vue الشريط نفسه، لا لتخيّره الأسطح الجديدة.

- نموذج الشريحة هو «أبناء المسار، ابنٌ لكل شريحة»: عدد الشرائح هو عدد الأبناء الممرَّرين، والمكوّن لا يضبط أي عرض للشريحة — ابنٌ لا يملأ المسار يكسر حساب `translateX`. لذلك فهو أساس خاطئ لمعرض يقرره المحتوى — مضيفٌ يملك مصفوفة صور الأجدى أن يرسم الشريط بنفسه.
- صورة ثابتة واحدة يجب أن تنجو من تحميل بطيء أو مكسور هي [ImagePreview](./image-preview.md)؛ وصورة ثابتة تُفتح بملء الشاشة فوق الصفحة هي [ImageLightbox](./image-lightbox.md). وشريط بطاقات مصفوفة في مسارات هو [Kanban](./kanban.md).
- نصفا الصوت والفيديو من عائلة الوسائط القديمة نفسها هما [AudioPlayer (legacy)](./audio-player.md) و[VideoPlayer (legacy)](./video-player.md).

## الاستيراد

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

النصفان يأخذان السطح الميداني نفسه بثمانية حقول. صيغة Rust هي `Carousel(CarouselProps { … })` — وفي `rsx!` تكون الصيغة العنصرية `Carousel { … }` — وأبناؤه هم الشرائح: الخلية الافتراضية، فعدد الأبناء الممرَّرين *هو* عدد الشرائح. صيغة Vue تكتب الحقول نفسها `autoplay` و`showArrows` و`indicatorPosition` و`indicatorType` و`showPause` و`infinite` و`initialPaused`، والشرائح في الخلية الافتراضية.

**[D]** انحرافٌ مقصود واحد في المرآة: نصف Rust يحصي أبناء `VNode::Fragment`، فابنٌ واحد غير الفرع (عنصر عارٍ أو عقدة نص) يُحصى صفرًا من الشرائح؛ نصف Vue يحصي أبناء الخلية الافتراضية — كل ابن شريحة، مهما كان نوع العقدة. أطعِم النصفين قائمة عناصر فيتفقا.

## الشرائح والمسار

الجذر `div.hk-carousel` (relative و`overflow: hidden` ونصف قطر صغير وخلفية حاوية)؛ وداخله `div.hk-carousel-track` صف flex أسلوبه المضمّن `translateX` بمقدار `-100% × currentIndex`. فكل ابن من أبناء المسار بعرض شريحة واحدة **بشرط أن يملأ الابنُ المسارَ بنفسه** — المكوّن لا يضبط عرضًا لأي شريحة، وهذه هي الفخّ الذي يحوّل قائمة `<div>` ساذجة إلى كومة كتل بعرض كامل لا صفّ بطاقات. أعطِ كل ابنًا عرضًا صريحًا أو `flex: 0 0 100%`.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

مع `autoplay: 0` لا يتسلّح المؤقّت أبدًا، فلا يُصيَّر زر الإيقاف المؤقت أيضًا (`show_pause && autoplay > 0 && total > 1`).

## الأسهم والمؤشر ومفتاح الإيقاف المؤقت

`show_arrows` (الافتراضي `true`) يصيّر زرين دائريين بتموضع مطلق، `‹` و`›`، بعرض 40px، على بعد 16px من كل جانب وممركزين رأسيًا. كلاهما `disabled` عندما لا تزيد الشرائح على واحدة. `indicator_type` ينتقي `Dots` (صف buttons بعرض 8px متمركز على 16px فوق القاع)، أو `Line` (شريط بعرض 4px كامل العرض — لا يزال *يحمل صف النقاط بداخله*، لأن حاوية الشريط تُبنى مرة واحدة والنقاط تُبثّ داخله في النصفين معًا)، أو `Hidden`؛ و`indicator_position` يرشّح `Bottom` / `Top` / `Left` / `Right`، لكن bottom وtop فقط يبلغان الورقة فعلًا — left وright يطويان الشريط إلى `hk-carousel-indicators-hidden`، لأن أصناف المؤشر هي صف النقاط أو خط القاع، ومفتاح الموضع لا CSS له في الحالات الرأسية.

النقاط عناصر button حقيقية تحمل `aria-label="Slide {n}"`، وتكون `disabled` عندما لا تزيد الشرائح على واحدة، والنشطة تحمل `hk-carousel-dot-active`. ضغط كل نقطة يكتب الفهرس مباشرة. شقّ توطيني واحد: نصف Vue يقرأ نصوص الشريط من الفهرس (`hikari::carousel.slideLabel` و`hikari::carousel.play` و`hikari::carousel.pause`) فتتبع الأسماء لغة الصفحة؛ ونصف Rust يكتب الحروف الإنجليزية الحرفية. رمزا السهم نصٌ عاري `‹` / `›` بلا اسم يمكن الوصول إليه في النصفين.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay` هو **فاصل زمني بالمللي ثانية** (`5000` افتراضيًا؛ `0` يعطّل المؤقّت ومعه زر الإيقاف المؤقت). المؤقّت **ذو طلقة واحدة** في النصفين: كل تسليح يطلق بعد `autoplay` ملّي ثانية، ويتقدم **شريحة** واحدة، ولا يعيد تسليح نفسه أبدًا من تلقاء نفسه — ودورة إيقاف/استئناف تسلّحه مرة أخرى. في Rust لا يتتبع الأثر المسلِّح تلقائيًا إلا علم الإيقاف المؤقت (الفاصل والعدد نسختان ملتقطتان هناك)؛ بينما تراقب مرآة Vue الثلاثة كلها، فتغيير الفاصل أو العدد يعيد تسليح مؤقّتها أيضًا — انحراف موثَّق بين النصفين. الإيقاف المؤقت **لا** يلغي طلقة مسلَّحة: الأثر في Rust بلا تنظيف (مقبض المهلة يُهمَل)، فالطلقة المسلَّحة قبل الإيقاف تهبط بعده وتتقدم شريحة إضافية قبل أن يهدأ العرض الدوّار. تحافظ مرآة Vue على هذا السلوك عمدًا؛ أما نقاط إعادة التسليح الأخرى لديها (فاصل جديد، عدد جديد، استئناف) فتهمل أي مؤقّت متبقٍّ أولًا، فلا تكون أبدًا إلا طلقة واحدة في الطريق.

`infinite` يقرر ماذا يفعل الإطلاق عند النهاية: مع `infinite` يلفّ الفهرس التالي، وبدونه يتوقف الحركة عند آخر شريحة — لكن الإطلاقة المسلّحة تحدث رغم ذلك، فإعادة التسليح مرارًا لا تكديس إلا إطلاقات في الخواء. لمعرض بلا حلقة اجعل `autoplay: 0`. زرا السهم يلفّان في الطرفين في النصفين سواء وُجد `infinite` أم لا.

`initial_paused` يبذر علم الإيقاف المؤقت؛ وزر الإيقاف المؤقت (لا يظهر إلا مع `show_pause && autoplay > 0 && total > 1`) يبدّله ويقايض رمز التشغيل برمز الإيقاف مع `aria-label` بالقيمتين "Play" / "Pause" (مفاتيح الفهرس المذكورة في Vue، والحروف الحرفية في Rust).

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

اللقطة تعرض حالة الإيقاف المؤقت: زر الإيقاف يحمل رمز التشغيل والتسمية "Play". اللقطة لا تشغّل المؤقّت أبدًا، فالشريحة التي يقف عندها هي الأولى مهما قال الفاصل.

## ملاحظات المصدر: ما يجب ألا يرثه الإرث

- **الشريحة بلا عرض.** المسار صف flex من أبنائك، والمكوّن لا يمنح أيًّا منهم عرض شريحة؛ الابن الذي لا يملأ المسار ينحرف عن موافاة حساب `translateX`. هذا أكبر سبب لبناء معرض لا لتغليف معرض.
- **`indicator_position` خامل جزئيًا.** `Top` و`Bottom` كلاهما يُساق إلى قائمة أصناف صف النقاط نفسها، و`Left` / `Right` يطويان الشريط إلى `hk-carousel-indicators-hidden` لأن الورقة لا قاعدة رأسية للمؤشر فيها.
- **إطلاقة واحدة لكل تسليح.** مؤقّت التشغيل التلقائي يتقدم شريحة واحدة بالضبط لكل تسليح ولا يعيد التسليح إلا بمفتاح الإيقاف المؤقت — إنه ليس حلقة فاصلة زمنية — والإيقاف المؤقت لا يلغي طلقة مسلَّحة: الطلقة المسلَّحة قبل الإيقاف تهبط متأخرة شريحة واحدة. الصفحة التي تريد تشغيلًا تلقائيًا متصلًا تملك مؤقّتًا حقيقيًا وتقود الفهرس (وسهمَي هذه المرآة ونقاطها هما مسار الكتابة).
- **لا prop للـ`class` أو الـ`style` على العرض الدوّار**: لا يستطيع مضيف تحجيم الجذر أو توضوعه دون محدِّد سلف.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

## إمكانية الوصول

- السهمان يحملان رمزًا (`‹` / `›`) بلا `aria-label` في النصفين، فيعلن قارئ الشاشة أنهما «زر» مرتين. النقاط لها أسماء («Slide 1»، «Slide 2» — محلَّاة في Vue، حروف إنجليزية في Rust)، وهذا ما يجعل صف النقاط التحكم الأجدى.
- لا `role="region"` ولا `aria-roledescription="carousel"` ولا منطقة live: تبديل الشرائح لا يعلن شيئًا، ومن لم يكن ينظر إلى الشريط لن يعلم أنه تحرك.
- التشغيل التلقائي مصدر حركة وتغيّر محتوى بلا تقدير لتفضيل reduced-motion ولا إيقاف تلقائي عند المرور أو التركيز. تمرير `initial_paused: true` (أو `autoplay: 0`) هو الافتراض الآمن الوحيد حتى يؤصل المضيف إيقافًا من نفسه — ومؤقّت الإطلاقة-لكل-تسليح يعني أن الحركة المتصلة تتطلب حلقة يقودها المضيف أصلًا.
- كل شريحة هي ما صيّرته أنت: إن كانت صورة فأعطها نص alt حقيقيًا؛ العرض الدوّار لا يضيف شيئًا.
- محتوى الشرائح في الـDOM سواء كان على الشاشة أم لا (المسار يُزاح لا يُصفّى)، فيقرأ قارئ الشاشة كل شريحة ويمر ترتيب الجدولة عبرها جميعًا.

## المكوّنات ذات الصلة

- [ImagePreview](./image-preview.md) — مربّع الصورة الواحدة بحالات تحميل وخطأ وإعادة محاولة، لصورة واحدة لا شريط.
- [ImageLightbox](./image-lightbox.md) — العارض بملء الشاشة لصورة واحدة تُفتح فوق الصفحة.
