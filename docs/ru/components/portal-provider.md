---
title: PortalProvider Провайдер порталов
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider Провайдер порталов

`PortalProvider` — слой порталов Rust: он владеет процессом укладки плавающих записей (выпадающие списки, тосты, подсказки) над страницей и рендерит их через `PortalRender` — участника, который рисует по одному слою на запись. Это провайдерская половина API-поверхности, предшествовавшей зеркалированным компонентам поповеров, и именно её читает `use_portal()` — через неё до корня оверлея дотягиваются несколько более старых виджетов (в том числе выпадающий список подсказок поиска).

У `PortalRender` нет собственной страницы: это рендерер, который `PortalProvider` монтирует в конце своего вывода, и единственный способ хосту собрать его напрямую — явным `Signal<Vec<PortalEntry>>` (см. «Рендеринг записей» ниже).

- Прибегай к нему только с **устаревшей** поверхности Rust, чей собственный код попапов уже вызывает `use_portal()`. Новому коду поповеров следует использовать зеркалированные компоненты ([Popover](./popover.md), [Menu](./menu.md), [Tooltip](./tooltip.md)), которые несут собственное наслоение.
- Провайдер — это **хост** слоя: он публикует контекст, открывает фиксированный корень и рендерит то, что в него вытолкнули. Он не позиционирует выпадающие списки, не размещает подсказки и не стилизует карточки сам — это делают рендереры записей у `PortalRender`.
- Модальные поверхности больше **не** являются записями портала: устаревшие варианты `PortalEntry::Modal` / `Popover` были выведены из употребления вместе с зеркалированными семействами `Modal` / `Popover`. Остались три вида записей: `Dropdown`, `Toast`, `Tooltip`.

## Импорт

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

**На этой стороне нет компонента Vue**: `packages/vue/src` не поставляет `HkPortalProvider`. Во Vue портал — дело самого рантайма (каждый поповер, тост или подсказка телепортирует себя в корень оверлея — `ensureOverlayRoot()` — и регистрирует свою полосу в `usePopupManager()`); монтировать нечего, поэтому это страница только для Rust.

`PortalRender` доступен как `hikari_components::portal::render::PortalRender` и через корневой barrel `use hikari_components::*` (он живёт в `pub mod render`), тогда как prelude его **не** несёт; `PortalContext` реэкспортируется из `hikari_components::portal` явно.

## Что делает провайдер

Он создаёт один список записей (`Signal<Vec<PortalEntry>>`), публикует его как `PortalContext` — `entries`, `add_entry`, `remove_entry`, `clear_all` — и рендерит своих потомков, а следом `PortalRender`, привязанный к тому же списку. `use_portal()` читает этот контекст и клонирует дескриптор, поэтому виджет может добавить запись (`portal.add_entry.call(entry)` — вызывай поле `Callback`, а не структуру), убрать одну (`portal.remove_entry.call(id)`) или стереть слой (`portal.clear_all.call(())`).

Порядок записей — это порядок рендера, и он же порядок наложения слоёв: `PortalRender` нумерует записи `10000 + index` внутри фиксированного корня с `z-index: 9999`. `remove_entry` сохраняет всё, чей id отличается от заданного; `clear_all` опустошает список.

> **Дефект исходного кода — ни один символ провайдера не доступен из `rsx!`.** `PortalProvider` объявлен как `pub fn PortalProvider(children: Element) -> Element` — компонент **без** структуры свойств `#[define_props]`, — а `PortalRender` принимает инлайновые параметры `#[props(default)]`, а не именованный тип свойств. Внутри блока `rsx!` обе терпят неудачу с одной и той же ошибкой макроса:

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

Оба были опробованы в живом примере этого документационного рабочего пространства, и оба провалились на этапе компиляции (бинарник не был создан): `rsx!` ищет структуру `<Name>Props`, которую сгенерировал бы макрос, а ни одна из функций её не объявляет. `PortalProvider` нельзя вызвать и напрямую — его параметр — голый `Element`, тогда как макрос переписал вызываемую форму в структуру свойств, которой не существует, поэтому `PortalProvider(children_element)` падает с несовпадением типов, а `PortalProvider(PortalProviderProps { … })` — с ошибкой об отсутствующей структуре. `PortalRender` — единственный, у кого действительно есть прямая форма: `PortalRender(Some(signal))` компилируется вне блока `rsx!`. Ни один из них не может быть телом фрагмента, поэтому на странице нет живого примера Rust; считай фрагменты ниже формами мест вызова.

## Рендеринг записей

