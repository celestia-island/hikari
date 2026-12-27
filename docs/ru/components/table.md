---
title: Таблица
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table Таблица

`HkTable` — единственная сетка данных библиотеки, и это база, на которой стоит остальная группа. Вы описываете таблицу **списком столбцов** и передаёте ей массив **строк**; она рендерит оболочку `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table`, чья шапка столбцов нарисована ровно один раз сверху, а тело — либо один плоский `<tbody>`, либо один `<tbody>` на группу (режим `sections`). Всё остальное — колонка флажков, колонка хвата для перетаскивания, замыкающая колонка ⋯, сортировка щелчком, встроенные ячейки, пустое состояние — необязательный слой поверх этой пары.

- Сетка, чьи ячейки **редактируемы**, — [HkEditableTable](./editable-table.md): это этот компонент плюс редакторы, колонка удаления и валидация по строке, прогнанные через слоты ячеек, описанные ниже.
- Вертикальный список записей, который читается лучше строками, чем столбцами, — [HkCardList](./card-list.md); прокручиваемая пилюля, считающая длинный список, — [HkScrollProgressDock](./scroll-progress-dock.md).
- Чипы фильтра над списком — [HkFilterBar](./filter-bar.md): у этого компонента в разметке нет ни строки фильтров, ни пейджера.

## Импорт

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```
Rust-форма — обычная функция, `Table(TableProps { … })`, и это **тот же компонент** в его контролируемой форме: три куска состояния, которые Vue держит в ref-ах замыкания (`sortKey` / `sortDirection` / `selectedRowKeys`), там — свойства (`sort_column` / `sort_direction` / `selected_keys`), а каждый переход выходит через обратный вызов. Внутри `rsx!` любое свойство можно опустить, кроме `columns`. `SortDirection`, `SortConfig` и `ColumnAlign` публикуются только корнем крейта — их **нет** в prelude, поэтому хост, называющий их, импортирует их из корня крейта (см. блок импорта выше).

## Столбцы и строки

Столбец Vue — это `{ key, title }` плюс семь необязательных полей (таблица ниже), а сторона строк — самая простая форма в библиотеке: `rows` — любой массив объектов (`HkTableRow = object`, поэтому интерфейс подходит — индексация остаётся делом компонента; только полезные нагрузки исходящего направления (`update:selectedRows`, `manage`) дают вам `Record<string, unknown>`). Ячейка читается как `row[column.key]`, и **значение рендерится как есть**: строка или число печатаются, всё остальное следует обычным правилам детей Vue (ячейка `false` / `null` / `undefined` не печатает ничего). Чтобы отрендерить что-то структурированное — бейдж, чип, кнопки, — захватите этот столбец слотом `cell-<key>`; его полезная нагрузка — `{ row, value, index }`, где `index` — **отображаемый** индекс внутри текущего тела (локальный секции в сгруппированном режиме).

| Поле | Что оно делает |
| --- | --- |
| `key` | поле строки, которое читает ячейка; ещё и имя слота (`cell-<key>`) и ключ сортировки |
| `title` | видимая подпись шапки |
| `headerLabel` | `aria-label` на ячейке шапки, рядом с любой видимой подписью `title` (или без неё) — его задокументированная работа — назвать колонку стиля глиф / ⋯, пока видимая шапка пуста; он никогда не рендерит текст и никогда не участвует в сортировке |
| `width` | пишется дословно во встроенный `style="width: …"` ячейки шапки |
| `sortable` | включает сортировку щелчком для этого столбца, даже когда табличный `sortable` выключен |
| `align` | `left` / `center` / `right`; выдаёт помощник таблицы стилей `hk-text-*` и на шапке, и на ячейках |
| `copyable` | `false` выключает этот столбец из слоя «щелчок для копирования» (колонки только элементов управления, редактируемые превью) |
| `singleLine` | колонки идентификаторов/имён занимают ОДНУ строку — то, что не влезает в `width`, обрезается многоточием вместо переноса — title при наведении всегда несёт полное значение (безвредно, когда обрезки нет); используйте вместе с `width`, задающей границу обрезки. Зеркало Rust также принимает `width` столбца, записанную как полное объявление (`"width:12rem"` — устаревшая форма passthrough), и нормализует её до голого значения. |
| `minWidth` | нижняя граница колонки `singleLine` (`min-width` на её заголовке и ячейках), чтобы короткие значения сохраняли читаемую ширину |
| `sticky` | `"start"` / `"end"` закрепляет этот столбец на **логическом** краю горизонтальной области прокрутки (RTL-хост зеркалит его). Соседние закреплённые столбцы одного края накапливают `width` (только в `px`); `width` должен быть не уже самого широкого содержимого столбца. Нужен контейнер хоста, прокручиваемый по **обеим** осям (см. раздел о закреплении) |

Строки зеркала — **позиционные строковые ячейки**, а не объекты: `TableRow::new(vec!["Ada", "36"])` сочетается по индексу со списком столбцов, а короткая строка просто оставляет свои замыкающие ячейки пустыми. Для полей, которые Vue несёт на строке, есть два конструктора: `.key("…")` — это значение `rowKey` во Vue, а `.manage(TableManageMode::Disabled)` — вердикт на строку, на который переключается раздел о действиях строки ниже.

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```
Столбец `state` — текстовая ячейка с обеих сторон: у лица Rust нет слота на ячейку в этой волне, поэтому зеркало печатает `healthy` / `degraded` там, где карточка TSX рисует бейдж. Это самое крупное различие двух форм, и оно структурное, а не пробел в стилизации: единственное структурированное содержимое, которое рендерит зеркало, — глифы, которые оно рисует само (галочка флажка, шеврон сортировки, хват перетаскивания и триггер ⋯).

