---
title: Трёхмерная доска
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D Трёхмерная доска

`HkBoard3D` — трёхмерная поверхность сцены семейства: контейнер с canvas, мировая камера с облётом / масштабированием / панорамированием, HTML-чипы подписей, привязанные к мировым координатам, необязательная стереоскопическая миникарта и слой оверлея для собственной обвязки страницы. На ней строится каждая страница, похожая на сцену.

Доска владеет *ощущением* сцены — политикой камеры, окнами облёта, математикой вписывания и полёта, выбором объектов (picking), синхронизацией темы — а страница владеет содержимым. По отношению к [Board](./board.md) она — то же, что трёхмерная сцена по отношению к двумерному графу узлов: то же разделение «поверхность владеет камерой, страница владеет объектами», только на настоящем рендерере Three.js.

Это **составной** компонент. У каждого из двух его дочерних компонентов есть своя страница:

- [Minimap3D](./minimap-3d.md) — стереоскопическая миникарта в углу, которую доска закрепляет справа внизу.
- [StarSystem](./star-system.md) — готовая сцена звезды / планет / спутников, построенная на этой доске.

### Когда использовать

- Бери её, когда содержимое — объекты в мировых позициях, которые видно через подвижную камеру: трёхмерная топология, операционная сцена, просмотрщик модели.
- Двумерный граф узлов — это [Board](./board.md); камера над произвольным DOM — [NodeCanvas](./node-canvas.md); простой canvas на всю область для рендерера, которым владеет хост — [BlankCanvas](./blank-canvas.md).
- Rust-крейт — это WASI-цель: ему принадлежит вся арифметика и поверхность — слот canvas, слой подписей, управляемая обвязка — но не WebGL, не сцена и не выбор объектов. Второй раздел — про это разделение.

Доска сама несёт скруглённые углы встроенной в страницу карточки: корень берёт радиус из темы (`--radius-lg`) и обрезает свои слои, поэтому хост больше не оборачивает её в скруглённую рамку. Для полноэкранного (full-bleed) использования хост задаёт `--hk-surface-radius: 0` на доске (Vue) или на элементе-предке — у Rust-формы нет prop-а стиля, значение передаётся классом или обёрткой хоста.

## Импорт

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

Rust-компонент — это обычная функция `Board3D(Board3DProps { … })` в корне крейта вместе со своими типами значений. Два свойства обязательны, потому что у них нет значения по умолчанию и они не `Option`: `minimap_slot` (элемент `Element`, монтируемый в док) и `children` (слой оверлея). Пропуск любого из них — ошибка компиляции, поэтому доска без миникарты всё равно что-то передаёт — пустой фрагмент или однострочную заглушку.

Два экспорта на стороне Vue — это номера слоёв, а не свойства: `BOARD3D_MAIN_LAYER` и `BOARD3D_HELPERS_LAYER` — слои рендеринга, которые использует сама доска; они экспортируются, чтобы собственные вспомогательные объекты хоста могли попасть в ту же иерархию слоёв.

## Поверхность, камера и две стороны

Vue при монтировании создаёт `THREE.WebGLRenderer`, `PerspectiveCamera` и `OrbitControls`, запускает цикл кадров, выполняет raycast-выбор объектов против зарегистрированных объектов и владеет всем жизненным циклом GPU. `fov`, `initialPosition`, `initialTarget`, `minDistance`, `maxDistance`, `enablePan` и `transparentBackground` **статичны после монтирования** — камера создаётся один раз, поэтому изменение любого из них требует перемонтирования.

`[D]` В Rust-зеркале ничего этого нет. Его canvas — это **слот**: хост получает элемент по `canvas_id`, открывает собственный контекст и сам хранит сцену, содержимое и raycast. Взамен зеркало экспортирует каждое решение как чистую функцию — `board3d_resolved_pose` (с обеими применёнными границами), `board3d_orbit_window` и `board3d_orbit_elevation_window` (нормализованные окна), позы полёта (`board3d_fly_pose`, `board3d_focus_pose`, `board3d_frame_pose`, `board3d_topdown_pose`), преобразование выбора (`board3d_pointer_ndc`) и формулу отсечения (`board3d_clipping_planes`) — так что хост воспроизводит камеру Vue побайтно.

`ready` управляет док-миникартой; `failed` заменяет поверхность на резервный слот (или локализованную заметку), а `error` несёт любое сообщение, которое поймал хост. У emit `ready(engine)` и emit `error` в Vue нет прямого аналога: передать дескриптор движка нечему.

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

## Окна облёта, подписи и оверлей

Окно дистанции камеры — `minDistance` / `maxDistance` (по умолчанию 2 … 600); перевёрнутое окно нормализуется. Окно возвышения — `minPolarAngle` / `maxPolarAngle` в градусах от оси `+Y` сцены, по умолчанию полная сфера 0…180°. **Равные значения фиксируют возвышение и оставляют азимут единственной осью облёта** — поворотный стол, который нужен выборщику глобуса, — а перевёрнутое окно нормализуется так же. Пока доска не `interactive`, на стороне Rust оба окна расширяются до полного диапазона, потому что камере, управляемой извне, нельзя никогда противодействовать.

