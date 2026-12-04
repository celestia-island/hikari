---
title: ImageLightbox Просмотр изображения
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox Просмотр изображения

`HkImageLightbox` — это полноэкранный погружающий просмотрщик одного изображения — поверхность за «клик, чтобы увеличить» миниатюры. Это «особое модальное окно», целиком построенное из стандартных частей: рамка [Modal](./modal.md), открытая с `closable: false`, несущая просмотрщик изображения плюс плавающий чип закрытия над сценой, заполняющей окно.

- Прибегай к нему, когда пользователь попросил показать саму картинку: увеличить сверх макета, пролистать скриншот. Для картинки, общей для всего приложения, а не для одного элемента, [Modal](./modal.md) — более явный хост: он говорит, почему картинка здесь.
- Просмотрщик внутри владеет камерой; эта страница охватывает только рамку, её оформление и контракт закрытия.
- Rust-компонент `ImageLightbox` — та же рамка в виде компонента, рендерящая **на месте** — снимок статично рисует открытое состояние, а камера — управляемая структура свойств `viewer`, а не внутреннее состояние.

## Импорт

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

Форма Rust — обычная функция, `ImageLightbox(ImageLightboxProps { … })`. Внутри `rsx!` любое свойство можно опустить; `open` по умолчанию `false`, и закрытый просмотрщик не рендерит вообще ничего.

## Открытое состояние и два пути закрытия

`modelValue` — единственное состояние во Vue (`open` в Rust). Чип ✕ испускает `update:modelValue` со значением `false`; ничто другое этого не делает. В отличие от [Modal](./modal.md), рамка открыта с `closable={false}`, поэтому маска и собственный обработчик Escape рамки инертны — случайное касание тёмной области вокруг картинки не выбросит просмотрщик.

Vue сочетает это со слушателем `keydown` на уровне `window`, установленным на всё время, пока `modelValue` истинно, и снимаемым при закрытии и при размонтировании. Он читает `event.defaultPrevented` перед действием, поэтому вложенный элемент управления, уже израсходовавший Escape, сохраняет его — то же правило приоритета, которое документирует [Modal](./modal.md).

**[D]** У формы Rust вообще нет странично-глобального слушателя: уровень платформы экспонирует только слушатели на элементе, а хука размонтирования, чтобы снять слушатель уровня окна, нет. Поэтому `on_close` несёт только ✕, и Rust-хост закрывает по Escape со своей поверхности.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

Обе карточки статично рисуют открытую рамку: снимок никогда не запускает путь закрытия, поэтому ✕-чип там только рисуется. В карточке TSX ничто не отвечает на нажатие, пока рендерится снимок — подключи `onUpdate:modelValue` к `ref` (см. пример взаимодействия), и чип и Escape закроют её.

## Рамка: ширина, погружающий макет и чип закрытия

Рамка — это [Modal](./modal.md) с `contentClass="hk-image-lightbox"` (Rust: `content_class`), `width="min(96vw, 80rem)"`, без строки заголовка и с `surfaceTitle`, заданным локализованным "Image viewer" — поверхности без заголовка всё равно нужно доступное имя. Таблица стилей выравнивает цепочку тела модального окна в чистый flex, чтобы сцена заполнила окно, а класс сцены `hk-image-lightbox-stage` держит просмотрщик и чип закрытия.

Чип несёт два набора классов сразу: общее оформление `.hk-window-close` и собственный класс размещения/«чернил» просмотрщика `hk-image-lightbox-close`. Его «чернила» приходят из [IconButton](./icon-button.md) (32px, ghost); глиф — `close` размером 16px. В (отсутствующем) заголовке нет ✕, потому что модальное окно не закрываемое.

**[D]** Форма Rust не принимает шов `class`: погружающий класс оформления должен ехать на рамке модального окна, и Vue тоже жёстко это вшивает, поэтому перестилизация идёт через собственные переменные таблицы стилей или через вложенные свойства `viewer`, но никогда через класс хоста.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