## Выбор

`selectable` добавляет ведущую колонку флажков в 40px. Флажок **шапки** выбирает или очищает все отображаемые строки сразу; флажок строки переключает один ключ. Vue держит это состояние в локальном `Set` и сообщает его через `update:selectedRows` (строки, а не ключи), поэтому хост, который хочет им управлять, держит собственный массив и передаёт результат обратно. Идентичность строки — значение поля `rowKey`, когда это поле не null, иначе отображаемый индекс, — поэтому таблица без ключей *переидентифицирует* свои строки при любом изменении порядка, что важно в момент активной сортировки.

`v-model:selectedRows` — та привязка, которой стоит пользоваться: `HkTable` порождает `update:selectedRows` и не объявляет собственного свойства `selectedRows`, поэтому типизируется именно форма `v-model`; передача компоненту голой пары `selectedRows` / `onUpdate:selectedRows` — это `TS2322`.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```
Зеркало поставляет **ключи**, а не строки (`on_selected_change: Option<EventHandler<Vec<String>>>`), и оно рендерит одно состояние, которое Vue никогда не рисует: когда отмечена только *часть* отображаемых строк, ввод шапки несёт `aria-checked="mixed"`, тогда как Vue рисует двоичный флажок. Устаревший ключ, удержанный в `selected_keys`, тоже не может инвертировать переключатель шапки — зеркало спрашивает тройное состояние, а не «того ли размера набор, что число строк».

## Сортировка

Сортировка щелчком **тройная**, и третий щелчок и есть её суть: по возрастанию → по убыванию → без сортировки, что восстанавливает порядок, переданный хостом. Новый столбец всегда начинается с возрастания, и сортируется только один столбец за раз. Столбец принимает щелчки, когда табличный `sortable` включён **или** собственный `sortable` этого столбца истинен; отсортированная шапка несёт глиф `ChevronUp`, повёрнутый на пол-оборота в состоянии убывания.

Сортировка *производна* — Vue никогда не переупорядочивает ваш массив. Компаратор читает сырые значения ячеек: числа сравниваются численно, строки лексикографически, а разные значения сравниваются через собственное приведение `<` / `>` JavaScript, поэтому числовой столбец, держащий числа, сортируется как числа, а тот же столбец, держащий числовые **строки**, сортируется как текст. Отсутствующая ячейка (`null` / `undefined`) тонет на **дно в обоих направлениях**, потому что ветви null срабатывают раньше множителя направления.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```
`sort_column` + `sort_direction` зеркала **контролируемы**, и обработчик щелчка вызывает `on_sort_change` со следующим `SortConfig` — значением, которое *произвёл бы* тройной цикл (`table_next_sort`), а не состоянием, которое компонент хранит. Под этим сидит одно документированное расхождение: строки Rust — строки, поэтому компаратор зеркала сначала разбирает обе ячейки как числа и только затем откатывается к текстовому порядку. В образце выше это делает порядок убывания в зеркале `1204, 311, 96` — тогда как форма Vue, чьи ячейки настоящие числа, сортирует те же три строки так же; две формы расходятся только когда столбец держит числоподобные **строки**, где Vue сравнивает их как текст, а зеркало — как числа.

