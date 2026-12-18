---
title: Диалог подтверждения
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog Диалог подтверждения

`HkConfirmDialog` — это короткое подтверждение: сообщение, основной глагол и глагол закрытия, в компактной рамке 24rem, а не в полупустом модальном окне. Это тонкая композиция поверх [HkModal](./modal.md) — рамка, затемнённый фон, ловушка фокуса, пути через Escape и оверлей все принадлежат модальному окну, — а собственный контракт компонента касается того, что означает *решение*: по какому пути идёт оформление и какие из двух emit достаются вызывающему коду.

- Бери его, когда ответ бинарный, а фраза короткая: «Удалить эти 3 правила?» — глагол и закрытие.
- Бери [Modal](./modal.md), когда у поверхности есть форма, несколько полей или тело, которое пользователь должен прочитать до действия; для более длинного решения с флажком или подтверждением, набираемым вручную, модальное окно тоже подходящий хост.
- Для подтверждения, поднимаемого императивно из места вызова, которое не рендерит компоненты, используй [MessageBox](./message-box.md) — командный собрат, хостящий ту же пару кнопок.

## Импорт

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust-форма — обычная функция, `ConfirmDialog(ConfirmDialogProps { … })`. Внутри `rsx!` любое свойство можно опустить, а в закрытом состоянии ничего не рендерится. Обрати внимание на имя флага открытия на стороне Vue: этот компонент использует `open` / `update:open`, **а не** `modelValue`.

## Одно решение, две кнопки и один путь закрытия

Пара живёт в полосе подвала модального окна: **сначала основное действие**, закрытие вторым — порядок message-box, общий с остальной семьёй. Строка — чисто визуальная, поэтому она зеркалится при `dir="rtl"` без какой-либо логики переупорядочивания. Сообщение расположено выше, в теле, выровнено по вертикали относительно нижней границы в 4rem, чтобы однострочное подтверждение не выглядело сжатым.

`confirmVariant` выбирает «чернила» кнопки подтверждения: `danger` (по умолчанию — подтверждение обычно касается чего-то необратимого) или `primary`. Кнопка закрытия всегда `secondary`. Обе подписи при пустом свойстве откатываются к локализованным `hikari::confirmDialog.confirm` ("Confirm") и `hikari::confirmDialog.cancel` ("Cancel"), так что страница никогда не выпускает непереведённую пустую кнопку.

`loading` блокирует решение: ✕ исчезает (модальное окно рендерится с `closable: false`), кнопка закрытия `disabled`, а кнопка подтверждения показывает состояние занятости. Именно эта форма нужна вызывающему коду, пока он ждёт действия за подтверждением — ответить дважды нельзя.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

Обе карточки рисуют одну и ту же рамку 24rem с её строкой заголовка и парой в подвале. В снимке ни одна кнопка ничего не делает; подключи три emit на стороне Vue и два обработчика `on_*` на стороне Rust.

## Что делает оформление — и почему это никогда не пустая операция

`open` в обеих формах **принадлежит вызывающему коду**, поэтому закрытие — лишь запрос: компонент сообщает вызывающему коду о закрытии и продолжает рендериться, пока тот не запишет флаг обратно. Важно, по какому *каналу* идёт закрытие.

**[D]** Vue и Rust расходятся в том, что означает оформление окна, и поведение Vue — то, которое нужно продукту:

- **Vue** — `onModalUpdate` проверяет запрос модального окна. `true` ретранслируется как `update:open`; `false` идёт через `onCancel()`, который испускает `cancel` **и** `update:open(false)`. Так что ✕, нажатие на оверлей и Escape — всё это **отмена**: вызывающий код, ожидающий ответа, завершается, а окно опускается. Это сделано намеренно — прежнее поведение ретранслировало закрытие только как `update:open`, что оставляло диалог на экране и промис вызывающего кода в ожидании до размонтирования (инцидент 2026-09-11).
- **Rust** — закрытие через оформление маршрутизируется **внутрь, в `on_close` модального окна, который зеркало подключает к тому же обработчику, что и `on_cancel`**. Поэтому `on_cancel` срабатывает, а `on_open_change` *не* получает `false`. `ConfirmDialogProps` не предоставляет собственного `on_close`; хост, слушающий только `on_open_change`, видит ✕, который выглядит как пустая операция, пока он не начнёт обрабатывать и `on_cancel`.

`loading` честно зеркалится с обеих сторон: `closable: false` у модального окна, отключённая кнопка закрытия, кнопка подтверждения в состоянии занятости. В Vue в этом состоянии ✕ отсутствует, так что путь через оформление закрыт полностью.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

Кадр занятости: в строке заголовка нет ✕ (модальное окно рендерится незакрываемым), кнопка закрытия приглушена, а подтверждение вращается. Обе карточки — одно и то же состояние, и ни одна его не меняет — `loading` это свойство, а не то, что компонент завершает сам.

## Уже, чем кажется: что не пробрасывается

Обёртка рендерит фиксированное подмножество поверхности модального окна, и это подмножество — весь контракт: `title`, `closable` и предустановка ширины `24rem`, плюс сообщение и пара. Всё остальное у HkModal недоступно — а две реализации ещё и перестают сходиться в том, *куда* попадает пара:

- **[D] где рендерится пара.** Vue размещает пару подтверждения в слоте `footer` у HkModal (перенос 2026-11-05, тот же слот, что использует [MessageBox](./message-box.md)), поэтому кнопки сидят в подвале с границей. Rust-зеркало передаёт сообщение *и* строку `hk-confirm-dialog-actions` как дочерний элемент тела `Modal`, поэтому пара рендерится **внутри тела**, над нижним отступом рамки и без разделительной полосы. Классы идентичны (`hk-confirm-dialog`, `hk-confirm-dialog-message`, `hk-confirm-dialog-actions`, `hk-confirm-dialog-btn`), и общий стиль задаёт размеры строки в обоих случаях; различается именно полоса.
- **Рендерер кнопки.** Vue использует `HButton` (`size="md"`); Rust-зеркало использует собственный `Button` из крейта с `ButtonSize::Md`. Оба испускают один и тот же контракт классов (`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`), поэтому строка выглядит одинаково; считай это той же кнопкой, а не второй функцией.
- Ни одна форма не предоставляет `width`, `padding`, `surfaceTitle` или любые другие runtime-свойства модального окна: эти решения закрыты. Если подтверждению нужно одно из них, это уже не подтверждение — собирай его через [HkModal](./modal.md).
- `title` необязателен, и его отсутствие имеет цену. Полоса заголовка модального окна рендерится, когда есть заголовок, слот заголовка **или** `closable`, поэтому здесь заголовок есть всегда — подтверждение без заголовка рендерит полосу с **пустым `h2`** и ✕, а доступное имя у него тоже пустое. Передавай заголовок для всего, с чем встретится скринридер.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

Подтверждение только с сообщением и парой подписей по умолчанию: "Confirm" и "Cancel" приходят из i18n-бандла с обеих сторон, поэтому один и тот же фенс рендерит локализованные кнопки на любой странице. Отрендеренная Rust-разметка для этого фенса — `aria-label=""` на рамке, пустой `<h2 class="hk-modal-title"></h2>` в заголовке и пара внутри тела — и именно поэтому такой форме перед выпуском нужен `title`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**Свойства** — `ConfirmDialog`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## Доступность

- Поверхность — от модального окна: `role="dialog"`, `aria-modal="true"`, запертый цикл Tab и восстановление фокуса на открывающем элементе при закрытии. Рамка подтверждения шириной `24rem`; на сенсорных ширинах две кнопки увеличиваются до минимальной цели 44px, и каждая подстраивается под свою подпись — длинная подпись подтверждения сохраняет свои внутренние отступы, а не упирается в края.
- Доступное **имя** берётся из `aria-label` модального окна, то есть из `title`. Подтверждение без заголовка — безымянный диалог, а текст сообщения — это *содержимое*, а не имя — всегда передавай `title`.
- Основной глагол идёт первым в DOM, как в семействе message-box. `confirmVariant="danger"` — единственный сигнал, который компонент несёт сам по себе, — и он только цветовой; формулировка ("Delete", а не "OK") — задача вызывающего кода, и именно её скринридер реально произносит.
- Подписи по умолчанию локализуются через `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel`, поэтому подтверждение без переданных подписей всё равно объявляется на языке страницы; собственная подпись молча заменяет этот запасной вариант, так что переведи её на своей стороне.
- **[D]** Rust-рамка пишет `aria-label` безусловно, поэтому подтверждение без заголовка рендерит `aria-label=""`, а не опускает атрибут, как Vue. В обоих случаях диалог безымянный — различие только в том, присутствует ли атрибут.
- Пока идёт `loading`, кнопка закрытия `disabled`, а ✕ вообще не рендерится — так что диалог по-настоящему в тупике, пока вызывающий код не сбросит флаг. Убедись, что ожидаемая работа всегда завершает это состояние (`loading: false` и в случае ошибки, или закрытие диалога), иначе пользователь застрянет с клавишей Escape, которая больше не закрывает.
- **[D]** Rust-оформление доходит до `on_cancel` при закрытии с клавиатуры или через оверлей, но никогда не вызывает `on_open_change(false)`, поэтому хост, который считает `on_open_change` единственным каналом закрытия, не увидит закрытия. Для закрытия обрабатывай `on_cancel`; хост, которому нужно ещё и переключение флага открытия, не может получить этого от этого компонента — собирай диалог на самом `Modal`, если флаг должен быть авторитетным.

## Связанные компоненты

- [Modal](./modal.md) — рамка, на которой построен этот компонент, и хост для более длинных решений.
- [MessageBox](./message-box.md) — императивный собрат, хостящий ту же пару в подвале.
- [AdaptiveDialog](./adaptive-dialog.md) — диалог, адаптирующий свою оболочку, когда процесс на телефонах отличается.
- [Drawer](./drawer.md) — пристыкованная к краю поверхность вместо прерывания по центру.
- [ProgressDialog](./progress-dialog.md) — незакрываемое окно занятости, когда ответ — «подожди», а не «выбери».
