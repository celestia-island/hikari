---
title: فيديو
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer فيديو

`HkVideoPlayer` في Vue و`VideoPlayer` في Rust هما المكوّن نفسه على جانبي حد الـ crate: بطاقة مؤطَّرة مظلَّلة حول عنصر فيديو HTML5 أصلي، الفيديو بعرض كامل على خلفية سوداء وتحته تحكّم المتصفح نفسه. لا شيء في عملية النقل يخصّ المكتبة. سطح الخاصيات هو الحقول الثمانية نفسها في النصفين (`src` و`poster` و`autoplay` و`controls` و`loop_` و`muted` و`class` و`style`).

- وترويسة الملف نفسها تقول ما تقوله الصفحة: هذا يلفّ العنصر الأصلي بمسطَّح وبسيط، وعناصر التحكم المخصّصة مكانها في مضيف أو مشغّل طرف ثالث. فإن احتاجت صفحة شريط فرك بعلامات فصول، أو مفتاح صورة داخل صورة، أو سلّم جودات، فذلك عمل المضيف حول عنصر فيديو عارٍ.
- والصورة الساكنة بحالات تحميل وخطأ مدمجة هي [ImagePreview](./image-preview.md)؛ والصورة الساكنة المفتوحة ملء الشاشة فوق الصفحة [ImageLightbox](./image-lightbox.md). ولا واحدة منهما تشغّل وسائط.
- والنصف الصوتي من الزوج القديم نفسه هو [مشغّل الصوت](./audio-player.md).