## Сгруппированные тела (sections)

`sections` заменяет `rows` списком групп `{ key, label, rows }`, и тело становится **одним `<tbody>` на секцию**, каждая во главе со строкой-полосой (`<th scope="rowgroup">`, `colspan` по всем столбцам). Шапка столбцов всё равно рисуется один раз сверху. Сортировка идёт *внутри* каждой секции и никогда не переупорядочивает сами секции; выбор охватывает всю таблицу (флажок шапки доходит до каждой секции); перетаскивание ограничено собственной секцией нажатой строки. Пустая секция сохраняет свою полосу — в этом и смысл режима, — а когда пусты все секции, замыкающая строка «нет данных» всё равно рендерится под полосами.

`key` секций должны быть уникальны: это ключи Vue тел секций и то, по чему движок перетаскивания разрешает ограниченную полосу.

`collapsibleSections` превращает каждую полосу в раскрывающий элемент (настоящая `<button>` с `aria-expanded` и декоративным шевроном): секция из `collapsedSections` (`v-model:collapsedSections`) или заданная в `defaultCollapsedSections` сохраняет полосу, но скрывает свои строки, а плоское индексное пространство, которым пользуются выбор и `reorder` (включая смещения секций), остаётся прежним. `update:collapsedSections` несёт весь следующий список свёрнутых ключей, а `section-toggle` — `{ key, collapsed }`. `sectionCells` рисует полосу как по одной ячейке на столбец, выровненной под шапкой столбцов, вместо одной ячейки-шапки с `colspan`: первый столбец данных несёт раскрывающий элемент + метку, если только его собственный слот `section-<key>` не забирает эту ячейку; каждый слот `section-<key>` получает `{ section, index, col, collapsed, toggle }` — место для агрегата по столбцу. Содержимое метки полосы заменяет слот `band-label` (полезная нагрузка `{ section, index, collapsed }`) внутри раскрывающего элемента; слот `section` забирает всю полосу в режиме полос (полезная нагрузка `{ section, index, collapsed, toggle }`) или первую ячейку полосы в режиме `sectionCells` (в полезной нагрузке есть и `col`; слот `section-<key>` этой колонки побеждает, если заданы оба). Пока свёрнутая секция скрывает строки, знаменатель пилюли прогресса — число видимых строк. Держите содержимое `band-label` на уровне фраз — когда секция сворачиваемая, оно едет на раскрывающей кнопке.

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```
`sections` есть только во Vue. Зеркало его опускает, и причина записана в шапке исходников: рендер полос не перенесён в эту волну, а состояние DOM на секцию понадобилось бы только *указательной* полосе, ограниченной секцией, — клавиатурная половина и так выдаёт плоские индексы. Страница Rust, которой нужны полосы, рендерит несколько `Table` (или разметку хоста) вместо этого; плоский образец выше — честное зеркало строк, без двух полос.

## Действия строки, хваты перетаскивания и копируемые ячейки

`manageable` добавляет замыкающую колонку в 36px с одним триггером ⋯ на строку (`HkRowActions` в режиме триггера), а нажатие порождает `manage(row, opener)` — элемент-opener там, чтобы меню хоста могло вернуть фокус при закрытии. Свойство ещё и принимает **гейт**: как функция он возвращает `true` (триггер рендерится), `false` (пустая ячейка — конвенция списка: строка без действий не получает ⋯, а не мёртвую кнопку) или `"disabled"` (аффорданс остаётся видимым, но отказывает в нажатии, для строк только для чтения).

`draggable` добавляет ведущую колонку хвата, чья ручка — `span[role="button"]` — намеренно не `<button>`, потому что нажатие на кнопку есть активация, а движок переупорядочивания должен читать это как перетаскивание. Клавиатурный путь первоклассный: сфокусированный хват берёт ArrowUp / ArrowDown и порождает `reorder(from, to)` с **индексами в ваши `rows`** (семантика `moveTo` у поля тегов: запись занимает место цели, а всё между сдвигается на один слот). Переупорядочивание **инертно, пока активна сортировка столбца**, — хваты рендерятся приглушёнными, отказывают в нажатиях и отбрасывают клавиатурного двойника, — потому что два индекса не могут описать перемещение внутри производного порядка; третий щелчок по отсортированной шапке (обратно к «без сортировки») и есть способ вернуть хосту перетаскивание.

`copyCells` (по умолчанию **включён**) — контракт от 2026-10-18 «ячейки — не проза»: щелчок по простому тексту ячейки копирует его через путь буфера обмена с тостом библиотеки, а массовое выделение перетаскиванием по таблице мертво (`data-copy-cells` ограничивает стиль без выделения). Оно копирует только **текстовые листья** — щелчок по обёртке вёрстки вокруг чипов ничего не делает, а не сметает текст каждого потомка, — и интерактивные потомки (кнопки, ссылки, вводы, `[data-no-copy]`) сохраняют свои щелчки.

Зеркало верно несёт флаги столбцов (`copyable`, `align`, `width`, `sortable`, `singleLine`, `minWidth`) и маркеры `data-copy-cell` / `title`, но его переключатель `copy_cells` **по умолчанию `false`**, потому что среда выполнения буфера обмена не подключена к стороне Rust в этой волне: `True` даёт хосту аффорданс Vue (ячейки без выделения и подсказку `title`), а само поведение копирования тогда — за хостом. Слоты `cell-<key>`, `header-<key>` (полезная нагрузка `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`) тоже не имеют аналога; зеркалирован был только слот `empty`.

Триггер ⋯ в зеркале — зеркалированный `IconButton` (ghost, размер 28, `DotsHorizontal`) — та же кнопка, которую рендерит `HkRowActions`, — и `on_manage` передаёт хосту разрешённый **ключ** строки, а не объект строки плюс opener. **Указательный** движок перетаскивания (поднятый клон-призрак, FLIP-сдвиг соседей, живое измерение полосы) не зеркалирован: он опирается на ref-ы экземпляра и измерение вёрстки, которое фреймворк здесь выразить не может, поэтому колонка хвата в Rust — только клавиатурная половина. Гейт Vue — *функция* на строку — тоже не может быть полем свойств, поэтому вердикт переехал на строку.

## Пустое состояние и подпись

Пустое состояние — одна строка на все столбцы (`colspan` = столбцы + необязательные колонки выбора / перетаскивания / управления), и это единственная строка, которую рендерит тело, когда отображаемых строк нет, — отсортированная в ничто или отфильтрованная в ничто таблица всё равно показывает свою шапку. Слот `empty` переопределяет текст; `emptyText` по умолчанию `""`, и пустая строка проваливается к локализованной строке «No data», поэтому значение по умолчанию никогда не пустая ячейка.

`caption` рендерит `<caption>` только для скринридера — верное место для имени таблицы в хосте без близкого заголовка; это не видимый заголовок.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```
## Размеры, плотность и прокрутка хоста

