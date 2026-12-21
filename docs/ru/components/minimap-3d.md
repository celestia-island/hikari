---
title: Трёхмерная мини-карта
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D Трёхмерная мини-карта

`HkMinimap3D` — стереоскопическая угловая мини-карта [Board3D](./board-3d.md): небольшой второй вид сцены, показывающий глиф главной камеры, рамку плоскости взгляда и маркер на каждый объект, с полосой масштаба, всплывающим ползунком и аффордансом сворачивания. Она принадлежит композиту board-3d, и доска монтирует её по умолчанию.

У карточки два режима, и это разные инструменты. `mode="map"` — описанный выше рендерер. `mode="gizmo"` — **контроллер вида**: навигационный шар, нарисованный в SVG по одной позе главной камеры, плюс колонка поля зрения, — поэтому второй контекст GL не живёт; переключатель на полосе меняет их в любой момент.

### Когда её использовать

- Вы редко монтируете её сами: [Board3D](./board-3d.md) причаливает её в правом нижнем углу, когда `ready` и не `failed`, и пропускает через собственное свойство `minimap`.
- Двухмерная мини-карта над графом узлов — другой компонент в родительском семействе: `Minimap` под [Board](./board.md).
- Зеркало Rust владеет хромом карточки и математикой контроллера; камера карты, меши маркеров и поверхность GL — за хостом (см. третий раздел).

## Импорт


```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```
`HkMinimap3D` принимает обязательный `engine` — `Board3DEngine`, который [Board3D](./board-3d.md) порождает из `ready`, — и ничего больше обязательного. Это требование настоящее: настройка сразу читает `engine.camera`, `engine.controls` и `engine.objects()`, поэтому объект-заглушка бросит исключение при монтировании. Хост, которому нужна карточка, монтирует доску и передаёт вниз порождённый движок; формы компонента Vue без движка нет. Зеркало Rust вообще не принимает движок: рендерер, граф сцены, элементы управления и поверхность GL — состояние хоста, поэтому камера карты приходит контролируемыми свойствами вместо этого.

`collapsible` выращивает кнопку сворачивания на полосе масштаба; `defaultCollapsed` монтирует сразу в свёрнутое состояние со значком карты, и в этом случае рендерер инициализируется лениво при первом разворачивании — свёрнутая при монтировании карта вовсе не строит поверхность GL. `defaultMode` выбирает стартовый режим. `zoomControls` (по умолчанию `true`) оставляет в панели тройку − / процент / +; потребитель, у которого главный вид — перспективная 3D-камера, выключает её, потому что процент — это радиус автоподгонки самой камеры карты и он никогда не следует зуму главной камеры. Кнопка сброса, переключатель режима и кнопка сворачивания остаются в обоих режимах.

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
## Режим карты: лестница масштаба, ползунок и сброс

Лестница масштаба идёт от 50% до 250% шагами по 15%, где 100% означает «всё вписывается», а больше — ближе; `zoomPercent` зажимается в этот диапазон, а не конечное значение читается как 100. Полоса разбита на три места: кнопка сброса и кнопка режима в начале строки, пара шага наружу/внутрь по обе стороны от центровой подписи процентов как единый блок и кнопка сворачивания в конце строки. Нажатие на подпись процента открывает всплывающий ползунок, чьи концы подписаны границами лестницы, а сам ползунок — тот же sm-ползунок, что использует остальное семейство. При `zoomControls={false}` подпись процентов и пара уменьшения/увеличения покидают панель; кнопки сброса, режима и сворачивания остаются.

Кнопка сброса — это элемент управления, а не часть тройки масштаба: она остаётся на полосе в обоих режимах и при `zoomControls={false}`. Она выравнивает горизонт (крен в 0°), восстанавливает объектив, с которым доска была смонтирована — даже если он вне лестницы 10°–120° контроллера, потому что ограничение принадлежит `applyCameraConfig` хоста —, закрывает всплывающий ползунок, возвращает лестницу масштаба на 100%, пере-инициализирует глаз карты и после этого вызывает `onReset` хоста. Объектив, смонтированный вне (0°, 180°), осмысленно не восстановить — он откатывается к значению по умолчанию 45°. Доска-читалка (`controls.enabled === false`) никогда не пишется, но колбэк хоста всё равно выполняется; при обновлении SCADA 3D подключит там свой fit камеры.

