---
title: خريطة مصغّرة
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap خريطة مصغّرة

- في [ImageViewer](./image-viewer.md) هو الملاح تحت اللوحة القماشية طوال الجلسة، وقابل للطي `collapsible` ليخفيه المستخدم؛ ولم يعد العارض ينتقل إلى صيغة شريط الأدوات وحده عند الملاءمة (توجيه مستخدم 2026-12-30)، فصيغة شريط الأدوات وحدها صارت تفعيلًا صريحًا من المضيف.
- ركّبه بنفسه فوق أي سطح بنموذج الكاميرا نفسه — لوحة قماشية، مشهد ثلاثي الأبعاد، لوح — مغذّياً إياه بـ `zoom` / `panX` / `panY` ومعالجاً `zoomTo` / `reset` / `panDelta`.
- وبلا `imageSrc`، وبلا صناديق، وبلا `toolbarOnly` لا يرسم شيئاً إطلاقاً؛ فخريطة لا شيء تقوله لا تُرسم.

## الاستيراد

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

الصيغة في Rust دالة عادية، `Minimap(MinimapProps { … })`. وفي Vue نوع الصندوق `{ id, bounds: { x, y, w, h }, color }`؛ وفي Rust الشكل نفسه `MinimapBox { id, bounds: MinimapRect, … }`، والمركز `Option<MinimapPoint>`. وكلٌّ من `content_bounds` وحكم التكبير يحملان افتراضيات، فكتلة مكوّن فارغة ترسم شريط أدوات صالحاً للاستعمال.

## الخريطة والصناديق ومستطيل منفذ العرض

