---
title: مشغّل صوت
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer مشغّل صوت

`HkAudioPlayer` في Vue و`AudioPlayer` في Rust هما المكوّن نفسه على جانبي حد الـ crate: بطاقة وسائط تضع صورة غلاف اختيارية بجانب عنوان وفنان اختياريين، فوق عنصر صوت HTML5 أصلي بتحكّم المتصفح نفسه. وهي أصغر شيء يُظهر «هذه مقطوعة» في صفحة. سطح الخاصيات هو الحقول الأحد عشر نفسها في النصفين (`src` و`title` و`artist` و`cover` و`autoplay` و`controls` و`loop_` و`muted` و`size` و`class` و`style`)، ولا يملك أيٌّ من النصفين عملية النقل: التشغيل والتنقّل والصوت والزمن المنقضي كلها للمتصفح، لا للمكتبة.

- المشغّل كله عنصر صوت واحد: النقل والتنقّل والبحث ومستوى الصوت والزمن المنقضي كلها للمتصفح لا للمكتبة. وإن احتاجت صفحة شريط نقل مخصّصاً (ماسح، أو موجة صوتية، أو سلّم صوت) فذلك ترميز مضيف حول عنصر صوت عارٍ، لا خاصية في هذا المكوّن.
- والمقطوعة المرسومة كمدخل في قائمة — صف بغلاف وعنوان ومدة — صف قائمة، لا هذه البطاقة. ولعائلة الصورة الساكنة على جانب Vue، انظر [ImagePreview](./image-preview.md) (الرصيف بحالتي التحميل والخطأ) و[ImageLightbox](./image-lightbox.md) (العرض على كامل النافذة).
- وعنصر اللوحة العاري على النصفين معاً هو [Canvas](./canvas.md)؛ والاثنان يتشاركان الموقف نفسه: "يغلّف عنصراً أصلياً".

## الاستيراد

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` دالة عادية، `AudioPlayer(AudioPlayerProps { … })`؛ وداخل `rsx!` شكل العنصر `AudioPlayer { … }`. و`#[define_props]` يعطي كل حقل قيمة افتراضية — `src` السلسلة الفارغة و`size` هو `AudioPlayerSize::Medium`، تمامًا كما تطبعها جدول الـ API أدناه — فلا حقل مطلوبًا بدقة؛ عمليًا يمرّر المضيف `src` دائمًا صراحةً (السلسلة الفارغة لا تشغّل شيئًا) وغالبًا `size` أيضًا. و`src` عنوان URL للوسائط، و`size` إحدى `AudioPlayerSize::Small` / `::Medium` / `::Large`.

شكل Rust دالة عادية `AudioPlayer(AudioPlayerProps { … })`، و`#[define_props]` يعطي كل الحقول قيمًا افتراضية (`src` السلسلة الفارغة، و`size` هو `AudioPlayerSize::Medium`)؛ فلا حقل مطلوبًا بدقة، والمضيف عادةً يمرر `src` و`size` صراحةً. أما شكل Vue فيأخذ الحقول نفسها بإملاء Vue: `title` و`artist` و`cover` سلاسل نصية عادية حيث يقرأ Rust `Option<String>` (السلسلة الفارغة هي حالة الغياب في النصفين)، و`size` اسم الدرجة بالأحرف الصغيرة (`"small"` / `"medium"` / `"large"`) حيث يكون تعداد Rust هو `AudioPlayerSize::Small` / `::Medium` / `::Large`، و`loop_` يحتفظ بشرطته السفلية اللاحقة في النصفين — `loop` كلمة مفتاحية في Rust، وVue تحمل الإملاء نفسه ليبقى اسما الخصائص واحدًا.

## الغلاف والعنوان والفنان

صف الترويسة يُرسم دائماً؛ ونصفاه كلاهما شرطيان. و`cover` عنوان URL لصورة يصير عنصر صورة داخل صندوق مربّع ثابت، والنص البديل مأخوذ من `title` ويعود إلى الحرفي `"Audio cover"`. و`title` و`artist` صفّا نص في عمود المعلومات؛ وكلٌّ منهما يُرسم فقط عند وجوده، فالمشغّل بلا أي منهما يُظهر شريط ترويسة فارغاً فوق النقل بدل ألا ترويسة له إطلاقاً.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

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

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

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

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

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

- **[RESOLVED 2026-12-17] `loop_` في Rust لا يصل إلى الخاصية بشكل نظيف.** عرض Rust يكتب `r#loop: props.loop_`، أي معرّف خام `r#loop` يليه مباشرةً حقل الخاصيات `loop_`، والورقة لا تقرأ أيًّا منهما. عُدّ `loop_: true` غير مُتحقَّق منه في نصف Rust حتى تُظهر لقطة الخاصية؛ والمضيف الذي يحتاج التكرار هناك يملك عنصر الصوت بنفسه. أما نصف Vue فيربط العلم نفسه كما يفعل المضيف، لذا خاصية التكرار مثبتة في ذلك الجانب فقط. **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- صورة الغلاف تأخذ نص alt من `title`، مع الرجوع إلى نص الغلاف العام (`hikari::audioPlayer.coverAlt` في نصف Vue، والنص الإنجليزي الحرفي في نصف Rust). لذلك تُعلن الأغطية الزخرفية باسم المقطوعة — لا تمرّر `cover` عندما تكون الصورة زخرفة بحتة، أو اقبل تكرار الاسم.

## المكوّنات ذات الصلة

- [مشغّل الفيديو](./video-player.md) — نصف الفيديو من زوج الوسائط نفسه، مبني بالطريقة نفسها.

- [Canvas](./canvas.md) — الغلاف الآخر حول عنصر أصلي واحد، مرآة على النصفين (`HkCanvas` / `Canvas`).