`size` выбирает ступень плотности (`sm` / `md` / `lg`, по умолчанию `md`) и является единственной метрической ручкой: он пишет `hk-table-{size}` на корне `table.hk-table`, а высотой строки, отступом ячеек и ступенью шрифта для каждой владеет таблица стилей. `bordered` рисует линии сетки и внешнюю рамку, `striped` тонирует чередующиеся строки, а `hover` добавляет заливку строки — эти три независимые булевы, и обе формы компилируют `HkTable.scss`, поэтому таблица Vue и таблица Rust с теми же флагами выглядят одинаково.

Горизонтальный прокрутчик принадлежит компоненту, а не хосту: корень — `div.hk-table-host`, и единственный элемент с `overflow-x: auto` — `div.hk-table-wrapper` внутри него, поэтому широкая таблица прокручивается на своём краю, а не растягивает страницу. Постраничный вывод — отдельный компонент. Оба закрепления живут в компоненте: `stickyHeader` удерживает строку заголовка у верха прокручивающего предка, а `sticky: "start" | "end"` столбца закрепляет его на логическом краю (см. раздел о закреплении выше).

### Закреплённая шапка и фиксированные столбцы (решение пользователя 2026-12-19)

Оба закрепления живут в **компоненте**, а не копируются каждой таблицей стилей хоста: `stickyHeader` удерживает строку заголовка у верха прокручивающего контейнера, а `sticky: "start" | "end"` столбца закрепляет его на **логическом** краю (`inset-inline-start` / `inset-inline-end`, поэтому RTL-хост зеркалится без правок на стороне вызова). Соседние закреплённые столбцы одного края **накапливают** свои `width` (только в `px`), так что блок идентичности закрепляется целиком; у края `end` порядок обратный (первый столбец у правого края). Фон закреплённой ячейки непрозрачен и `border-box` — принятая плата: она не показывает подсветку или зебру своей строки.

