---
title: لوحة ثلاثية الأبعاد
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D لوحة ثلاثية الأبعاد

`HkBoard3D` هو سطح المشهد ثلاثي الأبعاد في العائلة: حاوية فيها لوحة رسم، وكاميرا عالمية مع دوران / تقريب / تحريك، وحبّات تسميات HTML مثبَّتة على العالم، وخريطة مصغّرة مجسَّمة اختيارية، وطبقة غلاف لشكل الصفحة نفسه. وكل صفحة شبيهة بالمشهد تُبنى عليه.

تملك اللوحة *إحساس* المشهد — سياسة الكاميرا، ونوافذ الدوران، وحسابات الملاءمة والطيران، والانتقاء، ومزامنة المظهر — وتملك الصفحة المحتوى. وهو إلى [Board](./board.md) كما المشهد ثلاثي الأبعاد إلى رسم عقدي ثنائي الأبعاد: الفصل نفسه "السطح يملك الكاميرا، والصفحة تملك العناصر"، على مُصيّر Three.js حقيقي.

هذا المكوّن **مركَّب**. ولكل من ابنيه صفحة:

- [Minimap3D](./minimap-3d.md) — الخريطة المصغّرة المجسَّمة في الركن التي ترسو فيها اللوحة أسفل اليمين.
- [StarSystem](./star-system.md) — مشهد نجوم / كواكب / أقمار جاهز مبني على هذه اللوحة.

### متى تستخدمه

- استعمله حين يكون المحتوى عناصر في مواضع عالمية تُرى عبر كاميرا قابلة للتحرّك: طوبولوجيا ثلاثية الأبعاد، أو مشهد عمليات، أو عارض نماذج.
- الرسم العقدي ثنائي الأبعاد هو [Board](./board.md)؛ والكاميرا فوق DOM اعتباطي هو [NodeCanvas](./node-canvas.md)؛ ولوحة رسم عادية ممتدة على كامل العرض لمُصيّر يملكه المضيف هو [BlankCanvas](./blank-canvas.md).
- حزمة Rust تستهدف WASI: فهي تملك كل قطعة حساب والسطح — فتحة لوحة رسم، وطبقة التسميات، والغلاف المُتحكَّم به — لكن دون WebGL ولا مشهد ولا انتقاء. والقسم الثاني هو هذا الفصل.

تحمل اللوحة بنفسها زوايا البطاقة المستديرة داخل الصفحة: يأخذ الجذر نصف القطر من `--radius-lg` في السمة ويقصّ طبقاته، فلا يلتفّ المضيف عليها بإطار مستدير بعد الآن. المضيف الذي يستعملها بعرض كامل يضبط `--hk-surface-radius: 0` على اللوحة (Vue) أو على عنصر سلف — شكل Rust لا يمتلك خاصية style، فينال الرمز عبر صنف المضيف أو غلافه.

## الاستيراد

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

مكوّن Rust دالة عادية، `Board3D(Board3DProps { … })`، في جذر الحزمة مع أنواع قيمه. وخاصيتان مطلوبتان لأنهما بلا قيمة افتراضية وليستا من نوع `Option`: `minimap_slot` (عنصر `Element` يُركَّب في الرصيف) و`children` (طبقة الغلاف). وحذف أيّ منهما خطأ ترجمة، فاللوحة التي بلا خريطة مصغّرة ما زال عليها أن تمرّر شيئاً — جزءاً فارغاً أو نصاً بديلاً من سطر واحد.

وتصديران في Vue رقما طبقة لا خاصيتان: `BOARD3D_MAIN_LAYER` و`BOARD3D_HELPERS_LAYER` هما طبقا التصيير اللتان تستخدمهما اللوحة نفسها، مُصدَّرتان كي تنضم أدوات المضيف المساعدة إلى التقسيم الطبقي نفسه.

## السطح والكاميرا والجانبان

تبني Vue عند التركيب `THREE.WebGLRenderer` و`PerspectiveCamera` و`OrbitControls`، وتشغّل حلقة إطارات، وتُطلق أشعة الانتقاء على العناصر المسجَّلة، وتملك عمر معالج الرسومات كله. و`fov` و`initialPosition` و`initialTarget` و`minDistance` و`maxDistance` و`enablePan` و`transparentBackground` **ساكنة بعد التركيب** — فالكاميرا تُبنى مرة واحدة، ومن ثمّ يتطلّب تغيير أيّ منها إعادة تركيب.

