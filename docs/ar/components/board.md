---
title: لوحة
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board لوحة

`HkBoard` هو سطح العقد والحواف المشترك الذي تبني عليه كل صفحة شبيهة بالرسم البياني: كاميرا عالم واحدة، وشبكة نقاط هندسية دائمة الظهور، وأصداف عقد موضوعة في إحداثيات العالم، وحواف SVG توجَّه بينها عبر عقد وصل اختيارية. فاللوحة تملك *إحساس* الرسم — سلم التكبير، وتقييد التحريك، والملاءمة، وسحب العقد، والخريطة المصغّرة — والصفحة تملك التخطيط.

- استخدمها عندما يكون المحتوى مجموعة صناديق في مواضع عالم ثابتة تتصل بينها أشياء: خريطة طوبولوجيا، أو مشهد عمليات، أو مخطط موضوع يدوياً.
- ولوحة مسارات تتحرك بطاقاتها بين الأعمدة هي [Kanban](./kanban.md)؛ والتركيب الفارغ الممتلئ لمُصيِّر هو [BlankCanvas](./blank-canvas.md)؛ والكاميرا فوق محتوى حرّ بلا نموذج عقد هي [NodeCanvas](./node-canvas.md). والثلاثة منفصلة بالقصد — فاللوحة ليست كانبان ولم تكن يوماً.
- أما *تخطيط* العقد فيبقى شأن الصفحة: فاللوحة توحّد طريقة اتصال الأشياء وحركتها، ولا تفرض ترتيباً أبداً.

تحمل اللوحة بنفسها زوايا البطاقة المستديرة داخل الصفحة: يأخذ الجذر نصف القطر من `--radius-lg` في السمة ويقصّ طبقاته، فلا يلتفّ المضيف عليها بإطار مستدير بعد الآن. المضيف الذي يستعملها بعرض كامل يضبط `--hk-surface-radius: 0` على اللوحة (Vue) أو على عنصر سلف — شكل Rust لا يمتلك خاصية style، فينال الرمز عبر صنف المضيف أو غلافه.

## الاستيراد

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

يُصدَّر شكل Vue باسم `HkBoard`؛ وتوجد أيضاً أسماء مستعارة بنمط `HBoard` و`HKanban` في الـ barrel، فتبقى الصفحة القائمة التي تستورد أيّ الكتابتين عاملة. وفي Rust تكون النسخة المطابقة دالة عادية، `Board(BoardProps { … })`.

## العقد والإحداثيات وعقد الوصل المخفية

العقدة **مستطيل في العالم**: `id`، و`x`، و`y`، و`w`، و`h`، بالإضافة إلى `label` و`kind` و`hidden` و`passthrough` و`draggable` الاختيارية وحمولة `data` حرّة الشكل تستقبلها الفتحة المحدودة النطاق. والمواضع بوحدات العالم — فالكاميرا تربط `screen = world · k + (x, y)` مع `transform-origin: 0 0` — ولهذا لا تتغيّر إحداثيات العقد أبداً عندما يكبّر المستخدم أو يحرّك.