## الاستيراد

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` دالة عادية، `VideoPlayer(VideoPlayerProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `VideoPlayer { … }`. و`#[define_props]` يعطي كل حقل قيمة افتراضية — `src` السلسلة الفارغة، تمامًا كما تطبعها جدول الـ API أدناه — فيجوز في شكل العنصر حذف أي حقل؛ غير أنّه بلا `src` لا وسائط لتشغيلها، والمضيف يمرّرها دائمًا صراحةً.

شكل Rust دالة عادية `VideoPlayer(VideoPlayerProps { … })`؛ و`#[define_props]` يعطي كل الحقول قيمًا افتراضية (`src` السلسلة الفارغة)، ويمكن إسقاط الحقول في شكل العنصر. المضيف يمرر `src` دائمًا صراحةً. أما شكل Vue فيأخذ الحقول نفسها بإملاء Vue: `poster` سلسلة نصية عادية في النصفين (حقل Rust هو `String` لا اختياري — والسلسلة الفارغة الافتراضية تكتب الخاصية رغم ذلك، ومعظم المتصفحات تقرأها كـ«لا ملصق»)، و`loop_` يحتفظ بشرطته السفلية اللاحقة في النصفين — `loop` كلمة مفتاحية في Rust، وVue تحمل الإملاء نفسه ليبقى اسما الخصائص واحدًا.

## الإطار والفيديو

الجذر `div.hk-video-player` واحد والفيديو ابنه الوحيد. وتعطي الورقة الجذر خلفية حاوية، وإطاراً 1px، ونصف قطر 8px، و`overflow: hidden` (فتُقتطع زوايا الفيديو إلى الإطار)، وظلاً ناعماً؛ والفيديو `width: 100%`، و`display: block`، ويُرسم على `#000`، ولهذا يُقرأ مقطع بحواف سوداء شريطاً داكناً واحداً فيه شريط فيلم. ولا خاصية نسبة أبعاد: فالعنصر يأخذ نسبة الملف نفسه، فمقطع 16:9 و4:3 في العمود نفسه ينتجان ارتفاعين مختلفين.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## أعلام التشغيل

تستقرّ الأعلام الأربعة على السمات الأصلية كما هي: `autoplay` (`false`)، و`controls` (`true`)، و`muted` (`false`) و`loop_` (`false` — والشرطة السفلية الختامية تُبقي كلمة Rust المحجوزة خارج المعرّف؛ والسمة التي يغذّيها `loop`). ومع `controls: false` يُظهر السطح الملصق أو الإطار الأول ولا شيء غيرهما: فالمكوّن لا يرسم أداة تشغيل خاصة به، فملف بلا ملصق وعناصر تحكم مطفأة يبدو صورة ساكنة.

و`muted` يهمّ هنا أكثر منه في الصوت: ففيديو `autoplay` لا يقبله المتصفح إلا مكتوماً (أو بعد منح المستخدم للتشغيل)، فالزوج العملي للتشغيل التلقائي `autoplay` مع `muted`، والمستخدم يُلغي الإسكات عبر عناصر التحكم الأصلية.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## مخارج حاوية الهروب ونطاق الورقة

`class` تُلحق بعد `hk-video-player`، و`style` تُكتب على الحاوية، فيستطيع المضيف تحديد العرض، أو منح الإطار نسبة أبعاد ثابتة عبر الغلاف، أو إضافة هامشه، دون تفريع الورقة. وتحمل الورقة أيضاً قاعدتين خاصتين بـ WebKit تعيدان تلوين لوحة التحكم الأصلية (`::-webkit-media-controls-panel`) وقراءتَي الوقت، مستخدمةً `--hi-color-bg-elevated` و`--hi-color-text-primary` — وعلى Firefox وعلى Safari قبل كشف هذه العناصر الزائفة تحفظ عناصر التحكم ألوان المتصفح نفسها وإعادة التلوين خاملة ببساطة.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**الخصائص** — `VideoPlayer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## عيوب في المصدر يجدر معرفتها

- **ملاحظة "لا دعم للفيديو" ليست نصاً.** فالرسم يحمل تعليق `// Your browser does not support the video tag.` داخل عنصر الفيديو، ولا يرسم شيئاً: فنص البديل الذي كان القارئ سيراه على متصفح قديم تعليق في المصدر لا ترميزاً. فإن كان ذلك البديل يهمّ، فالمضيف يكتبه.
- **`title` ليست خاصية ولا اسم يمكن الوصول إليه.** فالمكوّن لا يكشف قناة تسمية إطلاقاً، فاسم الفيديو الذي يمكن الوصول إليه يأتي من `aria-label` على غلاف المضيف — والعنصر نفسه يعلنه المتصفح "video" بلا اسم.
- **`poster` من النوع `String` لا `Option<String>`.** فمع السلسلة الفارغة الافتراضية تُكتب السمة رغم ذلك (`poster=""`)، ويعاملها معظم المتصفحات "بلا ملصق"، لكن المضيف الذي يقرأ الترميز المرسوم يرى سمة فارغة لا غيابها. النصفان يتصرفان بالطريقة نفسها — إن كانت تلك الاحتياطية مهمة، فالمضيف هو من يكتبها. نصف Vue يعكس الحقل كسلسلة عادية للسبب نفسه.

وهذه عيوب لا مزايا؛ فلا تنقلها إلى بديل.

## إمكانية الوصول

- التشغيل تشغيل المتصفح: فـ `controls` يعطي عُدّة قابلة للتشغيل بلوحة المفاتيح، معلَنةً، ومترجمة، والمكوّن لا يضيف تسميات ولا مسار ترجمة ولا نصاً مكتوباً. فالترجمات يجب تأليفها أبناء `<track>`، وهذا المكوّن لا يأخذ أبناء.
- ومع `controls: false` يكون الفيديو غير قابل للتركيز ولا سبيل إلى تشغيله من لوحة المفاتيح؛ وذلك التركيب لا يليق إلا بحلقة زخرفية بـ `autoplay` + `muted`.
- وحلقة `autoplay` + `muted` تُرضي توقّع "لا صوت مفاجئ"؛ أما `autoplay` بصوت فيحجبه المتصفح، وحيث لا يحجبه يخالف التوقّع. والحركة المتكررة حركة تظلّ تتحرّك أيضاً — فاحترم تفضيل الحركة المخفَّفة عند المستخدم على مستوى المضيف، لأن المكوّن لا مفتاح لديه لذلك.
- والإطار `div` عادي بلا دور، فلا يضيف علامة معمارية؛ فمعرض مقاطع لا تجميع له إلا أن يوفّره المضيف.

## المكوّنات ذات الصلة

- [مشغّل الصوت](./audio-player.md) — نصف الصوت من زوج الوسائط القديم نفسه، مبني بالطريقة نفسها.