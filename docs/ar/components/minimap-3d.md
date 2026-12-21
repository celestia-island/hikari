---
title: خريطة مصغّرة ثلاثية الأبعاد
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D خريطة مصغّرة ثلاثية الأبعاد

`HkMinimap3D` خريطة الزاوية المجسّمة في [Board3D](./board-3d.md): عرض ثانٍ صغير للمشهد يُظهر رمز الكاميرا الرئيسة، وإطار مستوى المشاهدة، وعلامة لكل جسم، مع شريط تكبير ومنبثقة منزلق وإمكانية طيّ. وهو ينتمي إلى المركّب board-3d ويركّبه اللوح افتراضاً.

وللبطاقة وضعان هما أداتان مختلفتان. `mode="map"` هو العارض الموصوف أعلاه. و`mode="gizmo"` هو **متحكّم مشاهدة** — كرة تنقّل تُرسم في SVG من وضعية الكاميرا الرئيسة وحدها، زائد عمود مجال الرؤية — فلا يبقى سياق GL ثانٍ حياً؛ وزر التبديل في الشريط ينقل بينهما في أي وقت.

### متى يُستعمل

- قلّما تركّبه بنفسك: فـ [Board3D](./board-3d.md) يرسيه في الزاوية السفلى اليمنى حين يكون `ready` وغير `failed`، ويحكمه بخاصيته `minimap` الخاصة.
- وخريطة مصغّرة ثنائية الأبعاد فوق رسم عُقدي مكوّنٌ آخر في عائلة الأصل — `Minimap` تحت [Board](./board.md).
- ونظير Rust يملك زخرفة البطاقة وحساب المتحكّم؛ أما كاميرا الخريطة وأشباح العلامات وسطح GL فهي للمضيف (انظر القسم الثالث).

