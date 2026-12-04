---
title: Cell Ячейка
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell Ячейка

`Cell` — поверхность устаревшей миграции: одиночная ячейка таблицы из Rust-крейта. Она выдаёт `<td>`, чей список классов считывается из переданного хостом `ColumnDef` (`hk-cell` плюс выравнивание колонки), проставляет индексы строки и колонки как атрибуты `data-*` и либо печатает своё `value`, либо передаёт его рендереру, который предоставляет хост. Он не рисует заголовок колонки, строку, таблицу или `thead` — их собирает хост.

Новый код не должен собирать тело из `Cell`. Поверхность Vue предоставляет `HkTable`, который владеет всей таблицей: он принимает один массив `columns` и один массив `rows`, сам рендерит `<thead>` / `<tbody>` / `<caption>` и добавляет размеры, зебровую раскраску, наведение, сортировку, выделение, действия строки и возможности копирования, которые страница, собранная из разрозненных ячеек, вынуждена изобретать заново.

- Прибегай к нему только при миграции страницы на Rust, которая уже рендерит такую форму. На новой поверхности используй `HkTable` — ячейка там это значение в объекте строки, а не компонент.
- `HkTable` также даёт каждой ячейке заголовка `scope="col"` и позволяет помечать колонку как сортируемую; `Cell` предоставляет флаг `sortable` на своей колонке, но сама ячейка никогда не рисует признак сортировки (это делает отдельная полоса `Sort` — см. [Sort](./sort.md)).
- Одиночная ведущая колонка с флажками, а не ячейки данных, — это [Selection](./selection.md) или [RowSelection](./row-selection.md); строки поверх ячеек — это [ListRow](./list-row.md).

## Импорт

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` — обычная функция, `Cell(CellProps { … })`. Внутри `rsx!` любое свойство можно опустить, кроме `column`, единственного обязательного поля (`ColumnDef` реализует `Default`, поэтому `column: ColumnDef::default()` компилируется — он просто рендерит ячейку с пустым `data-key` и выравниванием по левому краю). `CellProps` и `ColumnProps` есть в prelude; `ColumnDef`, `ColumnAlign`, `CellRenderer` и `create_cell_renderer` — нет, поэтому хост, который их называет, берёт их из `hikari_components`, как это делает строка импорта выше. Замыкание `render` оборачивается свободной функцией `create_cell_renderer`, которая является единственным публичным конструктором этого типа.

## Одна ячейка

Список классов строится из колонки, а не из ячейки: `hk-cell`, затем `hk-align-left` / `hk-align-center` / `hk-align-right` из `ColumnDef::align`, затем `hk-cell-hover` у каждого экземпляра, затем `hk-cell-editable`, когда включён `editable`, затем всё, что добавит хост через `class`. `<td>` всегда несёт `data-row-index`, `data-col-index` (оба `"0"`, если не заданы) и `data-key` (`column_key` колонки), а также — только на пути по умолчанию — `data-editable`.

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

## Пользовательский рендерер

`render` принимает `CellRenderer`, то есть `Rc<dyn Fn(&str, usize, usize) -> Element>`; `create_cell_renderer` строит его из замыкания, которое получает `value` и два индекса. С рендерером компонент возвращает `td` **до** выполнения пути по умолчанию, поэтому `data-editable` не проставляется, а `editable` доходит только до списка классов. Ячейка по-прежнему не печатает собственной обёртки: то, что вернёт замыкание, попадает прямо внутрь `<td>`.

Рендерер не входит в `PartialEq` у `CellProps` (сравниваются только `value`, `column`, два индекса, `class` и `editable`), поэтому перерендер не вызывается подменой на другое замыкание с теми же значениями.

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```

## Замечания о форме

- `title` у `ColumnDef` **не** рендерится компонентом `Cell`: это текст заголовка, который размещает другой компонент (`<th>` у `HkTable` или `Column`). Ячейка, построенная из колонки с заголовком, всё равно показывает только `value`.
- `width`, `min_width`, `max_width`, `fixed`, `sortable`, `filterable`, `resizable` и собственный `class` колонки внутри `Cell` никто не читает; список классов берётся только из `align` и `class` хоста.
- `class` добавляется после классов палитры без собственного разделяющего пробела, поэтому колонки на основе `..Default::default()` и с пустым `class` сохраняют хвостовой пробел, который оставляет сборщик палитры — косметика в разметке, безвредно в CSS.

<!-- api:start -->
## API

### Rust

**Свойства** — `Cell`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## Доступность

- Компонент выдаёт настоящий `<td>`, поэтому он наследует семантику той таблицы, в которую его обернул хост, — но он не пишет ни `scope`, ни связи с заголовком, ни `role`. `HkTable` выдаёт `<th scope="col">` для каждого заголовка; собранная вручную таблица должна сама предоставить строку заголовка и её `scope`.
- Индексы `data-*` — это крючки для CSS и тестов хоста, а не для вспомогательных технологий: позиция строки и колонки никогда не объявляется из них.
- `editable` — это только класс и (на пути по умолчанию) атрибут `data-editable`. Нет ни `<input>`, ни `contenteditable`, ни `aria-readonly`, поэтому ячейка, помеченная как редактируемая, всё равно остаётся простым текстом — признак редактирования должен построить хост.
- Текст — это тело ячейки; вывод пользовательского рендерера вставляется дословно внутрь `<td>`, и поэтому имя и роль — ответственность хоста.

## Связанные компоненты

- `HkTable` — таблица Vue, заменяющая собранное вручную тело из ячеек: определения колонок, сортировка, выделение и действия строки в одном компоненте.
- [Sort](./sort.md) — полоса сортировки, принадлежащая набору колонок, а не признак на одной ячейке.
- [Selection](./selection.md) и [RowSelection](./row-selection.md) — ведущая колонка выделения и флажок для каждой строки.
- [ListRow](./list-row.md) — форма строки для списка, когда данные не являются сеткой.
- [Table](./table.md) — страница компонента для таблицы на Rust, под которую эта ячейка писалась.
