---
title: Управление масштабом
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls` во Vue и `ZoomControls` в Rust — это один и тот же компонент по обе стороны границы крейта: старый кластер масштаба — кнопка уменьшения, необязательное процентное показание, кнопка увеличения и кнопка сброса, выложенные в одну встроенную строку. В отличие от текущего [ZoomToolbar](./zoom-toolbar.md), он держит уровень масштаба **сам**, засеянный однажды из пропа `zoom`. Это зеркало наследия с сохранением паритета: оно существует, чтобы Rust-страница и Vue-страница рисовали один и тот же кластер, а не для того, чтобы новые поверхности его выбирали.

- Два — **не** один компонент в другой шкуре. `ZoomToolbar` не имеет состояния: каждое намерение — событие, и камера — собственность хоста. `ZoomControls` обладает состоянием: он меняет собственный сигнал, сам ограничивает результат и сообщает новый уровень через `on_zoom_change` / `onZoomChange`. Смонтировав `ZoomControls` и просмотрщик, который тоже владеет камерой, вы получите два конкурирующих источника истины.
- Семейства токенов тоже различаются. Лист этого кластера написан в `--hi-*` (`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`), тогда как тулбар отражает семейство `--color-*` / `--space-*` листа Vue. Хост, темящий только одно семейство, получает второе без стилей.
- Поверхность «панорама-и-масштаб» со собственной камерой — [ImagePreview](./image-preview.md) или [NodeCanvas](./node-canvas.md).

## Импорт

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

Обе половины принимают одну и ту же поверхность из восьми полей; форма Vue пишет её как `zoom`, `minZoom`, `maxZoom`, `step`, `showPercentage`, `showSlider`, `class` и `onZoomChange`, и у каждого пропа есть значение по умолчанию, так что хост может опустить их все.

## Уровень, шаг и границы

`zoom` — **целое число процентов** (`100` — уровень покоя и значение по умолчанию). `step` (`25`) прибавляется при увеличении и вычитается при уменьшении, а результат ограничивается: увеличение берёт потолок `max_zoom`, уменьшение стелет пол `min_zoom`, так что оба направления остаются внутри полосы. `min_zoom` по умолчанию `25`, `max_zoom` по умолчанию `400`.

Состояние disabled кнопок выводится из **текущего значения сигнала**, а не из пропа: увеличение активно, пока уровень ниже `max_zoom`, уменьшение — пока выше `min_zoom` — значит, кластер, засеянный вне собственных полос, всё равно рисует правильные отключённые половины. Кнопка сброса никогда не отключается — она всегда отрисована, и нажатие пишет `100` независимо от полос, поэтому хост, задавший `min_zoom` выше `100`, получает сброс, приземляющийся ниже собственного пола.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

Первый кластер сидит на 100% с обеими кнопками шага живыми. Второй приколочен к потолку `max_zoom`, поэтому его кнопка увеличения рисуется отключённой. Третий — на полу и отключает уменьшение. Состояние disabled — и атрибут `disabled`, и класс `hk-zoom-controls-button-disabled`.

## Показание и флаг слайдера

`show_percentage` (`true`) рисует `div.hk-zoom-controls-percentage` с текущим значением — целое число и `%`. Оно таблично-числовое, по центру и с минимальной шириной 50px, чтобы кластер не дёргался при смене разрядов.

`show_slider` в обеих половинах **объявлен, но не отрисован**. Лист несёт правило `.hk-zoom-controls-slider`, поверхность пропов выставляет флаг, но функция рендера не испускает элемента слайдера вовсе, поэтому установка `true` не меняет в DOM ничего. Считайте это мёртвым грузом: хосту, которому нужен слайдер, следует нарисовать его рядом с кластером самому.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## Сообщение об изменении и `class`

`on_zoom_change` — `Option<EventHandler<u32>>` в Rust и `onZoomChange` во Vue, и срабатывает он **после** записи внутреннего значения, с ограниченным новым уровнем. Он вызывается из всех трёх обработчиков — именно это позволяет хосту отзеркалить уровень в собственную модель. Компонент всё же держит свою копию — проп это семя, а не управляемое значение, — так что хост, пишущий обратно в `zoom`, должен ожидать, что внутренний сигнал победит, пока компонент не перемонтируется.

Один локализационный разлом: подсказка кнопки сброса читает каталожный ключ `hikari::zoomControls.reset` во Vue и следует языку страницы; Rust пишет литерал `title="Reset to 100%"`. `class` дописывается в список классов контейнера после `hk-zoom-controls` (половина Vue отбрасывает пустую строку вместо дописывания, половина Rust дописывает её вместе с хвостовым пробелом, и ни одна разница не видна). Пропа `style` нет.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## Примечания к источнику: что миграция не должна наследовать

- **Проп-семя без пути обратной записи.** `zoom` засеивает внутренний сигнал однажды; при изменении пропа ничего не ресинхронизируется. Хост, владеющий камерой, не может заставить этот компонент следовать за ней — вот структурная причина, по которой замена написана без состояния.
- **Сброс игнорирует полосы.** Обработчик сброса пишет `100` безусловно, даже когда `min_zoom > 100` или `max_zoom < 100`, поэтому сброс может приземлиться вне диапазона, который исполняют обе кнопки шага.
- **`show_slider` ничего не делает**, как описано выше.

Ни одно из этих не является багом, который надо обходить в новом коде; это причины предпочесть [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**Свойства** — `ZoomControls`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## Доступность

- Все три кнопки — нативные элементы button. У кнопок уменьшения и увеличения **нет доступимого имени** — они содержат только иконку, и единственный текст на кнопке сброса — её `title="Reset to 100%"` (каталожный ключ во Vue, литерал в Rust), который браузер использует как запасное имя. Пользователь скринридера слышит «кнопка, кнопка, Reset to 100%», поэтому поместите `aria-label` на обёртку кластера или оберните каждую кнопку своим подписанным управлением.
- Иконки — знаки 18px: минус, лупа с плюсом и лупа; Rust носит MDI-набор крейта, Vue — lucide. Они не помечены `aria-hidden`, поэтому скринридер может остановиться на встроенном SVG; набор иконок не добавляет титульного текста своего.
- Показание меняется молча. Нет `role="status"` и нет live region, поэтому клавиатурный пользователь, нажавший увеличение дважды, не слышит ничего — новый уровень только виден.
- `disabled` нативен, поэтому предел убирает кнопку из порядка табуляции, а не серит её на месте.

## Связанные компоненты

- [ZoomToolbar](./zoom-toolbar.md) — беззеркальное отражение каноничного Vue-кластера; замена этому компоненту на новых поверхностях.