`[D]` لا شيء من ذلك في نظير Rust. فلوحة رسمه **فتحة**: يحصل المضيف على العنصر عبر `canvas_id`، ويفتح سياقه الخاص ويحتفظ بالمشهد والمحتوى والانتقاء بالأشعة. وفي المقابل يصدّر النظير كل قرار دالةً خالصة — `board3d_resolved_pose` (بالتقييدين كليهما)، و`board3d_orbit_window` و`board3d_orbit_elevation_window` (النوافذ المُعيّرة)، وأوضاع الطيران (`board3d_fly_pose`، `board3d_focus_pose`، `board3d_frame_pose`، `board3d_topdown_pose`)، وتحويل الانتقاء (`board3d_pointer_ndc`) وصيغة القص (`board3d_clipping_planes`) — فيعيد المضيف إنتاج كاميرا Vue بايتاً ببايت.

`ready` هو ما يفتح رصيف الخريطة المصغّرة؛ و`failed` يستبدل السطح بفتحة البديل (أو بنص محلي)، و`error` يحمل أياً من الرسائل أمسك بها المضيف. ولا مقابل مباشر لحدث `ready(engine)` ولا لحدث `error` في Vue: فما من مقبض محرّك يُسلَّم.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## نوافذ الدوران والتسميات والغلاف

نافذة مسافة الكاميرا هي `minDistance` / `maxDistance` (2 … 600 افتراضياً)؛ والنافذة المقلوبة تُعيَّر. ونافذة الارتفاع هي `minPolarAngle` / `maxPolarAngle` بالدرجات من محور `+Y` في المشهد، والكرة الكاملة 0…180° افتراضياً. **تثبّت القيم المتساوية الارتفاعَ وتترك السمت محور الدوران الوحيد** — وهي الطاولة الدوّارة التي يحتاجها منتقي الكرة الأرضية — والنافذة المقلوبة تُعيَّر بالطريقة نفسها. وما دامت اللوحة غير `interactive`، تُرخى كلتا النافذتين إلى مداهما الكامل على جانب Rust، لأن كاميرا تُدار خارجياً يجب ألا تُصارَع أبداً.

التسميات حبّات مثبَّتة على العالم: يسجّل المضيف عنصراً بـ `label` و`labelOffset`، وتحتفظ اللوحة بـ `CSS2DObject` لكل معرّف، فإعادة التسجيل تستبدل الحبّة بدل تكديس أخرى. وعلى جانب Rust تصل التسميات بياناتً — `Board3dLabel { id, text, anchor, offset, class }` — وتُسقَط بالحسابات نفسها؛ والحبّة التي يخرج مرتكزها من حرم الإسقاط تأخذ `display:none` بدل أن تُزال.

طبقة الغلاف هي الفتحة الافتراضية: شكل الصفحة نفسه، موضوعاً فوق لوحة الرسم، والورقة تجعل الأبناء يعودون صراحةً إلى أحداث المؤشر. `[D]` رصيف Rust حاوية عادية بلا أصناف — يركّب محتوى الخريطة المصغّرة الخاص بالمضيف ولا يضيف شيئاً — لأن جذر `HkMinimap3D` في Vue يحمل أصلاً الصنفين `hk-minimap hk-minimap3d`، وغلاف بالصنف نفسه ينتج DOM لا تنتجه Vue أبداً.

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## الانتقاء والتحويم ورصيف الخريطة المصغّرة

تملك Vue الانتقاء: تحتفظ بـ `lastHover`، وتُطلق الأشعة عند التحويم وعند النقر، وتطبّق سماحية ضغط-إلى-إفلات مساوية 4 px بمعيار مانهاتن كي لا تكون الإمساك نقرة، وتُطلق `objectClick` / `objectHover` بالمعرّف المسجَّل. والإمساك يلغي أي طيران كاميرا جارٍ.

