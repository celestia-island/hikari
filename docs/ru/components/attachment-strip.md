---
title: Полоса вложений
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# Полоса вложений

`HkAttachmentStrip` — это строка вложений композера как чисто презентационная часть: медиа-плитки для изображений и видео, компактные чипы для всего остального, оверлей прогресса загрузки и центрированный ряд действий на тёмном затемнении (глаз предпросмотра и X удаления), который появляется при наведении, фокусе клавиатуры или закреплении кликом.

Хозяин владеет каждым элементом и самой загрузкой. Полоса рисует переданный список и просит только две вещи через события: `preview` сообщает о нажатии глаза (только когда элемент готов), `remove` сообщает о нажатии X (всегда). Она ничего не загружает, не меняет и не удаляет.

- Используйте её там, где композер принимает файлы, а состояние загрузки живёт у хозяина — чат, почта, форма отчёта, — чтобы ряд плиток, прогресс и действия оставались одной стандартной частью, а не нарисованным вручную рядом в каждом продукте.
- Для одного устойчивого изображения с состояниями загрузки и ошибки используйте [HkImagePreview](./image-preview.md); для полноэкранного просмотрщика, который открывает предпросмотр, — [HkImageViewer](./image-viewer.md).
- Для самих элементов управления эта часть использует [HkIconButton](./icon-button.md) для пары действий и [HkProgressRing](./progress-ring.md) для прогресса загрузки.

## Импорт

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust-форма — обычная функция, `AttachmentStrip(AttachmentStripProps { ... })`. Любой prop можно опустить внутри `rsx!`; `items` по умолчанию равен пустой полосе, так что хозяин может отрисовать её без всякой настройки.

## Начало работы

Передайте список из состояния хозяина. Глаз только сообщает; что значит «предпросмотр», решает хозяин. X сообщает идентификатор, и хозяин, желающий удаления, фильтрует собственный список.

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

Независимо от порядка списка ряд действий сначала рисует все медиа-плитки, а затем файловые чипы. Полоса изображений остаётся стабильной, а файлы заполняются позади.

## Медиа-плитки и файловые чипы

Элемент занимает медиа-плитку, когда его `mediaType` начинается с `image/` или `video/` И у него есть URL `preview`. Всё остальное — включая медиа MIME-тип без предпросмотра — занимает компактный файловый чип.

- Медиа-плитка — это рамка 72 на 48 пикселей со скруглённой границей и обрезкой переполнения. Изображения рисуются как `<img>`; видео — как `<video muted playsinline preload="metadata">` под центрированным чёрным затемнением 25 % с глифом воспроизведения 16px.
- Файловый чип — это строка в одну линию: имя (обрезается на 140px) и отформатированный размер моноширинным шрифтом. Минимальная высота 24px — ровно то, что нужно ступени иконки 16px для кольца фокуса.
- Размеры берутся из общего помощника `formatBytes`, поэтому чип читается как `1.5 KiB`, `2.5 MiB`, `3.0 GiB` — так же, как в остальном наборе чата.

## Прогресс и готовность

`progress` принимает значение от 0 до 100; отсутствие или 100 означает готовность. Пока элемент загружается:

- медиа-плитка накрывает изображение чёрным оверлеем 30 % и центрированным кольцом прогресса 20px (толщина 2);
- файловый чип показывает встроенное кольцо 14px перед именем;
- глаз отключён и никогда не выдаёт `preview`;
- X удаления остаётся активным и продолжает выдавать `remove`.

Готовность — это простой порог, а не машина состояний: `(item.progress ?? 100) >= 100`. Хозяин, которому нужно состояние ошибки, должен нарисовать собственный индикатор, не втягивая его в правила показа ряда.

## Ряд действий

Каждая плитка несёт один ряд действий: оверлей на всю плитку (`position: absolute` и `inset: 0`) с чёрным затемнением 55 %, кнопки центрируются по обеим осям с шагом полрема. Пара всегда одна и та же:

1. глаз предпросмотра (призрачная кнопка-иконка), затем
2. X удаления (призрачная кнопка-иконка).

