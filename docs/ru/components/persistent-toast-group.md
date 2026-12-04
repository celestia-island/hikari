---
title: PersistentToastGroup Группа постоянных чипов
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup Группа постоянных чипов

`HkPersistentToastGroup` — ряд чипов [PersistentToast](./persistent-toast.md) в полосе хрома: он рендерит первые `maxVisible` дочерних элементов в порядке вызывающего и складывает остальные в пассивный счётчик «+N». Он не владеет ни состоянием, ни таймером — каждый чип держит свою карточку деталей и свою жизнь.

- Обращайтесь к нему, когда у полосы хватает места на один-два чипа статуса, а страница может нести больше условий сразу (три загрузки в работе, несколько сбоев выше по течению).
- Счётчик переполнения — **пассивный текст**: это не кнопка, и он ничего не открывает. Хост, которому нужны скрытые чипы, кладёт их куда-то ещё (поповер статуса, страница деталей) — группа этого не сделает.
- Один чип без переполнения — простой [PersistentToast](./persistent-toast.md); эта обёртка окупает себя, только когда счёт может превысить бюджет.

## Импорт

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```
Компонент Vue экспортируется как `HkPersistentToastGroup`, а также как `HPersistentToastGroup`. Rust-форма — `PersistentToastGroup(PersistentToastGroupProps { … })`.

Чип внутри группы, несущий карточку `detail`, паникует вне `PortalProvider`: путь открытия карточки вызывает `use_portal()`, который через `expect()` требует контекст провайдера. Блоки здесь показывают чипы без карточки. Дайте интерактивному чипу предка-провайдера: в настоящем хосте провайдер монтируется один раз в корне — `PortalProvider` один раз в корне, — поэтому любой чип под ним наследует контекст в настоящем коде. У этого провайдера нет структуры свойств, которую можно было бы написать в блоке здесь (см. [PortalProvider](./portal-provider.md)).

## Срез и счётчик

`maxVisible` по умолчанию равно `3`. Разделение — однострочная арифметика: `visible = children.slice(0, Math.max(0, props.maxVisible))`, `extra = children.length - visible.length`, и счётчик рендерится, только когда `extra > 0`. Бюджет `0` скрывает каждый чип и считает их все. Скрытые дочерние элементы **размонтируются**, а не просто прячутся: их карточки при наведении и таймеры — их собственное состояние и умирают вместе с vnode, поэтому чип, заново вошедший в окно, начинает заново.

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```
Три чипа, бюджет два: обе карточки показывают чип загрузки, чип предупреждения и **+1**. Третьего чипа нет в документе — его карточка никогда не могла бы открыться, поэтому наводить не на что.

## Что зеркало скопировать не может

> **Дельты Rust, заявленные в исходниках.** Vue берёт vnode слота по умолчанию; у компонента Rust слота нет, поэтому чипы приходят как `items: Vec<Element>`. Это изменение видно в двух местах: группа не может заглянуть в дочерний элемент, чтобы прочитать или переписать его, а пустой элемент всё равно **считается** в переполнении — Vue отфильтровывает vnode-комментарии до нарезки, поэтому передавайте только настоящие чипы. Другая половина «размонтирования» (снос экземпляра скрытого чипа) тоже исчезает, потому что здесь срез и есть всё вытеснение.

Сторона Rust ещё и экспортирует арифметику как `persistent_toast_group_split(total, max_visible) -> (usize, usize)` и бюджет по умолчанию как `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`, поэтому хост, которому нужны те же числа для своей вёрстки, может их спросить, а не выводить заново. Значение по умолчанию во Vue читается только из объявления свойства.

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```
Два чипа внутри бюджета по умолчанию в три: без счётчика, только значки и подписи. Карточка Rust — тот же кадр, что рендерит карточка Vue, — группа не добавляет собственного хрома сверх `span.hk-persistent-toast-group`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**Свойства** — `PersistentToastGroup`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->
## Доступность

- Сама группа не несёт ни роли, ни live region: это layout-`span`. Каждый чип сохраняет собственные `role="status"` + `aria-live="polite"`, поэтому смена подписи на видимом чипе всё равно объявляется один раз.
- Счётчик «+N» — простой текст, и он **не** объявляется как обновление: чип, уходящий в переполнение, меняет счётчик молча. Если счёт важен, положите его в собственный текст полосы или в live region, которой владеет хост.
- Скрытие чипов убирает их и из дерева доступности, и из порядка Tab, потому что они размонтируются, а не обрезаются визуально.
- Группа не добавляет остановки Tab; единственное фокусируемое внутри — сами интерактивные чипы.

## Связанные компоненты

- [PersistentToast](./persistent-toast.md) — чип, который этот ряд упорядочивает.
- [Toast](./toast.md) — транзиентный угловой стек, когда статусу не место в полосе.
- [BlockingToast](./blocking-toast.md) — запрос, ждущий ответа.
