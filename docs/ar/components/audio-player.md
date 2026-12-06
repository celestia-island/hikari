---
title: مشغّل صوت (قديم)
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer مشغّل صوت (قديم)

`AudioPlayer` بطاقة وسائط خاصة بـ Rust: صورة غلاف اختيارية بجانب عنوان وفنان اختياريين، فوق عنصر صوت HTML5 أصلي بعناصر تحكّم المتصفح نفسها. وهو أصغر شيء يُظهر "هذه مقطوعة" في صفحة Rust.

توثّق هذه الصفحة **سطح ترحيل قديم**. فالـ `AudioPlayer` استقرّ في crate الـ Rust قبل وجود صفحات المكوّنات و**لا نظير له في Vue** — فـ `packages/vue/src` لا يشحن `HkAudioPlayer`، فلا شيء في برميل Vue يصدّره ولا نظير للورقة المنظورة المشتركة التي تصفها الصفحات الأخرى هنا. والمكوّن موثَّق كي يواصل مضيف Rust استخدامه وكي يكون للبديل عقد صريح يُرحَّل منه؛ فعامِل شكله كمجمد لا كنمط الدار لواجهة صوت جديدة.

- المشغّل كله عنصر صوت واحد: النقل والتنقّل والبحث ومستوى الصوت والزمن المنقضي كلها للمتصفح لا للمكتبة. وإن احتاجت صفحة شريط نقل مخصّصاً (ماسح، أو موجة صوتية، أو سلّم صوت) فذلك ترميز مضيف حول عنصر صوت عارٍ، لا خاصية في هذا المكوّن.
- والمقطوعة المرسومة كمدخل في قائمة — صف بغلاف وعنوان ومدة — صف قائمة، لا هذه البطاقة. ولعائلة الصورة الساكنة على جانب Vue، انظر [ImagePreview](./image-preview.md) (الرصيف بحالتي التحميل والخطأ) و[ImageLightbox](./image-lightbox.md) (العرض على كامل النافذة).
- وعنصر اللوحة العاري الذي ما زال هذا الـ crate يحمله هو [Canvas (legacy)](./canvas.md)؛ والاثنان يتشاركان الموقف نفسه: "يغلّف عنصراً أصلياً".

## الاستيراد

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` دالة عادية، `AudioPlayer(AudioPlayerProps { … })`؛ وداخل `rsx!` شكل العنصر `AudioPlayer { … }`. وكل حقل له افتراض إلا `src` و`size` — فـ `AudioPlayerProps` بنية خصائص، والحقل المطلوب المحذوف خطأ بناء لا مفاجأة وقت التشغيل. و`src` عنوان URL للوسائط، و`size` إحدى `AudioPlayerSize::Small` / `::Medium` / `::Large`.

## الغلاف والعنوان والفنان

صف الترويسة يُرسم دائماً؛ ونصفاه كلاهما شرطيان. و`cover` عنوان URL لصورة يصير عنصر صورة داخل صندوق مربّع ثابت، والنص البديل مأخوذ من `title` ويعود إلى الحرفي `"Audio cover"`. و`title` و`artist` صفّا نص في عمود المعلومات؛ وكلٌّ منهما يُرسم فقط عند وجوده، فالمشغّل بلا أي منهما يُظهر شريط ترويسة فارغاً فوق النقل بدل ألا ترويسة له إطلاقاً.

```hikari rust
rsx! {
    AudioPlayer {
        src: "https://example.com/audio/field-recording-01.mp3".to_string(),
        title: Some("Field recording 01".to_string()),
        artist: Some("Ada".to_string()),
        cover: Some("https://example.com/covers/field-01.png".to_string()),
        size: AudioPlayerSize::Medium,
    }
}
```

## الأحجام

تختار `size` ثلث قائمة الأصناف الذي يغيّر `max-width` البطاقة ومقاييس الترويسة: فـ `Small` بعرض 280px وغلاف 48px وإدراج ترويسة 12px، و`Medium` بعرض 360px وغلاف 64px و16px، و`Large` بعرض 480px وغلاف 80px و20px. وتتدرّج أحجام خط العنوان والفنان معها. والعرض `max-width` على الحاوية، فالبطاقة ما زالت تتقلّص داخل عمود ضيق.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        AudioPlayer {
            src: "https://example.com/audio/a.mp3".to_string(),
            title: Some("Small".to_string()),
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/b.mp3".to_string(),
            title: Some("Medium".to_string()),
            size: AudioPlayerSize::Medium,
        }
        AudioPlayer {
            src: "https://example.com/audio/c.mp3".to_string(),
            title: Some("Large".to_string()),
            size: AudioPlayerSize::Large,
        }
    }
}
```