Ступень берётся из лестницы hikari, а не придумывается на месте: 24 на медиа-плитке 48px и 16 на файловом чипе. Лист сиденья переопределяет только ЧЕРНИЛА и ЗАЛИВКУ (`--hi-icon-button-icon-color`, `--hi-icon-button-icon-color-active`, `--hi-icon-button-bg-hover`, `--hi-icon-button-bg-active`), потому что ряд — это тёмное затемнение. Рамка, глиф и кольцо фокуса остаются у стандартной кнопки-иконки, которая никогда не меняет размер внутри плитки.

## Показ и закрепление

В покое ряд имеет `opacity: 0` и `pointer-events: none`. Он становится видимым и интерактивным при любом из условий:

- наведение на плитку (устройства с указателем);
- `:focus-within` (фокус клавиатуры достигает кнопки удаления, даже когда ряд прозрачен);
- закрепление кликом `.is-revealed` (у сенсорных устройств нет наведения).

Клик по плитке закрепляет её; второй клик открепляет; клик по другой плитке переносит закрепление. Клик в любом месте вне компонента снимает его, и уход закреплённого элемента из списка тоже. Клик, попавший в сам ряд действий, не должен отскакивать в закрепление плитки: отключённая кнопка имеет `pointer-events: none`, поэтому нажатие попадает в ряд, а обработчик плитки игнорирует всё внутри `.hk-attachment-strip-actions`.

## Rust-зеркало

`AttachmentStrip` — статическое зеркало: те же плитки, тот же порядок «сначала медиа», та же пара действий и те же оверлеи прогресса, без загрузки и состояния. По умолчанию оно рисует снимок покоя; передайте `force_revealed`, чтобы нарисовать каждую плитку с `.is-revealed` (раскрытый снимок) для документации, скриншотов и сенсорных поверхностей.

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

Отличия от Vue (задокументированы, не случайны):

- `[D]` НЕТ МАШИНЫ ЗАКРЕПЛЕНИЯ И НАВЕДЕНИЯ. Vue владеет `revealedId`, слушателем кликов документа и всей хореографией клика и внешнего клика, а CSS раскрывает ряд при наведении и фокусе. У зеркала нет состояния на экземпляр: оно рисует покой или `force_revealed`; хозяин, которому нужен интерактивный ряд, ведёт состояние сам.
- `[D]` ГЛИФ ГЛАЗА — ВНУТРЕННЯЯ РАЗМЕТКА. В hikari-icons нет члена Eye; зеркало монтирует ту же lucide-разметку глаза через `dangerous_inner_html` в слоте кнопки-иконки (прецедент HkPasswordSurface).
- `[D]` РАЗМЕРЫ ФАЙЛОВ следуют строкам `formatBytes` из Vue, включая десятичные половины: зеркало округляет половину от нуля, как JavaScript `toFixed` (родной `{:.1}` в Rust округлил бы её к чётному).
- `[D]` НЕТ УПРАВЛЕНИЯ МЕДИА-ЭЛЕМЕНТАМИ. Зеркало пишет разметку `<img>` и `<video>` и никогда не подписывается на события загрузки или метаданных: источники и загрузка принадлежат хозяину.

## Доступность

- Обе кнопки несут локализованные имена: `hikari::attachmentStrip.preview` («Просмотр») и `hikari::attachmentStrip.remove` («Удалить»). Во время загрузки глаз — настоящая кнопка `disabled`, поэтому вспомогательные технологии сообщают о её недоступности; кнопка удаления остаётся активной.
- Пользователи клавиатуры достигают пары через `:focus-within`, который раскрывает ряд без наведения. Кнопки сохраняют кольцо фокуса стандартной кнопки-иконки.
- Альтернативный текст изображения — имя элемента. Кадр видео — декоративное оформление предпросмотра: имена несут кнопки пары, а видимый текст длительности или состояния предоставляет хозяин.
- Кольца прогресса имеют `role="progressbar"` и `aria-valuenow` из `HkProgressRing`, поэтому загружающийся элемент объявляет процент, а не остаётся молчаливым затемнением.

## Связанные компоненты

- [HkImagePreview](./image-preview.md) — одна устойчивая плитка изображения с состояниями загрузки и ошибки.
- [HkImageViewer](./image-viewer.md) — полноэкранная поверхность, в которую может открыться предпросмотр.
- [HkIconButton](./icon-button.md) — стандартная кнопка-иконка, которую несёт пара действий.
- [HkProgressRing](./progress-ring.md) — кольцо за оверлеем прогресса загрузки.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**Свойства** — `AttachmentStrip`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