Обоим закреплениям нужен прокручивающий контейнер со стороны хоста, прокручиваемый по **обеим** осям (`HkScrollContainer axis="both"` или панель с `overflow: auto`): собственная обёртка компонента прокручивается только по горизонтали, а её высота равна таблице, поэтому `top: 0` там никуда не поедет. Поэтому таблица с закреплённой шапкой передаёт роль прокрутки обёртки этому предку (`overflow-x: visible` при `:has(> .hk-table-sticky-header)`), и он отвечает за обе оси; без такого предка флаг ничего не делает, а таблица заодно теряет и собственную горизонтальную прокрутку. Дайте также `sticky` значение `width` в `px` не меньше самого широкого содержимого столбца.


```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```
Две карточки различаются только флагами плотности, и длинная первая ячейка — то, что делает собственную прокрутку обёртки видимой в обеих, — рамка в 420px никогда не расширяется. `total` на второй таблице — интеграция только Vue: он что-то значит только под охватывающим прокручиваемым доком прогресса (см. ниже).

### Строки-плашки (2026-12-19, решение пользователя)

Некоторые строки не укладываются в модель столбцов: строка «не применимо» в сравнительной таблице или строка сводки авиакрыла складывает целую группу столбцов в одну метку. Пометьте объект строки экспортируемой константой `HkTableRowSpanField` (значение `true`), чтобы сделать его **строкой-плашкой**: она рендерит **все столбцы `sticky: "start"`** (замороженный блок остаётся выровненным и закреплённым, пустые ячейки включительно) и складывает остальное в ОДНУ ячейку `colspan`, наполняемую слотом `span-row` (полезная нагрузка `{ row, index }`).

Строка-плашка **инертна**: она не участвует в выделении, перетаскивании-сортировке и слое копирования; при включённых `selectable` / `draggable` / `manageable` она по-прежнему рендерит эти ведущие ячейки **ПУСТЫМИ**, сохраняя выравнивание столбцов без обещания действий. Зеркало Rust пока не несёт строки-плашки (Vue-only delta рядом с `sections`).

### Настраиваемые заголовки столбцов (2026-12-20, решение пользователя)

Иногда компонующему потребителю нужна ячейка заголовка, которую таблица не умеет рисовать: значок типа поля, меню столбца, отметка обязательности. Слот `header-<key>` забирает только **подпись**: всё остальное (`<th>`, его классы, вставка при закреплении, возможность сортировки) остаётся у таблицы, поэтому столбец продолжает закрепляться и сортироваться, а потребитель рисует своё.

Его полезная нагрузка — `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`. `colIndex` считает **столбцы**, а не ячейки DOM: служебные столбцы (выделение, перетаскивание, действия строки) могут стоять перед данными. `toggleSort()` запускает сортировку таблицы и бездействует, когда `canSort` ложно. `sortKey` / `sortDirection` — **живое состояние сортировки таблицы**, поэтому индикатор по столбцу сравнивает `sortKey` с `col.key` и только тогда читает `sortDirection`.

Нажатие на элемент управления **внутри** слота принадлежит этому элементу — оно не всплывает в сортировку (то же правило, что слой копирования применяет к содержимому ячеек). Содержимое, не являющееся элементом управления, но желающее свой клик, помечает себя `data-no-copy` и тоже не поглощается сортировкой.

Слот заменяет встроенную обёртку подписи: блочный корень может вытолкнуть шеврон сортировки таблицы на вторую строку, а текст внутри слота наследует `uppercase` / `nowrap` / `user-select: none` заголовка. Заголовок только с иконкой должен задать `Column.headerLabel` — слот убирает единственное текстовое имя `<th>`, и тогда доступное имя несёт `aria-label` (оно же побеждает видимый текст слота, когда есть оба).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**Свойства** — `Table`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->
Три вещи, которые сгенерированные таблицы выше показать не могут, потому что это не объявления свойств:

