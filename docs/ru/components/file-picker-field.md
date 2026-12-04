---
title: File Picker Field Поле выбора файла
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# File Picker Field Поле выбора файла

`HkFilePickerField` — собрат [HkFileField](./file-field.md) со значением-путём: значок папки, редактируемое текстовое поле ввода и кнопка Browse, прижатая к правому краю внутри одной коробки с рамкой, с подписью сверху и строкой сообщения снизу. Там, где поле файла отдаёт записи, это поле хранит **строку пути**, которую оператор может также ввести вручную.

- Используй его, когда значение — это местоположение, а не полезная нагрузка: корень рабочей области, каталог экспорта, путь к файлу конфигурации.
- На стороне Vue поле само никогда не открывает диалог выбора — оно просит об этом твой бэкенд. Через `backend` адресуемы три бэкенда: `hook` (хост разрешает путь), `remote` (встроенный [HkFileBrowserDialog](./file-browser-dialog.md) поверх адаптера) и `native` (средства выбора FS Access браузера). `auto` по умолчанию разрешает hook → remote → native в зависимости от того, какие свойства присутствуют.
- Для настоящего выбора файла с файловыми объектами используй [HkFileField](./file-field.md); для самого диалога — [HkFileBrowserDialog](./file-browser-dialog.md).

## Импорт

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `FilePickerField(FilePickerFieldProps { … })`. Внутри `rsx!` любое свойство можно опустить. `[D]` Зеркало сводит три бэкенда к одному каналу запроса: `backend` не зеркалируется вовсе, потому что каждому бэкенду нужно то, чего этот хост не может сделать (дождаться промиса хоста, смонтировать асинхронный адаптер, вызвать API FS Access). Что остаётся — тот же DOM: нажатие, которое просит хост открыть любой имеющийся у него диалог выбора, а `directory` сохраняется потому, что всё ещё выбирает текст заглушки и сообщает хосту, какой вид цели ему нужен.

## Каталоги-цели и введённый путь

`directory` по умолчанию равен `true` и решает две вещи: текст заглушки («Choose a folder…» или «Choose a file…») и, в удалённом бэкенде Vue, `pickDirectory` диалога. Само поле ввода — свободный текст с `spellcheck="false"`; каждое нажатие клавиши испускает всё значение. `mono` по умолчанию равен `true` и лишь публикует маркер на коробке (`.hk-file-picker-box[data-mono]`), который общая таблица стилей использует для моноширинного начертания — пути это код, поэтому он включён, пока ты его не выключишь.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

Карточка Rust — это статичный кадр: оба поля ввода показывают свой `model_value`, текст про папку стоит на первом, а пользовательская заглушка на втором перевешивает этот текст. Обрати внимание на кнопки Browse: зеркало отключает кнопку всякий раз, когда не подключён обработчик `on_browse`, а в этом фрагменте обработчик не подключён ни в одном поле, поэтому обе отрисовываются отключёнными. Это и есть документированный шлюз — кнопка вооружается, как только у хоста появляется что открыть.

## Бэкенды, шлюз Browse и диалог

В Vue нажатие Browse запускает разрешённый бэкенд: `hook` ждёт твой `pick()` и записывает разрешённую строку обратно, если она истинна; `remote` открывает [HkFileBrowserDialog](./file-browser-dialog.md) и записывает `path` подтверждённой записи; `native` вызывает `showDirectoryPicker` / `showOpenFilePicker` и может прочитать только концевое имя из дескриптора — годится для относительной цели, бесполезно для абсолютной, поэтому установщики используют hook. Закрытый нативный диалог выбора проглатывается молча.

Кнопка Browse отключена, пока поле отключено **или** разрешённый бэкенд не может работать (`canBrowse`): hook без `pick`, удалённый бэкенд без `adapter`. Зеркало сохраняет ровно этот шлюз, а роль «есть бэкенд» исполняет `on_browse`.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

Первое поле Rust — единственное, чья кнопка Browse отрисовывается вооружённой: это единственное поле с `on_browse`. Остальные два отключены по двум разным причинам, которые есть у шлюза: отсутствующий канал и отключённое поле.

## Взаимодействие

Ввод и просмотр заканчиваются одним и тем же свойством. Карточка Vue хранит путь в `ref`; хук `pick` ниже замещает настоящий диалог хоста, поэтому нажатие Browse записывает путь прямо в поле, без какого-либо диалога самого компонента.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

Канал Rust — те же две записи: `oninput` несёт весь текст поля, `on_browse` сообщает о нажатии, а хост открывает свой диалог выбора и записывает ответ обратно через `model_value`. Ничто внутри зеркала не хранит путь.

## Доступность

- Подпись — настоящий `<label>`, указывающий на поле ввода: Vue генерирует id через `useId()`, когда `id` опущен. `[D]` Зеркало пишет `for` только когда ты передаёшь `id`, поэтому передавай его всякий раз, когда подпись должна быть программно связана.
- Значок папки — декоративный элемент с `aria-hidden="true"`: он повторяет то, что уже говорят подпись и заглушка, а имя поля всё равно берётся из подписи.
- Кнопка Browse — стандартная кнопка крейта (ghost, маленькая), отрисовывающая текст i18n `hikari::filePicker.browse` («Browse…»), поэтому это достижимый с клавиатуры элемент управления в порядке Tab сразу после поля ввода; её отключённое состояние сообщает пользователю скринридера, что диалог выбора недоступен.
- `error` и `hint` делят один класс абзаца; вариант ошибки — тот, что несёт `data-error`. Ни один из них не является live-регионом — подключи свой `aria-describedby`, если сообщение должно объявляться при изменении.
- Поле ввода сохраняет `spellcheck="false"`, что не даёт браузерам подчёркивать красным пути, которые не являются словами.

## Связанные компоненты

- [HkFileField](./file-field.md) — собрат со значением-записью: файловые объекты вместо строки пути.
- [HkFileBrowserDialog](./file-browser-dialog.md) — поверхность удалённого просмотра, которую монтирует бэкенд `remote`.
- [File Upload (legacy)](./file-upload.md) — устаревшая (legacy) пунктирная зона сброса Rust вокруг нативного поля ввода файла.
- [HkInput](./input.md) — простое текстовое поле, когда значок и кнопка Browse не нужны.
- [HkSliderField](./slider-field.md) — коробка-строка с живым элементом управления внутри, для значения, которое является числом, а не путём.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Свойства** — `FilePickerField`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->

- [HkSliderField](./slider-field.md) — соседняя страница в семействе полей с такой же двусторонней поверхностью.
