---
title: Тост
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast Тост

`HkToast` отрисовывает преходящий стек в углу: одна карточка на каждый **тип** в фиксированном столбце верхнего завершения, каждая карточка показывает одно сообщение (самое последнее, закончившее вставать на место), глиф на тип, необязательный счётчик «N msgs», необязательную встроенную кнопку действия, необязательную кнопку копирования и закрывающий ✕. Это рендерер для хранилища `useToast()` / `use_toast()`; хранилище решает, что сложено в стопку, а карточка лишь рисует это.

- Прибегай к нему, когда странице нужно что-то сказать и продолжать работу — «Saved», «Upload failed». Пуши через хранилище (`toast.success("…")`), а не монтируя карточки вручную: хранилище владеет слотом на тип, длительностями, потолком сообщений и таймерами.
- Запрос, на который нужно **ответить**, прежде чем поток продолжится, — это [BlockingToast](./blocking-toast.md) — он никогда не закрывается сам.
- Чип статуса, живущий в полосе оформления рядом с условием (загрузка в полёте, сбой апстрима), — это [PersistentToast](./persistent-toast.md); ряд таких с переполнением — [PersistentToastGroup](./persistent-toast-group.md).

## Импорт

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

Компонент Vue экспортируется как **`HToast`**; `HkToast` (и `HkToastItem`) не входят в корневой barrel, поэтому `import { HkToast } from "@celestia-island/hikari"` не разрешается — используй `HToast`. Его свойства — `teleport`, по умолчанию `true`. Форма Rust — это `Toast(ToastProps { … })`.

## Один слот на тип и как сообщения в него попадают

Пуши агрегируются по **типу**: `error`, `success`, `warning`, `info`, `loading` — не более одного слота на каждый, в порядке первого пуша. Каждый следующий пуш того же типа добавляется к списку сообщений этого слота, вплоть до `MAX_TOASTS_PER_SLOT` (5); сверх этого **самое старое сообщение отбрасывается**. Идентичный текст, отправленный дважды подряд, — это **дубликат**: он заменяет предыдущую запись вместо добавления, переиспользуя её id, и перезапускает часы закрытия. Карточка показывает `count > 1` как счётчик «N msgs», в то время как тело всё равно показывает одно сообщение за раз — самое новое, после того как его окно обмена закрылось (см. ниже).

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

Карточка TSX засевает три слота при монтировании — зелёный success, синий info и красный error — каждый со своим глифом и своими часами. Карточка Rust — **стоп-кадр**: ничего не отправлено, поэтому стек — пустой столбец. API хранилища на той стороне — `use_toast()`, копируемый дескриптор `ToastStore` с `success`, `error`, `show`, `push`, `loading`, `remove` и `slots`.

## Кнопка действия, кнопка копирования и закрывающий ✕

Встроенное действие (`action.label` + `action.onClick`, сегодня «Undo» после удаления) **принадлежит последнему пушу**: каждый пуш задаёт или сбрасывает его, поэтому обычное сообщение убирает кнопку из общего слота. Действие одноразовое, и карточка закрывается **сначала**, а обработчик запускается **вторым** — бросающий исключение обработчик не может удержать на экране закрытый тост. `copyable` — монотонное улучшение (явный `true` включает его на весь слот, и он никогда не выключается) и по умолчанию `true` только для `error` / `warning`; полезная нагрузка копирования — все сложенные сообщения, соединённые пустой строкой. ✕ всегда убирает слот.

Хост Rust сам поставляет приёмник буфера обмена: `Toast { on_copy }` — это `Callback<String>`, получающий этот соединённый текст, потому что крейт не предоставляет операции буфера обмена. Внутри `ToastItemView` тот же шов — `on_copy`.

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

Один слот, два сообщения, показано самое новое, счётчик читает «2 msgs». Карточка несёт встроенное действие, кнопку копирования и ✕ — три элемента управления в одном ряду. Карточка Vue живая: ✕ убирает из хранилища тостов — модульного синглтона, общего для страницы документации —, кнопка копирования пишет в буфер обмена, а Retry вызывает пустой колбэк. Карточка Rust — застывший кадр, её элементы управления не действуют.

