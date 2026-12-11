---
title: Холст узлов
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas Холст узлов

`HkNodeCanvas` — базовое представление панорамируемой и масштабируемой поверхности узлов: камера над куском содержимого, со слоем рёбер, необязательным слоем Canvas2D, оверлеем в экранном пространстве и доком миникарты. Промышленные топологии, медиаконвейеры, карты тем и лестничные диаграммы имеют одну форму — камера над содержимым — и это она.

- Прибегай к нему, когда содержимое свободное (всё, что можно нарисовать в мировых единицах), а задача компонента — камера: масштаб колесом по фиксированной сетке, панорамирование перетаскиванием, `fit()`, щипок и отображение экран ↔ мир.
- Граф, чьё содержимое — набор прямоугольников, которые компонент позиционирует за тебя, с перетаскиванием узлов и собственной камерой, — это [Board](./board.md). Дорожная доска карточек — [Kanban](./kanban.md); пустая основа под всем — [BlankCanvas](./blank-canvas.md).
- Всё остальное — вид узла, данные узла, раскладка узлов — твоё, нарисованное через слот по умолчанию в **мировых** единицах.

## Импорт

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` — объект значений по умолчанию (`zoomFactor` 1.05, `minZoom` 0.2, `maxZoom` 4, `zoomGridStep` 0.05, `fitPadding` 40, `fitCap` 1.25); зеркало закрепляет те же шесть как константы `NODE_CANVAS_*`. В Rust зеркало — обычная функция, `NodeCanvas(NodeCanvasProps { … })`.

## Четыре слоя и трансформация камеры

Рендер, сверху вниз:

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

Камера — это `{ k, x, y }`: `k` — коэффициент масштаба (1 — это 1:1), а `x` / `y` смещают начало содержимого в **экранных** пикселях. Слой применяет `translate(x, y) scale(k)` от `transform-origin: 0 0`, поэтому мировая координата `w` рисуется в `w · k + (x, y)`. Оверлей намеренно не масштабируется — оформление остаётся читаемым при любом масштабе.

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

Поля `children` / `overlay` / `minimap_slot` не имеют значения по умолчанию, поэтому каждое в передаче — `Option<Element>`; `children` и `overlay` принимают голый блок `rsx!` выше (правило слота для этого компонента). **Пустой** слот нельзя записать как `rsx! {}` — макрос отвергает это с «Expected element, braced expression, or control flow» — поэтому холст без содержимого по умолчанию передаёт вместо этого пустой элемент вроде `rsx! { span { } }`.

## Масштаб, панорамирование, вписывание и ограничение

Vue владеет камерой, если только ты не передаёшь `camera` как `v-model:camera`; с управляемой камерой он отражает твои записи обратно через небольшую очередь ожидающих запросов и прекращает автоподгонку. Набор жестов:

- **Колесо** масштабирует на `zoomFactor` за щелчок, с привязкой к указателю, с привязкой к сетке `zoomGridStep` (`0` отключает привязку) и ограничением в `[minZoom, maxZoom]`.
- **Перетаскивание** панорамирует; нажатие должно сдвинуться, прежде чем стать перетаскиванием (`PAN_SLOP`), иначе это касание.
- **Щипок** масштабирует вокруг средней точки двух касаний (при `pinchable`).
- **`fit()`** обрамляет `contentBounds` с `fitPadding` вокруг него, ограничено `fitCap`, чтобы крошечный граф не был раздут.
- **`clampToBounds`** (включён по умолчанию) отвергает любую камеру, которая вытолкнула бы оболочку содержимого более чем на полвьюпорта за видимый край.

`fitOnLoad` обрамляет **собственную** камеру компонента при старте и прекращается навсегда, как только камеру сдвинули вручную — поэтому позднее изменение `contentBounds` не может выбросить вид пользователя. `fitControlled` подключает камеру, предоставленную хостом, к этому первому обрамлению.

Зеркало превращает всё это в чистые помощники, которыми управляет хост: `node_canvas_zoom_by`, `node_canvas_fit_camera`, `node_canvas_settle`, `node_canvas_clamp_camera_to_bounds`, `node_canvas_lod_level`, `node_canvas_layer_transform`, `node_canvas_world_to_screen`.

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

Снимок — это **управляемый статичный кадр**: камера с масштабом 1.6×, смещённая от начала координат. Ничего не анимируется и ни один жест не выполняется — фрагмент Rust показывает, куда свойство camera ставит содержимое, что и увидит хост, который сам управляет камерой.

## Рёбра: маршрутизация, стороны и следствие внедрения разметки

Ребро — это `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`, где `from` / `to` в **мировых** координатах. `edgeRouting` выбирает стратегию по умолчанию, а отдельное ребро её переопределяет: `bezier` (кубическая кривая, контрольные точки которой уходят по нормалям якорной стороны, стратегия по умолчанию), `orthogonal` (манхэттенский излом) или `direct` (прямая линия). `fromSide` / `toSide` (`N` / `S` / `E` / `W`) задают, с какой стороны линия выходит и с какой приходит, вместо того чтобы маршрутизатор угадывал по дельте; `subpaths` полностью переопределяет видимую геометрию для вручную проложенных линий.

`interactiveEdges` по умолчанию выключено. Включение добавляет толстый невидимый штрих попадания поверх каждого ребра, подсветку при наведении, приглушающую остальные (`hoverDimming`), и события `edge-hover` / `edge-click` / `edge-contextmenu` — долгое нажатие касанием по ребру синтезирует контекстное меню, так что указатель и касание делят один путь меню.

**[D]** Слой рёбер зеркала Rust — это внедрённая разметка: в дереве элементов tairitsu нет пути создания элементов в пространстве имён SVG, поэтому весь `<svg>` идёт через `dangerous_inner_html` на хосте с `display:contents`. Внедрённое поддерево не несёт привязки событий vdom, поэтому протокол hover / click / contextmenu там **на стороне хоста**. Разметка всё равно выставляет `data-edge-id` и `data-edge-type` на каждом штрихе, наведение и выделение — управляемые свойства (`hovered_edge_id` / `selected_edge_id`), а правила выживают как чистые помощники: `node_canvas_edge_classes`, `node_canvas_edge_hit_width`, `node_canvas_edge_hold_survives`.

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

`selectedEdgeId` — выделение хоста, и оно держит это ребро в выбранном классе независимо от наведения; в Vue это свойство, в Rust `selected_edge_id`, и обе формы пишут полезную нагрузку одинаково. Примеры Vue выше объявляют формы камеры и ребра локально (`type Camera` / `type Edge`), потому что barrel экспортирует компонент и `NODE_CANVAS_DEFAULTS`, но не интерфейсы геометрии — компонент реэкспортирует их из собственного модуля, а не из корня пакета.

## Режим печати и выведенные из употребления экспортёры

`printMode` превращает поверхность в фиксированную бумажную коробку (`printPaper` выбирает размер, `auto` следует за вьюпортом), снимает `data-pannable` и отвязывает каждый жест, включая колесо — поверхность печати никогда не принимает прокрутку. Зеркало сохраняет `print_mode` + `print_paper` и закрепляет коробку через `node_canvas_paper_size`.

Vue ещё и предоставляет `exportSVG()` и `exportPNG()`. Они **выведены из употребления в зеркале**: они строят узлы DOM, чего хост WASI не может. Векторная нагрузка уже есть в DOM как внедрённая разметка, поэтому хост Rust сериализует то, что отрендерил.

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

## Взаимодействие

Жесты Vue едут на семействе указателя: `pointerdown` / `pointermove` / `pointerup` / `pointercancel` плюс отпускание на уровне окна, с настоящим захватом указателя и `ResizeObserver`, который держит измерение вьюпорта актуальным. Зеркало переносит всю машину на **семейство мыши** (`mousedown` / `mousemove` / `mouseup`) и хранит своё состояние жестов в реестре уровня модуля с ключом `instance_key`, причём `PAN_SLOP` из Vue всё ещё управляет первым движением.

Следствия объявлены, а не случайны:

- **Панорамирование касанием недоступно.** Сенсорный экран не порождает последовательности `mousemove`, поэтому цепочка на мыши никогда не начинается.
- **Панорамирование, ушедшее за пределы поверхности, перестаёт отслеживаться** до возвращения указателя; `mouseup` на корне завершает отпускание внутри поверхности, а отпускание вне её должен сообщить хост (`node_canvas_blur` — аварийный выход).
- **Щипок двумя указателями недостижим** из собственных привязок компонента: мышь читается как один идентификатор указателя. Чистая машина щипка остаётся экспортированной для хоста, который отслеживает реальные идентификаторы указателей.
- **Колесо не делает ни шага.** Обработчик вызывает `preventDefault`, пока `zoomable` (страница не должна прокручиваться под холстом), и не читает полезной нагрузки: камерой управляет хост через свойство `camera`.
- **`instance_key` должен быть непустым**, чтобы жесты регистрировались. Не заданный ключ срастил бы каждый холст с ключом по умолчанию в один общий слот реестра, поэтому функции реестра короткозамыкаются на пустой строке.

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

Это интерактивная карточка: колесо масштабирует вокруг указателя с привязкой к сетке 0.05, перетаскивание по фону панорамирует, а `fit()` доступен через выставляемый дескриптор компонента. Фона Rust для неё нет — снимок статичен, а вся карточка — жест.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**Свойства** — `NodeCanvas`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Корень — это div, берущий свой `aria-label` из `ariaLabel`, но `div` без роли не является именованным регионом: подпись в основном инертна. Оберни холст в ориентир (landmark), который нужен странице.
- Внутри ничто не фокусируемо, и ни одна форма не поставляет панорамирование или масштаб с клавиатуры. Поверхность только для мыши — честное прочтение; путь с клавиатуры — работа хоста.
- `touch-action: none` задаётся встроенно только при `pannable` или `zoomable` и только вне режима печати, поэтому поверхность, поглощающая жест, останавливает прокрутку страницы под пальцем, а поверхность печати — никогда.
- Штрихи попадания рёбер существуют только при `interactiveEdges`, и это элементы path, которые не фокусируемы — контекстное меню, которое они открывают, доступно только указателем и касанием. Предоставь второй путь к тому же действию.
- `printMode` убирает поверхность жестов, но сохраняет визуальную нагрузку — правильная форма для «отрисуй это, не взаимодействуй с этим».

## Связанные компоненты

- [Board](./board.md) — доска узлов и рёбер, которая позиционирует твои прямоугольники за тебя и владеет собственной камерой.