`PortalRender` принимает `entries: Option<Signal<Vec<PortalEntry>>>` (по умолчанию `None`, что не рендерит вообще ничего — ни корня, ни `div`) и отображает каждую запись в один из трёх рендереров:

- **`Dropdown`** — оверлей с `position: fixed`, покрывающий вьюпорт, `pointer-events: auto`, с затемнённым или прозрачным лицом оверлея таблицы стилей (`mask_mode`), затем поверхность выпадающего списка, размещённая по `strategy` записи: `Fixed(x, y)` роняет её по этим координатам, `TriggerBased { placement }` вычисляет из `trigger_rect`, `MouseBased` тоже попадает на путь `TriggerBased`. Клик по оверлею закрывает запись; при `close_on_select` клик по `.hk-menu-item` внутри тоже её закрывает.
- **Запись `Toast`** — рамка с `position: fixed` (`hk-toast`), прикреплённая к одной из шести позиций через `position` (`TopLeft` … `BottomRight`, по умолчанию `BottomRight`), в 16 px от края вьюпорта.
- **Запись `Tooltip`** — пузырь, размещённый по `trigger_rect` и `placement` (все 12 направлений), зажатый на 8 px внутрь вьюпорта, с необязательным элементом стрелки.

Записи анимируются в две фазы — `Appearing` → `Visible` через request-animation-frame и `Disappearing` → удаление через 200 ms, — поэтому поверхность, которая открывается и закрывается с движением, не удаляется резко. На не-wasm хосте ветвь анимации выкомпилирована, и запись рендерится в целевом состоянии; `use_animated_portal_entry` к тому же журналирует каждую фазу — поэтому зеркала в других местах этот слой не используют.

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## Виды записей

`PortalEntry` — входной контракт; три варианта несут то, что нужно каждому рендереру.

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }` — `trigger_rect` это `(x, y, width, height)` в координатах вьюпорта, `children: Element`.
- `Toast { id, position, children }` — `position` это `ToastPosition`, а `children` — это `Element`.
- `Tooltip { id, trigger_rect, placement, content, arrow }` — `content` это **`String`**, поэтому подсказка через этот слой по построению — простой текст.

`PortalContext` содержит только `entries`, `add_entry`, `remove_entry` и `clear_all` — **никаких** помощников `add_toast` / `add_dropdown` / `add_tooltip` нет. Каждое добавление вызывающий код собирает сам как один из трёх вариантов `PortalEntry`.

`generate_portal_id()` выдаёт уникальные в пределах процесса id (`portal-0`, `portal-1`, …) из `PORTAL_ID_COUNTER`, поэтому хосту, который добавляет записи, не нужно изобретать ключи.

<!-- api:start -->
## API

### Rust

**Свойства** — `PortalProvider`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**Свойства** — `PortalRender`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## Доступность

- Корень портала — фиксированный `div` с `pointer-events: none` и `z-index: 9999`; он не добавляет ни роли, ни ориентира, ни имени, поэтому ничто внутри не объявляется иначе от того, что это портал.
- Фокус не управляется. Добавление записи выпадающего списка или тоста не перемещает фокус, не запирает его и не возвращает при удалении — хост, которому нужен цикл фокуса (контракт «открыто отсюда, закрытие возвращает туда»), должен реализовать его вокруг самой записи.
- Оверлей `Dropdown` закрывается по клику, но не является диалогом: ни `role="dialog"`, ни `aria-modal`, ни обработки Escape. Поэтому выпадающий список портала не объявляет себя модальным для вспомогательных технологий.
- Запись-подсказка размещает пузырь, но не прикрепляет к триггеру `aria-describedby` и не даёт содержимому `role="tooltip"`; пользователь скринридера не слышит от неё ничего. Передай ту же фразу через настоящий [Tooltip](./tooltip.md), когда текст несущий.
- Рендерер записи тоста — приватный `ToastPortalEntry` (её рамка — `div.hk-toast`); он не является публичным компонентом, поэтому ни один хост не собирает его напрямую, и живой регион должен приходить из содержимого тоста внутри неё.
- Escape, блокировка прокрутки и возврат фокуса целиком принадлежат хосту: слой никогда не читает ввод с клавиатуры.

## Связанные компоненты

- [Popover](./popover.md) — зеркалированный привязанный слой, который должен использовать новый код.
- [Tooltip](./tooltip.md) — привязанный пузырь по наведению с собственным наслоением.
- [Menu](./menu.md) — семейство выпадающих списков, до которого существовала запись `Dropdown`.
- [Toast](./toast.md) — угловой стек на компонентной стороне истории тостов.