Камера карты вращается по сфере вокруг главной камеры, и её начальное положение задано так, чтобы первый кадр уже показывал полезный угол; перетаскивание проводит её, а вписывание ограничено 300 ms, чтобы движущаяся сцена не вписывалась в каждом кадре. Глиф главной камеры и рамка плоскости взгляда едут на вспомогательном слое, поэтому маркеры разрешаются относительно сцены, а глифы остаются читаемыми сверху.

`[D]` **Колесо не двигает лестницу** на стороне Rust, хотя событие типизировано и несёт настоящий `deltaY`: привязка существует лишь для того, чтобы остановить прокрутку страницы и удержать жест от доски. Масштаб двигает хост через `zoom_percent` и `on_zoom_to`, а кнопки и ползунок всё равно его шагают. `[D]` Кнопка сброса сообщает три факта Vue тремя вызовами: `on_reset`, `on_zoom_to(100)` и `on_slider_open_change(false)`.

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
## Режим gizmo: навигационный шар и колонка поля зрения

Контроллер — шар с кольцом, контуром, тремя осями и шестью ручками — по одной на конец оси, рисуемыми от дальних к ближним, — плюс точка крена. Ручки — `role="button"` с `aria-disabled` и доступным именем; кольцо — поверхность перетаскивания для крена горизонта. Конец оси, до которого доска на самом деле не долетит — например, полярное окно не достаёт до этого вида, как у глобуса на поворотном столе нет видов с полюсов — несёт `data-reachable="false"`, тускнеет, выходит из порядка Tab и объявляется отключённым: элемент управления, который выглядит живым и ничего не делает, читается как сломанный, поэтому карточка прямо сообщает, какие виды есть у сцены. Две дуги зеркалят друг друга вокруг шара на одной поверхности рисования 200×110: дуга поля зрения на стороне конца строки (её колонка читает фокус в градусах) и дуга крена на стороне начала строки (её колонка читает крен горизонта). Обе — рельсы `role="slider"` с колонкой значения, клавиатурным контрактом и абсолютным перетаскиванием. Форма полосы теперь одинакова в обоих режимах: прежний триплет крена контроллера исчез, а кнопка режима становится «Show minimap».

Дуга крена — абсолютная лестница от −180° до +180°, называющая угол напрямую: нажатие или перетаскивание задаёт крен прямо в том кадре, где это происходит (контроллер приводит в действие собственное обновление элементов управления хоста через `applyCameraConfig`, так что хост, рисующий по запросу, перерисовывает сразу, а не ждёт следующего постороннего изменения), клавиатура идёт шагами 1° / 4° с Home / End на концах, а показание на шве ±180° сохраняет знак, к которому шёл пользователь, потому что это одна поза. `steerable` — то, что отражает шар: когда доска не принимает управления, контроллер вырождается в показание — без жестов, без зоны захвата кольца, обе дуги отключены.

`[D]` Управление **сообщается, но никогда не выполняется**: Vue меняет собственные `OrbitControls` доски, `camera.up` и полёты движка на месте; зеркало выдаёт уже разрешённые числа, которые принял бы вызов элементов управления (`on_steer` для `rotateLeft` / `rotateUp`, `on_dolly` для колеса, `on_fov` для `applyCameraConfig`, `on_axis_view` для нажатия на конец оси, `on_roll` / `on_roll_to` для кольца и дуги крена). Хост держит полярное окно и решает, достижим ли вид по оси. У зеркала нет полярного окна, которое можно прочитать, поэтому задать этот вопрос оно не может: пока плата управляема **и подключён обработчик `on_axis_view`**, каждый конец оси, который оно рисует, несёт `data-reachable="true"`, а иначе все шесть несут `false`. Нажатие оно сообщает через `on_axis_view`, а решение оставляет хосту; тот же булев признак задаёт их `tabindex` / `aria-disabled`. Vue-хост, который сам владеет привязкой, определяет `engine.axisView(axis, sign)` — наличие хука забирает все шесть концов: контроллер выравнивает горизонт, передаёт нажатие, не выдавая собственный полёт привязки (выполняется только отмена полёта `flyTo(..., 0)`, которую делает каждое нажатие), и помечает все концы достижимыми, потому что вопрос уже взял на себя хост (рантайм, расширяющий своё полярное окно ради полёта, может привязаться к видам, которые окно само называет недостижимыми).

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
## Сворачивание, контракт хрома и принадлежащая хосту поверхность

