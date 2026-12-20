---
title: Доска
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board Доска

`HkBoard` — общая поверхность узлов и рёбер, на которой строится каждая страница, похожая на граф: одна мировая камера, постоянно включённая инженерная точечная сетка, оболочки узлов, позиционированные в мировых координатах, и SVG-рёбра, проложенные между ними через необязательные узлы-соединители. Доска владеет *ощущением* графа — лестницей масштабов, ограничением панорамирования, вписыванием, перетаскиванием узлов, миникартой — а страница владеет макетом.

- Бери её, когда содержимое — набор блоков в фиксированных мировых позициях, между которыми что-то соединяется: карта топологии, операционная сцена, вручную расставленная схема.
- Доска-дорожки, карточки которой перемещаются между столбцами, — это [Kanban](./kanban.md); пустой монтаж на всю область для рендерера — [BlankCanvas](./blank-canvas.md); камера над свободным содержимым без модели узлов — [NodeCanvas](./node-canvas.md). Эти три намеренно разделены — доска не является канбаном и никогда им не была.
- *Макет* узлов остаётся делом страницы: доска стандартизирует то, как вещи соединяются и двигаются, и никогда не навязывает расстановку.

Доска сама несёт скруглённые углы встроенной в страницу карточки: корень берёт радиус из темы (`--radius-lg`) и обрезает свои слои, поэтому хост больше не оборачивает её в скруглённую рамку. Для полноэкранного (full-bleed) использования хост задаёт `--hk-surface-radius: 0` на доске (Vue) или на элементе-предке — у Rust-формы нет prop-а стиля, значение передаётся классом или обёрткой хоста.

## Импорт

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

Форма Vue экспортируется как `HkBoard`; в barrel также есть алиасы вида `HBoard` и `HKanban`, поэтому существующая страница, импортирующая любое из написаний, продолжает работать. В Rust зеркало — это обычная функция `Board(BoardProps { … })`.

## Узлы, координаты и невидимые соединители

Узел — это **мировой прямоугольник**: `id`, `x`, `y`, `w`, `h`, плюс необязательные `label`, `kind`, `hidden`, `passthrough`, `draggable` и свободная полезная нагрузка `data`, которую получает слот с областью видимости. Позиции — в мировых единицах — камера отображает `screen = world · k + (x, y)` с `transform-origin: 0 0` — поэтому координаты узлов никогда не меняются, когда пользователь масштабирует или панорамирует.

`hidden: true` — это идиома соединителя: узел ничего не рисует, но всё равно считается концом ребра; так страница «запекает» прямой угол в маршрут. `kind` становится модификатором `hk-board-node--{kind}`, а узел, у которого слот с областью видимости не указан, откатывается к предоставленной оболочке, показывающей `label`.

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

Rust-зеркало отрисовывает тот же DOM из тех же данных — но отрисовывает его в **управляемой** камере, которую ему передают, а не в камере, подобранной за тебя: Vue вписывает при монтировании (`fitOnMount` по умолчанию `true`), а у зеркала нет монтирования, за которое можно зацепиться, поэтому оно рисует то, что говорит `camera`. Это первое отличие, которое разбирает следующий раздел.

## Рёбра, привязки и трассировка

Ребро — это `id`, `from`, `to`, необязательный список `via` из id соединителей, стиль маршрута `style`, режим привязки на каждом конце, `ink`, `dashed` и `width`. Привязки определяют, откуда линия выходит из блока — центр, ближайшая сторона, верх, верхний левый угол или распределение `fan`, дающее каждому ребру, выходящему из одного узла, собственный слот, — а маршрут решает форму между двумя точками привязки. `via` прогоняет ребро через центры узлов-соединителей; так обычный ортогональный прогон превращается в лесенку.

`width` по умолчанию 1.5, а `ink` — `rgb(var(--color-primary) / 38%)`. **Пустая строка** в `ink` — это не «нет чернил»: это пустой штрих, потому что резервное значение применяется только к отсутствующему значению.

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

`BoardEdgeStyle` и `BoardAnchorMode` в Rust — это те же четыре стиля маршрутов (straight / bezier / orthogonal — по умолчанию / spine) и те же пять режимов привязки (center, nearest, top, top-left, fan), которые Vue именует в строковых prop, поэтому обе карточки рисуют одинаковые три маршрута. Узел с пустым `label` **и** без содержимого слота отрисовывается как пустая оболочка на обеих сторонах — задайте подпись или передайте содержимое.

## Камера: вписывание во Vue, управление в Rust

Vue владеет камерой в composable: лестница масштабов с геометрическим шагом 5% и анимированным фиксированием, масштабирование колесом с привязкой к указателю, масштабирование двумя пальцами, панорамирование фона с ограничением, вписывание и сброс, плюс `ResizeObserver`, который поддерживает измерение вьюпорта актуальным. Зеркало не может хранить ничего из этого — слой vnode не владеет DOM-узлом, который можно измерить, а компоненты не могут хранить состояние сигналов — поэтому оно принимает камеру, вьюпорт и миникарту как **props** и вместо этого поставляет поверхность решений в виде чистых функций:

- **Лестница** — `board_clamp_k`, `board_level_of`, `board_k_of`, `quantize_board_k`, `board_step_rung`.
- **Отображение** — `board_to_screen`, `board_to_world`, `board_zoom_at`.
- **Кадрирование** — `board_clamp_pan`, `board_fit`, `board_tween_cam`, `board_ease_out_cubic`, `board_tween_progress`.
- **Содержимое** — `board_bbox`, `board_content_bounds`.
- **Жесты** — `board_drag_position`, `board_drag_moved`, `board_press_is_click`.
- **Рёбра** — `board_fan_ordinals`, `board_anchor`, `board_edge_path`, `board_via_path`, `board_edge_paths`.

