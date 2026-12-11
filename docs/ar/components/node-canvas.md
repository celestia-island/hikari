---
title: لوحة عُقد
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas لوحة عُقد

`HkNodeCanvas` العرض الأساس لسطح عُقدي قابل للتحريك والتكبير: كاميرا فوق قطعة محتوى، مع طبقة حواف وطبقة Canvas2D اختيارية وطبقة علوية بمساحة الشاشة ومرسى خريطة مصغّرة. فالهياكل الصناعية وخطوط معالجة الوسائط وخرائط المواضيع ومخططات السلّم كلها الشكل نفسه — كاميرا فوق محتوى — وهذه هي ذلك الشكل.

- اطلبها حين يكون المحتوى حرّ الشكل (أي شيء ترسمه بوحدات العالم) وتكون وظيفة المكوّن الكاميرا: التكبير بالعجلة على شبكة ثابتة، والتحريك بالسحب، و`fit()`، والقرص بإصبعين، والتعيين بين الشاشة والعالم.
- والرسم البياني الذي محتواه مجموعة صناديق يضعها المكوّن عنك، بسحب العُقد وكاميرا يملكها، هو [Board](./board.md). ولوح مسارات من بطاقات هو [Kanban](./kanban.md)؛ والمرسى الفارغ تحت كل شيء هو [BlankCanvas](./blank-canvas.md).
- وكل ما عدا ذلك — مظهر العُقد وبياناتها وتخطيطها — لك، ويُرسم عبر الفتحة الافتراضية بوحدات **العالم**.

## الاستيراد

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` كائن الافتراضيات (`zoomFactor` 1.05، و`minZoom` 0.2، و`maxZoom` 4، و`zoomGridStep` 0.05، و`fitPadding` 40، و`fitCap` 1.25)؛ والنظير يثبّت الست نفسها كثوابت `NODE_CANVAS_*`. وفي Rust النظير دالة عادية، `NodeCanvas(NodeCanvasProps { … })`.

## الطبقات الأربع وتحويل الكاميرا

الرسم، من الأعلى إلى الأسفل:

```text
div.hk-node-canvas [data-pannable] [aria-label] [touch-action:none]
  canvas.hk-node-canvas-canvas     ← your 2D context target (pointer-events: none)
  svg.hk-node-canvas-edges         ← the routed edges, inside the camera transform
    g[transform="translate(X Y) scale(K)"]
  div.hk-node-canvas-layer         ← the default slot: WORLD units
    style="transform: translate(Xpx, Ypx) scale(K)"
  div.hk-node-canvas-overlay       ← the overlay slot: SCREEN units, unscaled
  div.hk-node-canvas-minimap       ← the minimap slot, in a corner
```

الكاميرا `{ k, x, y }`: `k` معامل التكبير (1 هو 1:1) و`x` / `y` يُزيحان أصل المحتوى بـ **بكسلات الشاشة**. والطبقة تطبّق `translate(x, y) scale(k)` من `transform-origin: 0 0`، فالإحداثي العالمي `w` يُرسم عند `w · k + (x, y)`. والطبقة العلوية *لا* تتغيّر حجمها عن قصد — فتبقى الزخرفة مقروءة عند كل تكبير.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "0px",
  top: "0px",
  width: "160px",
  height: "64px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};
const tag: CSSProperties = { position: "absolute", bottom: "8px", right: "8px", color: "#8b949e", fontSize: "12px" };

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      contentBounds={{ x: 0, y: 0, width: 520, height: 260 }}
      minimap={false}
      ariaLabel="Pipeline"
      v-slots={{
        default: () => <div style={node}>Compressor</div>,
        overlay: () => <span style={tag}>1:1</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            aria_label: Some("Pipeline".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;padding:12px;background:#1d232c;color:#c9d1d9;border-radius:8px",
                    "Compressor"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "1:1" }
            },
        }
    }
}
```

