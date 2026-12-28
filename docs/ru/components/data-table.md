---
title: Таблица данных
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# Таблица данных

`HkDataTable` — это сетка с типизированными полями (формат Feishu/Airtable), **собранная на** [HkTable](./table.md), а не форк. Столбцы берутся из модели полей (`HkDataField`: текст, число, выбор, мультивыбор, дата, булево, статус, формула, связь), строки — записи со стабильным id, а ячейки адресуются ключом поля. Сетка (ритм заголовка, полосы секций, регистрация прокрутки, доступность) остаётся в HkTable; этот компонент добавляет заголовок поля (слот `header-<key>`), типизированный рендер ячеек (слот `cell-<key>`), сортировку, редактирование и стыки формул/связей.

Rust-сторона — это **зеркало только для чтения**, собранное на Rust `Table`: оно отображает типизированные записи с теми же заголовками со значком типа, в том порядке, в котором их передал хост. Оно никогда не вычисляет формулы (ячейка формулы показывает значение, которое хост уже вычислил) и не несёт редактирования, сортировки, поиска и фильтров — они живут в Vue-компоненте. Слой данных — набор чистых функций в `HkDataTable.ops.ts`. Vue-компонент подключает помощники сортировки, фильтра, поиска, приведения типов и проекции формул, а также группировку (`groupBy`), пагинацию (`pageSize` / `page`), сводки столбцов (`summaries`) и окно виртуализации с фиксированной высотой строки (`virtual`). На стороне хоста остаются только помощники CSV — панели импорта/экспорта нет.

## Начало работы
Таблице нужна модель полей и список записей. Редактирование контролируемое: `records` принадлежит хосту, и он применяет `update:records` (если проигнорирует — ячейка сохранит прежнее значение).

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## Типизированные поля

Три раздела ниже описывают **Vue**-компонент. Rust-зеркало отображает те же ячейки, но не несёт поведения редактирования, сортировки, поиска и фильтров — его граница описана в разделе «Rust-зеркало» ниже.

- `text` / `date` / `select` / `status` / `multi-select` выводятся текстом; редактор — текстовое поле (мультивыбор делится по запятым, select/status обрезаются).
- `number` выводит число и редактируется числовым полем; нечитаемый ввод остаётся исходной строкой, а не молча становится 0.
- `boolean` выводит галочку при истине и редактируется приведённым значением истина/ложь.
- `formula` выводит вычисленное значение и никогда не редактируется.
- `relation` выводится через хук хоста или сырые id целей ; при `editable` редактируется как обычный текст (id целей через запятую) — хост, которому нужен выбор, предоставляет свой слот `cell-<key>`.

Поле может также нести `width` (любая CSS-длина) и `align` (`"left" | "center" | "right"`). Оба напрямую уходят в колоночную модель таблицы, так что числовой столбец можно сделать узким и выровненным вправо без таблицы стилей потребителя; если `width` не задан, столбец подстраивается под содержимое.

## Сортировка, поиск и фильтры

Каждая ячейка заголовка несёт управление сортировкой, цикл по возрастанию → по убыванию → выкл., и шлёт `sort-change` (сообщая ведущий столбец стека). Если не передано ни одно из свойств сортировки, таблица остаётся одноколоночной: новый столбец ЗАМЕНЯЕТ активный.

`defaultSort` задаёт неуправляемый стек приоритетов из `{ field, direction }` (`index 0` — ведущий) и переводит таблицу в многоколоночную сортировку; `multiSort` — управляемая форма (`v-model:multiSort`), массив принадлежит хосту, обновления приходят через `update:multiSort`. Весь стек применяется лексикографически: каждый заголовок держит собственный цикл по возрастанию → по убыванию → выкл. и не стирает другие столбцы, а `sorts-change` после каждого переключения сообщает стек целиком. `search` — поиск подстроки по всем ячейкам; `filters` сопоставляет ключи полей ожидаемым значениям (точно для select / status / boolean, подстрока без учёта регистра для остальных). Всё это props — компонент не владеет панелью инструментов.

## Группировка, страницы и большие таблицы

`groupBy` размещает строки под полосами, названными этим полем (группировка по ОТОБРАЖАЕМОМУ значению — результату формулы, тексту связи; его же читают поиск, фильтры и сортировка. Метка полосы — это значение, в порядке первого появления). `pageSize` вместе с `page` (`v-model:page`) рисует постраничную навигацию под таблицей; страницей владеет хост и получает `update:page`. `virtual` принимает `{ height, rowHeight, overscan }`: положительная высота делает таблицу собственным портом прокрутки фиксированной высоты, и между распорками рисуется только видимый срез. `groupBy` отключает только это ОКНО, а не порт прокрутки: сгруппированная таблица сохраняет тот же порт фиксированной высоты и рисует все сгруппированные строки, потому что полоса секции должна оставаться вместе со своими строками. `scrollDock` монтирует [HkScrollProgressDock](./scroll-progress-dock.md) над этим портом (его пилюля считает загруженные строки — или только видимые строки, пока свёрнутая секция скрывает строки) и позволяет ему принять поддерево таблицы даже под доком каркаса документа. `summaries` сопоставляет числовым полям режим и рисует строку итогов по всем строкам, пропущенным поиском и фильтрами (все страницы); слот `footer-<key>` заменяет одну ячейку. `collapsibleSections`, `collapsedSections` (`v-model:collapsedSections`), `defaultCollapsedSections` и `sectionCells` передаются в HkTable, как и слоты `section` / `band-label` / `section-<key>`; события `update:collapsedSections` и `section-toggle` пробрасываются.

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

