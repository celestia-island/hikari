---
title: شريط تحكّم الوسائط
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar شريط تحكّم الوسائط

- ركّبه حين يملك المضيف عنصر الوسائط بالفعل ويريد زينة العائلة؛ وركّب [MediaPlayer](./media-player.md) حين لا يريد المضيف أن يملك شيئاً.
- مسارا التقديم والصوت كلاهما [MediaSlider](./media-slider.md) — فهذا الشريط هو الموضع الوحيد الذي تركّبهما فيه المكتبة بنفسها.
- الشريط بلا مشغّل تحته مفيد رغم ذلك: ماسح فوق مؤشّر تدفّق على الخادم، أو معاينة لسياسة «مكتوم افتراضياً»، أو عرض تقدّم للقراءة فقط.

## الاستيراد

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

الصيغة في Rust دالة عادية هي `MediaControlBar(MediaControlBarProps { … })`، والمساعد `formatMediaTime` في Vue يُصدَر باسم `format_media_time` — وكلاهما ينسّق `mm:ss` بدقيقة بلا حشو وثانية من رقمين دائماً، وكلاهما ينسّق مدخلاً غير منتهٍ أو سالباً كـ `0:00`.

## صفّ التشغيل

الصفّ سطر flex واحد: زرّ التشغيل (المسمّى «Play» أو «Pause» بحسب `playing`)، ومسار التقديم بنسبة `progress / 100` وملء ثانوي `bufferedPct / 100`، وقراءة `current / duration`، ومجموعة الصوت (زرّ الكتم زائد مسار صغير عند `muted ? 0 : volume`)، وزرّ السرعة الذي نصّه المرئي `{rate}x`، وزرّ ملء الشاشة — لكنه يُعرض فقط حين `showFullscreen`. وكل عنصر تحكّم زرّ `<button>` أصلي بـ `aria-label` موطّن؛ والرموز زخرفة.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```

`[D]` ترسم الصيغتان ترميز `.hk-btn*` / `.hk-media-*` نفسه، لكن ومنذ تبديل بيانات الرموز ترسم الهندسة نفسها من lucide: فـ Vue تستعمل عقد `lucide-vue-next` والنظير يستعمل مجموعة `MdiIcon` المطبوعة من الـ crate — أجسامها المعبأة تحمل هندسة lucide — داخل `span.hk-icon` مجردة يحمل `<svg>` الخاص بها `width`/`height` صريحين، فيتطابق ترتيب الأزرار والأصناف وأشكال الرموز والأحجام. و`format_media_time` في Rust تعيد إنتاج `formatMediaTime` تماماً، بما في ذلك أرضية `0:00`.

## التعطيل والكتم وأرضية التقديم

يعطّل مسار التقديم نفسه حين تُضبط `disabled` **أو** تكون المدة `<= 0` — فتدفّق غير محمَّل لا يمكن مَسحه، وتدفّق مباشر بطول مجهول يجب ألا يدّعي أنه يستطيع. ومسار الصوت لا يُعطَّل أبداً، لكنه يُظهر صفراً ما دام `muted` مفعّلاً، فالكتم يثبّت المستوى المرئي دون أن يهدم مستوى الصوت المحفوظ. ويتبع رمز السمّاعة `muted || volume === 0`.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```

الشريط الثاني هو قاعدة Vue الخاصة «مستوى الصوت صفر يعني مكتوم» قادمة من الجهة الأخرى: فالمشغّل يثبّت `muted` حين يبلغ مستوى الصوت الصفر، فيسافران معاً `volume: 0` و`muted: true` ويكون السمّاعة المشطوبة هو ما يراه المستخدم.

## توصيل النوايا

كل عنصر تحكّم يُطلق ولا يفعل شيئاً آخر. و`togglePlay` و`seek(ratio)` و`setVolume(v)` و`toggleMute` و`cycleRate` و`toggleFullscreen` نوايا باتجاه واحد — يطبّقها المضيف على عنصره ويغذّي الحالة الجديدة عودةً عبر الخصائص في التصيير التالي. وهذا ما يجعل الشريط صالحاً فوق وحدة تحكّم لم يسمع عنها الشريط قط.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**الخصائص** — `MediaControlBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

كل معالج في Rust إغلاق `move` خاص به، يُسلَّم كـ `Some(event_handler(…))`؛ وداخل الشريط تُنسَخ `Callback` نفسها لكل مستمع قبل تخزينها، ولهذا يستطيع المشغّل المنسوخ تمرير نيّة واحدة إلى الشريط وإلى حالة عنصره معاً دون أن يستهلكها المستهلك الأول.

**حدّ اللقطة.** يُصيّر سياج Rust إطاراً ساكناً واحداً من الخصائص المعطاة له؛ ولا معالج يعمل، فاستدعاء `seek` أعلاه لا يقع في اللقطة أبداً. والشريط المُصيَّر بـ `duration: 0` يُظهر مسار تقديم معطَّلاً، وهو حالة السكون الأمينة لا عيباً في المعاينة.

## إمكانية الوصول

- كل زر `<button type="button">` أصلي اسمه الذي يُنطق به هو `aria-label` الموطّن الخاص به — «Play» / «Pause» و«Mute» / «Unmute» و«Playback speed» و«Fullscreen» / «Exit fullscreen» — والرمز داخله `aria-hidden`.
- المساران `role="slider"` بـ `aria-valuemin="0"` و`aria-valuemax="100"` و`aria-valuenow` محسوبة من النسبة، ومسمّيان «Seek» و«Volume». ويحملان `tabindex="-1"`، فَيُبلَغ إليهما بالمؤشّر لكن **لا** بـ Tab؛ فيستطيع مستخدم لوحة المفاتيح ضغط الأزرار لكنه لا يستطيع المسح.
- نصّ زرّ السرعة المرئي (`1.25x`) ليس اسمه الذي يُنطق به: فالاسم هو الموطَّن «Playback speed»، فيُعلَن الفعل لا القيمة. ويعرف مستخدم قارئ الشاشة القيمة من القراءة في التصيير التالي.
- نصّ المنقضي/الإجمالي `span` عادي لا منطقة حيّة — فهو يتغيّر كل ثانية أثناء التشغيل، وإعلان كل نبضة سيجعل الشريط غير صالح مع قارئ الشاشة.
- تُطبَّق `disabled` لكل عنصر تحكّم على حدة: فمسار التقديم يعطّل نفسه عند مدة مجهولة، فيبقى صفّ الأزرار فوقه حيّاً — فالتدفّق غير المحمَّل ما يزال له زرّ تشغيل.
- يظهر زرّ ملء الشاشة فقط حين تُضبط `showFullscreen`، وهو ما يفعله المشغّل للفيديو وحده؛ فلا يكون لشريط الصوت عنصر ملء شاشة يُربك تنقّل لوحة المفاتيح.

## المكوّنات ذات الصلة

- [MediaPlayer](./media-player.md) — الصدفة التي تملك العنصر وتُصيّر هذا الشريط تحت نمطيها كليهما.