`[D]` لا يستطيع نظير Rust إطلاق الأشعة، فيُطلق **المسبار** بدلاً منها: `on_pick` يحمل `Board3dPointerPick { client_x, client_y, ndc }`، حيث `ndc` موجود فقط حين يزوّد المضيف `canvas_rect` (Vue تقرأ المستطيل المحيط حياً). و`on_pointer_move` و`on_pointer_leave` يحملان النوع نفسه من الحقيقة، و`on_label_click` يُبلّغ عن تنشيط حبّة. وحل أبناء-إلى-جذر مقابل معرّفات المضيف هو `board3d_pick_resolve`. وكل ذلك مربوط بـ **عائلة الفأرة** (`mousedown` / `mouseup` / `mousemove`، بمعرّف مؤشر ثابت)، فشاشة اللمس لا تُنتج تسلسل `mousemove` وليس الدوران باللمس متاحاً؛ والضغطة المسحوبة خارج لوحة الرسم تفقد إفلاتها، و`mouseup` الخاص بالجذر يلغيها.

ترسو الخريطة المصغّرة أسفل اليمين وتركّب [Minimap3D](./minimap-3d.md) متى صارت اللوحة جاهزة. و`minimapCollapsible` يمنحها إمكانية الطي، و`minimapDefaultCollapsed` يركّبها مطويّة (وحينها يُهيّأ المُصيّر بكسل عند أول توسيع، فخريطة مطويّة عند التركيب لا تبني سطح GL أبداً)، و`minimapDefaultMode` يختار الخريطة المجسَّمة أو كرة التنقّل. `[D]` وعلى جانب Rust تلك الثلاث إعدادات يمرّرها المضيف إلى محتوى خريطته المصغّرة — فـ `minimap_collapsible` و`minimap_default_collapsed` و`minimap_default_mode` لا تبلغ أي سمة DOM إطلاقاً.

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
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
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**الخصائص** — `Board3D`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## إمكانية الوصول

- اللوحة سطح بصري **بلا دور، وبلا اسم متاح، وبلا tabindex** على الجانبين: فهي `div` يحوي `canvas`. ويبلغ مستخدم قارئ الشاشة حبّات التسميات نصاً لكن دون إعلان بوجود مشهد ثلاثي الأبعاد، ولا يستطيع مستخدم لوحة المفاتيح تركيزها.
- حبّات التسميات هي المحتوى المتاح: Vue تُعلّق عنصر المضيف نفسه (فالمضيف هو من يحدّد دلالاته)، ونظير Rust يُسقط `text` في `div` يحمل `class` المضيف. أعطِ العنصر المسجَّل نصاً حقيقياً، وإذا كان أداة فاعلة فأعطه دوراً حقيقياً — فاللوحة لا تضيف إلا `hk-board3d-label`.
- كل تفاعل الكاميرا — الدوران والتقريب والتحريك والانتقاء — يعمل بالمؤشر وحده على الجانبين، وجانب Rust محصور إضافةً بعائلة الفأرة، فلا سبيل لمستخدم لمس أو لوحة مفاتيح إلى الكاميرا. وعلى المضيف الذي يحتاجها أن يرسم أدوات تحكّمه في فتحة الغلاف.
- نص البديل ("3D is unavailable on this device") نص عادي في `div`؛ وهو ليس منطقة حيّة، فيعلن المضيف الذي يقلب `failed` بعد التركيب هذا التغيير بنفسه.
- الخريطة المصغّرة أداة مؤشر أيضاً: فأزرارها تحمل أسماء متاحة، لكن تحريك الملخّص وسحب كرة التنقّل إيماءتا سحب. انظر [Minimap3D](./minimap-3d.md).
- تحدث مزامنة المظهر في Vue عبر `MutationObserver` على عنصر المستند، فيتبع المشهد تبديل الفاتح/الداكن دون أن يفعل المضيف شيئاً؛ وجانب Rust يأخذ الألوان المحسومة من المضيف، وهناك موضع مستمع المظهر الخاص بالمضيف.

## المكوّنات ذات الصلة

- [Minimap3D](./minimap-3d.md) — الخريطة المصغّرة في الركن التي ترسو فيها هذه اللوحة، بشريط تقريبها ونافذة تمريرها المنبثقة وكرة التنقّل.