Подписи — чипы, привязанные к мировым координатам: хост регистрирует объект с элементом `label` и `labelOffset`, а доска хранит по `CSS2DObject` на каждый id, поэтому повторная регистрация заменяет чип, а не накладывает второй. На стороне Rust подписи приходят как данные — `Board3dLabel { id, text, anchor, offset, class }` — и проецируются той же математикой; чип, привязка которого вышла за пределы пирамиды видимости, получает `display:none`, а не удаляется.

Слой оверлея — это слот по умолчанию: собственная обвязка страницы, положенная поверх canvas, причём таблица стилей заставляет дочерние элементы снова включить для себя события указателя. `[D]` Rust-док — это обычный контейнер без классов: он монтирует содержимое миникарты хоста и ничего не добавляет — потому что корень `HkMinimap3D` во Vue уже несёт классы `hk-minimap hk-minimap3d`, а обёртка с теми же классами дала бы DOM, который Vue никогда не создаёт.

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

## Выбор объектов, наведение и док-миникарта

Vue владеет выбором объектов: он хранит `lastHover`, выполняет raycast при наведении и по клику, применяет допуск 4 px по манхэттенскому расстоянию между нажатием и отпусканием, чтобы перетаскивание не считалось кликом, и отправляет `objectClick` / `objectHover` с зарегистрированным id. Перетаскивание отменяет любой идущий полёт камеры.

`[D]` Rust-зеркало не умеет делать raycast, поэтому оно отправляет **пробы (probe)** вместо этого: `on_pick` несёт `Board3dPointerPick { client_x, client_y, ndc }`, где `ndc` присутствует только когда хост передал `canvas_rect` (Vue читает ограничивающий прямоугольник на лету). `on_pointer_move` и `on_pointer_leave` несут факт того же рода, а `on_label_click` сообщает об активации чипа. Разрешение дочернего элемента к корневому по id хоста — `board3d_pick_resolve`. Всё это привязано к **семейству мыши** (`mousedown` / `mouseup` / `mousemove`, постоянный id указателя), поэтому сенсорный экран не порождает последовательность `mousemove` и облёт касанием недоступен; нажатие, уведённое за пределы canvas, теряет своё отпускание, которое отменяет собственный `mouseup` корня.

Миникарта крепится справа внизу и монтирует [Minimap3D](./minimap-3d.md), как только доска готова. `minimapCollapsible` даёт ей возможность сворачивания, `minimapDefaultCollapsed` монтирует её свёрнутой (тогда рендерер лениво инициализируется при первом разворачивании, так что свёрнутая при монтировании карта никогда не создаёт GL-поверхность), а `minimapDefaultMode` выбирает стереоскопическую карту или навигационный шар. `[D]` На стороне Rust эти три — конфигурация, которую хост передаёт своему содержимому миникарты: `minimap_collapsible`, `minimap_default_collapsed` и `minimap_default_mode` вообще не доходят ни до одного атрибута DOM.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**Свойства** — `Board3D`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Доска — визуальная поверхность **без роли, без доступного имени и без tabindex** на обеих сторонах: это `div`, содержащий `canvas`. Пользователь скринридера доходит до чипов подписей как до текста, но не получает объявления о том, что существует трёхмерная сцена, а пользователь клавиатуры не может на ней сфокусироваться.
- Доступное содержимое — это чипы подписей: Vue подключает собственный элемент хоста (так что семантику определяет хост), а Rust-зеркало проецирует `text` в `div` с `class` хоста. Давай зарегистрированному элементу настоящий текст и, если это элемент взаимодействия, настоящую роль — доска добавляет только `hk-board3d-label`.
- Всё взаимодействие с камерой — облёт, масштабирование, панорамирование, выбор объектов — на обеих сторонах только указателем, а на стороне Rust вдобавок только семейством мыши, поэтому у пользователя касанием или клавиатурой нет пути к камере. Хосту, которому он нужен, следует отрисовывать свои элементы управления в слоте оверлея.
- Резервная заметка ("3D is unavailable on this device") — это обычный текст в `div`; это не живой регион, поэтому хост, который переключает `failed` после монтирования, должен сам объявить об изменении.
- Миникарта тоже инструмент для указателя: её кнопки несут доступные имена, но панорамирование обзора и перетаскивание навигационного шара — это жесты перетаскивания. См. [Minimap3D](./minimap-3d.md).
- Синхронизация темы во Vue происходит через `MutationObserver` на элементе документа, поэтому сцена следует переключению светлой/тёмной темы без каких-либо действий хоста; сторона Rust берёт разрешённые цвета у хоста — именно там место собственному слушателю темы хоста.

## Связанные компоненты

- [Minimap3D](./minimap-3d.md) — угловая миникарта, которую закрепляет эта доска, с её панелью масштабирования, всплывающим ползунком и навигационным шаром.
