---
title: Загрузка файлов
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload` во Vue и `FileUpload` в Rust — один и тот же компонент: пунктирный блок вокруг прозрачного нативного `<input type="file">` с глифом загрузки, одной строкой текста и необязательным списком выбранных имён. Блок — это область попадания, input под ним — элемент управления, и единственное поведение, которое есть у любой из половин, — это путь change: нажатие открывает средство выбора браузера, а сообщаемые имена возвращаются как сырое значение input, разбитое по запятым. Обе половины принимают одни и те же девять полей, и обе намеренно **не** обрабатывают сброс (см. "Статус и удалённый сброс").

- Когда блок должен вести себя как поле — подпись, строка сообщения, кнопка очистки, листовые имена, восстановленные из фальшивого пути средства выбора, — тянитесь к [HkFileField](./file-field.md); он покрывает тот же input настоящим хромом поля в обеих половинах.
- Когда значение — строка пути, а не файл, используйте [HkFilePickerField](./file-picker-field.md).
- Когда файл живёт в удалённой файловой системе, используйте [HkFileBrowserDialog](./file-browser-dialog.md).

## Импорт

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

Форма в Rust — обычная функция, `FileUpload(FileUploadProps { … })`, и каждое поле внутри `rsx!` можно опустить. Она не принимает `id`, не принимает `label` и не имеет строки сообщения — текст внутри блока это `uploadText` / `upload_text`, а единственные каналы отчётности — `onFiles` / `on_files` и объявленный, но неиспользуемый `onError` / `on_error`. Написание во Vue — camel-форма полей Rust: `maxSize`, `showPreview`, `uploadText`, `onFiles`, `onError`.

## Блок, обёртка и текст

Блок — это `.hk-file-upload` (пунктирная рамка 2px, отступ 2rem, центрированное содержимое) внутри `.hk-file-upload-wrapper`, который занимает всю ширину. `class` и `style` попадают на эту **обёртку**, а не на пунктирный блок, поэтому скин хоста добирается до блока через селектор потомка. Внутри — глиф загрузки, строка `uploadText` и — пока включён `showPreview` и имена записаны — одна строка `.hk-file-upload-file` на каждое имя.

`accept` — обычная строка, передаваемая прямо нативному input (по умолчанию пустая, что значит отсутствие фильтра — валидации нет ни в одной половине), а `multiple` пробрасывается в input. `maxSize` (по умолчанию 10 MB) объявлен в обеих половинах и **никогда не сравнивается**: ничто ни в одном из компонентов не измеряет файл, поэтому хост, которому нужен предел, проверяет его в своём собственном обработчике `onFiles`.

Текст по умолчанию — собственный английский литерал крейта с обеих сторон (`"Click or drag file to upload"`), а не ключ каталога, поэтому передать переведённый `uploadText` — работа вызывающей стороны, и её же суждение — должна ли фраза вообще обещать сброс.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

Карточка — статичный кадр, поэтому список предпросмотра отсутствует: имена записывает обработчик change, а снимок его никогда не запускает.

## Путь change и список предпросмотра

Прозрачный input покрывает блок — абсолютно позиционирован, `opacity: 0`, `cursor: pointer` — а видимая область под ним имеет `pointer-events: none`, поэтому нажатие в любом месте блока попадает на input и открывает средство выбора. Когда значение приходит, обе половины делают одно и то же: разбивают по запятым, обрезают каждую часть, отбрасывают пустые, сохраняют список, сообщают его через `onFiles` / `on_files` и ставят статус `Success`. Пустое значение возвращается рано — ничего не записано, ничего не сообщено.

Сообщаемые строки — ровно то, что содержало `value` у input: фальшивый путь браузера (`C:\fakepath\\…` на одних платформах, имя с префиксом каталога на других), а не листовые имена. Хост, которому нужны только имена, должен их разобрать — именно это [HkFileField](./file-field.md) делает за вас.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

Половина Rust — снимок, поэтому обработчик объявлен и никогда не вызывается; половина Vue живая, и показание меняется, когда файл выбран.

## Статус и удалённый сброс

`FileUploadStatus` имеет пять вариантов — `Idle` (по умолчанию), `Dragging`, `Uploading`, `Success` и `Error` — и каждый отображается в класс-модификатор на блоке (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Пишется только один из них: непустой change задаёт `Success`. `Dragging`, `Uploading`, `Error` и `onError` / `on_error` — объявленная поверхность, в которую **не пишет ни один путь в коде**, — и ни одна пропса состояние не открывает: флаг приватен в обеих половинах, поэтому хост не может двигать эти состояния через объявленную поверхность вовсе. Варианты и классы-модификаторы остаются ради своей устойчивой формы. Считайте их недостижимыми, пока что-нибудь ещё их не задаст.

Часть, отвечающая за сброс, намеренно отсутствует в обеих половинах, и причина этого заслуживает упоминания, потому что текст по умолчанию всё ещё обещает сброс. Раньше блок привязывал `dragover` / `dragleave` / `drop`, но браузерная обвязка направляет каждое событие `drag*` через общий канал, чья полезная нагрузка несёт только строку типа: типизированные обработчики никогда не запускались, а `DataTransfer.files` — единственный источник имён при сбросе — в этом канале вовсе нет. Восстановление одной только подсветки было отклонено, потому что зона, которая приглашает к сбросу, который она не может выполнить, обещает возможность, которую компонент не может удовлетворить, а приём сброса означал бы поглощение собственного поведения браузера по умолчанию (переход к сброшенному файлу), чтобы молча выбросить файл пользователя. Выбор файлов всё ещё работает: событие `change` у input — типизированный канал.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

С `showPreview: false` блок сохраняет только глиф и строку — эту форму и нужно использовать, когда список живёт вне компонента.

## Доступность

- Нативный `<input type="file">` — интерактивный элемент: он покрывает блок при `opacity: 0`, поэтому до него можно добраться через Tab, Enter и Space с семантикой выбора файла самого браузера.
- Ни элемента `label`, ни подписи, ни `aria-label` в разметке ни одной из половин нет. Видимый текст — это `<p>` вне input, поэтому вспомогательные технологии получают **никакого имени** для элемента управления — соедините блок со своим видимым `<label for>` или `aria-label`.
- Покрытая область — `pointer-events: none`, что удерживает нажатие на input; поэтому глиф и текст не являются отдельными целями.
- Глиф декоративен: половина Vue помечает его `aria-hidden="true"`, половина Rust передаёт тот же класс и размер в `Icon` без метки. Строки предпросмотра — простые `div` без семантики списка.
- Текст по умолчанию обещает сброс, который компонент не обрабатывает. Это проблема формулировки в той же мере, что и проблема поведения: передайте собственный `uploadText`, если обещание важно.
- Здесь нет объявления ошибки, подсказки или занятости: `onError`, варианты `Uploading` и `Error` недостижимы, и ничто не пишет `aria-live`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

### Rust

**Свойства** — `FileUpload`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Связанные компоненты

- [HkFileField](./file-field.md) — тот же input с подписью, строкой сообщения и кнопкой очистки.
- [HkFilePickerField](./file-picker-field.md) — когда значение — путь, а не файл.
- [HkFileBrowserDialog](./file-browser-dialog.md) — когда файл живёт в удалённой файловой системе.
- [HkInput](./input.md) — простое текстовое поле, когда ничего не загружается.