و`hidden: true` هي اصطلاح عقدة الوصل: فلا ترسم العقدة شيئاً لكنها تظلّ طرفاً لحافة، وهذه طريقة الصفحة في طيّ زاوية قائمة داخل مسار. وتصير `kind` المُعدِّل `hk-board-node--{kind}`، والعقدة التي تُحذف فتحتها المحدودة النطاق ترجع إلى الصدف الموفَّر الذي يُظهر `label`.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const nodes: BoardNodeInput[] = [
  { id: "ingest", x: 40, y: 40, w: 140, h: 56, label: "Ingest", kind: "source" },
  { id: "corner", x: 220, y: 150, w: 0, h: 0, hidden: true },
  { id: "store", x: 300, y: 120, w: 150, h: 56, label: "Store", kind: "sink" },
];
const edges: BoardEdgeInput[] = [
  { id: "e1", from: "ingest", to: "corner" },
  { id: "e2", from: "corner", to: "store", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} />
  </div>
);
```

ترسم النسخة المطابقة في Rust DOM نفسه من البيانات نفسها — لكنها ترسمه في الكاميرا **المتحكَّم بها** التي تمرّرها أنت، لا في كاميرا يلائمها هو لك: فـ Vue تلائم عند التركيب (`fitOnMount` قيمتها الافتراضية `true`)، والنسخة المطابقة ليس لها تركيبه تخطّفه، فترسم ما تقوله `camera`. وهذا هو الفرق الأول الذي يفصّله القسم التالي.

## الحواف والمراسي والتوجيه

الحافة هي `id`، و`from`، و`to`، وقائمة `via` اختيارية بمعرّفات عقد الوصل، ونمط مسار `style`، ونمط مرساة عند كل طرف، و`ink`، و`dashed`، و`width`. والمراسي تختار من أين يخرج الخط من الصندوق — المركز، أو أقرب ضلع، أو أعلى، أو أعلى اليسار، أو انتشار `fan` الذي يعطي كل حافة خارجة من العقدة نفسها خانتها — والمسار يحدد الشكل بين نقطتي المرساة. و`via` تسلسل الحافة عبر مراكز عقد الوصل، وهذه طريقة تحوّل مساراً قائم الزاوية بسيطاً إلى سلّم.

وقيمة `width` الافتراضية 1.5، و`ink` هي `rgb(var(--color-primary) / 38%)`. أما **السلسلة الفارغة** لـ `ink` فليست «بلا حبر»: بل هي خطّ فارغ، لأن الرجوع لا يُطبَّق إلا على قيمة غائبة.

```hikari rust
let nodes = vec![
    BoardNode { id: "ingest".to_string(), x: 40.0, y: 40.0, w: 140.0, h: 56.0, label: "Ingest".to_string(), kind: "source".to_string(), ..Default::default() },
    BoardNode { id: "corner".to_string(), x: 220.0, y: 150.0, hidden: true, ..Default::default() },
    BoardNode { id: "store".to_string(), x: 300.0, y: 120.0, w: 150.0, h: 56.0, label: "Store".to_string(), kind: "sink".to_string(), ..Default::default() },
];
let edges = vec![
    BoardEdge::new("e1", "ingest", "corner"),
    BoardEdge { dashed: true, ..BoardEdge::new("e2", "corner", "store") },
];
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: nodes,
            edges: edges,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

و`BoardEdgeStyle` و`BoardAnchorMode` في Rust هما أنماط المسار الأربعة نفسها (مستقيم / بيزييه / قائم الزاوية، وهو الافتراضي / spine) وأنماط المرساة الخمسة نفسها (center، وnearest، وtop، وtop-left، وfan) التي تسمّيها Vue في خصائص نصية، فترسم البطاقتان المسارات الثلاثة نفسها. والعقدة التي `label` فيها فارغة **و**لا محتوى لفتحتها ترسم صندوق صدف فارغاً على الجانبين — فاضبط التسمية أو وفّر محتوى.

## الكاميرا: ملائمة في Vue ومتحكَّم بها في Rust

تملك Vue الكاميرا في تركيبة: سلم تكبير هندسي بنسبة 5% باستقرار محرَّك، وتكبير بعجلة مرتكز عند المؤشر، وقرص بإصبعين، وتحريك خلفية مقيَّد، وملاءمة وإعادة ضبط، بالإضافة إلى `ResizeObserver` يُبقي قياس منفذ العرض محدَّثاً. ولا تستطيع النسخة المطابقة حفظ أي من ذلك — فطبقة vnode لا تملك عقدة DOM ليقيسها، وقد لا تحفظ المكوّنات حالة إشارة — فتأخذ الكاميرا ومنفذ العرض والخريطة المصغّرة كـ **خصائص** وتشحن سطح القرار دوالَّ خالصة بدلاً منها:

- **السلم** — `board_clamp_k`، و`board_level_of`، و`board_k_of`، و`quantize_board_k`، و`board_step_rung`.
- **الربط** — `board_to_screen`، و`board_to_world`، و`board_zoom_at`.
- **التأطير** — `board_clamp_pan`، و`board_fit`، و`board_tween_cam`، و`board_ease_out_cubic`، و`board_tween_progress`.
- **المحتوى** — `board_bbox`، و`board_content_bounds`.
- **الإيماءات** — `board_drag_position`، و`board_drag_moved`، و`board_press_is_click`.
- **الحواف** — `board_fan_ordinals`، و`board_anchor`، و`board_edge_path`، و`board_via_path`، و`board_edge_paths`.

فمضيف Rust يكتب الكاميرا التي يريدها في `camera` ويعيد قراءة أحداث الإيماءات لإنتاج التالية. والقيم الافتراضية هي قيم Vue: `min_k` ‏0.2، و`max_k` ‏4، و`grid_size` ‏24، ومنفذ عرض 800×600، وسقف ملاءمة 1.25 إلا أن تتجاوزه `fit_cap`. **[D]** وخاصية واحدة لا تُمرَّر بالقصد: فـ `on_wheel` معلنة، لكن النسخة المطابقة تربط مستمع عجلتها الخاص بـ `preventDefault` وحده (فلوحة تفاعلية يجب ألا تدع الصفحة تمرّ تحت الإيماءة) ولا تستدعيها أبداً. وذلك اختيار، لا حدّ منصّة — فالكاميرا كاميرا المضيف، تُدفع عبر `camera`.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "280px" };

