---
title: Диалог просмотра файлов
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# File Browser Dialog Диалог просмотра файлов

`HkFileBrowserDialog` — это удалённая половина семейства средств выбора файлов: широкий диалог, который просматривает файловую систему за `RemoteFsAdapter` — полоса хлебных крошек с кнопкой копирования пути, чипы быстрых ссылок, панель инструментов с операциями управления файлами, переключатель макета «список/сетка», фильтр по типу расширения и нижняя часть с Cancel / Confirm. Адаптер — единственный источник данных; внутри ничего не подделывается.

- Обращайся к нему, когда значение — **удалённый** путь: дерево каталогов на сервере, листинг объектного хранилища, общий ресурс другой машины — и оператор должен дойти до него навигацией, а не набрать вручную.
- Обычно его не монтируют вручную: [HkFileField](./file-field.md) монтирует его в удалённом режиме, а [HkFilePickerField](./file-picker-field.md) монтирует его как свой бэкенд `remote`. Монтируй его напрямую, когда триггер находится в другом месте или когда нужна полезная нагрузка `confirm` диалога без обёртки из поля.
- Для локального выбора настоящих объектов `File` средствами браузера используй [HkFileField](./file-field.md); форма диалога для Rust описана ниже и представляет собой поверхность только для чтения и выбора.

## Импорт

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма для Rust — обычная функция `FileBrowserDialog(FileBrowserDialogProps { … })`. Внутри `rsx!` можно опустить любое свойство; закрытая по умолчанию форма не рендерит вообще ничего. `[D]` Самый большой разрыв в семействе — именно здесь: **адаптера больше нет**, и листинг предоставляет хост. Vue принимает `RemoteFsAdapter` и в собственном состоянии ожидает `adapter.list(path)`; tairitsu не может ожидать промис хоста, поэтому листинг приходит как `entries` вместе со статусом загрузки (`loading`, `load_error`), а каждый кусок внутреннего состояния Vue (`currentPath`, `selected`, `viewMode`, `filterExt`) становится управляемым свойством, которое сообщается обратно через `on_navigate`, `on_selection_change`, `on_view_mode_change` и `on_filter_change`. Поэтому сброс сессии при открытии, который во Vue делает наблюдатель, тоже становится задачей хоста: зеркало никогда не сбрасывает свойство.

## Просмотр: полоса пути, быстрые ссылки, макет и сам выбор

Контракт адаптера — один обязательный метод `list(path)`, возвращающий нормализованный `path` и его `entries`; `mkdir` / `rename` / `copy` / `move` необязательны, и каждая операция панели инструментов остаётся отключённой, пока не появится соответствующий обработчик, так что хост только для чтения получает браузер только для чтения. Записи сортируются сначала каталоги, затем по имени; строка каталога переходит в него, строка файла выбирает его (`multiple` переключает, при одиночном выборе второй клик снимает выбор). Двойной клик по файлу подтверждает только его и закрывает диалог, даже в режиме множественного выбора.

`pickDirectory` превращает весь диалог в средство выбора папки: строки только выполняют навигацию, а Confirm возвращает каталог, который сейчас показан, с его листовым именем в качестве отображаемого имени (`/` остаётся `/`). `accept` задаёт начальное состояние фильтра по типу — его расширения становятся вариантами фильтра, и файл должен заканчиваться на выбранное расширение, а каталоги проходят всегда. `quickLinks` — это чипы-закладки для перехода в один клик, а кнопка копирования на полосе пути записывает текущий путь в буфер обмена с тостом.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

Обе карточки — статичные кадры. Карточка Vue действительно получает листинг через свой адаптер при рендере; карточка Rust отрисовывает листинг, который ты ей передал, с уже выбранным `contract.pdf`, и ничего не выполняется — снимок никогда не запускает обработчики строк. Фильтр по типу в снимке Rust — нативный `<select>` с вариантами `All`, `.csv` и `.pdf`.

## Подмножество Rust: чтение и выбор, управляет хост