`visible-range` (`{ r1, r2 }`, глобальные строки) срабатывает, когда виртуальное окно показывает НОВУЮ полосу строк; прокрутка в пределах той же полосы ничего не даёт, пустое окно — тоже. Не зависит от `rangeSelect`: нужен хосту, который подгружает большой лист по требованию и предварительно загружает названную полосу.

## Формулы

Поле `formula` несёт текст выражения, вычисляемый движком hikari-wasm-formula через `useFormula`. Записи обрабатываются пакетом через `evalFormulaBatch` и проецируются в домен значений движка через `toFormulaCells` (массивы склеиваются запятой, объекты читаются как пусто). Ошибка движка красит ячейку предупреждающим цветом и кладёт `code` / `detail` в title.

## Rust-зеркало

`DataTable` на Rust только для чтения собирается на Rust `Table`: типизированные записи, те же заголовки со значком типа, в заданном порядке. Ячейка формулы показывает значение, которое хост уже вычислил; ячейка связи соединяет свои id (или длинное тире, когда у неё нет членов); булево значение выводит локализованное слово. На этой стороне нет редактирования, сортировки, поиска и фильтров — упорядочьте записи до передачи.

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## Связи

Ячейка связи хранит только id целевой записи(ей). Компонент никогда не разрешает другую таблицу: передайте `relationDisplay(field, value)`, и хост выполнит собственный поиск; без него сырые id склеиваются запятой.

## Редактирование

Полностью **контролируемый**: двойной клик по ячейке (или фокус и Enter / F2), Enter или blur фиксирует, Escape отменяет. Редактор получает фокус в момент открытия. Enter и Escape поглощаются редактором — форма хоста вокруг таблицы не отправляется, а объемлющий диалог не закрывается. Компонент шлёт `update:records` (новый массив) и `cell-change` и никогда не мутирует массив хоста — хост, игнорирующий `update:records`, сохраняет старое значение. Копии поверхностные: изменённая запись и её `cells` — новые объекты, остальные сохраняют ссылки, вложенные массивы общие.

## Выделение диапазона

`rangeSelect` превращает сетку в инструмент выделения диапазона, чтобы хост мог сопоставить выделение со своими координатами (например, заметка к таблице на `Sheet1!B2:D5`). Передайте `{ mode }`, где `mode` — `cells`, `rows`, `cols` или `any`; выделение передаётся через `v-model:range` как `HkDataRange` — `{ r1, c1, r2, c2, kind }`, включительно и нормализовано, в **пространстве отображаемых индексов**: строки по всем страницам в отсортированном и отфильтрованном порядке, столбцы в порядке `fields`. Нажатие на ячейку закрепляет прямоугольник, растягиваемый перетаскиванием — перетаскивание, вышедшее за пределы таблицы, продолжается при возвращении указателя, а отпускание в любом месте завершает жест; Shift+нажатие на заголовок выбирает целые столбцы (обычное нажатие сортирует, выбор столбца никогда не сортирует); нажатие на полосу заголовка строки — она есть, когда строки можно выбирать — выбирает целые строки. Shift+нажатие на ячейку расширяет от существующего якоря. Якорная ячейка получает фокус: стрелки двигают её, Shift+стрелки расширяют прямоугольник, Escape очищает; строки и столбцы выбираются указателем. Двойной щелчок редактируемой ячейки сохраняет свой смысл. Хост, который сам сортирует или фильтрует, очищает выделение. В разбитой на страницы или оконной таблице клавиатурный шаг за пределы отрисованных строк листает страницу (`update:page` — применяет хост) или прокручивает окно, прежде чем якорь получит фокус; хост, игнорирующий `update:page`, сохраняет выделение, но якорь остаётся неотрисованным.

## Слоты и полезная нагрузка

Слот `header-<key>` потребителя заменяет стандартное управление сортировкой и получает `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }` — **живое** состояние сортировки ЭТОЙ таблицы (собственная сортировка HkTable здесь никогда не включается): `sortKey`/`sortDirection` говорят про этот столбец, а `sorts` — весь стек приоритетов и `sortIndex` — его позиция с нуля (-1, когда столбец неактивен). Слот `cell-<key>` получает `{ row, value, index }` от HkTable, где `row` — это ячейки записи плюс внутренний ключ `__id` (идентификатор строки); поле с именем `__id` поэтому зарезервировано и перезаписывается. Id записей должны быть уникальными и непустыми — это ключи строк. `colIndex` — индекс в `fields`. Слот `footer-<key>` потребителя заменяет одну ячейку сводки (полезная нагрузка `{ col, colIndex }`); как и в HkTable, строка подвала рисуется при наличии ЛЮБОГО слота подвала — с `summaries` или без.

## Доступность

Имя управления сортировкой локализовано и отражает состояние (по возрастанию / по убыванию); когда сортируют несколько столбцов, каждый активный заголовок называет своё направление, а глиф номера приоритета декоративен. Истинная булева ячейка — значок со скрытым текстом; редактируемая ячейка может получать фокус и открывает редактор с клавиатуры; у редактора есть имя. Ошибка формулы показывается предупреждающим глифом с `code: detail` в title ячейки (только при наведении).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**Свойства** — `DataTable`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## Известные ограничения
- Помощники CSV живут в слое данных, а не на панели: импорт/экспорт подключает сам хост. Полностью пустая запись в таблице с одной колонкой не переживает круговой обмен (в тексте она неотличима от пустой строки).
