---
title: Просмотрщик изображений
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer Просмотрщик изображений

- оформление обзора и увеличения — это [Minimap](./minimap.md), смонтированный под холстом, как только изображение загрузилось, — карта обзора присутствует, пока вид стоит на вписывании, с кнопкой скрытия на строке масштаба и свёрнутой карточкой, сведённой к маленькой кнопке карты;
- сама модель камеры (вписывание, нижняя граница увеличения, ограничение панорамирования, курсор) — это контракт, общий для обеих сторон, и зеркало Rust экспортирует её как чистые функции;
- [HkImageLightbox](./image-lightbox.md) размещает этот просмотрщик для полнооконного случая, а [HkImagePreview](./image-preview.md) — плитка, которая его открывает.

- Прибегай к нему, когда важны пиксели и контейнер меньше изображения: скриншот, скан, схема, фотография, которую нужно рассмотреть.
- Для изображения, которое просто принадлежит макету, правильный элемент — `<img>`; просмотрщик оправдывает себя увеличением и панорамированием.
- Запуск просмотрщика обходится дорого: измерения, жесты, миникарта. Сетка миниатюр не должна монтировать его на каждую ячейку.

## Импорт

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue требует `src`; `alt` по умолчанию равен `""`. Форма Rust — это обычная функция, `ImageViewer(ImageViewerProps { … })` и — в отличие от большинства зеркал — она принимает всю камеру как свойства, потому что не владеет никаким состоянием.

## Камера: вписывание, увеличение и панорамирование

`fit = min(1, cw / iw, ch / ih)` — никогда не растягивание вверх — это и масштаб покоя, и нижняя граница увеличения; `MAX_ZOOM` (8) — потолок. Панорамирование ограничено так, что отрисованное изображение, большее вьюпорта, никогда не может обнажить зазор (оно может перемещаться между `viewport - drawn` и `0`), а изображение, которое помещается, центрируется. Состояние покоя — это то центрированное вписывание, и начальное размещение по вписыванию и центру никогда не анимируется: скольжение трансформации остаётся разоружённым, пока каждое позиционирование, вызванное загрузкой, не зафиксируется.

