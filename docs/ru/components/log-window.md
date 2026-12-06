---
title: Окно журнала
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow Окно журнала

`HkLogWindow` — просмотрщик журналов службы с вкладками: полоса вкладок над независимыми буферами строк, переключатель паузы, переключатель автопрокрутки, элемент управления копированием и элемент управления очисткой внутри прокручиваемого тела фиксированной высоты. **Строки — это свойства** — вызывающий продолжает их дописывать, — а компонент никогда не владеет буфером: очистка порождает `clearTab(key)`, чтобы хост сбросил эту вкладку, а копирование читает соединённые строки текущей вкладки.

На стороне Vue просмотрщик *это* модальное окно: он рендерит `HModal` вокруг тела и берёт `modelValue` / `title` / `width` у хоста. Форма Rust рендерит только тело и оставляет хром окна вызывающему — тело идентично, рамка нет.

- Один живой хвост без вкладок, элементов управления и модального окна — это `InfiniteTail` / [Terminal](./terminal.md) на Rust; просмотрщику журналов нужны вкладки и элементы управления.
- Терминал, который *является* поверхностью (xterm, ввод с клавиатуры, протоколы изображений), — это [HkTerminal](./terminal.md); этот компонент — просмотрщик только для чтения уже собранных строк.
- Цветная запись, которая сама себя классифицирует, — не задача этого компонента: он классифицирует только то, что рисует (см. ниже).

## Импорт

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```
`HkLogWindow` — именованный экспорт из barrel (как и устаревший псевдоним `HLogWindow`, и тип `HLogTab`). Rust-форма — обычная функция, `LogWindow(LogWindowProps { … })`; `LogTab` и `LogLevel` — имена из корня крейта, **не** входящие в prelude, тогда как `LogWindowProps` там есть.

## Вкладки, активная вкладка и класс уровня

`tabs` — упорядоченный список `{ key, title, lines }` — массивное свойство Vue, `Vec<LogTab>` в Rust. Активная вкладка во Vue — **захваченная замыканием локальная** (a `ref<string>`) с наблюдателем, который сбрасывает её на первую вкладку всякий раз, когда список её больше не содержит, и в ничто, когда список пустеет. Наблюдатель срабатывает сразу, поэтому первая вкладка активна с первого рендера. Переключение вкладок перескакивает в хвост нового буфера, потому что для того просмотрщик журналов и нужен.

Серьёзность строки выводится, а не поставляется: `levelOf` переводит строку в верхний регистр и берёт первое совпадение — `ERROR` → `error`, `WARN` → `warn`, `DEBUG` или `TRACE` → `debug`, всё остальное → `info` — и запись получает `s-log-entry s-log-entry-{level}`. Зеркало переносит тот же классификатор как `log_level_of`, в том же порядке.

**[D] зеркало добавляет фильтр.** `levels: Option<Vec<LogLevel>>` оставляет только перечисленные уровни; `None` или пустой список оставляет всё (очищенный селектор никогда не делает окно пустым). У Vue такого свойства нет — он классифицирует строку, никогда её не скрывая. Поэтому на стороне Rust отфильтрованный вид рисует меньше строк `s-log-entry`, чем держит буфер вкладки, а полезная нагрузка копирования всё равно приходит из **неотфильтрованного** буфера (`log_copy_text(active_lines)`), что честно для «скопировать эту вкладку», но полезно знать, прежде чем строить поверх этого интерфейс фильтра журнала.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```
Единственное, что эта карточка не может показать честно, — модальное окно Vue: в предпросмотре форма TSX рендерится внутри `HModal`, поэтому карточка открывается как полноценное *окно* журнала с заголовком и шириной, тогда как карточка Rust — это голый `div.s-log-viewer` высотой 180px. Одно тело, разная рамка — это первая дельта на этой странице.

## Автопрокрутка, следование и переключатель паузы

`autoscroll` — это локальный `ref(true)` во Vue и контролируемый `bool` (по умолчанию `true`) в зеркале. Это не одна и та же проводка: свойство `autoFollow` во Vue — это `autoscroll && !paused`, и его `HScrollContainer` реализует закрепление — пока пользователь остаётся у низа, вьюпорт едет за новейшей строкой, а пауза снимает закрепление. У зеркала нет движка прокрутки, поэтому оно вычисляет то же правило взведения (`log_follow_active`) и выставляет его как `data-follow="true" | "false"` на регионе прокрутки; когда `max_lines` ограничивает список, оно рисует только хвостовое окно, так что следящий просмотрщик всё равно показывает новейшие строки без какого-либо эффекта прокрутки.

