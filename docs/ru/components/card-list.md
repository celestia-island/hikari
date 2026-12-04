---
title: Card List Список карточек
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# Card List Список карточек

`HkCardList` — это стандартный список с тонкими линиями: карточка без внутренних отступов, тело которой представляет собой колонку строк с `role="list"`, разделённых тонкими линиями. Каждая строка — это `HkListRow`: необязательный чип значка, окрашенный в тон, основная колонка (заголовок, подзаголовок, произвольное содержимое) и хвостовая полоса для бейджей, переключателей или элементов управления. Компонент существует потому, что эту анатомию скопировали в десять консольных экранов, прежде чем она стала компонентом: поверхность с рамкой, строки с `px-4 py-3`, промежутком 12px и тонкой линией между ними.

- Когда записи *являются* сеткой — колонки с ширинами, сортировкой, выделением, массовыми действиями — используй [HkTable](./table.md); у строки списка нет колонок и нет заголовка.
- Когда строкам нужен редактор и построчная строка валидации, используй [HkEditableTable](./editable-table.md).
- Список записей со значком, заголовком и хвостовым статусом — ровно задача этого компонента; для именованного раздела, который содержит такой список, помести его в [HkSectionCard](./section-card.md).

## Импорт

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

Форма для Rust — это две обычные функции, `CardList(CardListProps { … })` и `ListRow(ListRowProps { … })`. `CardList` оборачивает дочерние узлы в `Card` с `padded: false`, точно так же, как Vue; разница в том, как он определяет, есть ли вообще строки, — об этом второй раздел.

## Строки: значок, заголовок, подзаголовок и хвостовая полоса

`HkListRow` задаёт форму строки: `icon` (рендерится как `HkIconChip`), `iconTone` (`primary` по умолчанию, палитра `HkStatCard`), `title`, `subtitle`, слот по умолчанию для всего остального в основной колонке и слот `trailing`, прижатый к правому краю, для бейджей, переключателей или небольшой кнопки. Каждая часть необязательна — строка только с заголовком правомерна, а строка только со слотом по умолчанию — свободный случай.

Строка — это **элемент списка, а не кнопка**. Устанавливай `clickable`, когда вся строка служит переходом вглубь: это добавляет `tabindex="0"`, класс `hk-list-row-clickable` (курсор, контракт фокуса и наведения) и событие `click`, которое срабатывает при клике указателем *и* при Enter / Space, пока в фокусе сама строка, — клавиши, всплывающие от focusable-потомка, не трогаются. В форме для Vue клики внутри хвостовой полосы останавливаются на своей обёртке, поэтому переключатель или кнопка удаления в этой полосе владеет своим нажатием и никогда не вызывает переход вглубь по строке дважды; Rust-зеркало тоже оборачивает полосу (`div.hk-list-row-trailing`, стили в таблице стилей списка карточек), но эта обёртка не останавливает клики: нажатие в хвосте всё равно всплывает до обработчика строки и тоже вызвало бы переход вглубь, тогда как форма для Vue останавливает его на обёртке. [ListRow](./list-row.md) фиксирует то же расщепление.

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

Глифы различаются намеренно: на стороне Vue есть весь набор lucide (`Server`, `Database`), а `MdiIcon` — это фиксированный перечисление без глифа базы данных или щита, поэтому используются ближайшие опубликованные заменители (`CubeOutline`, `Package`, `Layers`) — тот же список, три разных пиктограммы. Два структурных замечания для зеркала. Во-первых, `has_rows` — это явный флаг: в Rust `Element` присутствует всегда, поэтому проверка «отрендерил ли слот по умолчанию что-нибудь?», которую выполняет Vue, существовать не может — передавай `has_rows: true` всегда, когда передаёшь строки, иначе список отрендерит пустую ветку. Во-вторых, `ListRow` в зеркале **требует** `children` (у него нет значения по умолчанию), а `empty_vnode()` — пустой текстовый узел из prelude — это способ записать пустой слот по умолчанию (`rsx! {}` не содержит ни элемента, ни выражения в фигурных скобках, и макрос отклоняет его с `Expected element, braced expression, or control flow`); `trailing` — это слот `Some(rsx! { … })`, который в этом примере опущен, поэтому в карточке на Rust нет бейджей, а в карточке на TSX есть.

## Пустое состояние и что считается «строк нет»

Пустая ветка — это то, чему свойство Vue не имеет эквивалента: компонент проверяет **отрендеренные** vnode слота по умолчанию, а не функцию слота, и принимает комментарий-заглушку, пустой массив children или фрагмент из одних false-элементов за *ничего не отрендерено*. Именно поэтому работает канонический идиом — `<HkListRow v-for="row in rows">` по пустому массиву и строки под `v-if` оба читаются как пустые, так что список сворачивается в пустую полосу вместо пустой карточки с рамкой.

Пустой слот заменяет **всю поверхность списка** (ни обёртки `role="list"`, ни тонких линий); без слота `empty` и без строк тело внутри карточки просто пустое. В обоих случаях список находится в карточке без внутренних отступов, поэтому полоса пустого состояния сама задаёт свой внутренний отступ.

