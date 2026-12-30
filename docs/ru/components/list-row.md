---
title: Строка списка
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow Строка списка

`HkListRow` — одна запись карточного списка: необязательный чип со значком, тонированный по тону, главный столбец (заголовок, подзаголовок и свободный слот по умолчанию) и завершающий столбец, прикреплённый к inline-концу, для бейджей, переключателей или кнопок. По умолчанию строка — `role="listitem"` и становится элементом управления только когда ты об этом попросишь — `clickable` добавляет сквозной переход по всей строке (курсор, заливку при наведении, кольцо фокуса, точку табуляции, Enter и Space). Анатомия — обрамлённая поверхность, строки с одним отступом через волосяную линию, никогда сырой `ul` / `ol` — это стандарт «карточных строк» семейства консоли, и он был скопирован в десять представлений, прежде чем стал компонентом.

- Полоса, которая укладывает эти строки и владеет поверхностью списка, волосяными разделителями и пустым состоянием, — это [CardList](./card-list.md). Эта страница покрывает только строку.
- Прибегай к строке, когда каждая запись — это запись, читаемая сверху вниз: сервер, тема, сохранённый запрос. Когда данные табличные — несколько сравнимых столбцов на запись — список должен быть таблицей.
- Строки поставляются с двумя видами элементов управления уровня строки: слот `trailing` (всегда видимый, часть собственного содержимого записи) и дорожка `actions` (кнопки со значками с подписями-именами, которые остаются скрытыми до активации). Слот `trailing` — там, где строка держит свои постоянные элементы управления; `actions` — там, где живёт меню параметров строки.
- Массив `actions` из одного элемента — та же идея «действий строки», что и [RowActions](./row-actions.md), самостоятельный компонент из триггера и всплывающего окна, который использует остальная библиотека. Это два разных компонента с разной разметкой; какой из них использовать — тема последнего раздела.

## Импорт

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

Форма Rust — обычная функция, `ListRow(ListRowProps { … })`; внутри `rsx!` форма элемента — `ListRow { … }`, и любое свойство можно опустить. У компонента нет собственной таблицы стилей: его правила живут в таблице карточного списка, которую реестр Rust уже несёт под именем `card-list`.

## Анатомия: значок, главный столбец и завершающая часть

Строка — flex-линия до трёх ячеек. `icon` (во Vue: любой компонент значка) рендерится внутри стандартного `HkIconChip`, а `iconTone` выбирает его оттенок из палитры статистических карточек — по умолчанию `primary`, плюс `success`, `warning`, `error`, `info` и `muted`. Далее идёт главный столбец: `title` и `subtitle` получают каждый свою строку и оба усекаются многоточием, вместо того чтобы расширять строку, а слот по умолчанию рендерится под ними как свободное тело строки. Завершающая ячейка — слот `trailing`, прижатый к inline-концу и рендеримый только когда в слоте что-то есть.

Если оставить `icon` вне, ячейка чипа пропадает целиком, и главный столбец начинается с собственного отступа строки. Vue типизирует `icon` как компонент и монтирует его в размере глифа самого чипа; Rust-зеркало принимает типизированный `MdiIcon` и рендерит тот же чип, поэтому обе формы дают одинаковые рамки при разной проводке глифов.

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

Свободное тело строки — это слот по умолчанию (в Vue `slots.default`, в Rust `children`), рендеримый после подзаголовка внутри главного столбца. Это место для полосы прогресса, ряда тегов, абзаца — чего угодно, что всё ещё часть идентичности записи, а не её завершающих элементов управления, поэтому слот и находится внутри главного столбца, а не рядом с ним.

## Сквозной переход и клик, который останавливается на краю

`clickable` превращает всю строку в цель нажатия. Он ставит курсор-указатель и заливку при наведении, даёт строке `tabindex="0"` и заставляет Enter и Space испускать `click` с исходным событием — тем же событием, что испускает нажатие указателем. Без `clickable` строка инертна: ни точки табуляции, ни обработчика, ни смены курсора.

