---
title: مشغّل وسائط
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer مشغّل وسائط

- نقل التشغيل هو [MediaControlBar](./media-control-bar.md) — تشغيل، وتقديم، ووقت، وكتم، وسرعة، وملء الشاشة (للفيديو وحده)؛
- والمسار تحته، في خانتي التقديم والصوت كلتيهما، هو [MediaSlider](./media-slider.md)؛
- والعرض البصري للصوت هو [MediaVisualizer](./media-visualizer.md)، ويُركَّب فوق العنصر في `type="audio"` ولا يُركَّب إطلاقاً للفيديو.

- استعمله حين يجب أن تشغّل صفحة وسائط وترغب في نقل التشغيل الخاص بالعائلة بدلاً من عناصر التحكّم الأصلية في المتصفح.
- إن كان السطح «عرض مقطع» لا «تشغيل شيء» فهو بطاقة عادية لا هذا المكوّن؛ وإن كان السطح صورة فهو من شأن [HkImageViewer](./image-viewer.md).
- المشغّل صغير عن قصد: فكل ما هو تفاعلي يعيش في الشريط والمنزلق، فتبديل قطعة لا يعني إعادة كتابة الصدفة.

## الاستيراد

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

تطلب Vue `src` و`type`؛ و`poster` اختيارية. و`type` هي `"video" | "audio"`، و`MEDIA_RATES` هي القائمة المصدَّرة `[0.5, 1, 1.25, 1.5, 2]` التي يتبدّل فيها زرّ السرعة. والصيغة في Rust دالة عادية هي `MediaPlayer(MediaPlayerProps { … })`، حيث `type` هي `kind: MediaPlayerKind::{Audio, Video}`.

## صدفَتان والعنصر

`type` تحدّد الصدفة. فـ `"video"` تُصيّر `<video>` مع `poster` (النقر عليها يبدّل التشغيل) وتُظهر فعل ملء الشاشة في الشريط؛ أما `"audio"` فتُصيّر المصوّر البصري فوق `<audio>` عارية وتخفي زرّ ملء الشاشة، لأن ملء الشاشة فعل فيديو. ويحمل الجذر `hk-media-player` زائد المعدِّل `--audio` / `--video`، و`is-fullscreen` ما دام العنصر في ملء الشاشة.

وتشترك الصدفة في أحداث العنصر نفسها `timeupdate` و`durationchange` و`loadedmetadata` و`volumechange` و`play` و`pause` و`ended` وتفصلها كلّها عند إلغاء التركيب، فالحالة التفاعلية (`playing` و`current` و`duration` و`buffered` و`volume` و`muted`) هي حقيقة العنصر دائماً لا تخميناً.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` لا تُصيّر Rust إلا الصدفة — فمكدّس المضيف لا عنصر وسائط فيه، فلا شيء يُنشأ أو يُقاد هناك. فالمضيف يملك العنصر والتشغيل ويغذّي الحالة دخولاً؛ و`src` و`poster` تحملان لذلك العنصر المضيف و**لا تُصيَّران**. وفي `kind: Video` يركّب المضيف سطح مشغّله عبر فتحة `stage`، فتهبط داخل مقعد `div.hk-media-player-video` نفسه الذي تشغله `<video>` في Vue. وملء الشاشة كذلك على جانب المضيف: فـ `is_fullscreen` خاصية و`on_toggle_fullscreen` يطلب من المضيف تنفيذه.

## حالة التشغيل والأرقام المشتقّة

لا يتلقّى الشريط حالة خاماً؛ بل يتلقّى نسبتين مشتقّتين تحسبهما الصدفة: `progress = current / duration * 100` و`bufferedPct = buffered / duration * 100`، وكلتاهما صفر ما دامت المدة صفراً أو مجهولة. ويصدّر نظير Rust هذين المحسوبين باسمَي `media_player_progress_pct` و`media_player_buffered_pct` — باختلاف واحد متعمّد: أنهما يحصرانهما في `0..=100`، لأن `current` المضبوطة قد تصل متجاوزةً مدة لم يعد المضيف قراءتها بعد، بينما `timeupdate` الخاصة بالعنصر لا تستطيع ذلك.

و`volume` تُحصر في `0..1` عند الكتابة، ومستوى الصوت صفر **هو** الكتم: فـ `setVolume` تثبّت `muted` عند `val === 0`. و`rate` من `MEDIA_RATES`، و`rateIdx` تبدأ من 1 فتكون السرعة الابتدائية `1x`؛ وزرّ السرعة يدور عليها بمعامل طول القائمة.

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

بطاقة الصوت أعلاه مقطع نصفي التشغيل مكتوم بسرعة 1.25× — الحالة التي يمنحها إياها زوج `volumechange` + `timeupdate` حقيقي. و`MEDIA_PLAYER_RATES` هي كتابة Rust للقائمة المسبقة نفسها.

## توصيل النوايا عودةً

تُنفّذ الصدفة نواياها محلياً: فتشغّل العنصر وتوقفه مؤقتاً، وتقدّم بكتابة `currentTime`، وتطبّق مستوى الصوت والسرعة على العنصر، وتبدّل ملء الشاشة على الجذر. وأحداث الشريط الستة موصولة مباشرة بتلك المعالجات المحلية، والمشغّل نفسه لا يعلن أي أحداث مُطلَقة — فالمضيف الذي يحتاج التفاعل مع التشغيل يرصد العنصر الذي يبلغه عبر مرجعه الخاص، لا هذا المكوّن.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```
## الساعة والسعك والالتقاط المكشوفة