## رايات التشغيل و`loop_` ومنافذ الصنف والنمط

تُقابل رايات التشغيل الأربع السمات الأصلية: `autoplay` (`false`)، و`controls` (`true`)، و`muted` (`false`)، و`loop_` (`false`، مكتوبة بشرطة سفلية لاحقة لأن `loop` كلمة محجوزة في Rust — والسمة التي تكتبها هي `loop`). وإطفاء `controls` يترك مشغّلاً **بلا أي نقل يصل إليه المستخدم**: فلا شيء في المكوّن يرسم زر تشغيل، فالمضيف وحده هو من يستطيع تشغيله إن قاد العنصر من الخارج.

و`class` يُضاف بعد صنف الحجم، و`style` يُكتب على الحاوية، فيستطيع المضيف إلباس مثال واحد سمته أو حجمه دون تشعيب الورقة. وتقرأ الورقة عائلة المتغيرات `--hi-*`، بـ `--hi-color-bg-container` / `--hi-surface` على البطاقة و`--hi-text-primary` / `--hi-text-secondary` على صفّي النص.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:380px",
        AudioPlayer {
            src: "https://example.com/audio/loop.mp3".to_string(),
            title: Some("Looping bed".to_string()),
            artist: Some("Ambience".to_string()),
            autoplay: true,
            loop_: true,
            muted: true,
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/silent.mp3".to_string(),
            title: Some("Controls off".to_string()),
            controls: false,
            class: "host-audio".to_string(),
            style: "max-width:320px".to_string(),
            size: AudioPlayerSize::Small,
        }
    }
}
```

## عيوب في المصدر يجدر معرفتها

ثلاثة أشياء هنا خاطئة في المكوّن نفسه. وهي مسرودة كي يثبّتها الترحيل، لا كسلوك يُحتذى:

- **`loop_` لا يصل إلى السمة نظيفاً.** فالرسم يكتب `r#loop: props.loop_`، أي معرّفاً خاماً `r#loop` يتبعه مباشرةً حقل الخصائص `loop_`، والورقة لا تقرأ أياً منهما عائدةً. فعامِل `loop_: true` غير مثبت حتى تُظهر لقطة السمة؛ والمضيف الذي يجب أن يتكرّر عنده الصوت عليه أن يملك عنصر الصوت بنفسه.
- **`size` يغيّر قائمة الأصناف وحدها، وقواعد الحجم في الورقة مقيدة بصنف الحاوية نفسها.** فـ `Sm` / `Md` / `Lg` تغيّر `max-width` ومقاييس الترويسة عبر قواعد الأبناء على `.hk-audio-player-sm` وأخواتها، فالمضيف الذي يتجاوز `class` على الحاوية يُبقي صنف الحجم والتجاوز معاً — أما المضيف الذي يغيّر `style` وحده فينال مقاييس الحجم ولا عرض منه.
- **`style` سمة حاوية فقط.** فلا خطاف نمط لكل جزء؛ وصندوق الغلاف وصفّا النص مقاسهما من الورقة وحدها.

<!-- api:start -->
## API

### Rust

**الخصائص** — `AudioPlayer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `title` | `Option<String>` | `None` | — |
| `artist` | `Option<String>` | `None` | — |
| `cover` | `Option<String>` | `None` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `size` | `AudioPlayerSize` | `AudioPlayerSize::Medium` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## إمكانية الوصول

- النقل هو عنصر `<audio controls>` الأصلي للمتصفح: فهو يعمل بلوحة المفاتيح ويعلنه المتصفح ويترجمه المتصفح، وهذا المكوّن لا يضيف إليه أي تسمية. ومع `controls: false` يصير العنصر غير قابل للتركيز إطلاقاً.
- تأخذ صورة الغلاف نصها البديل من `title`، مع العودة إلى العام `"Audio cover"`. فالغلاف الزخرفي يُعلَن حينئذٍ باسم المقطوعة — فلا تمرّر `cover` حين تكون الصورة زخرفة محضة، أو اقبل الاسم المكرّر.
- `title` و`artist` عنصرا `div` عاديان لا عناوين، فالبطاقة لا تضيف مداخل إلى مخطّط الصفحة.
- ضمّ `autoplay` مع `muted: false` تحظره سياسة التشغيل التلقائي في كل متصفح حديث؛ والتركيب العامل الشائع هو `autoplay` زائد `muted`، مع إلغاء المستخدم للكتم من عناصر التحكّم الأصلية.

## المكوّنات ذات الصلة

- [Canvas (legacy)](./canvas.md) — الغلاف القديم الآخر في الـ crate حول عنصر أصلي واحد.
