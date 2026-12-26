---
title: منزلق الوسائط
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider منزلق الوسائط

- استعمله مباشرةً حين تكون القيمة موضعاً في الزمن أو مستوى، وينبغي أن تطابق قواعدها البصرية المشغّل: ماسح فوق مؤشّر تدفّق على الخادم، أو معاينة بنسبة ثابتة، أو ملء للقراءة فقط.
- للمنزلق الرقمي العام بتسمية نموذج وأسهم لوحة المفاتيح منزلق المكتبة الخاص بها؛ أما هذا المسار فمضبوط للوسائط — لا صفّ تسمية، ولا علامات إشارة، وهندسة مسار مبنية حول إبهام 12px.
- الشريط الذي يركّبه هو [MediaControlBar](./media-control-bar.md)؛ والمصوّر البصري الذي يجلس فوق مشغّل الصوت هو [MediaVisualizer](./media-visualizer.md).

## الاستيراد

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

تطلب Vue `ratio`؛ و`ratioEnd` و`buffered` و`disabled` و`ariaLabel` و`size` اختيارية. والصيغة في Rust دالة عادية هي `MediaSlider(MediaSliderProps { … })`، حيث `size` هي `MediaSliderSize::{Md, Sm}` (والافتراضي md) و`ratio` افتراضياً `0.0` لأن كل خاصية في Rust يجب أن تكون قابلة للبناء بلا وسائط.

## المسار والملآن

يُزاح المسار القابل للرسم بمقدار نصف قطر الإبهام — 6px، لأن الإبهام 12px في كل الأحجام — عند كل طرف، عبر متغيّر الستايل المضمّن `--hk-media-slider-rail-inset`. وهذا ما يجعل إبهاماً راسياً عند 0 أو 1 يستقرّ **على** طرف المسار لا متدلّياً عنه؛ والملء والمخزّن المؤقّت كبسولتان بطرفين مستديرين تطابقان طرفي المسار.

ويُرسم الملء والممرّ المعبّأ كـ `calc(F% - Npx)` والإبهام كـ `calc(F% ± Npx)` — وهو توسيع خطّي لـ `inset + (100% - 2·inset)·f` يبقي الهندسة مضبوطة دون قراءات تخطيط.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

المسارات الأربعة أعلاه هي الطرفان ونقطة داخلية واحدة: معبّأ ومُشغَّل، ومُشغَّل وحده، وراسٍ عند النهاية، وراسٍ عند البداية. ولا شيء يُحصر عند التصيير — فـ Vue ترسم `ratio * 100`% حرفياً وتترك الحصر لمسار المؤشّر وللمشغّل المالك — فالنسبة خارج `0..1` على المستدعي إصلاحها لا على هذا المكوّن.

## الحجم والتعطيل والقيمة التي تُنطق بها

`size` هي `"md"` (ارتفاع شريط التقديم) أو `"sm"` (سلّم الصوت)؛ فتهبط كـ `data-size` على الجذر وتفعل الورقة الباقي. و`disabled` تضيف `is-disabled` وتُبطل كل معالج مؤشّر. و`ariaLabel` تسمّي المسار — والشريط يمرّر «Seek» أو «Volume» — وتُعرَض القيمة دائماً كنسبة مئوية: فـ `aria-valuenow` هي `Math.round(ratio * 100)` بين `aria-valuemin="0"` و`aria-valuemax="100"`.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` يضيف المسار في Rust خاصية واحدة لا تملكها Vue: `instance_key` تسجّل السحب في مجموعة على مستوى الوحدة، فلا يتشارك منزلقان في صفحة واحدة سحباً أبداً — فسحب تقديم يمرّ فوق شريط الصوت يجب ألا يُطلق نسب صوت. وVue لا تحتاجها لأن كل نسخة تحفظ رايتها في إغلاق خاص بها.

## السحب وإلى أين يبلغ المؤشّر

تلتقط Vue المؤشّر عند الضغط وتتبع `pointermove` / `pointerup` / `pointercancel` على `window`، فيظل سحب يغادر المسار يُطلق حتى الإفلات. أما النظير فيربط عائلة **الفأرة** على الجذر (`mousedown` / `mousemove` / `mouseup`)، لأن مكوّناً هناك لا يستطيع امتلاك مستمعات النافذة؛ والنتائج تُقال لا تُخفى: فالسحب الذي يغادر المسار يتوقّف عن الإطلاق حتى يعود المؤشّر، والإفلات خارج المسار يُستردّ من حالة الزرّ (`buttons == 0` ينهي السحب)، وشاشة اللمس لا تنتج سلسلة `mousemove`، فـ **سحب اللمس غير متاح** — أما النقرة فما تزال تقدّم.

وتُحسب النسبة الناتجة من المسار المقيس لا من نسبة عرض العنصر: `ratioFrom(clientX)` في Vue، و`media_slider_ratio_from_pointer` في Rust، وكلتاهما تحصران في `0..1` ولا تجيبان شيئاً عند مسار أرقّ من أن يُقاس بدلاً من اختراع موضع.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```
## صيغة النطاق: مقبضان على امتداد