يكشف المثيل السطح الذي تُبنى عليه ملاحظة المقطع / الإطار:

- `currentTime` و`duration` — الساعة الحيّة بالثواني؛
- `seekTo(time)` — سعك مطلق، محصور في المدة؛
- `captureFrame()` — للفيديو فقط: يرسم الإطار الحالي على canvas بالحجم الذاتي للعنصر ويعيد blob بصيغة PNG («الأصل» الذي تُرسم عليه ملاحظة الإطار)؛ الصوت لا شيء ليرسمه ويعيد `null`؛ وفيديو من أصل آخر دون CORS يلوّث canvas فتُرفض الوعد بـ SecurityError من المتصفح —التقطها.
- `media` و`playing` — عنصر الوسائط الخام (لما لا تغلّفه العائلة) وحالة التشغيل الحيّة.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

ملاحظة الإطار لا تحتاج إذن إلى `<video>` الخام: المشغّل يسلّم الصورة، ويمتد المقطع على صيغة النطاق في [MediaSlider](./media-slider.md).

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**الخصائص** — `MediaPlayer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

يُظهر زوج Rust العقد المضبوط: فكل نيّة تنفّذها Vue محلياً ردّ نداء هنا (`on_toggle_play` و`on_seek` و`on_set_volume` و`on_toggle_mute` و`on_cycle_rate` و`on_toggle_fullscreen`)، والمضيف هو من يبذل الجهد. و`current` مضبوطة أقل من `duration` مع `buffered` معبّأ هما ما يجعل شريط التقديم يعرض ملءاً مُشغَّلاً وممرّاً معبّأً معاً؛ واللقطة لا تنفّذ أياً من المعالجات المعطاة لها أبداً.

**حدّ اللقطة.** يُصيّر سياج Rust إطاراً ساكناً واحداً: فيعرض النقل الأرقام التي تحملها الخصائص (`0:42 / 3:00`)، وشريط التقديم معطَّل حين تكون `duration` صفراً، ولا عنصر وسائط موجود خلفه. وهذا هو العقد المقصود — فالنظير دالة محضة لخصائصه — لا معاينة معطوبة.

## إمكانية الوصول

- كل عنصر تحكّم في النقل زرّ `<button>` أصلي: فزرّا التشغيل/الإيقاف والكتم يحملان `aria-label` موطّناً («Play» / «Pause» و«Mute» / «Unmute») يتغيّر مع الحالة، والرموز زخرفة — فالاسم هو التسمية كلّها.
- المساران `role="slider"` بـ `aria-valuemin="0"` و`aria-valuemax="100"` و`aria-valuenow` مضبوطة من النسبة و`aria-label` («Seek» و«Volume»). ويُصيّران بـ `tabindex="-1"`، فهما **ليسا** في ترتيب Tab: فالسحب إيماءة مؤشّر أو لمس، ولا يستطيع مستخدم لوحة المفاتيح المسح بمفاتيح الأسهم. والمضيف الذي يحتاج تقديماً بلوحة المفاتيح يقود العنصر من عناصره الخاصة.
- يعطّل مسار التقديم نفسه ما دامت المدة صفراً أو الشريط `disabled`، فتدفّق غير محمَّل لا يمكن مَسحه؛ ومستوى الصوت وحالة الكتم في العنصر الأصلي هما ما يعكسه زرّ الكتم.
- قراءة الوقت المنقضي نصّ عادي («0:42 / 3:00») لا منطقة حيّة: فلا يُغرق قارئ الشاشة في كل نبضة ثانية، و`aria-valuenow` الخاصة بالمنزلق هي المصدر البرمجي للموضع.
- مصوّر الصوت البصري `canvas` بلا بديل نصّي وبلا دور؛ وهو لا يحمل معلومات يحتاجها المستخدم، فغيابه من شجرة إمكانية الوصول صحيح.
- زرّ ملء الشاشة لا يوجد إلا في `type="video"` — فمشغّل الصوت لا فعل ملء شاشة ليعلنه.

## المكوّنات ذات الصلة

- [MediaControlBar](./media-control-bar.md) — النقل الذي تُصيّره هذه الصدفة أسفل صدفتيها.