حقول `children` / `overlay` / `minimap_slot` بلا افتراضي، فكل منها `Option<Element>` على السلك؛ و`children` و`overlay` يأخذان كتلة `rsx!` عارية أعلاه (قاعدة الفتحات لهذا المكوّن). والفتحة **الفارغة** لا تُكتب `rsx! {}` — فماكرو يرفضها بـ "Expected element, braced expression, or control flow" — فلوحة بلا محتوى افتراضي تمرّر عنصراً فارغاً مثل `rsx! { span { } }` بدلاً منها.

## التكبير والتحريك والملاءمة والتقييد

Vue يملك الكاميرا إلا إذا مرّرت `camera` كـ `v-model:camera`؛ وبكاميرا محكومة يعكس كتاباتك عبر طابور طلبات معلّقة صغير ويتوقف عن الملاءمة التلقائية. ومجموعة الإيماءات:

- **العجلة** تكبّر بـ `zoomFactor` لكل نقرة، مرتكزة عند المؤشّر، مُقرَبة إلى `zoomGridStep` (`0` يعطّل التقريب) ومقيَّدة بـ `[minZoom, maxZoom]`.
- و**السحب** يحرّك؛ والضغطة يجب أن تقطع مسافة قبل أن تُعدّ سحباً (`PAN_SLOP`)، وإلا فهي نقرة.
- و**القرص** بإصبعين يكبّر حول منتصف مؤشّرَي لمس (حين `pinchable`).
- و**`fit()`** يؤطّر `contentBounds` بـ `fitPadding` حوله، بسقف `fitCap` كي لا يُضخَّم رسم صغير.
- و**`clampToBounds`** (مفعّل افتراضاً) يرفض أي كاميرا تدفع غلاف المحتوى أكثر من نصف منفذ عرض وراء الحافة المرئية.

`fitOnLoad` يؤطّر الكاميرا **الخاصة** بالمكوّن عند البدء، ويتوقف نهائياً متى حرّكت الكاميرا يدوياً — فتغيير `contentBounds` متأخر لا يستطيع إذابة رؤية المستخدم. و`fitControlled` يُشرك كاميرا مزوّدة من المضيف في ذلك التأطير الأول.