## الاستيراد

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` يأخذ `engine` مطلوباً — وهو `Board3DEngine` الذي يُطلقه [Board3D](./board-3d.md) من `ready` — ولا شيء آخر إلزامياً. وذلك الشرط حقيقي: فالإعداد يقرأ `engine.camera` و`engine.controls` و`engine.objects()` فوراً، فجسم بديل يرمي استثناءً عند التركيب. والمضيف الذي يريد البطاقة يركّب لوحاً ويسلّم المحرّك المُطلَق نزولاً؛ ولا صيغة خالية من المحرّك لمكوّن Vue. ونظير Rust لا يأخذ محرّكاً إطلاقاً: فالعارض ورسم المشهد وعناصر التحكّم وسطح GL حالةُ مضيف، فكاميرا الخريطة تصل خصائصَ محكومة بدلاً منه.

`collapsible` ينمّي زر التصغير في شريط التكبير؛ و`defaultCollapsed` يركّب مباشرة في حالة أيقونة الخريطة المطويّة، وعندها يتهيّأ العارض على كسَل عند أول بسط — فخريطة مطويّة عند التركيب لا تبني سطح GL إطلاقاً. و`defaultMode` يختار الوضع الابتدائي. `zoomControls` (الافتراضي `true`) يُبقي في الشريط ثالوث − / النسبة المئوية / +؛ والمستهلك الذي تكون مشاهدته الرئيسية كاميرا ثلاثية الأبعاد منظورية يطفئه، لأن النسبة المئوية هي نصف قطر الملاءمة التلقائية لكاميرا الخريطة نفسها ولا تتبع أبدًا تقريب الكاميرا الرئيسية. وتبقى زر إعادة الضبط ومبدّل الوضع وزر الطي في الوضعين.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## وضع الخريطة: سلّم التكبير والمنزلق وإعادة الضبط

سلّم التكبير يمتد من 50% إلى 250% بخطوات 15%، حيث يعني 100% أن "كل شيء يتّسع" والأعلى يعني أقرب؛ و`zoomPercent` يُقيّد في ذلك النطاق، والقيمة غير المنتهية تُقرأ 100. والشريط موزّع على ثلاث خانات: زرا إعادة الضبط والوضع في بداية السطر، وزوج التصغير/التكبير يحتضن تسمية النسبة المئوية في الوسط ككتلة واحدة، وزر الطيّ في نهاية السطر. والضغط على تسمية النسبة يفتح منبثقة المنزلق، طرفاها مسمّيان بحدّي السلّم، ومنزلقها هو منزلق sm نفسه الذي تستعمله بقية العائلة. مع `zoomControls={false}` تغادر تسمية النسبة المئوية وزوج التصغير/التكبير الشريط؛ وتبقى أزرار إعادة الضبط والوضع والطيّ.

زر إعادة الضبط عنصر تحكّم، وليس عضواً في ثالوث التكبير: يبقى في الشريط في الوضعين ومع `zoomControls={false}`. وهو يسوّي الأفق (يعيد التدحرج إلى 0°)، ويعيد العدسة التي رُكّبت بها اللوحة — حتى لو كانت خارج سلّم المتحكّم 10°–120°، لأن التقييد يخصّ `applyCameraConfig` لدى المضيف —، ويغلق منبثقة المنزلق، ويعيد سلّم التكبير إلى 100%، ويعيد بذر نظر الخريطة، ثم ينادي `onReset` لدى المضيف. العدسة المثبّتة خارج (0°، 180°) لا يمكن استعادتها بمعنى، فتسقط إلى القيمة الافتراضية 45°. اللوحة للقراءة فقط (`controls.enabled === false`) لا تُكتب أبداً، لكن نداء المضيف يعمل رغم ذلك؛ وعند ترقية SCADA 3D سيصل ملاءمة الكاميرا هناك.

وكاميرا الخريطة تدور على كرة حول الكاميرا الرئيسة، مبذورةً بحيث تُظهر أول لقطة زاويةً مفيدة؛ والسحب يمسحها، وإعادة الملاءمة تُخنَّق إلى 300 ms فالمشهد المتحرّك لا يعيد الملاءمة في كل لقطة. ورمز الكاميرا الرئيسة وإطار مستوى المشاهدة يركبان طبقة مساعِدة، فتتحقّق العلامات مقابل المشهد بينما تبقى الرموز مقروءة في المقدمة.

`[D]` **العجلة لا تحرّك السلّم** على جانب Rust حتى مع أن الحدث مصنَّف ويحمل `deltaY` حقيقياً: فالربط موجود فقط لمنع تمرير الصفحة ولإبقاء الإيماءة بعيداً عن اللوح. والمضيف يقود التكبير عبر `zoom_percent` و`on_zoom_to`، والأزرار والمنزلق ما زالا يحرّكانه. `[D]` وزر إعادة الضبط يبلّغ عن حقائق Vue الثلاث بثلاثة استدعاءات: `on_reset` و`on_zoom_to(100)` و`on_slider_open_change(false)`.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## وضع gizmo: كرة التنقّل وعمود مجال الرؤية

المتحكّم كرة بحلقة وحدّ خارجي وثلاثة محاور وست مقابض — واحد لكل طرف محور، مرسومة من الخلف إلى الأمام — زائد نقطة دورانية. والمقابض `role="button"` مع `aria-disabled` واسم ميسَّر؛ والحلقة سطح سحب للدوران الأفقي. الطرف الذي لا يستطيع اللوح الطيران إليه فعلاً — نافذة قطبية لا تبلغ ذلك العرض، ككرة أرضية دوّارة لا تقدّم عروض القطبين — يحمل `data-reachable="false"`، ويخفت، ويخرج من ترتيب Tab، ويُعلن معطّلاً: عنصر تحكّم يبدو حيًّا ولا يفعل شيئًا يُقرأ كعطل، لذلك يصرّح الكرت بالعروض التي يملكها المشهد. وقوسان متقابلان حول الكرة على سطح رسم واحد 200×110: قوس مجال الرؤية على جانب النهاية السطرية (عموده يعرض العدسة بالدرجات) وقوس الدوران على جانب البداية السطرية (عموده يعرض دوران الأفق). وكلاهما `role="slider"` بعمود قيمة وبعقد لوحة مفاتيح وسحب مطلق. وشكل الشريط صار واحداً في الوضعين: ثالوث الدوران السابق للمتحكّم ذهب، وزر الوضع يصير "Show minimap".

قوس الدوران سلّم مطلق من −180° إلى +180° يسمّي الزاوية صراحةً — فالسحب أو الضغط يضع الدوران في الإطار نفسه (المتحكّم يقود تحديث عناصر تحكّم المضيف عبر `applyCameraConfig`، فيعيد المضيف الذي يرسم عند الطلب الرسم فوراً بدل انتظار تغيير آخر غير ذي صلة)، ولوحة المفاتيح تتدرّج 1° / 4° مع Home / End عند الطرفين، وقراءة عند حدّ ±180° تحفظ الإشارة التي مشى إليها المستخدم لأن الاثنين وضعية واحدة. و`steerable` هو ما تعكسه الكرة — فحين لا يقبل اللوح التوجيه يتدهور المتحكّم إلى قراءة: لا إيماءات، ولا منطقة مسك للحلقة، وكلا القوسين معطّلان.

`[D]` التوجيه **يُبلَّغ عنه ولا يُنفَّذ أبداً**: فـ Vue يعدّل `OrbitControls` الخاص باللوح و`camera.up` وطيران المحرّك في موضعها؛ والنظير يُطلق الأرقام المحسومة سلفاً التي يأخذها استدعاء عناصر التحكّم (`on_steer` لـ `rotateLeft` / `rotateUp`، و`on_dolly` للعجلة، و`on_fov` لـ `applyCameraConfig`، و`on_axis_view` لنقرة طرف محور، و`on_roll` / `on_roll_to` للحلقة وقوس الدوران). والمضيف يحتفظ بالنافذة القطبية ويقرّر هل عرض المحور قابل للبلوغ. لا نافذة قطبية يقرأها في المرآة، فهو لا يستطيع طرح السؤال: ما دام اللوح قابلاً للتوجيه **وموصولاً بمعالج `on_axis_view`** فكل طرف يرسمه يحمل `data-reachable="true"`، وإلا تحمل الأطراف الستة `false` — يبلّغ بالنقرة عبر `on_axis_view` ويترك القرار للمضيف؛ والمتغيّر المنطقي نفسه يحكم `tabindex` / `aria-disabled`. مضيف Vue الذي يتولّى المحاذاة بنفسه يعرّف `engine.axisView(axis, sign)` — وجود الخطّاف يتولّى الأطراف الستة كلها: يضبط المتحكّم الأفق مستويًا، ويسلّم الضغطة دون إصدار رحلة محاذاته (لا يجري إلا إلغاء الرحلة `flyTo(..., 0)` الذي تقوم به كل ضغطة)، ويعلّم كل الأطراف قابلة للبلوغ، لأن المضيف قد تولّى السؤال (زمن تشغيل يوسّع نافذته القطبية من أجل الرحلة يستطيع المحاذاة إلى عروض تقول النافذة وحدها إنها غير قابلة للبلوغ).

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## الطيّ وعقد الزخرفة والسطح المملوك للمضيف

الطيّ يرسم زر أيقونة خريطة صغيراً في موضع البطاقة؛ والضغط عليه يبسطها. والشريط يخفي نفسه ما دام سحب جارياً، وزخرفة التكبير تعلّم إيماءاتها كي لا يسلّح ضغطٌ على الشريط دوراناً.

`[D]` كل واجهة 3D مملوكة للمضيف، واحدة واحدة: الكاميرا `PerspectiveCamera` الثانية (fov 48، near 0.1، far 10000)، ورموز الطبقة المساعِدة، وإطار مستوى المشاهدة، وأشباح العلامات لكل جسم وألوانها، و`addPostRender` / `removePostRender`، و`dispose()` + `forceContextLoss()` عند فك التركيب. والنظير يرسم قوقعة Vue العارية `canvas.hk-minimap3d-canvas` بسمتَي `width`/`height` نفسيهما حين لا يحقن المضيف أي لوحة قماشية، فيظل المضيف الذي يحدّد العنصر بصنفه واجداً إياه.

`[D]` التسميات تختلف في المصدر لا في الصياغة: فـ Vue يثبّت حرفياً حرفيات `zoomToolbar.*`، بينما يقرأ النظير `components.hk.minimap3d.*` و`components.hk.zoomToolbar.resetView` عبر `t()` بهذه الكلمات نفسها كاحتياط، فيبقى DOM الإنجليزي متطابقاً. `[D]` ولا إغلاق منبثقة على مستوى المستند ولا التقاط مؤشّر على جانب Rust: فـ Escape والنقر الخارجي لمنبثقة المنزلق من شأن المضيف، والسحب الذي يغادر البطاقة يتوقف حتى يعود المؤشّر.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**الخصائص** — `Minimap3D`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## إمكانية الوصول

- كل زر في الشريط يحمل اسماً ميسَّراً و`title` مطابقاً؛ وزر الوضع يُقرأ "Show view controller" أو "Show minimap" بحسب ما يجلبه النقر؛ ويحتفظ زر إعادة الضبط بـ "Reset view"، وتحتفظ أدوات تكبير الخريطة وحدها بـ "Zoom out" / "Zoom in" / "Zoom level"، وقوسا المتحكّم يحملان اسمي المنزلق الخاصين بهما ("Roll"، "Field of view").
- وتسمية النسبة المئوية زر بـ `aria-haspopup="dialog"` و`aria-expanded` يتبع منبثقة المنزلق، فتُعلَن المنبثقة ككشف لا أن تظهر من العدم.
- وتسميتا المقياس في طرفَي منبثقة المنزلق `aria-hidden`، لأن المنزلق نفسه يحمل القيمة والنطاق؛ فهما سياق بصري وحدهما.
- والحالة المطويّة زر واحد باسم "Show minimap" — فثمّة عنصر تحكّم واحد بالضبط في تلك الحالة، وهو يفعل شيئاً واحداً.
- وكرة التنقّل تُطلق لكل مقبض `role="button"` و`tabindex` و`aria-disabled`، فتُعرَض أطراف المحاور على التقنية المساعِدة. `[D]` لكنها **غير قابلة للتفعيل بلوحة المفاتيح على جانب Rust**: فالكرة تصل سلسلة ترميز موثوقة واحدة، فلا يمكن ربط مستمع مفاتيح لكل عقدة. والضغط ثم الإفلات داخل هامش المقبض يُطلق `on_axis_view`؛ والمضيف الذي يريد تكافؤاً بلوحة المفاتيح يملك معالجة مفاتيح SVG يعيد إطلاقه.
- وتحريك النظرة العامة وسحب الكرة وسحب الحلقة إيماءات سحب بلا مقابل بلوحة المفاتيح على الجانبين؛ وأزرار الشريط هي المجموعة البالغة بلوحة المفاتيح، ولهذا تحمل أسماء.
- والبطاقة أداة مؤشّر داخل أداة مؤشّر أكبر: فاللوح نفسه غير قابل للتركيز، فليس هنا شيء قابل للبلوغ دون مؤشّر إلا إذا وفّر المضيف عناصر تحكّم خاصة به في طبقة اللوح العلوية.

## المكوّنات ذات الصلة

- [Board3D](./board-3d.md) — سطح المشهد الذي تنتمي إليه هذه الخريطة المصغّرة، والمكوّن الذي يرسيها افتراضاً.
