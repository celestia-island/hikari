---
title: Image Preview Превью изображения
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview Превью изображения

`HkImagePreview` — это плитка-миниатюра со встроенными тремя состояниями: заглушка с мерцанием и спиннером, пока изображение загружается, само изображение, когда оно загрузилось, и панель битого изображения с кнопкой Retry, когда загрузка не удалась. С `zoomable` (включён по умолчанию) плитка — это кнопка, открывающая полноразмерный просмотр, и вся плитка несёт возможность увеличения только когда пиксели действительно на месте.

- Прибегай к нему везде, где миниатюра может сломаться — удалённые URL, пользовательские загрузки, обои темы, — чтобы битое изображение деградировало в честную панель, а не в пустую коробку.
- Для изображения, которое просто часть макета (аватар, логотип), используй [HkImage](./image.md); для полнооконного просмотрщика поверх галереи — [HkImageLightbox](./image-lightbox.md).
- Vue встраивает собственный lightbox внутрь плитки; зеркало Rust вместо этого сообщает о запросе — смотри примечания `[D]` ниже.

## Импорт

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `ImagePreview(ImagePreviewProps { … })`. Внутри `rsx!` любое свойство можно опустить; `src` и `alt` здесь по умолчанию равны пустым строкам, потому что свойства Rust должны быть конструируемы без аргументов (в Vue `src` объявлен обязательным).

`[D]` В Rust состояния управляемые. Vue держит `status` и счётчик повторов `attempt` в ref; в tairitsu 0.5.22 нет состояния компонента на экземпляр, поэтому зеркало принимает `status: ImagePreviewStatus` как свойство, сообщает о собственных событиях изображения `load` / `error` через `on_load` / `on_error` и позволяет хосту переключать его.

## Загрузка, загружено и ошибка

Начальное состояние — `loading`: `<img>` смонтирован, но помечен `.is-pending` (приглушён), а оверлей поверх скелетона, который рисует таблица стилей, показывает небольшой спиннер. По `load` плитка переходит в `loaded` — ожидающий класс снимается и, при включённом `zoomable`, плитка становится `role="button"` с `tabindex="0"`. По `error` `<img>` полностью удаляется из дерева, поэтому повтор не может быть переигрыванием сломанного элемента: его заменяют глиф битого изображения, локализованный текст «Couldn't load image» и призрачная кнопка Retry, а событие `error` испускается один раз на каждый сбой.

`ratio` — значение CSS `aspect-ratio`, задающее форму плитки (`16 / 9` по умолчанию), а `objectFit` — `cover` (по умолчанию) или `contain`. Смена `src` сбрасывает состояние в `loading`; плитка с `zoomable` false никогда не становится кнопкой и никогда ничего не открывает.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

Карточка Rust рисуется из переданных тобой свойств: первые две — `Loaded` (первая ещё и кнопка, вторая — нет), третья — `Error`, она показывает панель повтора вовсе без `<img>`. При рендере ничего не загружается и никакой обработчик не запускается — именно это и делает снимок детерминированным.

## Повтор и канал перезагрузки

В Vue Retry сбрасывает состояние в `loading` и увеличивает внутренний счётчик `attempt`; `<img>` привязан ключом к `src` плюс этому счётчику, поэтому он уничтожается и создаётся заново, и браузер повторно запрашивает URL вместо переигрывания кэшированного промаха. Эта деталь важна: повтор после временного сетевого сбоя работает только потому, что элемент новый.

`[D]` В tairitsu нет ключевого сравнения дочерних элементов, чтобы принудить это пересоздание, поэтому зеркало принимает `attempt` как свойство и добавляет к URL параметр запроса `hk-retry` — тот же замысел «действительно загрузить заново», видимый в DOM. Непрозрачные URL (`data:`, `blob:`, голый фрагмент `#`) не могут нести параметр запроса и остаются нетронутыми, поэтому data URL нельзя повторить через этот канал. `on_retry` сообщает о нажатии; хост увеличивает `attempt` и возвращает `status` в `loading`.

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

Вторая плитка показывает панель ошибки, и URL, который она *запросила бы*, — это `src` плюс `&hk-retry=2` — состояние ошибки скрывает `<img>`, поэтому параметр виден только когда хост вернёт `status` обратно. `ratio` передаётся как сырое значение CSS, а пустое опускает атрибут style целиком (Vue не отрисовывает объявление для `aspect-ratio: ""`).

## Взаимодействие

Щелчок по загруженной плитке с включённым zoomable открывает встроенный lightbox Vue и испускает `open`; Enter и Space делают то же самое с клавиатуры, и оба пути сначала вызывают `preventDefault`. Карточка ниже хранит состояние увеличения в родителе, чтобы испускание было видимым: сама плитка только просит.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` Плитка Rust не монтирует lightbox: зеркало не может владеть состоянием `lightboxOpen`, которое Vue держит рядом с плиткой. Оба защищённых пути (щелчок и Enter/Space, каждый под условием `zoomable && status == Loaded`) сообщают о себе через `on_open`, а твой хост монтирует [HkImageLightbox](./image-lightbox.md) со своим `open`. Собственное оформление плитки — курсор, `role`, `tabindex`, `aria-label`, кольцо фокуса — не меняется.

## Доступность

- Плитка становится кнопкой только когда её действительно можно увеличить: `role="button"`, `tabindex="0"` и доступное имя из ключа i18n `hikari::imagePreview.enlarge` ("View larger") присутствуют в состоянии `loaded` при включённом `zoomable` и отсутствуют в остальных случаях. Зеркало Rust выдаёт их по тому же условию, поэтому плитка с `zoomable: false` не оставляет ни роли, ни точки табуляции, ни имени.
- Enter и Space обрабатываются на плитке явно, и оба вызывают `preventDefault` перед открытием, чтобы браузер не прокручивал ещё и по Space.
- `alt` — текстовая альтернатива изображения, и она обязана быть осмысленной — имя плитки — это подпись "View larger", но `<img>` внутри всё равно несёт `alt` для вспомогательных технологий. Пустой `alt` делает изображение декоративным и оставляет только имя кнопки.
- Изменения состояний видимы, но не озвучиваются: спиннер и панель ошибки не несут `aria-live`, поэтому о неудачной загрузке объявляется только если пользователь уже исследует плитку. Объявляй о сбоях сам (тостом или строкой статуса), когда это важно.
- Retry — настоящая кнопка внутри плитки — достижима по Tab, как только плитка показывает состояние ошибки; в этот момент сама плитка больше не кнопка.

## Связанные компоненты

- [HkImage](./image.md) — простой элемент изображения, когда нет ни загрузки, ни ошибки, которыми нужно владеть.
- [HkImageLightbox](./image-lightbox.md) — полноразмерный просмотрщик, которому плитка Rust передаёт свой `on_open`.
- [HkFileField](./file-field.md) — поле, которое выбирает файл, а превью изображения затем его показывает.
- [HkSkeleton](./skeleton.md) — примитив-заглушка под состоянием загрузки.
- [HkSpinner](./spinner.md) — небольшой индикатор, который рисует оверлей загрузки.
- [HkSliderField](./slider-field.md) — живая строка семейства полей, когда превью стоит рядом с редактируемым значением.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**Свойства** — `ImagePreview`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->

- [HkFilePickerField](./file-picker-field.md) — соседняя страница в семействе полей с такой же двусторонней поверхностью.
- [HkFileBrowserDialog](./file-browser-dialog.md) — соседняя страница в семействе полей с такой же двусторонней поверхностью.
