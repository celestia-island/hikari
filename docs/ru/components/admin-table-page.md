---
title: Административная табличная страница
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage Административная табличная страница

`HkAdminTablePage` — это каркас CRUD-табличной страницы, на котором держатся административные реестры: [PageHeader](./page-header.md) плюс необязательное оформление фильтров, индикатор загрузки, предупреждение об ошибке, пустое состояние и [Table](./table.md), причём три состояния тела сменяются через кроссфейд, а всё вместе обёрнуто в собственный док прогресса прокрутки страницы. Он **не поставляет таблицу стилей** — это чистая композиция, а оформление приходит из примитивов, которые он расставляет.

- Используй его, когда страница — это «список, который можно создавать, редактировать и пролистывать». Всё, что каркас не покрывает (виджеты фильтров, диалоги создания и редактирования, рендеринг отдельных ячеек), приходит через слоты.
- Модель ошибок — та часть, которую стоит изучить: `error` — это **жёсткий** сбой, и он заменяет таблицу; `staleError` — это **баннер над строками, которые всё ещё на экране** после неудачного обновления, поэтому неудачная перезагрузка никогда не скрывает данные, которые у пользователя уже были. Эти два варианта взаимно исключают друг друга по построению.
- Редактируемая сетка, а не страница, — это [EditableTable](./editable-table.md); реестр, который читается лучше строками, чем столбцами, — это [MasterDetail](./master-detail.md).

## Импорт

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` — интерфейс, который живёт в `HkAdminTablePage.tsx` и является частью барреля; сторона Rust берёт собственные `TableColumn` / `TableRow` зеркалированной таблицы. Внутри `rsx!` любой prop можно опустить, кроме ничего — пустая пара `rows` / `columns` рендерит пустое состояние, которое является описанной формой «данных ещё нет».

## Полоса заголовка, фильтр и счётчик

`title` рендерит [PageHeader](./page-header.md), передавая ему `subtitle`, `icon` и `dense`. Когда `title` пуст, но слот `actions` заполнен, заголовок вырождается в голую строку действий, выровненную вправо, так что каркас без заголовка всё равно имеет место для своей кнопки создания — а каркас, у которого нет ни того, ни другого, не рендерит полосу вообще.

`countReadout` (по умолчанию true) ставит счётчик «всего N» в **самый правый** конец строки действий заголовка, после собственных действий страницы. Он предпочитает `total` (серверный счётчик за постраничным списком) и откатывается к числу полученных строк, а **при нуле скрывается**, чтобы свежий список не мигал «всего 0» рядом со своим пустым состоянием. Страницы, которые рендерят свой счётчик в другом месте, устанавливают его в `false`.

Слот `filter` находится между заголовком и телом, внутри `div.hk-admin-table-page-filter` — это класс со своей областью видимости на стороне хоста, а не класс компонента, поэтому отступы стилизует сам хост.

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

В форме Rust **нет `total`** и нет счётчика — её полоса заголовка — это зеркалированный `PageHeader` плюс действия, и на этом всё. При использовании зеркала счётчик рендерит хост.

## Три поколения тела и баннер устаревших данных

Тело выбирает одну из пяти веток, а ключ кроссфейда сводит их к трём поколениям (`error` / `placeholder` / `content`), потому что переход spinner → пусто — это прибытие данных, а не смена идентичности слота, которую стоит анимировать:

| Условие | Рендерится | Ключ кроссфейда |
| --- | --- | --- |
| задан `error` | `Alert` с сообщением | `error` |
| `loading` и **нет** строк | отцентрованный `Spinner` | `placeholder` |
| нет строк | пустое состояние (слот `emptyTitle` / `emptyDescription` / `empty-action`) | `placeholder` |
| слот `body` | собственный составной контент хоста внутри `div.hk-admin-table-page-body` | `content` |
| иначе | `Card` (без внутренних отступов) с `Table` внутри | `content` |

`loading` перехватывает управление только пока строк **нет**: обновление при данных на экране сохраняет таблицу и показывает над ней `staleError`. Это единственное правило — разница между консолью, которая опустошается на каждом опросе, и той, что остаётся читаемой.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## Строки, ключи, переупорядочивание и столбец действий строки

`rowKey` (по умолчанию `"id"`) задаёт поле, которое таблица использует как идентичность строки; у зеркалированной таблицы такого prop нет, потому что строка на Rust несёт свой ключ сама (`TableRow::key`). При этом отличии обе стороны в остальном передают таблице одни и те же три поведения:

- `draggable` добавляет левый столбец-ручку и испускает `reorder(from, to)` — плоские индексы в `rows` — который каркас дословно переиспускает.
- `manageable` добавляет замыкающий столбец ⋯. Vue принимает булево значение **или** функцию-условие для каждой строки (`HkRowManageGate`); Rust принимает булево значение, а решение по каждой строке едет в `TableRow::manage`, потому что prop-функция не может быть полем props с `PartialEq`. Событие тоже отличается: Vue передаёт `(row, opener)`, Rust передаёт разрешённый ключ строки.
- Слоты `cell-<key>` уходят в таблицу только в Vue. Зеркалированная таблица рендерит **текстовые ячейки**, поэтому у страницы на Rust нет слотов для отдельных ячеек — слот `body` является запасным выходом для собственного составного контента.

### Док прогресса

`progressDock` (по умолчанию true) монтирует собственный `HkScrollProgressDock` страницы вокруг кроссфейда тела, чтобы таблица сама регистрировалась в нём и «таблетка» парила над прокручиваемым вьюпортом. Он разрешается **один раз** при setup, как и любой переключатель дока: задавай его статически, а для переключения перемонтируй. У зеркала на Rust дока нет вообще.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**Свойства** — `AdminTablePage`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## Доступность

- Заголовок страницы — это `h1` через зеркалированный/созданный [PageHeader](./page-header.md), поэтому каркас даёт странице ровно один заголовок верхнего уровня — именно поэтому каркас без заголовка существует только для строки действий и не является формой по умолчанию.
- Три поколения тела сменяются через кроссфейд, и ни одно из них не является live-регионом: загрузка, завершившаяся пока фокус находится в другом месте, **не объявляется**. Хост, которому нужно объявление о прибытии данных, ставит рядом собственный контент с `role="status"`.
- Предупреждения об ошибке и об устаревших данных рендерятся через `HkAlert` / `Alert`; они несут видимый текст, и именно этот канал делает их доступными — перемещения фокуса на баннер нет.
- Пустое состояние (`HkEmptyState`, `boxed`) несёт разрешённый `emptyTitle` (с откатом к локализованному «No data») плюс `emptyDescription`; действие из слота `empty-action` — единственный выход из него, поэтому дай ему настоящую кнопку (Retry, Create).
- Сама таблица — это [Table](./table.md): семантика заголовков столбцов, переключатели сортировки по клику и триггер действий строки — всё это контракт того компонента, и каркас ни добавляет, ни переопределяет их.

## Связанные компоненты

- [Table](./table.md) — сетка, которую оборачивает тело по умолчанию, и место, где искать поведение столбцов, выделения и сортировки.
