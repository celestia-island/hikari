---
title: PersistentToast Постоянный чип статуса
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast Постоянный чип статуса

`HkPersistentToast` — постоянный чип статуса для полос хрома: значок тона (или спиннер) плюс подпись, которая обрезается, а не переносится, необязательный ✕ рядом и — когда есть слот `detail` — богатая карточка, открывающаяся под чипом при наведении или фокусе и прикрепляемая щелчком. Он никогда не закрывается сам: хост монтирует его, пока держится условие (загрузка в полёте, сбой выше по течению), и размонтирует, когда условие уходит.

- Обращайтесь к нему, когда статус принадлежит **полосе**, а не содержимому страницы, — чип загрузки в заголовке окна, индикатор неисправности в полосе статуса, — и подробности заслуживают большего, чем подсказка.
- Транзиентное сообщение, которое должно исчезать само, — [Toast](./toast.md); вопрос, которого ждёт поток, — [BlockingToast](./blocking-toast.md); ряд таких чипов с переполнением «+N» — [PersistentToastGroup](./persistent-toast-group.md).
- Без слота `detail` чип — простой `span`: текст статуса со значком, не на что навести, нечего фокусировать.

## Импорт

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```
Компонент Vue экспортируется под двумя именами — устаревшим `HPersistentToast` и `HkPersistentToast`; импортируйте написание с `Hk`. Rust-форма — `PersistentToast(PersistentToastProps { … })`.

Вне блока чип вызывается напрямую — `PersistentToast(PersistentToastProps { … })`. Внутри блока `rsx!` `PersistentToast { … }` компилируется, только когда не передан `detail`: карточка открывается, когда указатель доходит до чипа, а этот путь вызывает `use_portal()`, который через `expect()` требует `PortalProvider` выше чипа. Поэтому блок без провайдера падает во время выполнения с `called `Option::unwrap()` on a `None` value` (место паники — `use_context::<PortalContext>().expect("PortalContext not found")`).

## Тона, подпись и ✕

Vue объявляет пять тонов; Rust объявляет четыре — `loading` рендерит CSS-спиннер таблицы стилей, `warning` / `error` — треугольник предупреждения, `info` — глиф информации. Подпись обрезается и никогда не переносится — чип это хром, и длинный текст не должен перекомпоновывать заголовок окна. `iconOnly` вовсе убирает span подписи и переносит подпись в доступное имя чипа — для узких полос. `dismissible` рендерит ✕ как **соседнюю** кнопку чипа, никогда дочернюю (кнопка внутри кнопки — мёртвая разметка), и порождает `dismiss`.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```
Одни и те же четыре чипа в обеих карточках: спиннер, два глифа информации, треугольник предупреждения — и ✕ на двух закрываемых. Нажмите ✕ в карточке TSX, и с чипом ничего не произойдёт: закрытие — решение **хоста** (`dismiss` говорит ему, что пользователь попросил), а у страницы документации хоста нет.

## Карточка деталей: наведение, прикрепление, Escape