С этим идут две защиты. Нажатия внутри столбца `trailing` и внутри дорожки `actions` останавливаются на своей обёртке, поэтому переключатель, переключённый в завершающей ячейке, или кнопка удаления в дорожке действий никогда не выбирают строку заодно — полевой отчёт 2026-11-13 описывал построчное удаление, которое заодно открывало строку. Клавиатура синтезирует обычный всплывающий `click` на сфокусированной кнопке, поэтому защита живёт на контейнерах и покрывает оба пути.

**[D]** Эта защита — ещё и причина, по которой обход клавиатурой различается между формами. Vue проверяет `e.target !== e.currentTarget` в обработчике keydown строки и оставляет ключи, всплывшие от фокусируемых потомков, без вмешательства; у Rust-зеркала нет цели события, поэтому его обработчик keydown читает клавишу и действует — защита от всплытия выражена дополнительной проверкой Vue, а не зеркалом.

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

Rust `ListRow` принимает испускаемое `click` как `onclick`; зеркало клонирует его дважды — в обработчик указателя и в обработчик keydown, — поэтому оба места вызова делят одно значение обработчика и ни одна ветвь не может его пережить. Форма Vue ниже — интерактивная: первая строка обновляет счётчик при нажатии, а переключатель второй переключается, не трогая его, — это контракт остановки распространения в живом виде.

## Дорожка действий: оверлей, постоянная и сенсорное меню

`actions` — массив элементов управления-параметров строки: `{ name, icon?, danger?, disabled?, onSelect }`. `name` обязателен, потому что это единственная идентичность кнопки — текст подсказки на устройствах с указателем и подпись строки меню на сенсорном экране, где подсказка никогда не срабатывает.

`actionsMode` выбирает макет. `overlay` (по умолчанию) держит массив вне потока: он не занимает у строки ширину, остаётся скрытым и на время активации перекрывает завершающее содержимое — при наведении или фокусе с клавиатуры на устройствах с указателем, по касанию на сенсорном экране. `persistent` отдаёт массиву последний столбец и оставляет его видимым. `role="toolbar"` и `actionsLabel` называют дорожку для первого макета.

У дорожки есть и второе лицо, выбираемое устройством, а не свойством. На вьюпорте, где сенсорный ввод в приоритете, строка рендерит один триггер `⋯` вместо кнопок отдельных действий; этот триггер несёт `aria-haspopup="menu"` и `aria-expanded`, открывает всплывающее меню, строки которого — имена действий, и выполняется только `onSelect` выбранного действия. `actionsMenuLabel` называет этот триггер и заголовок меню и откатывается к `actionsLabel`.

Дорожка есть только во Vue. У Rust `ListRow` нет ни `actions`, ни `actionsMode`, ни сенсорного триггера — элементы управления строки в Rust — те, что хост кладёт в `trailing`.

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

Ни одно событие не несёт нажатия на дорожке, поэтому у строки по-прежнему ровно одно испускание — `click` — и дорожка его никогда не производит: отчётом служит собственный `onSelect` каждого действия, ровно как обратные вызовы отдельных действий у прикреплённых `actions` в [Tabs](./tabs.md).

## Действия строки внутри строки и RowActions рядом

Два компонента теперь предлагают «`⋯` на строке», и они не взаимозаменяемы:

- **Дорожка** (`actions` этого компонента) — свойство строки списка. Это панель инструментов из именованных кнопок со значками на устройствах с указателем и единственный триггер меню на сенсорном экране; она живёт в последнем столбце самой строки и наполняется массивом `HkListRowAction`.
- **`HkRowActions`** — самостоятельная призрачная кнопка со значком с необязательным всплывающим `HkMenu`, испусканиями `open` / `select`, шагом `size` и локализованной подписью по умолчанию. Это общий элемент управления строкой для таблиц и любого другого контейнера, который не является карточным списком. См. [RowActions](./row-actions.md).

