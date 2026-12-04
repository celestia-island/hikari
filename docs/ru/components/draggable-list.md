---
title: DraggableList Перетаскиваемый список
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList Перетаскиваемый список

`HkDraggableList` — переупорядочиваемый список: колонка строк с `role="list"`, у каждой на передней кромке ручка перетаскивания, а в конце — дорожка действий; нажатие с перемещением передаёт хосту новый порядок, а не анимирует его сам. Компонент владеет жестом (порог, призрак, маркер плейсхолдера, защита от клика) и разметкой; порядок строк остаётся массивом хоста.

- Используйте его, когда у объектов есть порядок, который может менять пользователь, — лестница факторов, порядок колонок сохранённого представления, очередь задач. Для списка, который никто не переупорядочивает, проще [ListRow](./list-row.md) или [Table](./table.md); для сетки плиток, переупорядочиваемых в двух измерениях, — [DraggableGrid](./draggable-grid.md).
- Компонент **никогда не переупорядочивает собственные свойства**. `reorder(fromIndex, toIndex)` — это запрос: хост применяет его к своему массиву и передаёт новый обратно, поэтому каждое переупорядочивание — одна отменяемая запись.
- Фильтры над списком относятся к [FilterBar](./filter-bar.md) или [FilterTrigger](./filter-trigger.md); эта страница покрывает только список.

## Импорт

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

Rust-форма — обычная функция, `DraggableList(DraggableListProps { … })`, заполняемая `DraggableListItem::new(key, content)` (плюс `.with_actions(…)`). Внутри `rsx!` `items`, `locked_keys` и `class` можно опустить; два свойства перетаскивания имеют тип `Option` и по умолчанию означают «устоявшееся» состояние.

## Строки, ключи и жизненный цикл перетаскивания

Элемент — это `{ key, locked?, … }`: `key` — идентичность строки (её ключ в патче и то, что сообщают обработчики событий), `locked` принимается, но никогда не читается — блокировка выражается только через `lockedKeys`. Тело строки и дорожка действий приходят из слотов `item` и `actions` (каждый получает `{ item, index, locked }`). Строки — это `role="listitem"` внутри `role="list"`, а доступное имя списка — `label` (`aria-label`); без него список остаётся списком, только безымянным.

Перетаскивание закрепляет три видимые вещи. **Строка-источник** получает `data-dragging="true"` (затемняется); корень получает `data-dragging=""`, пока жест активен; строка **под плейсхолдером** несёт `data-placeholder="before"`, когда стоит выше источника, и `after`, когда стоит ниже, — эта граница и есть промежуток, в который строка переедет. Заблокированные строки получают `data-locked="true"` и скрывают свою ручку (`data-hidden`), сохраняя дорожку зарезервированной, чтобы колонки содержимого оставались выровненными. Когда заблокированы все строки, корень несёт `data-all-locked="true"` и таблица стилей сворачивает дорожку — список, который не может переупорядочиваться, не должен показывать ручки, ничего не делающие.

Порядок меняется только записью хоста: `reorder(from, to)` срабатывает при отпускании и только если плейсхолдер ушёл со строки-источника.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**Само перетаскивание нельзя показать в Rust-карточке.** У зеркала нет движка указателя: перетащите строки TSX, и список переупорядочится, потому что хост применил `reorder`; Rust-карточка — устоявшийся снимок того же списка, и её `rsx!` никогда не выполняет жест. Rust-сторона рисует *состояние* перетаскивания из свойств (см. ниже), поэтому статичный предпросмотр — всё, чем она может быть.

## Rust-форма: зеркало состояния, а не движок

`DraggableList` рендерит тот же DOM, который `HkDraggableList` рендерит посреди перетаскивания, но из свойств, а не из жеста. `dragging_index` — это `drag.fromIndex` во Vue, `placeholder_index` — это `drag.placeholderIndex`, а если `placeholder_index` не задан, сохраняется умолчание самого Vue: плейсхолдер начинается на строке-источнике. Каждая точка, которую Vue наблюдает через измерение DOM, здесь — либо колбэк, либо чистая функция: `on_drag_start` срабатывает при нажатии на строку, `on_drag_over` — для строки, в которую входит указатель (собственный hit-test браузера), а `draggable_list_placeholder_for` повторяет проход по серединам из Vue, исходя из середин, которые передаёт хост. Захват указателя, клонированный призрак (`div.hk-draggable-list-ghost` не рендерится — его правила таблицы стилей зарегистрированы, поэтому хост-оверлей, включивший этот класс, рисуется идентично), гистерезис взведения в 5px (`draggable_list_armed`) и поглощение клика в 300ms (`draggable_list_swallow_click` вместе с отметкой времени, которую хранит хост) — забота хоста, потому что ничто из этого не может жить в зеркале, которое ничего не хранит.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

