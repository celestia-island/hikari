---
title: Sort Сортировка
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort Сортировка

`Sort` — устаревшая (legacy) поверхность миграции: панель сортировки крейта Rust — один `<button>` на каждый сортируемый столбец из списка `columns`, каждая выводит заголовок столбца и глиф направления, плюс кнопка "Clear", которая появляется только пока задано направление. Она рисует элементы управления и сообщает следующее состояние сортировки; она никогда ничего не сортирует сама и не отрисовывает никакой таблицы.

Новый код должен сортировать через `HkTable`, который делает заголовок столбца самим элементом управления сортировкой: `sortable` на таблице или на отдельном столбце вооружает её, заголовок циклически переключает по возрастанию → по убыванию → выключено, а строки переупорядочиваются в компоненте.

- Прибегай к `Sort` при миграции страницы Rust, чья таблица нарисована вручную и нуждается в панели рядом; на новой таблице используй `sortable` из `HkTable`.
- `Sort` — это панель столбцов; сортировка `HkTable` живёт в заголовках. Оба никогда не сосуществуют в одной таблице.
- Сортирующий *фильтр* по записям, а не панель столбцов, — это [FilterBar](./filter-bar.md); одиночный селектор — `HkSelect`.

## Импорт

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` — обычная функция, `Sort(SortProps { … })`. Внутри `rsx!` `column` по умолчанию равен `""`, `direction` — `SortDirection::None`, `columns` — пустому списку, `class` — `""`, а `on_sort_change` — `None`, поэтому панель без столбцов допустима и отрисовывает пустой `div.hk-sort`. `SortProps` находится в прелюдии; `SortDirection`, `SortConfig` и `ColumnDef` — нет, поэтому хост, который их называет, берёт их из `hikari_components` (значения перечислений, написанные внутри `rsx!`, импорта не требуют).

## Панель

Контейнер — `div.hk-sort` (переносящаяся флекс-строка с зазором 8px), и `class` добавляется после него. Кнопку получают только столбцы с включённым флагом `sortable` — `hk-sort-button` плюс `hk-sort-active`, когда этот столбец активен и направление не `None`. Каждая кнопка содержит `span.hk-sort-title` (значение `title` столбца) и `span.hk-sort-indicator` — глиф.

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## Направление и кнопка Clear

Направление показывается символом, а не значком: `⇅`, когда ничего не отсортировано, `↑` по возрастанию и `↓` по убыванию — индикатор активного столбца получает стрелку, каждый другой столбец сохраняет `⇅`. Когда `direction` не `None`, в конец добавляется `button.hk-sort-clear`, содержащая текст "Clear" и небольшой крестик SVG; она сообщает пустой столбец с `SortDirection::None`.

`SortDirection::toggle` обходит `None → Ascending → Descending → None`, а `SortDirection::icon` — то, что порождает три глифа. Устаревший `SortDirection::class` всё ещё существует для совместимости исходников, но возвращает `hk-sort-asc` / `hk-sort-desc`, которые не испускает ни один компонент и не стилизует ни одна таблица стилей.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## Что сообщает нажатие

`on_sort_change` — это `EventHandler<SortConfig>`, где `SortConfig` несёт `column` и `direction`. Нажатие активного столбца вызывает `SortDirection::toggle`; нажатие другого столбца всегда начинается с `SortDirection::Ascending`. Кнопка Clear вызывает его с пустым столбцом и `SortDirection::None`. Хост применяет порядок и передаёт обратно новые `column` / `direction`; компонент не держит собственного состояния, и снимок никогда не запускает обработчик.

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `Sort`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## Доступность

- Каждый элемент управления — настоящий `<button>`, поэтому он в порядке Tab, Enter и Space его активируют, а скринридер объявляет кнопку, названную своим текстом ("Name", "Qty", "Clear").
- Направление передаётся глифом (`⇅` / `↑` / `↓`), который скринридер может прочитать как символ или пропустить; нигде не пишется `aria-sort`, и активная кнопка не получает `aria-pressed`. Пользователь, который не видит глиф, не получает объявления о том, какой столбец отсортирован и в каком направлении.
- Активное состояние — это класс (`hk-sort-active`), используемый для цвета индикатора; глифы и заголовки неактивных столбцов во всём остальном идентичны, поэтому два состояния различаются только цветом и стрелкой.
- Имя кнопки очистки — её видимый текст "Clear", без дальнейшего контекста — в панели столбцов она не говорит, какую сортировку очищает. Поставь её рядом с панелью с собственным текстом хоста, когда смысл не очевиден.
- Столбцы без отметки `sortable` не порождают кнопки вовсе, поэтому об их отсутствии ничего не объявляется.

## Связанные компоненты

- `HkTable` — таблица Vue, чьи заголовки столбцов являются элементом управления сортировкой, с упорядочиванием за тебя.
- [Cell](./cell.md) — ячейки данных, которые сортирует панель.
- [Selection](./selection.md) — столбец выделения, обычно стоящий рядом с сортируемыми столбцами.
- [FilterBar](./filter-bar.md) — сужение списка, а не его упорядочивание.
- [Table](./table.md) — страница компонента для таблицы Rust, ради которой эта панель и писалась.