الخريطة المرسومة `viewBox` ثابت بمقاس 200×110. ومستطيل العالم الذي تعرضه هو المحتوى ممدّداً بفيض تحريك قدره `max(content * 0.5, viewport * 0.3)` على كل محور، ملائَماً بـ `min(sx, sy)` ومتمركزاً على المحور الأقصر — وهذا الفيض هو ما يتيح لمستطيل منفذ العرض أن يتجاوز حافة المحتوى دون أن يخرج من الخريطة. `overpan` هو هذا التمدّد كنسبة من امتداد المحتوى: `0.5` افتراضيًا، و`0` يعرض المحتوى وحده، وهو ما تريده ملاحة الصورة (مستطيل منفذ العرض لديها لا يستطيع مغادرة الصورة، فتملأ الصورة البطاقة بدل ربعها)؛ أما الحدّ الأدنى المرتبط بمنفذ العرض فيتغيّر مع النسبة — 60% من منفذ العرض مضروبة في `overpan`، و30% عند الافتراضي. وكل صندوق مستطيل مستدير الحواف بلونه الخاص وبتعتيم 28%؛ والمركز دائرة صغيرة معتمة بظل مسقَط؛ ومنفذ العرض مستطيل متقطّع الحواف بلا تعبئة وبتعتيم 85%، مشتق من الكاميرا (`left = -panX / zoom`، ثم الإسقاط).

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` خريطة Rust سلسلة ترميز موثوقة واحدة تُرسم عبر `dangerous_inner_html` على مضيف `display: contents`، لأن حزمة المضيف تنشئ العناصر في نطاق HTML، وولد `rsx!` من نوع `svg { … }` لن يُرسم أبداً. وكل سلسلة مستهلك تدخل ذلك الترميز (`color` و`imageSrc`) تُهرَّب سماتِها، والأرقام تُنسَّق بالمُعين نفسه الذي يُبقي `100` لا `100.0` كما في Rust في تسمية النسبة المئوية.

## خلفية صورة، وصيغة شريط الأدوات وحده

`imageSrc` يحوّل الخريطة إلى ملاح صور: فالصورة تملأ `imageBounds` الخاصة بها (بالرجوع إلى `contentBounds`) والصناديق تُرسم فوقها. وهذا هو الشكل الذي يستعمله العارض، وهو أيضاً سبب رسم الخريطة بلا صناديق متى ضُبط `imageSrc`: فالصورة نفسها محتوى.

و`toolbarOnly` يُسقِط الخريطة ويُبقي شريط التكبير. وهو موجود لحالة واحدة: مضيف مستطيل منفذ عرضه لا يقول شيئاً في حالة السكون لكنه ما زال مدينًا للمستخدم بعناصر تحكّم تكبير. كان العارض يفعّلها عند تكبير الملاءمة؛ ومنذ 2026-12-30 أصبح بدلاً من ذلك يُبقي البطاقة كاملة مقيمة وقابلة للطيّ `collapsible`، فالصيغة الآن خيار صريح من المضيف.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

الحكم أعلاه كاميرا 30%–800%، وهو ما يحتاجه عارض بـ `MAX_ZOOM` قدره 8 ومقياس ملاءمة صغير: فالنطاق الافتراضي كاميرا 50%–200% بخطوات 5%، والمضيف ذو نطاق أصلي أوسع يتجاوز الثلاثة كلها.

## شريط التكبير والمنزلق

الشريط موزّع على ثلاث خانات: زر إعادة الضبط (متى سمحت خاصيته) في بداية السطر، وزوج ± للتكبير يحتضن تسمية النسبة المئوية في الوسط ككتلة واحدة، وزر الطيّ (متى سمحت خاصيته) في نهاية السطر. و`zoomStepPercent` يحرّك الأزرار بخطوات، محدودة بـ `[minZoomPercent, maxZoomPercent]`؛ والزر يعطّل نفسه عند طرف نطاقه عبر `canZoomIn` / `canZoomOut`، وهما يحسبهما المضيف حين يكون أرض كاميرته متغيّراً.

والتسمية زر يفتح منبثقة منزلق صعوداً من الشريط. و`zoomTo` يحمل `source`: `"step"` لزرَّي ±، وهو طلب **نسبي** بدرجة واحدة يجوز للمستهلك تطبيقه اتجاهياً، و`"slider"` للمنبثقة، وهو هدف **مطلق** يجب على المستهلك أن يهبط عليه ولا يتجاوزه أبداً. والمنزلق نفسه محدود بالحد الأدنى والأقصى وحدهما — فالطرفان اللذان يحكمان الأزرار لا يحكمانه عن قصد، فالمضيف ذو الأرض المتغيّرة يقيّد داخل معالجه `zoomTo` الخاص.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue يُطلق `zoomTo(percent, source)`؛ والنظير يدمج الاثنين في `MinimapZoomRequest { percent, source }` واحد، أي `MinimapZoomSource::{Step, Slider}`. ومنبثقة المنزلق **محكومة** في Rust (`slider_open` + `on_slider_open_change`)، لأن الـ crate لا يملك وصلة مستمع على مستوى المستند: فـ Vue يثبّت مستمعَي `pointerdown` / `keydown` في طور الالتقاط على `document` ما دامت المنبثقة مفتوحة، والتسميات تُبدّل فتحها، وسحب الخريطة الحقيقي يغلقها — والنظير يُبقي التبديل والإغلاق بالسحب لكنه يترك Escape والنقر الخارجي للمضيف.

والطيّ محكوم على جانب Rust كذلك: فـ `collapsed` في Vue `undefined` في الصيغة غير المحكومة (المكوّن يملك الراية)، بينما النظير يأخذ `collapsed` خاصيةً ويبلّغ عن النية عبر `on_collapsed_change`. والطيّ يغلق المنبثقة أيضاً، كما في Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**الخصائص** — `Minimap`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

الخريطة الثانية أعلاه هي إمكانية الطيّ: زر أيقونة خريطة صغير شبه شفاف يحلّ حيث كانت البطاقة، وضغطته تُبلّغ `false` في `on_collapsed_change` كي يستطيع المضيف بسطه مجدداً.

**حدّ اللقطة.** سياج Rust يرسم الزخرفة الساكنة للحالة التي سُلّمها — الخريطة والشريط والمنبثقة عند ضبط `slider_open` — ولا يعمل أي معالج، فلقطة لا تُظهر سحباً جارياً ولا منبثقةً فتحها المضيف استجابةً لضغطة.

## إمكانية الوصول

- شريط التكبير صف من عناصر `<button>` الأصلية، لكل منها اسم من `aria-label` مترجمة ("Zoom out" و"Zoom in" و"Reset view" و"Hide minimap")؛ والرموز زخرفة `aria-hidden`.
- وتسمية النسبة المئوية زر بـ `aria-haspopup="dialog"` و`aria-expanded`، فيعرف قارئ الشاشة أنها تفتح شيئاً وهل ذلك الشيء مفتوح. ومنزلق المنبثقة منزلق عادي قيمةً له مستوى التكبير.
- وزر الخطوة يعطّل نفسه عند طرف نطاقه — `disabled` أصلية، فيخرج من ترتيب Tab ما دامت الحالة قائمة؛ وزر إعادة الضبط غائب لا معطّلاً حين لا يُعرض، وهو الشكل الصادق لـ "لا شيء لإعادة ضبطه".
- والخريطة نفسها زخرفة: فالـ `svg` لا يحمل دوراً ولا عنواناً ولا بديلاً نصياً، والأشكال داخله غير قابلة للبلوغ. والحالة الحقيقية للكاميرا هي النسبة المئوية في التسمية، وهي الرقم الوحيد الذي يسمعه مستخدم قارئ الشاشة.
- وإمكانية الطيّ زر واحد باسم "Show minimap" محتواه المرئي رمز خريطة، `aria-hidden` — فالتسمية هي الاسم كله ولا يمكن قراءة الرمز نصاً.
- ومسارا المؤشّر كليهما بالفأرة وحدها في نظير Rust: فالبطاقة تربط `mousedown` / `mousemove` / `mouseup`، فاللمس لا يُنتج سحباً، والسحب الذي يغادر البطاقة يتوقف عن الإطلاق حتى يعود المؤشّر (و`mouseup` في البطاقة نفسها وحارس `buttons == 0` يُنهيانه رغم ذلك). وأزرار التكبير هي المسار البالغ بلوحة المفاتيح على الجانبين، والتحريك يبقى على سطح المضيف.

## المكوّنات ذات الصلة

- [ImageViewer](./image-viewer.md) — العارض الذي تتنقّل هذه الخريطة فيه، ونموذج الكاميرا الذي يفترضه كلاهما.