- **Слоты.** `cell-<key>`, `header-<key>` (полезная нагрузка `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`), `span-row` (полезная нагрузка `{ row, index }`), `section` (полезная нагрузка `{ section, index, collapsed, toggle }`) и `empty` — слоты Vue этого компонента: передавайте их объектом детей (`{{ "cell-state": … , empty: () => … }}`), никогда свойствами — ни один из них не появляется в таблице свойств. Слот `footer-<key>` рисует ячейку подвала своего столбца (полезная нагрузка `{ col, colIndex }`): при наличии хотя бы одного такого слота таблица рисует строку `<tfoot>` (остальные ячейки пустые). Слот `band-label` (полезная нагрузка `{ section, index, collapsed }`) называет метку раскрывающего элемента; слот `section-<key>` (полезная нагрузка `{ section, index, col, collapsed, toggle }`, `<key>` = ключ СТОЛБЦА) заполняет одну ячейку полосы в режиме `sectionCells`.
- **Поля столбца.** Интерфейс `Column` (`key`, `title`, `headerLabel`, `width`, `sortable`, `align`, `copyable`, `singleLine`, `minWidth`) — тип элемента `columns`; таблица перечисляет свойство, а не форму его элемента — форма в разделе `Columns and rows` выше.
- **Нет свойства `selectedRows`.** Компонент объявляет `update:selectedRows` в `emits` и только его, поэтому поддерживаемая привязка — `v-model:selectedRows`; литеральная пара `selectedRows` / `onUpdate:selectedRows` проваливает проверку типов с `TS2322` (проверено на собственном примере этой страницы).

## Доступность

- Таблица — настоящая `<table>` с `<thead>` / `<tbody>`, поэтому шапки столбцов объявляются по столбцу. `caption` становится `<caption>` (стилизация только для скринридера) и задуман как имя для таблицы, у чьей страницы-хоста нет собственного заголовка.
- Сортируемая шапка — кликабельный `<th>` без `aria-sort` в обеих формах: текущее направление несут глиф (`ChevronUp`, повёрнутый при убывании) и класс `hk-table-header-sorted`. Ничто об изменении не объявляется — шапка не кнопка и не имеет нажатого состояния, — поэтому таблица, отсортированная на сервере, должна сообщать свой порядок текстом (строка подписи, строка состояния), а не полагаться на шеврон.
- Флажки выбора — нативные вводы внутри `<label>`, поэтому флажок шапки и флажки строк достигаются и переключаются как любой другой флажок. Зеркало добавляет `aria-checked="mixed"` для частичного состояния; флажок шапки во Vue двоичный, поэтому частичный выбор там читается как неотмеченный.
- Столбец только с глифами берёт доступное имя из `headerLabel` (только Vue — у `TableColumn` зеркала такого поля нет, поэтому пустой заголовок там — по-настоящему безымянная шапка). Шапка колонки ⋯ — `sr-only` span «Row actions» с обеих сторон, а шапка колонки перетаскивания — `aria-hidden`.
- Хват перетаскивания фокусируется (`tabindex="0"`, `role="button"`), назван «Reorder …» из первой ячейки строки и заявляет `aria-keyshortcuts="ArrowUp ArrowDown"`. Пока активна сортировка, он `aria-disabled` и отказывает и указателю, и клавишам, поэтому инертное состояние объявляется, а не молчит.
- Щелчок для копирования — улучшение на обоих лицах, и ему нужен флаг, который его включает: Vue включает `copyCells` по умолчанию и метит копирующую ячейку курсором `pointer` плюс локализованной подсказкой `title`; `copy_cells` зеркала по умолчанию **выключен** (среда выполнения буфера обмена не подключена), поэтому таблица Rust не копирует вовсе, пока хост его не включит, — `data-copy-cells`, маркер ячейки и подсказка `title` тогда появляются по тому же предикату, что использует Vue. Интерактивные потомки сохраняют собственную активацию на обоих лицах, поэтому кнопка внутри копируемой ячейки всё равно кнопка.
- Обёртка — блок `overflow-x: auto`: она не является собственным фокусируемым регионом прокрутки, поэтому прокрутка с клавиатуры достигает её через сфокусированную ячейку, а не как остановку Tab. Оверлейная полоса прокрутки формы Vue — хром перетаскивания указателем поверх этого.

## Связанные компоненты

- [HkEditableTable](./editable-table.md) — этот компонент плюс редакторы, колонка удаления и строки валидации.
- [HkCardList](./card-list.md) — те же записи строками списка, а не столбцами, с чипами значков и замыкающей дорожкой.
- [HkScrollProgressDock](./scroll-progress-dock.md) — пилюля вьюпорта, с которой регистрируется эта таблица, и её знаменатель `total`.
- [HkFilterBar](./filter-bar.md) — ряд чипов, сужающий список до того, как он дойдёт до таблицы.
- [HkRowActions](./row-actions.md) — триггер ⋯, который рендерит колонка управления, в его режимах триггера и меню.