والنظير يحوّل ذلك كله إلى دوال مساعِدة خالصة يقودها المضيف: `node_canvas_zoom_by` و`node_canvas_fit_camera` و`node_canvas_settle` و`node_canvas_clamp_camera_to_bounds` و`node_canvas_lod_level` و`node_canvas_layer_transform` و`node_canvas_world_to_screen`.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.6, x: -40.0, y: -24.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Compressor"
                }
                div { style: "position:absolute;left:260px;top:120px;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Radiator"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "160%" }
            },
        }
    }
}
```

اللقطة **إطار ساكن محكوم**: كاميرا عند 1.6× مُزاحة عن الأصل. فلا شيء يتحرك ولا إيماءة تجري — وطيّة Rust تُظهر حيث تضع خاصية الكاميرا المحتوى، وهو بالضبط ما سيراه المضيف الذي يقود الكاميرا بنفسه.

## الحواف: التوجيه والجوانب وأثر الترميز المحقون

الحافة `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`، و`from` / `to` بـ إحداثيات **العالم**. و`edgeRouting` يختار الاستراتيجية الافتراضية وحافة منفردة تتجاوزها: `bezier` (منحنى تكعيبي تغادر نقاط ضبطه على امتداد أعمدة جانب المرسى، وهو الافتراضي)، أو `orthogonal` (كوع مانهاتني)، أو `direct` (خط مستقيم). و`fromSide` / `toSide` (`N` / `S` / `E` / `W`) يثبّتان الجانب الذي يغادر منه الخط ويصل إليه بدل أن يخمّنه الموجّه من الاختلاف؛ و`subpaths` يتجاوز الهندسة المرئية كلياً لمسارات موجهة يدوياً.

`interactiveEdges` مطفأة افتراضاً. وتشغيلها يضيف ضربة إصابة عريضة غير مرئية فوق كل حافة، وإبرازاً عند التحويم يُعتّم البقية (`hoverDimming`)، وأحداث `edge-hover` / `edge-click` / `edge-contextmenu` — والضغط الطويل باللمس على حافة يُولّد قائمة السياق، فيتشارك المؤشّر واللمس مسار قائمة واحداً.

**[D]** طبقة الحواف في نظير Rust ترميز محقون: فشجرة عناصر tairitsu لا تملك مسار إنشاء في نطاق SVG، فيمرّ الـ `<svg>` كله عبر `dangerous_inner_html` على مضيف `display:contents`. والشجرة الفرعية المحقونة لا تحمل ربط أحداث vdom، فبروتوكول التحويم / النقر / قائمة السياق في **جانب المضيف** هناك. والترميز ما زال يعرض `data-edge-id` و`data-edge-type` على كل ضربة، والتحويم والتحديد خاصيتان محكومتان (`hovered_edge_id` / `selected_edge_id`)، والقواعد تبقى دوالَّ خالصة: `node_canvas_edge_classes` و`node_canvas_edge_hit_width` و`node_canvas_edge_hold_survives`.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Camera = { k: number; x: number; y: number };
type Edge = {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  routing?: "bezier" | "orthogonal" | "direct";
  dashed?: boolean;
};

const frame: CSSProperties = { height: "200px" };
const camera: Camera = { k: 1, x: 0, y: 0 };
const edges: Edge[] = [
  { id: "steam", from: { x: 160, y: 32 }, to: { x: 300, y: 32 }, label: "steam", routing: "bezier" },
  { id: "water", from: { x: 160, y: 96 }, to: { x: 300, y: 96 }, routing: "orthogonal", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      camera={camera}
      edges={edges}
      edgeRouting="direct"
      interactiveEdges={true}
      selectedEdgeId="water"
      contentBounds={{ x: 0, y: 0, width: 460, height: 160 }}
      minimap={false}
      ariaLabel="Two-pipe schematic"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        NodeCanvas {
            width: 640.0,
            height: 200.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 460.0, height: 160.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            edge_routing: EdgeRouting::Direct,
            interactive_edges: true,
            selected_edge_id: Some("water".to_string()),
            edges: vec![
                NodeCanvasEdge {
                    id: "steam".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 32.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 32.0 },
                    label: Some("steam".to_string()),
                    routing: Some(EdgeRouting::Bezier),
                    ..Default::default()
                },
                NodeCanvasEdge {
                    id: "water".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 96.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 96.0 },
                    routing: Some(EdgeRouting::Orthogonal),
                    dashed: Some(true),
                    ..Default::default()
                },
            ],
            children: rsx! { span { } },
            overlay: rsx! { span { } },
        }
    }
}
```

`selectedEdgeId` هو تحديد المضيف ويُبقي تلك الحافة في صنف التحديد أياً كان التحويم؛ وهو في Vue خاصية وفي Rust `selected_edge_id`، والصيغتان تكتبان الحمولة بالطريقة نفسها. وأمثلة Vue أعلاه تعلن شكلَي الكاميرا والحافة محلياً (`type Camera` / `type Edge`) لأن البرميل يُصدّر المكوّن و`NODE_CANVAS_DEFAULTS` لا واجهات الهندسة — فالمكوّن يعيد تصديرها من وحدته هو، لا من جذر الحزمة.

## وضع الطباعة والمُصدِّرات المتقاعدة

`printMode` يحوّل السطح إلى صندوق ورق ثابت (`printPaper` يختار المقاس، و`auto` يتبع منفذ العرض)، ويسقط `data-pannable`، ويفكّ ربط كل إيماءة بما فيها العجلة — فسطح الطباعة لا يأخذ تمريراً أبداً. والنظير يحفظ `print_mode` + `print_paper` ويثبّت الصندوق عبر `node_canvas_paper_size`.