Со слотом `detail` чип становится **кнопкой**. Наведение на него в течение `openDelay` (150 ms) или фокус открывает карточку, привязанную под чипом с выравниванием по концу; перенос указателя на карточку отменяет таймер закрытия, уход с неё заново взводит `closeGrace` (250 ms). Щелчок **прикрепляет** карточку: прикреплённая карточка игнорирует уход указателя и закрывается только своим Escape, щелчком по чипу или кликом вне. Обёртка несёт `role="status"` + `aria-live="polite"`, поэтому смена подписи объявляется, не отбирая фокус, — то свойство, на которое рассчитывает чип загрузки в заголовке окна.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```
Обе карточки показывают **закрытое** лицо — чип со своим ✕, — потому что открытое состояние карточки это взаимодействие, а не разметка: наведите или щёлкните чип в TSX, чтобы увидеть карточку, и эта карточка рендерится из слота `detail`. Карточка Rust держит свой `detail` в том же документе; снимок открыть его не может.

> **Дельты Rust, заявленные в исходниках.** Зеркало позиционирует карточку через CSS, а не через чтение раскладки: обёртка `position: relative`, а карточка `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`, поэтому выровненный по концу промежуток в 6 px выживает без `getBoundingClientRect`, а прижатие к вьюпорту на 8 px и слушатель изменения размера исчезли. Карточка остаётся внутри обёртки чипа, а не телепортируется в оверлейный корень, что вкладывает `div` в `span` обёртки. **Шва слушателей уровня документа нет**, поэтому прикреплённая карточка закрывается щелчком по чипу, Escape, пока чип в фокусе, или уходом фокуса с чипа — но не кликом вне. Карточка сохраняет класс `hii-dropdown-content` из Vue, но не стеклянную поверхность, которую он называет (та таблица стилей на стороне Vue), поэтому она рисуется только с геометрией этой таблицы. И глиф чипа не может нести `aria-hidden` так, как это делает svg lucide.

> **Пробелы Rust.** Строки `rsx!`, задающие только поля `.to_string()`/перечисления (чипы выше и ниже), собираются; строка, ещё и передающая `detail:`, компилируется, но её карточка недостижима, если над чипом не сидит `PortalProvider`. У `PersistentToastTone` нет варианта `Success` — у vue-шного `tone="success"` (галочка и правило `hk-persistent-toast--success` в таблице стилей) нет Rust-близнеца, поэтому чип успеха рисуется там через `Info`. Состояние взаимодействия живёт в реестре уровня модуля, ключеванном `instance_key` (с откатом к `tone|label`), потому что сигнал на рендер сбрасывал бы именно то состояние, которое вызвало рендер. Два чипа в одной полосе с одинаковым тоном **и** подписью делят своё открытое/прикреплённое состояние, а чип, чья подпись меняется при открытой карточке, теряет это открытое состояние — передавайте `instance_key`, когда такое возможно. У `PersistentToast` ещё и нет аналога `icon_only`: `iconOnly` — свойство только для Vue.

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```
Два чипа с одинаковыми тоном и подписью, разделённые `instance_key`, — без него наведение на первый открыло бы обе карточки. У Vue такого шва нет, потому что каждый чип владеет собственным экземпляром компонента.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `dismiss` | — |

### Rust

**Свойства** — `PersistentToast`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->
## Доступность

- Обёртка — live region (`role="status"`, `aria-live="polite"`): подпись, меняющаяся, пока чип сидит в полосе, объявляется один раз, вежливо и без переноса фокуса.
- Интерактивный чип — настоящая `button` с `aria-expanded`, `aria-haspopup` и `aria-controls`, указывающим на id карточки, поэтому заявлены и вид элемента управления, и открытое состояние, и поповер, которым он владеет. Неинтерактивный чип — `span`, правильно не фокусируемый.
- В режиме `iconOnly` подпись переезжает в `aria-label`, поэтому чип сохраняет имя, показывая только свой глиф.
- ✕ — соседняя кнопка-значок с именем i18n `Dismiss`; карточка — `role="group"`, чьё имя `detailLabel` (когда он дан), — группа, а не диалог, потому что она никогда не ловит взаимодействие.
- Карточка открывается наведением **и** фокусом, а щелчок её прикрепляет, поэтому пользователи клавиатуры и касания получают ту же карточку, что и мышиный пользователь.
- Глиф тона декоративен; смысл несёт подпись. Не полагайтесь на один тон: говорите в подписи, в чём условие.

## Связанные компоненты

- [PersistentToastGroup](./persistent-toast-group.md) — ряд этих чипов с переполнением «+N».
- [Toast](./toast.md) — транзиентный стек для сообщений, которые убирают себя сами.
- [BlockingToast](./blocking-toast.md) — запрос, ждущий ответа.
- [IconButton](./icon-button.md) — ghost-✕, на котором едет закрытие.