Рамка идентична в обеих карточках — полноэкранная тёмная сцена с вписанной картинкой и чипом закрытия, плавающим у верхнего inline-end угла. Что делает камера внутри неё — следующий раздел.

## Просмотрщик под рамкой и кому принадлежит камера

Vue жёстко вшивает `<HImageViewer src alt />` и позволяет просмотрщику владеть своей камерой: масштаб, панорамирование и состояние загрузки живут внутри него. Rust-зеркало не может так — у компонента в этом релизе нет состояния на экземпляр — поэтому `ImageViewerProps` едет как **управляемое свойство**. `ImageLightboxProps.viewer` несёт камеру (`scale`, смещения, флаг перетаскивания), флаги загрузки и пробросы жестов; просмотрщик монтирует просмотрщик с собственными `src` / `alt`, внедрёнными сверху, поэтому просмотрщик остаётся единственным источником изображения, даже если вложенная структура всё ещё держит устаревший путь.

Это также значит, что зеркало не может само перезагрузить изображение: `viewer.loading` по умолчанию `true` (состояние до загрузки во Vue), и хост, который хочет убрать спиннер, пишет `viewer: ImageViewerProps { loading: false, ..Default::default() }`. Снимок показывает то состояние, которое описывают свойства — первая карточка выше — до загрузки, нижняя — загруженная, увеличённая картинка.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

Карточка TSX открывает настоящий просмотрщик (нажми "Open viewer", затем ✕ или Escape закроет его); её просмотрщик сам загружает изображение и владеет масштабом. Карточка Rust объявляет ту же рамку в её загруженном состоянии и оставляет камеру в покоящемся вписанном виде — собственная поверхность свойств просмотрщика (камера, смещения, флаги загрузки) документирована в `packages/components/src/display/image_viewer.rs`.

## Взаимодействие

Интерактивный пример держит флаг открытия в `ref`; `update:modelValue` — единственный канал наружу из компонента, поэтому хост всегда решает, на экране ли картинка. Сторона Rust этой карточки — декларативная форма выше: снимок не запускает ни одного обработчика.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Свойства** — `ImageLightbox`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## Доступность

- Рамка — `role="dialog"` с `aria-modal="true"`, и её `aria-label` — локализованное "Image viewer" (`surfaceTitle` во Vue, та же строка в Rust) — у просмотрщика нет видимого заголовка, поэтому эта подпись единственное имя.
- Чип закрытия — настоящая кнопка с `aria-label` "Close" (локализованным). Это единственный достижимый с клавиатуры глагол внутри рамки; [IconButton](./icon-button.md) даёт ей кольцо фокуса.
- Маска инертна по построению: при `closable={false}` она не является путём закрытия, поэтому касание указателем вокруг картинки — пустое действие и для пользователей клавиатуры, и для пользователей указателя.
- Фокус Tab входит в рамку при открытии и возвращается к открывающему при закрытии — это ловушка фокуса [Modal](./modal.md), а не собственный код этого компонента. В Rust нет ни ловушки, ни управления фокусом: хост ставит фокус и восстанавливает его.
- `alt` обязателен во Vue и по умолчанию `""` в Rust. Передавай фразу, которую зрячий читатель взял бы из картинки; пустой `alt` уместен только для чисто декоративного изображения — а у просмотрщика, открытого прямо из миниатюры, обычно есть собственный alt-текст миниатюры, который можно переиспользовать.

## Связанные компоненты

- [Modal](./modal.md) — рамка, на которой построена эта поверхность, с ловушкой фокуса и z-полосой.
- [Image](./image.md) — строчная картинка и точка входа в собственные свойства просмотрщика.
- [IconButton](./icon-button.md) — оформление и «чернила» чипа закрытия.
- [Drawer](./drawer.md) — альтернатива, причаленная к краю, когда просмотрщик не должен закрывать страницу.