Собственные жесты Vue: колесо масштабирует вокруг курсора, двойной щелчок прыгает между вписыванием и `min(MAX_ZOOM, fit * 3)`, перетаскивание панорамирует, а двухпальцевый щипок масштабирует вокруг средней точки. Все они записывают три одних и тех же числа камеры.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` Зеркало принимает камеру как свойства, потому что не владеет состоянием: `scale` — это `Option<f64>`, где `None` (по умолчанию) означает «камеру покоя Vue» — масштаб вписывания — а `Some(zoom)` — явный запрос, ограниченный в `[fit, 8]` во время рендера. `loading` — это **инвертированный** `loaded` Vue, потому что свойство Rust не может по умолчанию быть `true`, не соврав насчёт первого рендера: `loading: true` (по умолчанию) — начальное состояние Vue. Коробки вьюпорта и содержимого тоже свойства — Vue измеряет `clientWidth` и `naturalWidth`, чего компонент в том хосте сделать не может, — и ноль с любой стороны означает «неизвестно», что откатывается к `fit = 1` и неограниченному панорамированию.

## Загрузка, курсоры и поворот

`<img>` монтируется сразу и несёт `.is-loading`, пока не сработает его собственное `load`; тем временем поверх него стоит спиннер. Встроенный курсор области изображения выводится, а не задаётся вручную: `zoom-in` при вписывании, `grab` после увеличения, `grabbing` во время перетаскивания. Текст `alt` передаётся дословно, поэтому просмотрщик поверх галереи даёт каждому кадру собственное описание.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

Пара Rust вычисляет камеру так же, как это сделали бы `setZoom` + `clampPan`, поэтому кадр показывает 2×-вид, привязанный к ограниченному углу, а не к произвольному смещению. `rotation_turns` — расширение со стороны Rust: `0` (по умолчанию) даёт строку трансформации Vue байт в байт, а ненулевой четверть-поворот поворачивает отрисованное изображение **и** коробку вписывания и панорамирования вместе с ним, что нужно фотографии с тегом EXIF или переключению ориентации. В Vue свойства поворота нет.

## Элементы управления хоста и миникарта

В Vue просмотрщик отрисовывает [Minimap](./minimap.md) под холстом, как только изображение загрузилось, и передаёт ей камеру и границы содержимого. Карточка остаётся целой всю сессию — карта обзора присутствует и на вписывании, где пунктирный прямоугольник вьюпорта просто накрывает всю миниатюру (указание пользователя 2026-12-30, заменяющее прежнюю форму «только панель инструментов» на вписывании: пользователь хотел, чтобы навигатор был постоянным, а не свёрнутым по умолчанию) — и она `collapsible`: место в конце строки на строке масштаба её прячет, а свёрнутое состояние — маленькая кнопка карты, которая её возвращает. Просмотрщик передаёт мини-карте `overpan={0}`: навигатору по картинке никогда не нужно место за её пределами — пан ограничен ею, поэтому прямоугольник вьюпорта не может её покинуть — и без исторического перепанорамирования в половину содержимого миниатюра заполняет карточку 200×110, а не четверть её.

Зеркало Rust не компонует миникарту само — эта сборка принадлежит Vue, и она читает контейнер живыми измерениями, которых компонент без состояния взять не может, — поэтому оно предоставляет слот `controls`: хост монтирует любой навигатор, какой хочет, в том же месте. Математика камеры, нужная хосту, экспортируется — `image_viewer_wheel_scale`, `image_viewer_anchor_pan`, `image_viewer_double_click_target`, `image_viewer_transform` — так что хост может реализовать жесты и отдать числа обратно.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

Пара Rust монтирует зеркало **[Minimap](./minimap.md)** в слот `controls` — единственный навигатор, у которого действительно есть близнец в Rust, — и именно так поступил бы хост, чтобы воспроизвести композицию Vue. `[D]` Обработка указателя отличается в одном месте, о котором стоит знать: зеркало связывает настоящую цепочку `pointerdown` / `pointermove` / `pointerup` / `pointercancel` и пересылает типизированное событие, но у отпускания **вне** холста там нет `pointerup` (захвата на стороне компонента нет), поэтому оно восстанавливается по первому `pointermove`, сообщающему `buttons == 0`, — и только пока хост держит `dragging: true`, каковой и есть контракт, делающий это восстановление возможным.

**Ограничение снимка.** Ограждение Rust отрисовывает статичную камеру, которую ему передали: `<img>` присутствует со своей трансформацией и курсором, спиннер отсутствует, как только `loading: false`, и никакой обработчик жестов в снимке никогда не запускается.

## Оверлей: рисование в пространстве изображения

Слот `overlay` — это место, где хост рисует **в пикселях самого изображения**—— рукоятки выделения, штрихи, маркеры—— не переизобретая камеру. Его обёртка едет на той же трансформации, что и `<img>` (одна вычисленная строка: тот же пан, тот же зум, тот же взведённый скользящий переход), поэтому всё, что рисует слот, следует за аннотируемыми пикселями через каждый жест. Слот получает `{ width, height, zoom }`: натуральный размер — система координат, `zoom` — масштаб камеры—— задавая размер хрома как `1 / zoom`, рукоятки и штрихи остаются постоянными на экране.

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

Контракт указателя: обёртка **прозрачна для указателя**. Указатель над нерисованной областью достигает изображения и панорамируется как прежде; содержимое слота подключается через `pointer-events: auto`, и указатель, опустившийся на подключённое содержимое, **никогда не панорамирует просмотрщик и никогда не захватывается им** (если только содержимое не отдаёт регион обратно — см. ниже)—— этот жест принадлежит потребителю—— тогда как зум колесом, зум двойным щелчком и щипок двумя пальцами продолжают работать отовсюду (потребитель посреди штриха видит второй `pointerdown` и может отменить свой штрих). Оверлей монтируется только после загрузки изображения (безразмерный кадр не имеет координат) и снимается при смене `src`, пока новая картинка не разрешится.

 Обёртка отслеживает подключённые указатели в **фазе захвата**, поэтому потребитель может останавливать распространение на своём содержимом — проглоченный `pointerup` не оставляет призрачного пальца — а захват, который потребитель берёт и отпускает сам, принадлежит ему: просмотрщик никогда не убирает указатель, который не захватывал. Слот вызывается заново при каждом рендере камеры ( каждый кадр пана / зума передаёт ему новые props ), поэтому храните состояние рисования в дочерних компонентах или вне слота, но не в замыкании слота ; а второй `pointerdown` , которого ждёт потребитель, отменяющий штрих, виден с контейнера просмотрщика и выше — и с собственного элемента потребителя, когда палец опускается на него ; элемент вне пути события ( содержимое слота, в которое палец не попал ) его не видит.

Подключённое содержимое может отдать регион **обратно** просмотрщику: элемент (или предок вплоть до обёртки), несущий `data-hk-viewer-pan`. Указатель, опускающийся на него, панорамируется и захватывается ровно как если бы он опустился на картинку — рука его хватает — тогда как потребитель по-прежнему видит всплывающее нажатие (и может снять по нему выделение). Обёртка носит собственный курсор картинки (`zoom-in` при вписывании, `grab` с зумом, `grabbing` во время пана), поэтому содержимое слота, позволяющее курсору наследоваться, читается как та же поверхность; инструмент `select` в [ImageAnnotator](./image-annotator.md) помечает так своё пустое пространство.

`[D]` Оверлей есть только в Vue: у Rust-зеркала пока нет слота для него—— поверхность `controls` зеркала — это место мини-карты, а не слой рисования.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**Свойства** — `ImageViewer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## Доступность

- `<img>` несёт `alt` дословно, поэтому доступное содержимое просмотрщика — ровно то описание, которое написал хост — пустой `alt` делает изображение декоративным, что является верным решением внутри lightbox, который уже называет изображение в другом месте.
- Холст не фокусируем, а жесты управляются указателем: пользователь клавиатуры не может панорамировать или увеличивать его. Кнопки миникарты ([Minimap](./minimap.md)) — путь увеличения, достижимый с клавиатуры, и хост, которому нужно панорамирование с клавиатуры, должен добавить собственные элементы управления.
- У спиннера загрузки нет текстовой подписи; объявление изображения без пикселей — честное состояние, и ошибка тоже не отрисовывается как отдельная поверхность — обработчик `error` сообщает о сбое, а что показать, решает хост.
- Производный курсор — только визуальная подсказка — он никогда не становится доступным именем чего-либо, — поэтому о жесте ничего не меняет того, что читает скринридер.
- Увеличение выражается визуально и в процентном показании миникарты; на самом холсте нет `aria-valuenow`, поэтому пользователь скринридера узнаёт уровень увеличения из подписи навигатора, а не из изображения.

## Связанные компоненты

- [Minimap](./minimap.md) — оформление обзора и увеличения, которое этот просмотрщик монтирует под своим холстом, и единственный навигатор, который хост на Rust может вставить сам.