Карточный список, которому нужен просто вариант «`⋯`-плюс-меню», может положить `HkRowActions` в `trailing` вместо использования дорожки; строка таблицы использует `HkRowActions` и не имеет дорожки вовсе.
<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Свойства** — `ListRow`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Строки со значением, шевроном и отключённые

`value` добавляет выровненную по правому краю колонку состояния между основной колонкой и хвостовым слотом — «On», «Auto», счётчик — со стилем усечения многоточием, чтобы длинное значение никогда не выталкивало хвостовой элемент управления из строки. `chevron` добавляет декоративный `ChevronRight` после хвостового слота (aria-hidden): он отмечает строку с переходом глубже, не добавляя подписи.

`disabled` делает всю строку инертной: рендерит `aria-disabled="true"`, снимает остановку табуляции и контракт наведения кликабельной строки, а кликабельная строка перестаёт порождать `click` при нажатии указателем и на Enter или Space. Хвостовое содержимое сохраняет собственную защиту stopPropagation, поэтому переключатель или кнопка, которые хост оставил активными, по-прежнему владеют своими нажатиями.

Rust-зеркало несёт те же три поля (`value: Option<String>`, `chevron: bool`, `disabled: bool`) и рендерит ту же разметку `hk-list-row-value`, `hk-list-row-chevron` и `hk-list-row-disabled`, причём отключённая строка снимает свой tabindex, обработчик клика и keydown.

## Доступность

- Строка — `role="listitem"`; `CardList` поставляет вокруг неё `role="list"`, и эти двое принадлежат друг другу — элемент списка вне списка объявляется ничем определённым.
- Именно `clickable` делает строку достижимой: он добавляет `tabindex="0"` и обработчик Enter / Space, поэтому строка — одна точка табуляции и ведёт себя как кнопка, не заявляя эту роль. `clickable`-строка внутри контейнера, который уже навигирует (плитка, обёрнутая ссылкой), дала бы две активации на одной точке.
- Чип со значком — `aria-hidden`, поэтому строка только со значком не имеет доступного текста вовсе. Дай такой строке заголовок или подзаголовок либо пусть её слот по умолчанию несёт текст, который замещает чип.
- **[D]** Оттенок чипа по умолчанию различается: `iconTone` во Vue по умолчанию `primary`, а поле `icon_tone` в Rust не несёт собственного `#[default]` и поэтому откатывается к значению по умолчанию `StatTone` — `muted`. Строка Rust, которая должна вести с основного чипа, обязана явно передать `icon_tone: StatTone::Primary`; если опустить его, рисуется серый чип там, где строка Vue показывает тонированный.
- `name` у каждого действия — доступное имя кнопки (`aria-label`), а не декорация: действие без `name` рендерит безымянную кнопку. `actionsLabel` называет панель инструментов, поэтому дорожка приходит как «Record actions, toolbar», а не как набор безымянных кнопок.
- На сенсорном экране дорожка сворачивается в один триггер с `aria-haspopup="menu"` и `aria-expanded`, поэтому открытое состояние объявляется; строки самого меню несут те же имена, что дорожка для указателя показывает подсказками.
- Защита клика семантическая, а не косметическая: без неё удаление на уровне строки заодно привело бы к сквозному переходу, а клавиатурный пользователь получил бы оба действия с одного Enter.

## Связанные компоненты

- [CardList](./card-list.md) — поверхность, которая укладывает строки, рисует волосяные линии и рендерит пустое состояние.
- [RowActions](./row-actions.md) — самостоятельный триггер `⋯` и его меню, для строк, которые не являются записями карточного списка.
- [Badge](./badge.md) — обычное содержимое завершающей ячейки.
- [Switch](./switch.md) — завершающий элемент управления, который доказывает защиту клика: он переключается, не открывая строку.
- [IconChip](./icon-chip.md) — чип, через который рендерится ведущий значок, со своей палитрой тонов.
