---
title: File Field Поле файла
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field Поле файла

`HkFileField` — видимое поле ввода файла: подпись, блок в рамке, триггер, который говорит, что произойдёт при нажатии (глиф «файл с плюсом» плюс плейсхолдер или текущий выбор), кнопка очистки, как только что-то выбрано, строка сообщения под блоком, а в локальном режиме — собственный скрытый нативный `<input type="file">`. Хостам больше никогда не нужно рендерить голое поле выбора файла.

- `modelValue` — это список выбранных файлов, поэтому поле одинаково, разрешена одна запись или много (`multiple`). Каждая запись несёт `name`, а в удалённом режиме — удалённый `path`; запись Vue также несёт браузерный `File`, когда выбор сделан локально.
- Поле называет выбор, а не транспортирует его: Vue отдаёт тебе объекты `File`, FileUpload (legacy, см. [File Upload (legacy)](./file-upload.md)) рисует пунктирную зону нажатия/сброса, а строковый путь, который оператор может также набрать вручную, относится к [HkFilePickerField](./file-picker-field.md).
- Для дерева папок на удалённой файловой системе удалённый режим поля монтирует сам [HkFileBrowserDialog](./file-browser-dialog.md).

## Импорт

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма для Rust — обычная функция `FileField(FileFieldProps { … })`. Внутри `rsx!` можно опустить любое свойство, и значения по умолчанию для опущенных совпадают с Vue: нет выбора, `mode: FileFieldMode::Local`, `multiple: false`. Выбор управляемый с обеих сторон — Vue отправляет `update:modelValue`, зеркало вызывает `on_files` — а нажатие на триггер идёт отдельным каналом, в Rust это `on_pick`. `[D]` Заголовок про отличия говорит прямо: Vue открывает собственное средство выбора (метод `click()` нативного input или внутренне смонтированный диалог), а зеркало не может, поэтому триггер Rust только сообщает о нажатии, а хост открывает то средство выбора, которое у него есть.

## Локальный режим: нативный выбор и сводка о выборе

В режиме `local` нажатие вызывает `click()` у собственного `<input type="file">` поля, который компонент держит внутри блока. У этого input `tabindex="-1"` и `aria-hidden="true"`, поэтому вспомогательные технологии и порядок Tab никогда на нём не останавливаются; видимый триггер и есть аффорданс. Когда приходит изменение, Vue отображает `input.files` в записи (`name`, `size`, `file`), сохраняет только первую, если не указан `multiple`, и сбрасывает значение input, чтобы выбор того же файла дважды срабатывал снова.

Текст триггера — это плейсхолдер, пока ничего не выбрано, и компактная сводка после: одно имя как есть, несколько — как `first +N`. `accept` попадает прямо на нативный input — это собственный фильтр браузера, компонент ничего не фильтрует.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

Карточка Rust — статичный кадр: на ней ничего не выполняется, а текст триггера — это обычный текст текущих свойств плюс оформление панели.

Поле в пустом состоянии слева — не дефект: у статичного кадра нет события изменения, о котором можно сообщить. `[D]` В зеркале `change` нативного input сообщает поддельную строку пути, которую формирует браузер, а не список `File` — `picked_files_from_change_value` восстанавливает листовые имена (`C:\fakepath\a.csv` → `a.csv`, записи, склеенные через запятую, разбиваются) и отбрасывает размер и путь, которых не видит. Vue читает `input.files` и сохраняет и то и другое.

## Удалённые пути, состояния и строка сообщения

`mode="remote"` меняет в Vue три вещи: у триггера появляется `aria-haspopup="dialog"`, плейсхолдер переключается на текст для удалённого режима, а нажатие открывает [HkFileBrowserDialog](./file-browser-dialog.md) поверх твоего `adapter`, заранее заполненного через `quickLinks`, `initialPath` и `dialogTitle`. Событие `confirm` диалога становится новым выбором поля в виде `{ name, path, size }`, а внешняя очистка (сброс формы, записывающий `[]`) также закрывает диалог. Поле в удалённом режиме без `adapter` намеренно бездействует — нажатие ничего не делает, а не открывает диалог, который не может получить листинг.

