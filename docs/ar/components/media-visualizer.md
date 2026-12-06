---
title: مرئي الوسائط
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer مرئي الوسائط

- وجّهه إلى مرجع عنصر وسائط فيربط نفسه بنفسه: فمصدر WebAudio يُنشأ تدرّجياً مرةً لكل عنصر، وحلقة الرسم تعتمد على ناقل الإطارات المشترك في hikari لا على `requestAnimationFrame` خاص.
- المشغّل هو المضيف المقصود؛ وركّبه وحده حين يملك مضيف عنصر `<audio>` ويريد العرض البصري بلا نقل التشغيل — و[MediaControlBar](./media-control-bar.md) هي الزينة المنفصلة لتلك الحالة.
- صورة موجة ساكنة ليست هذا المكوّن: فهذا محلّل حيّ، وليس عنده ما يقوله حين لا شيء يُشغَّل.

## الاستيراد

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

تطلب Vue خاصية واحدة، `mediaRef` — وهي `Ref<HTMLMediaElement | null>` لا عنصر. والصيغة في Rust دالة عادية هي `MediaVisualizer(MediaVisualizerProps { … })` وخاصيتها البيانية الوحيدة `levels: Vec<u8>`، بايت واحد لكل نطاق ترددات.

## اللوحة والمحلّل

في Vue يُصيّر المكوّن `<canvas class="hk-media-visualizer">` واحدة. وعند حدث `play` للعنصر يُنشئ (أو يعيد استعمال) `AudioContext`، و`AnalyserNode` بـ `fftSize = 128`، و`MediaElementAudioSourceNode` من العنصر المعطى، ويستأنف سياقاً معلَّقاً، ويضبط مخزن الظهور على `clientWidth * 2`، ويرسم بـ `fillRect`: عمود لكل نطاق، بارتفاع `v * h * 0.85`، وتدرّج لوني من `200` إلى `280`، وفجوة بكسل واحد للجهاز بين الأعمدة. وعند `pause` و`ended` يوقف الحلقة؛ وعند إلغاء التركيب يفصل المصدر والمحلّل ويغلق السياق.

وأي فشل في تلك السلسلة — انعدام `AudioContext`، أو سياق يرفض الاستئناف، أو إنشاء المحلّل الذي يرمي — يُبتلع ولا يرسم المكوّن شيئاً فحسب. فالعرض البصري لا يُسمح له بإفساد التشغيل أبداً.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` لا يستطيع نظير Rust إعادة إنتاج اللوحة: فلا `AudioContext`، ولا محلّل، ولا سياق 2D في مكدّس المضيف، ومكوّن هناك لا يستطيع امتلاك اشتراك إطارات. فيبقى المحلّل والحلقة على جانب المضيف ويأخذ النظير **إطار البايتات** كخاصية مضبوطة — وهو بالضبط ما كان `getByteFrequencyData` سيسلّمه لحلقة الرسم. ويصير كل نطاق `div[data-el="bar"]` موضوعاً موضوعاً مطلقاً ويحمل الهندسة نفسها التي استعملها `fillRect`، داخل صندوق يكتسب `position: relative; overflow: hidden` مضمّناً لتبقى زوايا الورقة المستديرة تقصّ الأعمدة.

## الإطارات والنطاقات وحالة التوقّف

`levels` عدد `frequencyBinCount` بايتاً — أي 64 للحجم الافتراضي `fftSize` البالغ 128، وهو ما تعيده `media_visualizer_bin_count(128)` وتسمّيه `MEDIA_VISUALIZER_FFT_SIZE`. والمستوى 255 عمود بكامل الارتفاع عند 85% من الصندوق؛ و0 عمود مسطّح عند خطّ القاعدة؛ والتدرّج اللوني يعتمد على فهرس النطاق وحده، فله الشكل نفسه في كل إطار.

و`levels` الفارغة هي حالة التوقّف: يُصيّر الصندوق بلا أعمدة، وهو ما تعرضه لوحة ممسوحة في Vue.

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

الصندوق الأول إطار في هيئة طيف حقيقي — صاعد، وقمّة مسطّحة، وهابط — والثاني حالة التوقّف بجانبه. ولا أيّ منهما ينفّذ شيئاً؛ فالأرقام هي المدخل كلّه.

## التحجيم وحلقة الإطارات

تملك Vue هندسة اللوحة نفسها: فتقيس `clientWidth` عند كل بدء وتضاعفها لمخزن الظهور، فيبقى الأعمدة حادّة على شاشات HiDPI. وهي تشارك أيضاً دورة حياة ناقل الحركة: فحين يخمل الناقل يخمل معه حلقة الرسم هذه، فلا يكلّف مشغّل متوقّف أو متمرَّر عنه شيئاً. أما صندوق Rust فلا مخزن ظهور ولا حلقة — و`fft_size` لا يبقى إلا كثوابت عامة ومساعد عدد النطاقات.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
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
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**الخصائص** — `MediaVisualizer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

مصوّران، كلٌّ مربوط بعنصره في Vue وكلٌّ يُغذّى إطاره في Rust: فعقدة المصدر تُنشأ مرة واحدة **لكل عنصر**، فلا تعيد صفحة أبداً تنطيط صوت عنصر إلى محلّل ثانٍ. والإطار العالي فوق الهادئ أخذ عيّنات من المضيف نفسه، والنظير دالة محضة للإطار — فالمضيف يملك معدّل أخذ العيّنات كما يملك القيم. **حدّ اللقطة.** يرسم سياج Rust الإطار الساكن لإطار واحد؛ فلا حركة، ولا محلّل خلفه، ولا شيء في اللقطة ينفّذ معالجاً — وهذا هو العقد لا ميزة ناقصة.

## إمكانية الوصول

- العرض البصري زخرفي في الصيغتين: فـ `<canvas>` في Vue بلا بديل نصّي ولا دور ولا `aria-label`، وصندوق الأعمدة في النظير `div` عادي بأطفال فارغة. ولا يُعلَن شيء عن الطيف، لأن لا شيء فيه يغيّر ما يستطيع المستخدم فعله.
- ولا جزء تفاعلي فيه: لا تركيز، ولا موضع توقّف في Tab، ولا هدف مؤشّر. فالمستخدم الذي لا يرى الأعمدة يفقد تنسيقاً لا معلومة — فالوقت المنقضي وحالة التشغيل يعيشان في [MediaControlBar](./media-control-bar.md).
- الأعمدة متباعدة بفجوة `calc(… - 1px)` لا بفجوة بصرية وحدها، فيبقى المخطّط مقروءاً في إعدادات الألوان المفروضة وفي التكبير العالي، حيث يُسطَّح التدرّج اللوني إلى لون واحد لكل نطاق.
- تُحترم تفضيلات الحركة المخفّفة بالمحتوى المرسوم وحده: فحين لا شيء يُشغَّل يكون الصندوق فارغاً؛ وعلى المضيف الذي يأخذ عيّنة إطار ساكن أن يتجنّب إعادة تصييره بمعدّل الإطارات، لأن مخطّطاً زخرفياً يعيد الطلاء باستمرار ضجيج للمستخدمين الحسّاسين للحركة.

## المكوّنات ذات الصلة

- [MediaPlayer](./media-player.md) — الصدفة التي تربط هذا العرض البصري بعنصر وسائطها لتشغيل الصوت.