Сворачивание рендерит небольшой значок карты на месте карточки; нажатие его разворачивает. Полоса скрывается, пока идёт перетаскивание, а хром масштаба помечает свои жесты, чтобы нажатие на полосе никогда не взводило орбиту.

`[D]` Каждый 3D-API принадлежит хосту, по одному: вторая `PerspectiveCamera` (fov 48, near 0.1, far 10000), глифы вспомогательного слоя, рамка плоскости взгляда, меши маркеров на объект и их цвет, `addPostRender` / `removePostRender` и `dispose()` + `forceContextLoss()` при размонтировании. Зеркало рендерит голую оболочку `canvas.hk-minimap3d-canvas` из Vue с теми же атрибутами `width`/`height`, когда хост не внедряет холст, поэтому хост, находящий элемент по классу, всё равно его находит.

`[D]` Подписи различаются источником, но не формулировкой: Vue жёстко зашивает литералы `zoomToolbar.*`, а зеркало читает `components.hk.minimap3d.*` и `components.hk.zoomToolbar.resetView` через `t()` с теми же словами как откатами, поэтому английский DOM идентичен. `[D]` На стороне Rust нет ни закрытия всплывающего элемента на уровне документа, ни захвата указателя: Escape и клик вне для всплывающего ползунка принадлежат хосту, а перетаскивание, покинувшее карточку, останавливается, пока указатель не вернётся.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Свойства** — `Minimap3D`

| Свойство | Тип | По умолчанию | Описание |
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
## Доступность

- Каждая кнопка полосы несёт доступное имя и совпадающий `title`, а кнопка режима читается как «Show view controller» или «Show minimap» в зависимости от того, что приносит нажатие; кнопка сброса сохраняет «Reset view», управление масштабом только карты сохраняет «Zoom out» / «Zoom in» / «Zoom level», а две дуги контроллера несут собственные имена ползунков («Roll», «Field of view»).
- Подпись процента — кнопка с `aria-haspopup="dialog"` и `aria-expanded`, следящим за всплывающим ползунком, поэтому всплывающий элемент объявляется как раскрытие, а не появляется из ниоткуда.
- Подписи шкалы на обоих концах всплывающего ползунка — `aria-hidden`, потому что значение и диапазон несёт сам ползунок; они лишь визуальный контекст.
- Свёрнутое состояние — одна кнопка с именем «Show minimap»: в этом состоянии ровно один элемент управления, и он делает одно.
- Навигационный шар выдаёт на каждую ручку `role="button"`, `tabindex` и `aria-disabled`, поэтому концы осей выставлены вспомогательным технологиям. `[D]` Они **не активируются с клавиатуры на стороне Rust**: шар приходит одной доверенной строкой разметки, поэтому слушатель клавиш на узел не повесить. Нажатие и отпускание внутри допуска ручки порождает `on_axis_view`; хост, которому нужен паритет клавиатуры, владеет обработкой клавиш у SVG, который он заново выдаёт.
- Панорамирование обзора, перетаскивание шара и перетаскивание кольца — жесты перетаскивания без клавиатурного эквивалента с обеих сторон; кнопки полосы — подмножество, достижимое с клавиатуры, поэтому они и несут имена.
- Карточка — инструмент указателя внутри большего инструмента указателя: сама доска не фокусируется, поэтому здесь ничто не достижимо без указателя, если хост не предоставит собственные элементы управления в оверлее доски.

## Связанные компоненты

- [Board3D](./board-3d.md) — поверхность сцены, которой принадлежит эта мини-карта, и компонент, который причаливает её по умолчанию.