Зеркало сохраняет поверхность просмотра — хлебные крошки, чипы, панель инструментов, строки или плитки, спиннер, полосу ошибки с Retry, пустую подсказку, нижнюю часть — и отбрасывает операции управления файлами: вырезание, копирование, вставка и переименование требуют каждая асинхронного изменения через адаптер и промежуточного состояния (запись в буфере обмена, встроенное приглашение к переименованию и его валидация), а область записей остаётся только для чтения, с единственной всегда доступной операцией Refresh. Фильтр по типу вырождается в нативный `<select>` внутри того же блока фильтра, потому что зеркальному `Select` понадобились бы ещё два управляемых свойства. Копирование пути больше не пишет в буфер обмена: оно сообщает путь через `on_copy_path`, а решает твой хост (и его тост).

`formatModified` тоже не умеет локализовать — Vue рендерит миллисекунды epoch через `formatDateTime`, а зеркало передаёт твою строку дословно, поэтому передавай уже готовые к отображению строки. Закрытие оформления без тоста идёт через зеркальный [HkModal](./modal.md): ✕, оверлей и Escape — все заканчиваются вызовом `on_close`, и рамку вообще нельзя закрыть, когда `on_close` не подключён.

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

Здесь текст нижней части меняется на формулировку для папки («Choose this folder»), а кнопка Confirm доступна при полном отсутствии выбора, потому что ответ — это сам показанный каталог. У первой карточки Confirm, наоборот, становится доступной благодаря свойству `selected`.

## Взаимодействие

В Vue диалог тоже полностью управляемый: `modelValue` — единственное состояние открытия, а ✕, оверлей, Escape и Cancel передают `false` через единственный канал `update:modelValue`. Confirm отправляет событие `confirm` с записями `{ name, path, size }` и закрывает диалог сам; выбор папки отправляет одну запись.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

Сторона этого цикла в Rust — переданные ему свойства: `current_path`, `entries`, `selected`, `loading` и `load_error` суть состояние хоста, записываемое обратно в `on_navigate` / `on_selection_change` / `on_confirm`. Статичный кадр не выполняет ни один из них, поэтому карточка показывает состояние, которое ты передал.

## Доступность

- Диалог — это зеркальная рамка `Modal`: `role="dialog"`, `aria-modal="true"`, а доступное имя берётся из `title`, а при его отсутствии — из локализованных «Browse files» / «Browse folders». Vue дополнительно перехватывает Tab, переносит фокус внутрь при открытии и восстанавливает его при закрытии; `[D]` рамка Rust не поставляет управление фокусом, поэтому хост должен сам установить и восстановить фокус.
- Полоса пути — это `<nav aria-label="Current path">`, его предки — кнопки, а текущий сегмент — `<span data-current>`; кнопка копирования пути называется «Copy path».
- Каждая строка файла — настоящая кнопка с `aria-pressed`, поэтому скринридер объявляет состояние выбора; заголовок столбца — `aria-hidden="true"`, значения идут вместе с каждой строкой.
- В Vue операции панели инструментов и переключатель макета едут на стандартных лентах иконок-групп — каждый элемент несёт `aria-label`, активный элемент макета добавляет `aria-checked`, а текст при наведении принадлежит подсказкам, а не `title`. `[D]` Панель инструментов Rust несёт только Refresh, а её фильтр по типу — нативный `<select>` с подписью «All», то есть обычный элемент формы вместо `HkSelect`.
- Приглашение к переименованию поглощает Enter и Escape, чтобы они никогда не доходили до закрытия модального окна по Escape; это приглашение есть только в Vue, поскольку диалог Rust не зеркалирует операции управления файлами.
- Ошибка загрузки — это полоса с `role="alert"` и кнопкой Retry, единственное место, где диалог объявляет о себе без смены фокуса.

## Связанные компоненты

- [HkFileField](./file-field.md) — поле со значением-записью, которое монтирует этот диалог в удалённом режиме.
- [HkFilePickerField](./file-picker-field.md) — поле пути, чей бэкенд `remote` монтирует этот диалог.
- [File Upload](./file-upload.md) — голая пунктирная коробка выбора на обеих половинах, когда цель — локальный файл.
- [HkModal](./modal.md) — рамка окна, внутри которой эту поверхность размещают обе реализации.
- [HkInput](./input.md) — обычное текстовое поле для пути, который не нужно просматривать.
- [HkSliderField](./slider-field.md) — строка в рамке из семейства полей, когда ввод диалога — числовая настройка.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**Свойства** — `FileBrowserDialog`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->

- [HkSliderField](./slider-field.md) — соседняя страница в семействе полей с такой же двусторонней поверхностью.