وVue يكشف كذلك `exportSVG()` و`exportPNG()`. وهما **متقاعدان في النظير**: فهما يبنيان عُقد DOM، وهو ما لا يستطيعه مضيف WASI. والحمولة المتجهية موجودة سلفاً في DOM ترميزاً محقوناً، فمضيف Rust يُسلسل ما رسمه.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            print_mode: true,
            minimap: false,
            aria_label: Some("Printed schematic".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:20px;top:20px;width:200px;height:80px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center",
                    "Printed layout"
                }
            },
            overlay: rsx! { span { } },
        }
    }
}
```

## التفاعل

إيماءات Vue تركب عائلة المؤشّر: `pointerdown` / `pointermove` / `pointerup` / `pointercancel` زائد إفلات على مستوى النافذة، مع التقاط مؤشّر حقيقي و`ResizeObserver` يُبقي قياس منفذ العرض محدَّثاً. أما النظير فيعيد تأسيس الآلة كاملة على **عائلة الفأرة** (`mousedown` / `mousemove` / `mouseup`) ويحفظ حالة إيماءاته في سجل على مستوى الوحدة مفتاحه `instance_key`، مع `PAN_SLOP` من Vue ما زال يحكم أول حركة.

والعواقب معلَنة لا عرضية:

- **التحريك باللمس غير متاح.** فشاشة اللمس لا تُنتج سلسلة `mousemove`، فالسلسلة المبنية على الفأرة لا تبدأ أبداً.
- و**التحريك الذي يغادر السطح يتوقف عن التتبّع** حتى يعود المؤشّر؛ فـ `mouseup` على مستوى الجذر يُنهي إفلاتاً داخل السطح، والإفلات خارجه على المضيف أن يبلّغ عنه (`node_canvas_blur` منفذ الفرار).
- و**القرص بمؤشّرين غير بالغ** من روابط المكوّن نفسه: فالفأرة تُقرأ مؤشّراً واحداً بمعرّف واحد. وتبقى آلة القرص الخالصة مُصدَّرة لمضيف يتتبّع معرّفات مؤشّرات حقيقية.
- و**العجلة لا تحرّك شيئاً.** فالمعالج يستدعي `preventDefault` ما دام `zoomable` (فالصفحة يجب ألا تمرّ تحت اللوحة) ولا يقرأ أي شيء من الحمولة: المضيف يقود الكاميرا عبر خاصية `camera`.
- و**`instance_key` يجب أن تكون غير فارغة** كي تُسجَّل الإيماءات. فالمفتاح غير المضبوط يجعل كل لوحة بمفتاح افتراضي تُعادل موضعاً واحداً مشتركاً في السجل، فدوال السجل تقف عند السلسلة الفارغة.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "40px",
  top: "40px",
  width: "180px",
  height: "72px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};

export default () => {
  const camera = ref({ k: 1, x: 0, y: 0 });
  return (
    <div style={frame}>
      <HkNodeCanvas
        v-model:camera={camera.value}
        contentBounds={{ x: 0, y: 0, width: 460, height: 220 }}
        minimap={false}
        ariaLabel="Pannable pipeline"
        v-slots={{ default: () => <div style={node}>Wheel to zoom, drag to pan</div> }}
      />
    </div>
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `camera` | <code>Object as PropType&lt;NodeCanvasCamera &#124; undefined&gt;</code> | `undefined` | — |
| `contentBounds` | <code>Object as PropType&lt;NodeCanvasBounds &#124; null&gt;</code> | `null` | — |
| `minZoom` | `Number` | `NODE_CANVAS_DEFAULTS.minZoom` | — |
| `maxZoom` | `Number` | `NODE_CANVAS_DEFAULTS.maxZoom` | — |
| `zoomFactor` | `Number` | `NODE_CANVAS_DEFAULTS.zoomFactor` | — |
| `zoomGridStep` | `Number` | `NODE_CANVAS_DEFAULTS.zoomGridStep` | — |
| `fitPadding` | `Number` | `NODE_CANVAS_DEFAULTS.fitPadding` | — |
| `fitCap` | `Number` | `NODE_CANVAS_DEFAULTS.fitCap` | — |
| `fitFloor` | `Number` | `undefined` | — |
| `fitOnLoad` | `Boolean` | `true` | — |
| `fitControlled` | `Boolean` | `false` | — |
| `pannable` | `Boolean` | `true` | — |
| `zoomable` | `Boolean` | `true` | — |
| `clampToBounds` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapPlacement` | `String as PropType<MinimapPlacement>` | `"bottom-right"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `edges` | `Array as PropType<NodeCanvasEdge[]>` | `() => []` | — |
| `edgeRouting` | `String as PropType<EdgeRouting>` | `"bezier" as EdgeRouting` | — |
| `interactiveEdges` | `Boolean` | `false` | — |
| `selectedEdgeId` | <code>String as PropType&lt;string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `hoverDimming` | `Boolean` | `true` | — |
| `lodThresholds` | `Object as PropType<LodThresholds>` | `() => ({ ...LOD_DEFAULTS })` | — |
| `onFrame` | <code>Function as PropType&lt;((frame: NodeCanvasFrameContext) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `printMode` | `Boolean` | `false` | — |
| `printPaper` | `String as PropType<PrintPaper>` | `"auto" as PrintPaper` | — |
| `tweenMs` | `Number` | `0` | — |
| `pinchable` | `Boolean` | `true` | — |
| `respectReducedMotion` | `Boolean` | `true` | — |
| `pointerScale` | <code>Function as PropType&lt;(() =&gt; { x: number; y: number }) &#124; undefined&gt;</code> | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**الخصائص** — `NodeCanvas`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `camera` | `Option<NodeCanvasCamera>` | `None` | The controlled camera (Vue: `camera`, `v-model:camera`). |
| `inner_camera` | `Option<NodeCanvasCamera>` | `None` | Vue's internal seed camera (used only when `camera` is absent — Vue's `inner` ref, which `fitOnLoad` frames). |
| `content_bounds` | `Option<NodeCanvasBounds>` | `None` | The content hull, in world units — what `fit` frames and what the bounds clamp refuses to strand. |
| `width` | `f64` | `0.0` | The measured viewport in CSS px (Vue: the `ResizeObserver`). |
| `height` | `f64` | `0.0` | — |
| `origin` | `Option<NodeCanvasPoint>` | `None` | The root box's client-space origin, subtracted from a pointer position before a wheel zoom or a pinch (Vue: `getBoundingClientRect()`). |
| `min_zoom` | `f64` | `NODE_CANVAS_MIN_ZOOM (0.2)` | Smallest zoom the camera will settle on. |
| `max_zoom` | `f64` | `NODE_CANVAS_MAX_ZOOM (4.0)` | Largest zoom the camera will settle on. |
| `zoom_factor` | `f64` | `NODE_CANVAS_ZOOM_FACTOR (1.05)` | One wheel/trackpad step multiplies zoom by this factor. |
| `zoom_grid_step` | `f64` | `NODE_CANVAS_ZOOM_GRID_STEP (0.05)` | Zoom is snapped to this grid (0 disables snapping). |
| `fit_padding` | `f64` | `NODE_CANVAS_FIT_PADDING (40.0)` | Padding (px) left around the content when fitting. |
| `fit_cap` | `f64` | `NODE_CANVAS_FIT_CAP (1.25)` | Largest zoom `fit` will choose. |
| `fit_floor` | `Option<f64>` | `None` | Smallest zoom `fit` will choose, independent of the manual minimum. |
| `fit_on_load` | `bool` | `true` | Frame the content immediately instead of starting at 1:1. |
| `fit_controlled` | `bool` | `false` | Also frame a host-supplied `camera` (Vue: `fitControlled`). |
| `pannable` | `bool` | `true` | Whether dragging pans the camera. |
| `zoomable` | `bool` | `true` | Whether the wheel zooms. |
| `clamp_to_bounds` | `bool` | `true` | Keep the content within reach (the bounds clamp). |
| `minimap` | `bool` | `true` | Mount the minimap in the corner (Vue: `minimap`). |
| `minimap_placement` | `MinimapPlacement` | `MinimapPlacement::BottomRight` | Which corner the minimap takes. |
| `aria_label` | `Option<String>` | `None` | The surface's accessible name. |
| `edges` | `Vec<NodeCanvasEdge>` | `[]` | Edges to render between nodes. |
| `edge_routing` | `EdgeRouting` | `EdgeRouting::Bezier` | Default routing strategy for edges (each edge may override it). |
| `interactive_edges` | `bool` | `false` | Make the edge layer interactive: halo ink, the hover/dim class table and the fat hit strokes. |
| `selected_edge_id` | `Option<String>` | `None` | The edge id that stays highlighted regardless of hover — the host's selection. |
| `hover_dimming` | `bool` | `true` | Dim the edges that are neither hovered nor selected while one IS hovered. |
| `lod_thresholds` | `LodThresholds` | `LodThresholds::default()` | Zoom thresholds for level of detail. |
| `print_mode` | `bool` | `false` | Print mode: no gestures, a fixed paper box. |
| `print_paper` | `PrintPaper` | `PrintPaper::Auto` | Paper size for print mode (`auto` follows the viewport). |
| `tween_ms` | `f64` | `0.0` | Camera tween duration in ms (0 disables tweening). |
| `pinchable` | `bool` | `true` | Two-finger pinch-to-zoom on touch devices. |
| `respect_reduced_motion` | `bool` | `true` | Snap tweens when reduced motion is active. |
| `reduced_motion` | `bool` | `false` | Whether reduced motion is active (Vue: a `matchMedia` computed). |
| `pointer_scale` | `(f64, f64)` | `(1.0, 1.0)` | DPI scale provider: maps pointer coordinates to drawn coordinates for a canvas inside a CSS `zoom`/`transform: scale()` container. |
| `hovered_edge_id` | `Option<String>` | `None` | The controlled hovered edge id (Vue's `hoveredEdgeId` ref — see the header for why it cannot be the component's). |
| `instance_key` | `String` | `""` | The gesture registry key (Vue's per-mount closures). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the 2D context. |
| `children` | `Element` | `(empty)` | Default slot: the host draws node content in WORLD coordinates. |
| `overlay` | `Element` | `(empty)` | Overlay slot: screen-coordinate chrome (inspectors, rails, HUD). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the component owns where the map sits, the host owns what it shows. |
| `on_camera_change` | `Option<EventHandler<NodeCanvasCamera>>` | `None` | A gesture (or an imperative camera move) resolved to a new camera. |

<!-- api:end -->

هذه البطاقة التفاعلية: فالعجلة تكبّر حول المؤشّر مع التقريب إلى شبكة 0.05، والسحب على الخلفية يحرّك، و`fit()` متاح عبر المقبض المكشوف في المكوّن. ولا خلفية Rust لها — فاللقطة إطار ساكن والبطاقة كلها الإيماءة.

## إمكانية الوصول

- الجذر div يأخذ `aria-label` من `ariaLabel`، لكن `div` بلا دور ليس منطقة مسمّاة: فالتسمية خاملة في الغالب. لفّ اللوحة في المعلم الذي تحتاجه الصفحة.
- ولا شيء في الداخل قابل للتركيز، ولا أي من الصيغتين تشحن تحريكاً أو تكبيراً بلوحة المفاتيح. فسطح بالفأرة وحدها هو القراءة الصادقة؛ ومسار لوحة المفاتيح عملُ المضيف.
- و`touch-action: none` مضبوطة سطرياً فقط حين `pannable` أو `zoomable` وفقط خارج وضع الطباعة، فالسطح الذي يستهلك الإيماءة يوقف تمرير الصفحة تحت الإصبع، وسطح الطباعة لا يفعل ذلك أبداً.
- وضربات إصابة الحواف لا وجود لها إلا ما دام `interactiveEdges`، وهي عناصر path غير قابلة للتركيز — وقائمة السياق التي تفتحها بالمؤشّر واللمس وحدهما. وفّر مساراً ثانياً إلى الإجراء نفسه.
- و`printMode` يُزيل سطح الإيماءات ويُبقي الحمولة المرئية، وهو الشكل الصحيح لـ "ارسم هذا ولا تتفاعل معه".

## المكوّنات ذات الصلة

- [Board](./board.md) — لوح العُقد والحواف الذي يضع صناديقك عنك ويملك كاميرته الخاصة.