`paused` на стороне Vue **может быть контролируемым**: свойство засевает локальный ref, наблюдатель ресинхронизируется с ним, а переключатель порождает `update:paused` со следующим значением и сам пишет ref. В зеркале состояние — это `paused: bool`: переключатель сообщает следующее значение через `on_pause_toggle`, и переворотом владеет вызывающий. На паузе элемент управления паузой несёт `data-active="true"`, а его title переворачивается с «Pause» на «Resume»; автопрокрутка сохраняет свой собственный `data-active`.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```
Эта пара намеренно **поставлена на паузу с обеих сторон**, чтобы снимок был стабильным, а не движущимся хвостом: карточка Rust показывает элемент управления паузой с `data-active="true"`, активную автопрокрутку и регион с `data-follow="false"` (`follow` — это `autoscroll && !paused`). Четыре вида записей видны в обеих: `s-log-entry-info`, `-debug`, `-warn` и `-error` из четырёх строк, классифицированных одним и тем же правилом первого совпадения.

## Копирование, очистка и честная обратная связь

И копирование, и очистка **отключены, когда у активной вкладки нет строк** (`disabled=""` на кнопке, в обеих формах). Копирование соединяет строки через `"\n"` и передаёт их в буфер обмена; очистка порождает ключ активной вкладки и больше ничего. Изменение числа строк заново оценивает обе кнопки, поэтому хост, очистивший свой буфер, видит их отключёнными без какой-либо дополнительной проводки.

Обратная связь копирования — место, где две формы действительно различаются, и это факт рантайма, а не выбор стиля: Vue копирует через `useClipboardWithToast(useToast())`, поэтому подсказка элемента управления копированием **никогда** не переворачивается в «Copied» — единственный сигнал это тост (двухсигнальный элемент управления копированием был отставлен намеренно). У зеркала нет API буфера обмена, поэтому `on_copy` передаёт соединённый текст хосту, а лицо остаётся неизменным. Rust-хост, которому нужна обратная связь, рендерит `ToastComponent` семейства и показывает результат сам.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```
Первая вкладка пуста намеренно. В карточке Rust активна первая вкладка, поэтому копирование и очистка выходят `disabled=""`, а регион прокрутки рендерит `div.s-log-empty` с «No log lines yet»; в карточке TSX то же состояние достижимо нажатием вкладки «worker». Выбор второй вкладки снова включает оба элемента управления и рисует две строки `s-log-entry-info`.

Ещё две дельты, о которых стоит сказать:

- **`model_value` распоряжается всем компонентом.** Зеркало возвращает пустой узел, когда `model_value` ложно, что соответствует «окна нет на экране». Во Vue этот шлюз — `HModal` со своим `modelValue`, поэтому *тело* всё ещё существует в дереве, пока модальное окно закрыто; ранний возврат зеркала — более строгое прочтение.
- **Значки.** Vue использует Pause / Play / ScrollText / Copy / Eraser из Lucide; зеркало отображает их на `MdiIcon::{Pause, Play, List, ContentCopy, Close}`, потому что минимальный набор не поставляет глифа scroll-text или ластика. Поэтому кнопка автопрокрутки носит глиф списка, а кнопка очистки — ✕: те же позиции, те же title, разные картинки.


<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**Свойства** — `LogWindow`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->
## Доступность

- На стороне Vue регион прокрутки — это именованный `region`: `HScrollContainer` получает `scrollRole="region"` и `scrollLabel`, по умолчанию равный заголовку окна («Logs»), поэтому тело журнала достижимо навигацией по ориентирам и объявляется по имени. `div.s-log-viewer-scroll` зеркала несёт состояние следования как `data-follow`, но **без роли и без имени** — пользователь клавиатуры или скринридера встречает там безымянный блок переполнения. Хостам, которым нужен паритет, стоит обернуть вывод зеркала в подписанный регион.
- Четыре триггера вкладок — простые элементы `<button>` с видимым заголовком как единственным текстом — нет ни `role="tablist"`, ни `role="tab"`, ни `aria-selected`, ни `aria-controls`. Активная вкладка помечена только `data-active="true"`, чего вспомогательные технологии не видят. Пользователь скринридера может нажать каждую вкладку, но не узнаёт, какая текущая; поместите имя активной вкладки в окружающий заголовок или добавьте `aria-pressed` в управляемую CSS хоста разметку, если это различие важно.
- Подписи к паузе, автопрокрутке, копированию и очистке — кнопки только со значком: каждая несёт `title` («Pause» / «Resume», «Autoscroll», «Copy», «Clear»), а глиф внутри — деталь рендеринга. `title` объявляется как описание, а не как имя, и на сенсорных устройствах он не выставляется, — эти четыре — самые слабые имена в компоненте. Их ключи i18n — `hikari::log.*` во Vue и `components.hk.log_window.*` в зеркале, с одинаковыми английскими откатами.
- Отключённое состояние копирования и очистки — настоящий атрибут `disabled`, поэтому оба пропускаются порядком Tab и объявляются недоступными, а не молча ничего не делают.
- Переключение вкладок никуда не двигает фокус и ничего не объявляет: строки нового буфера просто появляются. Если хосту нужно объявить изменение, обновление live region принадлежит хосту.
- Пустое состояние — текст в регионе прокрутки («No log lines yet»), поэтому пустая вкладка читается как пустая, а не как сломанный виджет.

## Связанные компоненты

- [Terminal](./terminal.md) — интерактивная поверхность xterm, для потоков, которым нужен ввод с клавиатуры и обработка escape-последовательностей, а не список собранных строк.