Так Rust-хост записывает нужную ему камеру в `camera` и перечитывает события жестов, чтобы получить следующую. Значения по умолчанию — из Vue: `min_k` 0.2, `max_k` 4, `grid_size` 24, вьюпорт 800×600 и ограничение вписывания 1.25, если его не переопределяет `fit_cap`. **[D]** Одно свойство намеренно не передаётся: `on_wheel` объявлено, но зеркало привязывает собственный слушатель колеса только к `preventDefault` (интерактивная доска не должна позволять странице прокручиваться под жестом) и никогда его не вызывает. Это выбор, а не ограничение платформы — камера принадлежит хосту и управляется через `camera`.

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

Это управляемый статичный кадр, который показывает Rust-вариант: камера на 1.6×, фокус вне начала координат, сетка выключена, чтобы преобразование было читаемым на одном снимке. Ничто в нём не анимируется, потому что снимок никогда не выполняет твин.

## Взаимодействие

Доска во Vue интерактивна по умолчанию (`interactive`): колесо масштабирует относительно указателя, перетаскивание фона панорамирует в пределах ограничения, узел с `draggable` двигается в мировых координатах и отправляет `node-move` с живой ссылкой на узел плюс новыми `x` / `y`, а любое нажатие на узел при отпускании отправляет `nodeClick`. `minimap` монтирует `HkMinimap`, закреплённую справа внизу и подключённую к той же камере.

Rust-зеркало вместо этого пробрасывает сырые события: `on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel` (все под управлением `interactive`, точно как обработчики Vue) и для каждого узла `on_node_pointer_down`, несущее мировой прямоугольник узла плюс типизированный указатель. Коррекция `pxScale()` в Chromium — дело хоста, она передаётся в `px_scale` у `board_drag_position`.

- **`nodeClick` выводится иначе.** Vue отслеживает нажатие на корне и применяет допуск 3px, поэтому перетаскивание, закончившееся на узле, не считается кликом. Зеркало вызывает `on_node_click` из собственного события `click` блока узла — у нативного клика **нет порога смещения**, поэтому перетаскивание, закончившееся на том же узле, тоже его вызывает. Хост, которому нужно проглатывать клики, тянущиеся за перетаскиванием, ограничивает его через `board_press_is_click`.
- **Конец жеста восстанавливается, а не наблюдается.** Vue слушает отпускание на `window`; здешний компонент этого не может. Собственный pointerup корня покрывает каждое отпускание внутри доски, а первое pointer-move, сообщающее об отсутствии зажатых кнопок, пока нажатие ещё зафиксировано, репортится как отпускание, произошедшее в другом месте.
- **Масштабирование двумя пальцами недостижимо.** Зеркало отслеживает одно нажатие, поэтому щипок нельзя восстановить из его собственных событий; `board_zoom_at` по-прежнему экспортируется для хоста, который отслеживает реальные id указателей.

**[D]** `snap` есть только во Vue: правило приземления поставляется чистой функцией `snapGridPoint`, поэтому хост решает, притягивается ли перетаскиваемый узел к сетке и в каких единицах; `board_drag_position` остаётся непритянутым приземлением (целые мировые единицы) и аргумента шага сетки не получает. Это то же разделение, что у `on_wheel` выше: жест принадлежит хосту, а зеркало даёт ТОЛЬКО геометрию: правила притягивания в нём нет, поэтому Rust-хост, которому нужно то же приземление, переносит `snapGridPoint` и применяет его к неокруглённому приземлению (`start + delta`), а не к уже округлённому `board_drag_position`. Он не зависит от `grid`: тот лишь рисует точки, поэтому `grid: false` вместе с `snap: true` всё равно притягивает к невидимым границам.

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

Vue-пример интерактивный: доска изменяет объект узла **на месте** во время перетаскивания и отправляет живую ссылку, поэтому хост должен передавать глубоко реактивные изменяемые объекты узлов, а не замороженные копии. Rust-пример — тот же граф статичным кадром — снимок никогда не выполняет жест, поэтому блок "Drag me" остаётся там, куда его ставит данные.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**Свойства** — `Board`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Корень доски — это div без роли и без доступного имени, а оболочки узлов — тоже div: граф объявляется как поток текста, без понятия узлов, рёбер или соединений. Хосту, которому нужен навигируемый граф, следует предоставить параллельное текстовое или списочное представление тех же данных.
- На поверхности ничто не фокусируется. Нет панорамирования с клавиатуры, нет масштабирования с клавиатуры и нет фокусируемого узла — пользователь клавиатуры вообще не может добраться до графа. Миникарта этого не меняет.
- Узлы с `draggable` сообщают и клик, **и** нажатие; именно допуск 3px во Vue не даёт перетаскиванию стать кликом, а у Rust-зеркала этой защиты нет (см. раздел о взаимодействии), поэтому Rust-хост должен её обеспечить.
- Мышь и перо управляют жестами зеркала через настоящее семейство указателей; сенсорный экран даёт работающий тап и работающее панорамирование одним пальцем только там, где хост пробрасывает цепочку указателей, и щипка нет.
- Точечная сетка декоративна (`pointer-events: none`) и не объявляется; `grid: false` убирает её визуально, но элемент остаётся смонтированным.

## Связанные компоненты

- [Kanban](./kanban.md) — доска из дорожек и карточек, для рабочих элементов, перемещающихся между столбцами, а не для узлов, соединённых между собой.