`total` — знаменатель прогресса прокрутки: он передаётся ближайшему включённому [HkScrollProgressDock](./scroll-progress-dock.md), а если его опустить, док считает доставленные DOM-строки — это правильно для полностью доставленного списка и занижает для виртуализированного.

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

Карточка на TSX начинается пустой и показывает полосу `empty`; удаление последней строки заполненного списка вернёт её к той же полосе без какого-либо `v-if` на стороне хоста. Карточка на Rust — это та же ветка, управляемая `has_rows: false`, и её `children` полностью опущен, что `CardList` в зеркале не требует (children требует только `ListRow`).

## Действия строки: полоса-оверлей и меню для касаний

`actions` превращает строку в запись с именованными командами. На устройстве с указателем массив рендерится как встроенная полоса кнопок-значков, каждая называется по своему `name` (эта строка — и доступное имя кнопки, *и* её подсказка), `danger` рисует её как деструктивную, а `disabled` отказывает в нажатии; полоса обёрнута в `role="toolbar"` с именем из `actionsLabel` и проявляется при наведении / focus-within — пока скрыта, она не занимает ширину строки. `actionsMode: "persistent"` переносит полосу в поток, чтобы она оставалась видимой.

В клиенте, ориентированном на касания (`hover: none` или `pointer: coarse`), тот же массив `actions` превращается в один триггер ⋯, открывающий всплывающее окно `HkMenu`, потому что подсказки там никогда не срабатывают. Это переключение автоматическое; `actionsMenuLabel` задаёт имя триггера и заголовка меню (с откатом к `actionsLabel`). Касание внутри строки проявляет полосу-оверлей; касание в любом другом месте её закрывает.

Каждому действию нужен `name`. Это ключ, по которому выбор в меню сопоставляется обратно, поэтому два действия с одинаковым именем — это одна и та же запись; держи их уникальными в пределах строки.

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

Полоса действий есть только в Vue. Зеркало содержит оболочку строки, чип значка, заголовок / подзаголовок / слот по умолчанию и хвостовой слот, но не `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`, поэтому список на Rust, которому нужны построчные команды, рендерит их **внутри** `trailing` или слота по умолчанию и сам отвечает за обработку кликов (и за меню для касаний). Если команды должны вести себя одинаково на обеих сторонах, хосту на Rust лучше подойдёт столбец `manageable` у [HkTable](./table.md), который в зеркале есть.

Собственный список свойств Vue у `HkCardList` короток — только `total`. Остальной Vue API, который описывает эта страница, живёт в `HkListRow` (его props, его событие `click` и его слоты), а сгенерированная таблица выше его не покрывает: она генерируется для имён `component.vue` / `component.rust` страницы, а строка — это второй экспорт.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**Свойства** — `CardList`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Доступность

- Список строк — это настоящий `role="list"`, чьи потомки — `role="listitem"`, поэтому скринридер объявляет количество элементов. Чип значка по контракту декоративен (`aria-hidden`), поэтому смысл строки должен жить в тексте заголовка / подзаголовка — не помещай единственную подпись в чип.
- Строка с `clickable` — это `<div role="listitem" tabindex="0">` с обработчиком Enter / Space: до неё можно добраться и её можно активировать, но это **не** ссылка и не кнопка, поэтому она объявляется как элемент списка без собственной роли — переход вглубь, который должен объявляться как навигация, должен вместо этого оборачивать `<button>` или `<a>` внутри основного содержимого строки. В форме для Vue клавиши, нажатые на focusable-потомке (переключателе, кнопке полосы), остаются этому потомку; у обработчика клавиш зеркала такой проверки цели нет, поэтому Enter на элементе управления в фокусе внутри кликабельной строки на Rust тоже выполняет `onclick` строки.
- Полоса действий указателя — это `role="toolbar"` с именем из `actionsLabel` и одной именованной кнопкой на действие; без `actionsLabel` панель инструментов безымянна. Форма для касаний — один триггер `aria-haspopup="menu"`, чей `aria-expanded` следует за попапом.
- Клики внутри хвостовой полосы и полосы действий останавливаются на их обёртках, поэтому кнопка в этих полосах никогда не вызывает переход вглубь по строке — включая клик, который синтезирует Enter с клавиатуры.
- `total` — только знаменатель прогресса; сам список его не объявляет, а пилюля дока — та поверхность, которая сообщает о прогрессе.

## Связанные компоненты

- [HkTable](./table.md) — сетка колонок, когда записям нужны ширины, сортировка, выделение или массовые действия над строками.
- [HkEditableTable](./editable-table.md) — редактируемая сетка для встроенного редактирования с валидацией.
- [HkSectionCard](./section-card.md) — именованный раздел, который обрамляет список заголовком, подсказкой и примечанием в нижней части.
- [HkScrollProgressDock](./scroll-progress-dock.md) — пилюля, которую питает `total` и которая считает строки для длинного списка.
- [HkEmptyState](./empty-state.md) — стандартная пустая полоса, которую обычно рендерит слот `empty` этого списка.
