---
title: Мини-карта
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap Мини-карта

- В [ImageViewer](./image-viewer.md) это навигатор под холстом на протяжении всей сессии, `collapsible`, чтобы пользователь мог его скрыть; просмотрщик больше не переключается в форму только с панелью инструментов на вписывании (указание пользователя 2026-12-30), так что эта форма теперь явное включение со стороны хоста.
- Монтируй его отдельно над любой поверхностью с той же моделью камеры — холстом, 3D-сценой, доской, — подавая `zoom` / `panX` / `panY` и обрабатывая `zoomTo` / `reset` / `panDelta`.
- Без `imageSrc`, без боксов и без `toolbarOnly` он не рендерит вообще ничего; карта, которой нечего сказать, не рисуется.

## Импорт

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

Форма Rust — обычная функция, `Minimap(MinimapProps { … })`. Во Vue тип бокса — `{ id, bounds: { x, y, w, h }, color }`; в Rust та же форма — `MinimapBox { id, bounds: MinimapRect, … }`, а хаб — `Option<MinimapPoint>`. И `content_bounds`, и управление масштабом несут значения по умолчанию, поэтому пустой блок компонента рендерит рабочую панель инструментов.

## Карта, боксы и прямоугольник вьюпорта

Нарисованная карта — фиксированный viewBox 200×110. Мировой прямоугольник, который она показывает, — это содержимое, раздутое на перепанорамирование `max(content * 0.5, viewport * 0.3)` по каждой оси, вписанное через `min(sx, sy)` и центрированное по более короткой оси — именно это перепанорамирование позволяет прямоугольнику вьюпорта уходить за край содержимого, не покидая карту. `overpan` — это раздувание как доля протяжённости содержимого: `0.5` по умолчанию, а `0` показывает только содержимое, чего и хочет навигатор по картинке (его прямоугольник вьюпорта не может покинуть картинку, поэтому картинка заполняет карточку, а не четверть её); нижняя граница по вьюпорту масштабируется с этой долей — 60% вьюпорта, умноженные на `overpan`, 30% при значении по умолчанию. Каждый бокс — скруглённый прямоугольник своим цветом с непрозрачностью 28%; хаб — небольшой залитый круг с тенью; вьюпорт — пунктирный незалитый прямоугольник с непрозрачностью 85%, выведенный из камеры (`left = -panX / zoom`, затем спроецированный).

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

`[D]` Карта в Rust — одна доверенная строка разметки, рендеримая через `dangerous_inner_html` на хосте с `display: contents`, потому что стек хоста создаёт элементы в пространстве имён HTML, а дочерний `svg { … }` из `rsx!` никогда бы не нарисовался. Каждая строка потребителя, попадающая в эту разметку (`color`, `imageSrc`), экранируется по правилам атрибута, а числа форматируются тем же помощником, который сохраняет `100`, а не Rust-овское `100.0` в подписи процентов.

## Фон изображения и форма только с панелью инструментов

`imageSrc` превращает карту в навигатор изображения: картинка заполняет свои `imageBounds` (с откатом к `contentBounds`), а боксы рисуются поверх неё. Это та форма, которую использует просмотрщик, и она же причина, по которой карта рендерится даже без боксов, как только задан `imageSrc`: само изображение и есть содержимое.

`toolbarOnly` убирает карту и оставляет строку масштаба. Он существует ровно для одной ситуации: хост, чей прямоугольник вьюпорта в покое неинформативен, но который всё равно должен дать пользователю элементы управления масштабом. Раньше просмотрщик включал её на вписанном масштабе; с 2026-12-30 он вместо этого держит всю карточку постоянно развёрнутой и `collapsible`, так что форма — явный выбор хоста.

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

Описанное выше управление — камера 30%–800%, именно то, что нужно просмотрщику с `MAX_ZOOM` равным 8 и небольшим вписанным масштабом: диапазон по умолчанию — камера 50%–200% с шагом 5%, а хост с более широким собственным диапазоном переопределяет все три.

## Строка масштаба и её слайдер