Второй Rust-список — это состояние, которого TSX-карточка достигает только перетаскиванием: строка 0 — затемнённый источник, а строка 2 пишет `data-placeholder="after"`. Обе карточки сначала показывают **один и тот же устоявшийся список**; на Rust-стороне доступен только эквивалентный снимок, поэтому читателю, сравнивающему их, стоит перетащить первый TSX-список и посмотреть на второй Rust-список.

## Блокировка, дорожка ручки и строки, заданные хостом

Три вещи определяют, что может показать строка. `lockedKeys` — единственный канал блокировки (сопоставление по ключу), и он меняет сразу три поверхности: `data-locked` строки, её скрытую ручку и маркер корня «всё заблокировано». Слот `handle` заменяет ручку по умолчанию в каждой строке — передавайте его, чтобы нарисовать другой глиф, а не чтобы передвинуть ручку, чья дорожка фиксирована, чтобы строки оставались выровненными. Слот `actions` рендерится в дорожке рядом с содержимым (никогда не внутри), поэтому строка сохраняет тело на всю ширину, сколько бы кнопок она ни несла, а заблокированные строки всё ещё могут нести действия.

`axis="horizontal"` выкладывает строки в один ряд, никогда не переносящийся, и переключает только геометрию указателя: взведение читает `|dx|` вместо гипотенузы, призрак следует за обеими осями, а плейсхолдер сравнивает горизонтальные середины. Роли, слоты, зарезервированная дорожка и контракт «фиксация при отпускании» одинаковы на обеих осях. `class` добавляется после собственного корневого класса компонента; дорожку содержимого стилизует хост.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

Замыкающая дорожка в Rust задаётся для каждого элемента (`DraggableListItem::actions`), тогда как во Vue это один слот уровня компонента: заполните каждый элемент — и DOM байт в байт совпадёт, не заполните ни одного — и он совпадёт с выводом Vue без слота, а смешанный случай — невозможный во Vue — рендерит дорожку только там, где она была передана. У `axis` нет соответствия в Rust; зеркало — это вертикальный список, и его слот `handle` — единственная ручка для каждой строки.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**Свойства** — `DraggableList`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Доступность

- Корень — это `role="list"`, а каждая строка — `role="listitem"`; структура объявляется независимо от того, именует ли её `label`, поэтому передавайте `label` (например, «Panel order») и держите собственный текст строк осмысленным.
- Ручка — это рисунок, а не элемент управления: у неё нет ни роли, ни имени, ни tabindex, и это украшение с `aria-hidden`. Жест переупорядочивания работает только с указателем — у пользователя клавиатуры нет эквивалента в этом компоненте, поэтому, когда порядок важен, дайте такое же изменение порядка через собственные элементы управления (кнопки «вверх» / «вниз» в слоте `actions` или ручку перетаскивания в другом виджете).
- Заблокированное состояние выражается через `data-locked` и скрытую ручку, а не через `aria-disabled`; если блокировка должна доходить до вспомогательных технологий, скажите о ней в содержимом строки или в `aria-label` собственного элемента управления строки.
- О перетаскивании ничего не объявляется: призрак, граница плейсхолдера и затемнение источника — визуальное состояние. Переупорядочивание завершается молча, поэтому хост должен объявить результат (вежливый live-регион или сохранение фокуса на собственном элементе управления перемещённой строки).

## Связанные компоненты

- [DraggableGrid](./draggable-grid.md) — тот же жест для строк ячеек, со слотом добавления и фантомной строкой.
- [ListRow](./list-row.md) — статичная строка, когда ничего не переупорядочивается.
- [Table](./table.md) — табличный контейнер, который эти списки наполняют.
- [FilterBar](./filter-bar.md) — строка фильтров, под которой обычно стоит переупорядочиваемый список.