const nodes: BoardNodeInput[] = [
  { id: "hub", x: 30, y: 100, w: 130, h: 60, label: "Hub", draggable: true },
  { id: "a", x: 300, y: 20, w: 120, h: 52, label: "Branch A" },
  { id: "b", x: 300, y: 110, w: 120, h: 52, label: "Branch B" },
  { id: "c", x: 300, y: 200, w: 120, h: 52, label: "Branch C" },
];
const edges: BoardEdgeInput[] = [
  { id: "ha", from: "hub", to: "a", style: "bezier", anchorFrom: "fan" },
  { id: "hb", from: "hub", to: "b", style: "orthogonal", anchorFrom: "fan" },
  { id: "hc", from: "hub", to: "c", style: "straight", anchorFrom: "fan", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} gridSize={20} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { draggable: true, label: "Hub".to_string(), ..BoardNode::new("hub", 30.0, 100.0, 130.0, 60.0) },
    BoardNode { label: "Branch A".to_string(), ..BoardNode::new("a", 300.0, 20.0, 120.0, 52.0) },
    BoardNode { label: "Branch B".to_string(), ..BoardNode::new("b", 300.0, 110.0, 120.0, 52.0) },
    BoardNode { label: "Branch C".to_string(), ..BoardNode::new("c", 300.0, 200.0, 120.0, 52.0) },
];
let edges = vec![
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Bezier, ..BoardEdge::new("ha", "hub", "a") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Orthogonal, ..BoardEdge::new("hb", "hub", "b") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Straight, dashed: true, ..BoardEdge::new("hc", "hub", "c") },
];
rsx! {
    div { style: "position:relative;height:280px",
        Board {
            nodes: nodes,
            edges: edges,
            grid_size: 20.0,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 280.0),
        }
    }
}
```

هذه هي اللقطة الثابتة المتحكَّم بها التي يُظهرها الطيّ في Rust: كاميرا بتكبير 1.6× مركّزة خارج نقطة الأصل، مع إطفاء الشبكة ليُقرأ التحويل في لقطة واحدة. ولا شيء فيها يتحرّك، لأن اللقطة لا تُشغّل أي تشويق حركي.

```hikari rust
rsx! {
    div { style: "position:relative;height:240px",
        Board {
            nodes: vec![
                BoardNode::new("zoomed", 40.0, 40.0, 160.0, 64.0),
                BoardNode::new("neighbour", 260.0, 140.0, 160.0, 64.0),
            ],
            grid: false,
            minimap: false,
            camera: BoardCamera::new(-60.0, -30.0, 1.6),
            viewport: BoardViewport::new(560.0, 240.0),
        }
    }
}
```

عيّنة Vue هي التفاعلية: فاللوحة تغيّر كائن العقدة **في موضعه** أثناء السحب وتُطلق المرجع الحيّ، فعلى المضيف أن يمرّر كائنات عقد تفاعلية عميقة وقابلة للتعديل لا نسخاً مجمَّدة. وعيّنة Rust هي الرسم نفسه كلقطة ثابتة — فاللقطة لا تُشغّل إيماءة أبداً، فيبقى صندوق "Drag me" حيث تضعه البيانات.

**[D]** `snap` في Vue فقط: تُسلَّم قاعدة الهبوط كدالة نقية `snapGridPoint`، فيقرر المضيف هل يهبط العقدة المسحوبة على الشبكة وبأي وحدة؛ ويبقى `board_drag_position` هبوطًا بلا التقاط (وحدات عالم صحيحة) ولا يتلقى وسيط خطوة الشبكة. وهذا هو التقسيم نفسه المذكور في `on_wheel` أعلاه: الإيماءة للمضيف، والنسخة المطابقة تقدّم الهندسة فقط: لا تحوي قاعدة التقاط، فعلى مضيف Rust الذي يريد الهبوط نفسه أن ينقل `snapGridPoint` ويطبّقه على الهبوط غير المقرَّب (`start + delta`) لا على `board_drag_position` المقرَّب سابقًا. وهو مستقل عن `grid`: فذاك يرسم النقاط فقط، لذا يبقى `grid: false` مع `snap: true` يلتقط إلى حدود غير مرسومة.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const layout: BoardNodeInput[] = [
  { id: "left", x: 40, y: 90, w: 140, h: 60, label: "Drag me", draggable: true },
  { id: "right", x: 320, y: 90, w: 140, h: 60, label: "Target" },
];
const edges: BoardEdgeInput[] = [{ id: "l-r", from: "left", to: "right" }];

export default () => {
  const nodes = ref<BoardNodeInput[]>(layout.map((node) => ({ ...node })));
  const moves = ref(0);
  return (
    <div>
      <div style={frame}>
        <HkBoard
          nodes={nodes.value}
          edges={edges}
          minimap={false}
          onNodeMove={(node: BoardNodeInput, x: number, y: number) => {
            moves.value += 1;
            const target = nodes.value.find((candidate) => candidate.id === node.id);
            if (target) {
              target.x = x;
              target.y = y;
            }
          }}
        />
      </div>
      <p>Node moves reported: {moves.value}</p>
    </div>
  );
};
```