Полоса разбита на три места: кнопка сброса (когда её свойство это позволяет) в начале строки, пара ± масштаба по обе стороны от центровой подписи процентов как единый блок и кнопка сворачивания (когда её свойство это позволяет) в конце строки. `zoomStepPercent` задаёт шаг кнопок, зажатый в `[minZoomPercent, maxZoomPercent]`; кнопка отключает себя на своём конце диапазона через `canZoomIn` / `canZoomOut`, которые хост вычисляет, когда его нижняя граница камеры динамическая.

Подпись — это кнопка, открывающая слайдер, всплывающий вверх от строки. `zoomTo` несёт `source`: `"step"` для кнопок ± — **относительный** запрос на одну ступень, который потребитель может применить по направлению, и `"slider"` для попапа — **абсолютная** цель, на которую потребитель обязан выйти и не должен её превзойти. Сам слайдер ограничен только min/max — границы, которые гейтят кнопки, намеренно не гейтят его, поэтому хост с динамической нижней границей зажимает внутри своего собственного обработчика `zoomTo`.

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

`[D]` Vue испускает `zoomTo(percent, source)`; зеркало складывает оба в один `MinimapZoomRequest { percent, source }`, то есть `MinimapZoomSource::{Step, Slider}`. Попап слайдера в Rust **управляемый** (`slider_open` + `on_slider_open_change`), потому что в крейте нет шва для слушателей уровня документа: Vue, пока попап открыт, ставит на `document` слушатели `pointerdown` / `keydown` в фазе перехвата, подписи его переключают, а настоящее перетаскивание карты его закрывает — зеркало сохраняет переключение и закрытие перетаскиванием, но оставляет Escape и клик снаружи хосту.

Сворачивание на стороне Rust тоже управляемое: `collapsed` во Vue равно `undefined` для неуправляемой формы (флагом владеет компонент), тогда как зеркало принимает `collapsed` как свойство и сообщает о намерении в `on_collapsed_change`. Сворачивание также закрывает попап, как и во Vue.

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

Вторая карта выше — свёрнутый элемент: небольшая полупрозрачная кнопка со значком карты, которая стоит там, где стояла карточка, и нажатие которой сообщает `false` в `on_collapsed_change`, чтобы хост мог развернуть её снова.

**Ограничение снимка.** Фрагмент Rust рендерит неподвижную обвязку для переданного ему состояния — карту, строку и попап, когда задан `slider_open`, — и ни один обработчик не выполняется, поэтому снимок никогда не показывает перетаскивание в процессе или попап, который хост открыл в ответ на нажатие.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**Свойства** — `Minimap`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Строка масштаба — ряд нативных элементов `<button>`, каждый назван локализованным `aria-label` («Zoom out», «Zoom in», «Reset view», «Hide minimap»); глифы — декорация `aria-hidden`.
- Подпись процентов — кнопка с `aria-haspopup="dialog"` и `aria-expanded`, поэтому скринридер знает, что она что-то открывает и открыто ли это что-то. Слайдер попапа — обычный слайдер со значением уровня масштаба.
- Кнопка шага отключает себя на своём конце диапазона — нативным `disabled`, поэтому она покидает порядок Tab, пока состояние держится; кнопка сброса отсутствует, а не отключена, когда она не предлагается, — честная форма для «нечего сбрасывать».
- Сама карта — декорация: `svg` не несёт ни роли, ни заголовка, ни текстовой альтернативы, а фигуры внутри недостижимы. Настоящее состояние камеры — процент в подписи, и это единственное число, которое слышит пользователь скринридера.
- Свёрнутый элемент — одна кнопка с именем «Show minimap», чьё видимое содержимое — глиф карты, `aria-hidden`, — поэтому подпись и есть всё имя, и глиф нельзя прочитать как текст.
- Оба пути указателя в Rust-зеркале только мышиные: карточка привязывает `mousedown` / `mousemove` / `mouseup`, поэтому касание не даёт перетаскивания, а перетаскивание, ушедшее за карточку, перестаёт испускать, пока указатель не вернётся (собственный `mouseup` карточки и проверка `buttons == 0` всё же его завершают). Кнопки масштаба — путь, достижимый с клавиатуры, на обеих сторонах, а панорамирование остаётся на поверхности хоста.

## Связанные компоненты

- [ImageViewer](./image-viewer.md) — просмотрщик, по которому навигирует эта карта, и модель камеры, которую предполагают оба.