## Время, ротация и отличия Rust

У каждого типа есть длительность по умолчанию: `error` / `warning` — 30 с, `success` / `info` — 3 с, `loading` — никогда (`0`); `duration` на вызов переопределяет её, а `0` означает «ждать ✕». Часы **перезапускаются при каждом пуше** в слот. Когда сложено несколько сообщений, тело меняется out-in на самое новое (окно ~150 мс) — карточка, которую ты видишь в снимке, — это один кадр этой ротации, никогда не анимация.

> **Отличия Rust, объявленные в исходнике.** Хранилище — thread-local, общий для каждого хоста `Toast`, поэтому два смонтированных хоста отрисовывают один и тот же стек; классы перехода таблицы стилей `hk-toast-enter/leave/move` и закрепление геометрии ухода не воспроизводятся (убранный слот исчезает на следующем рендере); контейнер отрисовывается на месте — работу делает `position: fixed` — и теряет ограждение наложения корня оверлея; `error` использует `MdiIcon::Alert`, а `success` — `MdiIcon::Check`, потому что у `XCircle` / эти имена рисуют lucide-овские `circle-alert` и `check`, а не пару двойников `XCircle` / `CheckCircle`, к которой прибегает Vue.

> **Числовые литералы.** Примеры пишут длительности без разделителей разрядов (`Some(30000)`), в соответствии с тем, как читаются значения по умолчанию типа (30 с для `error` / `warning`, 3 с для `success` / `info`). Это стиль, а не ограничение — литералы с группировкой вроде `Some(30_000)` — обычный Rust и собираются нормально.

> **Пробел Rust.** `Toast` / `ToastItemView` в Rust не принимают свойства icon: `ToastItemViewProps` — это `slot`, `displayed`, `on_remove`, `on_copy`. Передача `icon: …` внутри блока `rsx!` терпит неудачу с `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'`. Отрисовка самого `Toast` собирается — он монтирует контейнер thread-local хранилища и печатает то, что хранилище уже содержит (`Toast {}` отрисовывает пустой `div.hk-toast-container`), — и это честный снимок хоста, который ещё ничего не отправил.

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

Карточка TSX монтирует стек с `teleport: false` — лицо для оболочек хоста, которые владеют своим контекстом наложения, где телепортированную полосу закрасила бы собственная подложка оболочки. Карточка Rust — форма одного сообщения: одно предупреждение, кнопка копирования, без счётчика, без действия.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**Свойства** — `Toast`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**Свойства** — `ToastItemView`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## Доступность

- Каждая карточка — собственный live-регион: `role="alert"` + `aria-live="assertive"` для `error`, `role="status"` + `aria-live="polite"` для любого другого типа. Поэтому ошибки прерывают скринридер, а остальные ждут в очереди за тем, что он говорит.
- Счётчик («2 msgs») — простой текст внутри live-региона, поэтому он объявляется вместе с сообщением, рядом с которым стоит, а не как отдельное обновление.
- Элементы управления копированием и закрытием — настоящие кнопки с доступными именами из строк i18n `hikari::toast.copy` / `hikari::toast.close` (и `title` для подсказки при наведении); видимая подпись встроенного действия **и есть** его имя — Vue нарочно не добавляет `title`, чтобы подсказка никогда не повторяла кнопку.
- Span сообщения несёт `title` = полный текст, единственное средство при наведении для сообщения, обрезанного до трёх строк.
- Стек — фиксированный столбец без роли ориентира и без чего-либо фокусируемого, кроме кнопок карточек; тост никогда не забирает фокус, поэтому пользователь клавиатуры доходит до его кнопок только табуляцией в угол.

## Связанные компоненты

- [BlockingToast](./blocking-toast.md) — запрос в форме тоста, который ждёт ответа.
- [PersistentToast](./persistent-toast.md) — чип полосы оформления, который остаётся, пока держится условие.
- [PersistentToastGroup](./persistent-toast-group.md) — ряд таких чипов с переполнением «+N».
- [IconButton](./icon-button.md) — места копирования и закрытия, на которых едет карточка.