## التفاعل

لوحة Vue تفاعلية افتراضياً (`interactive`): فالعجلة تكبّر حول المؤشر، والسحب على الخلفية يحرّك داخل التقييد، وعقدة `draggable` تتحرّك بإحداثيات العالم وتُطلق `node-move` بمرجع العقدة الحيّ مع `x` / `y` الجديدين، وأي ضغط على عقدة يُطلق `nodeClick` عند الإفلات. و`minimap` تركّب `HkMinimap` مثبَّتة أسفل اليمين وموصولة بالكاميرا نفسها.

والنسخة المطابقة في Rust تمرّر الأحداث الخام بدلاً من ذلك: `on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel` (وكلها مبوَّبة بـ `interactive`، تماماً كمعالجات Vue) و، لكل عقدة، `on_node_pointer_down` تحمل مستطيل العقدة في العالم مع المؤشر المرمّز. وتصحيح `pxScale()` في Chromium من عمل المضيف، يُغذّى إلى `px_scale` في `board_drag_position`.

- **`nodeClick` مشتقة بشكل مختلف.** فتتبّع Vue الضغط على الجذر وتطبّق تسامحاً 3px، فالسحب الذي ينتهي على عقدة ليس نقرة. أما النسخة المطابقة فتُطلق `on_node_click` من حدث `click` الخاص بصندوق العقدة نفسه — والنقرة الأصلية **بلا حدّ إزاحة**، فالسحب المنتهي على العقدة نفسها يُطلقها أيضاً. وعلى المضيف الذي يجب أن يبتلع نقرات ذيل السحب أن يبوّبها بـ `board_press_is_click`.
- **نهاية الإيماءة تُستعاد ولا تُرصد.** فـ Vue تستمع على `window` للإفلات؛ أما مكوّن هنا فلا يستطيع. فـ pointerup الخاص بالجذر يغطّي كل إفلات داخل اللوحة، وأول تحرّك مؤشر يُبلِّغ بعدم إمساك أزرار والضغط ما زال مثبتاً يُبلَّغ به كإفلاتٍ حدث في مكان آخر.
- **القرص بإصبعين بعيد المنال.** فالنسخة المطابقة تتبّع ضغطاً واحداً، فلا يمكن إعادة بناء القرص من أحداثها؛ وتبقى `board_zoom_at` مصدَّرة لمضيف يتتبّع معرّفات مؤشرات حقيقية.