`disabled` приглушает блок, отключает триггер и нативный input и убирает кнопку очистки. `error` делает блок красным и заменяет `hint` в строке сообщения; пустая строка для любого из них вообще не рендерит эту строку. `required` добавляет `*` к подписи и выставляет `required` на элементе управления.

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## Взаимодействие

Карточка Vue хранит выбор в `ref` и отвечает на оба канала: выбор записывает записи обратно, а кнопка очистки отправляет пустой список. Абзац под полем — это простое чтение того же ref, поэтому карточка показывает, что управляемое свойство действительно является единственным состоянием — компонент не хранит своего.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

Канал в Rust имеет ту же форму: `on_files` получает следующий выбор (нативное изменение или пустой список от кнопки очистки), а `on_pick` получает нажатие. Статичный кадр не выполняет ни то ни другое, поэтому хост Rust читает `model_value` как истину и записывает результаты обратных вызовов в собственное состояние. Писать может только один из двух: зеркало ничего не хранит, поэтому хост, игнорирующий обратный вызов, вечно показывает устаревший выбор.

Дефект исходного кода, о котором стоит знать до того, как подключать триггер: кнопка очистки в зеркале — это общий `IconButton`, который рендерит собственный `<button>`, и класс `hk-file-clear` передаётся этому внутреннему элементу. Поэтому средство очистки приходит обёрнутым (`span.hk-icon-button-icon > .hk-file-clear`), а не соседней кнопкой блока, какую рендерит Vue, так что твоё собственное правило `.hk-file-box > .hk-file-clear` на него не сработает.

Второй, поменьше: маркеры текущего состояния записываются как **значения** атрибутов, а не как голые булевы значения — рендерер пишет ключ в слот значения, поэтому разметка выглядит как `data-filled="data-filled"`, тогда как Vue пишет беззначный `data-filled`. Селекторы наличия (`[data-filled]`) совпадают в обоих случаях; правило, написанное под конкретное значение, — нет.

## Доступность

- Подпись — настоящий `<label>`, связанный с триггером: Vue генерирует id через `useId()`, когда `id` опущен, поэтому `label` плюс `for` работают сразу. `[D]` Зеркало пишет `for` только когда ты передаёшь `id` — передавай его всегда, когда подпись и её триггер должны быть программно связаны.
- Триггер — `<button type="button">`, имя которого задаёт его собственный текст (плейсхолдер или сводка о выборе), поэтому видимый текст и есть доступное имя. `aria-haspopup="dialog"` выставляется только в удалённом режиме, где нажатие действительно открывает диалог.
- Нативный input не является второй целью: `tabindex="-1"` и `aria-hidden="true"` держат его вне порядка Tab и вне дерева доступности. Пользователи клавиатуры доходят до триггера и кнопки очистки — обе обычные кнопки.
- Кнопка очистки — это `HkIconButton` с именем из ключа i18n `hikari::filePicker.fieldClear` («Clear selection»); она присутствует, только пока что-то выбрано и поле включено.
- `error` — видимый текст под блоком, а не живой регион: дополняй его собственным `aria-describedby`, если объявление должно пережить повторный рендер, и оставляй `required` на поле, чтобы требование объявлялось.

## Связанные компоненты

- [HkFilePickerField](./file-picker-field.md) — сосед по строковому пути: то же оформление вокруг набранного пути.
- [HkFileBrowserDialog](./file-browser-dialog.md) — удалённый браузер, который это поле монтирует в удалённом режиме.
- [File Upload (legacy)](./file-upload.md) — устаревшая пунктирная зона сброса Rust; в новом коде предпочитай это поле.
- [HkImagePreview](./image-preview.md) — когда выбранный файл — изображение, которое должно отображаться на месте.
- [HkInput](./input.md) — обычное текстовое поле с той же подписью и строкой сообщения.
- [HkSliderField](./slider-field.md) — другая строка в рамке из семейства полей: живой слайдер вместо файлового триггера.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**Свойства** — `FileField`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->
