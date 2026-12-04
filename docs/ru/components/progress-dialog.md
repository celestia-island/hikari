---
title: ProgressDialog Диалог прогресса
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog Диалог прогресса

`HkProgressDialog` — **синглтонное** окно задачи: одна глобальная поверхность, открываемая вызовом службы, а не свойством, показывающая заголовок, либо детерминированную полосу, либо неопределённый спиннер, и прокручиваемый хвост журнала. Он рендерится поверх [HkModal](./modal.md) с `closable: false` — задача, которую пользователь не может закрыть нажатием Escape на полпути.

- Обращайтесь к нему, когда длинная операция сообщает о прогрессе словами, а не только процентами: импорт, сборка, миграция, пакетная загрузка.
- В приложении есть ровно **один** такой. В этом и смысл: вызывающий не рендерит компонент, он вызывает `showProgressDialog({ title })` и получает ручку, чтобы вливать строки и значения. Две параллельные задачи дрались бы за одну поверхность, поэтому ставьте их в очередь или дайте второй собственное тело.
- Для небольшого встроенного индикатора используйте саму полосу — [ProgressBar](./progress-bar.md) — или [Spinner](./spinner.md). Для модального окна, которое пользователь *может* закрыть, используйте [Modal](./modal.md).

## Импорт

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```
Две реализации экспортируются по-разному, и это самое важное, что нужно знать перед написанием кода по этой странице:

- **Vue** экспортирует компонент поверхности (`HkProgressDialog`) из barrel пакета, но служба — `showProgressDialog`, `useProgressDialog` и тип `ProgressDialogHandle` — **не** реэкспортируется из `@celestia-island/hikari`; она достижима только через подпуть пакета `./composables/*`, как в импорте выше.
- **Rust** экспортирует и компонент (`ProgressDialog`), и всю службу (`show_progress_dialog`, `use_progress_dialog`, `ProgressDialogHandle`, `ProgressDialogState`, `MAX_LOG_LINES`) из корня крейта, поэтому обычный глоб подхватывает всё.

Rust-`ProgressDialog` — исключение из правила этого семейства «любое свойство можно опустить»: **он вовсе не принимает свойств.** Всё, что он рендерит, приходит из хранилища-синглтона, поэтому блок Rust не может нарисовать открытое окно, передав аргументы, — пример ниже должен сначала открыть хранилище.

## Одно хранилище, три глагола

`showProgressDialog({ title })` (Rust: `show_progress_dialog(title)`) создаёт или **сбрасывает** хранилище — заголовок задан, журнал очищен, `value` обратно `null`, `max` обратно `100`, `open` истинно — и возвращает ручку. У ручки ровно три глагола с обеих сторон:

- `log(line)` добавляет одну строку. После 200 строк голова обрезается (`MAX_LOG_LINES` во Vue, публичная `MAX_LOG_LINES` в Rust), поэтому болтливая задача не растит DOM без предела.
- `setProgress(done, total?)` задаёт значение и, когда дан итог, знаменатель. Отсутствующий итог сохраняет предыдущий `max` — то же правило с обеих сторон.
- `close()` переключает `open` в false.

**Каждый вызов `showProgressDialog` сбрасывает всё хранилище**, а не только заголовок: журнал очищается, а прогресс возвращается к неопределённому. Поэтому двухэтапная задача, желающая сохранить более ранние строки, должна переиспользовать первую ручку, а не открывать вторую. Хранилище одно на приложение, поэтому второй вызывающий, открывающий его посреди задачи, молча занимает окно первого.

Пока `value` равно `null`, тело показывает центрированный спиннер; как только `setProgress` отработал, оно показывает небольшую полосу прогресса с подписью процента. Журналы под индикатором сидят в `.s-progress-dialog-log`, моноширинной панели, и рендерятся вовсе только когда есть хотя бы одна строка.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```
Обе карточки показывают одно и то же окно: заголовок, полоса 42/120 с подписью и две строки журнала. Свойств для передачи нет — поверхность читает синглтон, поэтому состояние нужно сначала засеять.

## Журнал, прокрутка и две формы

Панель журнала **не** является собственным регионом прокрутки. Она растёт без предела внутри прокручиваемого тела модального окна, которое и есть единственная полоса прокрутки окна (аудит от 2026-09-08 убрал вложенную полосу, которую панель раньше несла). Затем Vue держит новейшую строку видимой, прокручивая это окно к низу всякий раз, когда приходит строка. Этому следящему наблюдателю нужно измерение DOM, и зеркало Rust его опускает: журнал просто растёт, а прокрутка — дело хоста.

`close()` — единственный способ, которым окно уходит, потому что модальное окно рендерится с `closable: false`, а обработчик `update:modelValue` компонента намеренно пуст. У этого одно следствие, которое вызывающий обязан учесть: **✕ никогда не рендерится, и ни Escape, ни нажатие на оверлей окно не закрывают.** Если задача может зависнуть, дайте пользователю другой выход — кнопку отмены на окружающей странице, сторожевой таймер, вызывающий `close()`.

**[D]** `use_progress_dialog()` (Rust) / `useProgressDialog()` (Vue) обе возвращают сырое хранилище, а не копию, — в Rust `Signal<ProgressDialogState>`; каждый вызов возвращает клон той же ручки, поэтому два компонента, читающие её, видят одно состояние. Во Vue хранилище — `reactive`-объект, поэтому компонент, читающий `state.logs`, перерендеривается по мере прихода строк; в Rust чтение — снимок, взятый при рендере `ProgressDialog`, а хост перерендеривается по изменению сигнала.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```
Ветвь без определённого прогресса: без вызова `setProgress` окно показывает спиннер и журнал, что и есть верная форма для задачи, не могущей сообщить процент.

## Что только для Vue и что зеркало опускает

- **Заголовок, ширина, закрываемость.** Обе формы закрепляют один и тот же хром: `closable: false` и ширину `30rem`. Ни то ни другое не настраивается, поэтому задача с длинным заголовком обрезается, а не расширяет окно.
- **Слежение.** Vue прокручивает окно к новейшей строке при каждом добавлении; у зеркала Rust нет прохода измерения, поэтому его журнал просто растёт, а прокручивает хост.
- **Регистрация в рантайме.** Служба Vue сообщает о себе в реестр рантайма (`readHkRuntime("progressDialog")`) при первом использовании, поэтому живое дерево диалога можно осмотреть; у хранилища Rust аналога нет.
- **Ни `afterLeave`, ни защиты «назад».** Поверхность не выставляет события ухода ни с одной стороны. Модальное окно Vue положило бы запись истории для жеста «назад», но защита заперта на `closable`, который здесь `false`, поэтому окно никогда не поглощает нажатие «назад»; у рамки Rust нет ни того ни другого.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```
Задача, у которой есть только число шагов: `setProgress(0, 3)` фиксирует знаменатель заранее, поэтому каждый последующий вызов `setProgress(n)` без итога держит полосу из трёх частей и двигает только заливку.

<!-- api:start -->
## API

### Vue

### Rust

**Свойства** — `ProgressDialog`

<!-- api:end -->
Две таблицы выше пусты намеренно: обе формы здесь читаются как бессвойственные, и сгенерированный
блок говорит об этом, печатая только заголовки. **`ProgressDialog` не объявляет вовсе никаких свойств** — ни даже пустой структуры, — и поверхность Vue тоже не объявляет ни одного. Весь их контракт — служба-синглтон и её ручка, описанные в разделе «Одно хранилище, три глагола»; поведение `setProgress` / `close` при закрытии — единственный API, который есть у этих двух компонентов.

## Доступность

- Окно — это `role="dialog"` модального окна с `aria-modal="true"`, и оно **названо**: заголовок хранилища доходит и до `aria-label` рамки, и до её видимого заголовка, поэтому отрендеренная разметка несёт `aria-label="<title>"` (проверено по собранному снимку). Заголовок — единственное имя, которое есть; задача, нуждающаяся в большем контексте, принадлежит строкам журнала.
- Ничто здесь не является live region. Ни `log()`, ни `setProgress()` ничего не объявляют вспомогательным технологиям, поэтому слепой пользователь узнаёт о прогрессе, только перейдя в диалог. Страница, которой нужен озвученный прогресс, должна зеркалировать состояние ручки в собственную строку состояния `aria-live="polite"` — для этого хранилище и читаемо.
- **Аффорданса закрытия нет**: ни ✕, ни Escape, ни нажатия на оверлей. Это верно для задачи, обязанной завершиться, но значит, что аварийным выходом владеет вызывающий. Всегда сочетайте окно прогресса с путём отмены (кнопка на окружающей странице, тайм-аут, вызывающий `close()`), иначе зависшая задача оставляет пользователю окно, из которого он не может выйти.
- Панель журнала моноширинна и проста: каждая запись — голый `<li>` без роли и собственной стилизации, поэтому строка, говорящая «failed» или «skipped», читается как обычный текст внутри диалога. Всё, о чём пользователю нужно *сказать*, а не дать найти, должно идти через строку состояния ниже, а не через цвет или позицию в хвосте.
- Поверхность Rust не принимает свойств и не рендерит ничего, пока хранилище закрыто, поэтому хост, монтирующий её один раз в корне приложения и управляющий ею только через `show_progress_dialog`, точно соответствует контракту Vue.

## Связанные компоненты

- [Modal](./modal.md) — рамка, на которой сидит это окно, и выбор, когда пользователь должен иметь возможность закрыть.
- [ProgressBar](./progress-bar.md) — дорожка внутри этого окна и встроенный индикатор для всего меньшего.
- [Spinner](./spinner.md) — неопределённое состояние, показываемое задачей до первого измерения.
- [ConfirmDialog](./confirm-dialog.md) — решение, которое обычно *начинает* такую задачу.
- [Toast](./toast.md) — короткоживущее уведомление о задаче, завершившейся, пока пользователь был в другом месте.