```hikari rust
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: vec![
                BoardNode { draggable: true, label: "Drag me".to_string(), ..BoardNode::new("left", 40.0, 90.0, 140.0, 60.0) },
                BoardNode { label: "Target".to_string(), ..BoardNode::new("right", 320.0, 90.0, 140.0, 60.0) },
            ],
            edges: vec![BoardEdge::new("l-r", "left", "right")],
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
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
| `nodes` | `Array as PropType<BoardNodeInput[]>` | `() => []` | — |
| `edges` | `Array as PropType<BoardEdgeInput[]>` | `() => []` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `true` | — |
| `gridSize` | `Number` | `24` | — |
| `snap` | `Boolean` | `false` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `zoomLadder` | `String as PropType<BoardZoomLadder>` | `"geometric"` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `pan` | `String as PropType<BoardPanMode>` | `"clamp"` | — |
| `minK` | `Number` | `0.2` | — |
| `maxK` | `Number` | `4` | — |
| `fitCap` | `Number` | `undefined` | — |
| `fitEndReserve` | `Number` | `0` | — |
| `animated` | `Boolean` | `true` | — |
| `fitOnMount` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**الخصائص** — `Board`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `nodes` | `Vec<BoardNode>` | `[]` | The nodes, in paint order (Vue `nodes`). |
| `edges` | `Vec<BoardEdge>` | `[]` | The edges (Vue `edges`). |
| `interactive` | `bool` | `true` | Wire wheel / pointer gestures (Vue `interactive`; node presses always reach the host, because Vue tracks them for clicks regardless). |
| `grid` | `bool` | `true` | The engineering dot grid (Vue `grid`). |
| `grid_size` | `f64` | `BOARD_DEFAULT_GRID_SIZE (24.0)` | World units per grid step (Vue `gridSize`). |
| `minimap` | `bool` | `true` | The minimap dock (Vue `minimap`). |
| `camera` | `BoardCamera` | `Default::default()` | The camera — CONTROLLED (Vue: `useBoardCamera`'s `camera` ref). |
| `viewport` | `BoardViewport` | `Default::default()` | The measured viewport box (Vue: `viewportSize`, fed by the ResizeObserver). |
| `min_k` | `f64` | `BOARD_DEFAULT_MIN_K (BOARD_K_MIN)` | The ladder's floor (Vue `minK`). |
| `max_k` | `f64` | `BOARD_DEFAULT_MAX_K (BOARD_K_MAX)` | The ladder's ceiling (Vue `maxK`). |
| `fit_cap` | `Option<f64>` | `None` | Ceiling for the fit zoom (Vue `fitCap`; `None` keeps `BOARD_FIT_CAP`). |
| `animated` | `bool` | `true` | Animate camera settles (Vue `animated`; a reduced-motion host snaps instead, which is its call). |
| `fit_on_mount` | `bool` | `true` | Fit the board on mount and after an unplaced start (Vue `fitOnMount`). |
| `minimap_content` | `Option<Element>` | `None` | The rendered minimap (see the header note on the dock). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel gesture (Vue: the imperative non-passive listener). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer press (Vue `onPointerDown`). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer move (Vue `onPointerMove`). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer release (Vue `onPointerUp`; Vue resolves a node click here — see `board_press_is_click`). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer cancel (Vue `onPointerCancel`: an aborted gesture must never synthesise a click). |
| `on_node_pointer_down` | `Option<EventHandler<BoardNodePress>>` | `None` | A press that started on a node (Vue `onNodePointerDown`). |
| `on_node_click` | `Option<EventHandler<BoardNodeRef>>` | `None` | A node's click (Vue `nodeClick`). |

<!-- api:end -->

عيّنة Vue هي التفاعلية: فاللوحة تغيّر كائن العقدة **في موضعه** أثناء السحب وتُطلق المرجع الحيّ، فعلى المضيف أن يمرّر كائنات عقد تفاعلية عميقة وقابلة للتعديل لا نسخاً مجمَّدة. وعيّنة Rust هي الرسم نفسه كلقطة ثابتة — فاللقطة لا تُشغّل إيماءة أبداً، فيبقى صندوق "Drag me" حيث تضعه البيانات.

## إمكانية الوصول

- جذر اللوحة div بلا دور وبلا اسم يمكن الوصول إليه، وأصداف العقد divs: فيُعلَن الرسم كسلسلة نصية، بلا أي تصوّر للعقد أو الحواف أو الاتصالات. وعلى المضيف الذي يحتاج رسماً قابلاً للتنقّل أن يكشف تمثيلاً نصياً أو قائمياً موازياً للبيانات نفسها.
- لا شيء على السطح قابل للتركيز. فلا تحريك بلوحة المفاتيح، ولا تكبير بلوحة المفاتيح، ولا عقدة قابلة للتركيز — فلا يستطيع مستخدم لوحة المفاتيح الوصول إلى الرسم إطلاقاً. والخريطة المصغّرة لا تغيّر ذلك.
- عقد `draggable` تُبلِّغ بنقرة **وبضغط**؛ وتسامح Vue البالغ 3px هو ما يمنع السحب من أن يصير نقرة هناك، والنسخة المطابقة في Rust لا تملك ذلك الحارس (انظر قسم التفاعل)، فعلى مضيف Rust أن يبوّبه.
- الفأرة والقلم يدفعان إيماءات النسخة المطابقة عبر عائلة المؤشر الحقيقية؛ وشاشة اللمس تُنتج نقرة عاملة وتحريكاً بإصبع واحد عاملاً فقط حيث يمرّر المضيف سلسلة المؤشر، ولا قرص فيها.
- شبكة النقاط زخرفية (`pointer-events: none`) ولا تُعلَن؛ و`grid: false` تزيلها بصرياً وتُبقي العنصر مركَّباً.

## المكوّنات ذات الصلة

- [Kanban](./kanban.md) — لوحة المسارات والبطاقات، لعناصر عمل تتحرّك بين أعمدة بدل عقد موصولة معاً.