مرّر `ratioEnd` ف يتحول المسار إلى نطاق: يحل شريط تحديد أفتح محل التعبئة، ويظهران مقبضان قابلان للتركيز — «البداية» و«النهاية» — عند `ratio` و`ratioEnd`. سحب مقبض لا يعبر الآخر أبدًا: البداية تتوقف عند النهاية، والنهاية عند البداية. الضغط على المسار يمسك الطرف الأقرب. مفاتيح الأسهم تحرّك الطرف المركّز بمقدار 5 % (1 % مع Shift). من دون `ratioEnd` يبقى عقد المقبض الواحد أعلاه كما هو.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

هذه هي الصيغة التي يقوم عليها مقطع الوسائط (امتداد `from–to` مع ملاحظة)؛ والمشغّل يكشف الساعة التي يُقرأ عليها الطرفان — انظر [MediaPlayer](./media-player.md).

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**الخصائص** — `MediaSlider`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

تُطلق `update:ratio` عند الضغط نفسه ثم باستمرار أثناء السحب، فيستطيع المضيف المسح حيّاً. و`ratio` مضبوطة في الصيغتين: فالمنزلق لا يحرّك ملأه أبداً، بل يبلّغ بالنسبة ويكتبها المضيف عائدةً — ولهذا أيضاً يكون `on_update_ratio` في زوج Rust أعلاه عقد التفاعل كلّه.

**حدّ اللقطة.** يرسم سياج Rust الإطار الساكن للنسبة التي سُلّمها ولا ينفّذ شيئاً؛ فإغلاق `on_update_ratio` في الزوج أعلاه لا يُستدعى أبداً، ولا تستطيع اللقطة عرض سحب جارٍ.

## إمكانية الوصول

- جذر المسار المفرد `role="slider"` بـ `aria-valuemin="0"` و`aria-valuemax="100"` و`aria-valuenow` مشتقّة من النسبة، وتسمّيها `ariaLabel` حين تُمرَّر وتبقى بلا اسم وإلا — فمرّر تسمية دائماً. وفي صيغة النطاق يكون الجذر `role="group"` والقيم على المقبضين.
- `tabindex` هي `-1` على المسار المفرد: المسار سطح مؤشّر، **لا** موضع توقّف في Tab، ولا تدرّج بمفاتيح الأسهم فيه. في صيغة النطاق يكون المقبضان موضعي توقّف في Tab (`tabindex="0"`، `role="slider"`) ويقبلان مفاتيح الأسهم — إلا مع `disabled` فيسقطان معاً. ومستخدم لوحة المفاتيح يبلغ ذلك فيما عدا ذلك عبر أزرار الشريط المالك أو عناصر التحكم الخاصة بالمضيف .
- تُعبَّر `disabled` عبر صنف `is-disabled` ومعالجات مُبطَلة؛ و`div` لا حالة تعطيل أصلية فيها والمكوّن لا يضبط `aria-disabled`، فيسمع قارئ الشاشة المسار مفعّلاً — فالمضيف الذي يعطّل مساراً ينبغي أن يشرح السبب بجانبه أيضاً.
- الممرّ المعبّأ زخرفي: لا نصّ ولا دور ولا اسم يُنطق به، فيسمع قارئ الشاشة موضع التشغيل وحده — وهو الموضع الذي يتحكّم فيه المستخدم.
- على المسار المفرد الإبهام زخرفة ترسمها الورقة — بلا دور ولا اسم ولا قيمة (يحملها المسار)؛ والقيمة التي يسمعها المستخدم هي نسبة `aria-valuenow` لا هندسة البكسلات. وفي صيغة النطاق يكون المقبضان عنصري `role="slider"` حقيقيين باسميهما وقيمتيهما.

## المكوّنات ذات الصلة

- [MediaControlBar](./media-control-bar.md) — النقل الذي يركّب هذا المسار مرّتين، كشريط تقديم وكسلّم صوت.
