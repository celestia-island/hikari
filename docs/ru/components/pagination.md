---
title: Pagination Постраничный вывод
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination Постраничный вывод

`Pagination` — поверхность миграции устаревшего кода: полоса страниц Rust-крейта — стрелка «назад», номера страниц (простой ряд до семи страниц, окно с кнопками-многоточиями за его пределами), стрелка «вперёд» и, при желании, показание «x–y of n» и выбор размера страницы. Она не рендерит строк и ничего не запрашивает: хост говорит, сколько элементов есть, а полоса сообщает, какую страницу попросили.

`PaginationButton` — кнопка одной страницы, из которой построена полоса, и у неё нет собственной страницы; эта страница документирует её вместе с полосой, которая ею управляет. Она рендерит либо стрелку, либо число, либо многоточие и оборачивает результат в свечение, дающее полосе подсветку нажатия, — и это единственный член семейства, **недостижимый из `rsx!`** ни в одном написании (см. «PaginationButton» ниже).

Новому коду стоит выводить страницы через `HkCardList`, который владеет всей поверхностью списка — строками, итогом, пустым состоянием и собственным пейджером, — а не монтировать полосу рядом с нарисованной вручную таблицей или списком.

- Обращайтесь к `Pagination` при миграции страницы Rust, держащей строки и пейджер отдельно; на новом списке используйте `HkCardList`.
- Собственные страницы полосы — простой текст за пределами этого компонента; что содержит каждая страница — дело хоста.
- Показание положения прокрутки, а не страниц, — это `ScrollProgressDock`; хвост «загрузить ещё» — [LoadMore](./load-more.md).

## Импорт

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```
`Pagination` — обычная функция, `Pagination(PaginationProps { … })`. Внутри `rsx!` `current` по умолчанию равно `1`, `page_size` — `10`, `show_size_changer` и `show_total` — `false`, `page_size_options` — `[10, 20, 50, 100]`, `class` — `""`, два обработчика — `None`, а `instance_id` — `None`; `total` — единственное поле без объявленного значения по умолчанию (его заполняет макрос). И `PaginationProps`, и `PaginationButtonProps` есть в prelude; `PaginationButtonContent` — нет, поэтому хост, называющий перечисление, берёт его из `hikari_components`.

## Страницы и окно

Число страниц выводится из `total` и `page_size` — `(total - 1) / page_size + 1`, причём `0` элементов считается одной страницей. До семи страниц полоса печатает каждое число как `button.hk-pagination-item`, текущее ещё и с `hk-pagination-active`; за семью она печатает `1`, многоточие-переход, когда окно сдвинулось вправо, текущую страницу с двумя соседями, второе многоточие, когда справа остаются страницы, и последнее число.

`current` засевает полосу; после этого полоса держит собственный сигнал страницы. Стрелка «назад» `disabled` на странице 1, «вперёд» — на последней, и обе — глифы `Arrow` внутри одной оболочки кнопки; каждая кнопка, включая стрелки, обёрнута в `Glow`, чтобы основной прожектор следовал за нажатием.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```
## Итог, размер страницы и многоточие

`show_total` добавляет в начало `div.hk-pagination-total`, держащий текущее окно как текст; `show_size_changer` добавляет в начало `div.hk-pagination-size-selector`, держащий `select.hk-pagination-size-select`, чьи опции приходят из `page_size_options`. Смена размера пересчитывает число страниц и зажимает страницу, если она теперь вышла за край, затем сообщает через `on_size_change`.

**Зеркало печатает два из них буквальным текстом.** `div.hk-pagination-total` рендерит строку `{_start}-{_end} of {total_items}`, а каждая опция размера рендерит `{size} / page` — смешанная строка передаётся дословно, а не интерполируется, поэтому читатель видит фигурные скобки. То же касается строки `Page 1 to {total_pages}` поповера перехода, которая вдобавок существует только внутри открытой ветви многоточия и потому никогда не появляется в снимке.

Кнопка-многоточие — не мёртвый текст: она открывает небольшой поповер с числовым полем, кнопкой-стрелкой и строкой «Page 1 to n» и прыгает при подтверждении. Два якоря-многоточия делят одно состояние перехода на экземпляр, поэтому и существует `instance_id`: две полосы с одинаковым (по умолчанию) id пишут два одинаковых DOM-id и открывают один слой — дайте каждой полосе свой.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```
## Что сообщает нажатие

`on_change` — это `EventHandler<u32>`, порождаемый с страницей, которую попросило нажатие (стрелки, число или переход); `on_size_change` — `EventHandler<u32>`, порождаемый с новым размером страницы. Полоса сначала двигает собственный сигнал, поэтому хост, игнорирующий обратный вызов, всё равно видит локальное движение страницы — подавайте `current` обратно только когда придут данные. Снимок декларативен: отметки в образцах приходят из одного `current`.

## PaginationButton

`PaginationButton` — оболочка кнопки, общая для элементов управления полосы: `div.hk-pagination-item` (плюс `hk-pagination-active`, когда `active`) с фиксированным встроенным блоком в 28px, держащий `Arrow`, `Text` или буквальное «...» из `PaginationButtonContent`, обёрнутый в `Glow`, если не `disabled`. Его `glow_blur` / `glow_color` / `glow_intensity` настраивают это свечение.

Здесь нет примера разметки, потому что **блок `rsx!` вообще не может его построить**: форма поле за полем, которую выдаёт макрос, требует `Default` на структуре свойств, а `PaginationButtonProps` выводит только `Clone, PartialEq, Props`, поэтому `PaginationButton { … }` падает. Три написания, проверенные против `cargo build` в собственном рабочем пространстве документации этого репозитория, и что каждое сообщило:

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```
Прямой вызов работает вне `rsx!` — `PaginationButton(PaginationButtonProps { … })` возвращает элемент, — но блок обязан заканчиваться корнем `rsx!`, поэтому пример документации не может его показать. Две вещи в этом вызове стоит знать, если переносите код вручную: `onclick` — это голый `EventHandler<MouseEvent>` (а не `Option<…>`, в отличие от каждого другого обработчика в этом семействе), поэтому пишется `onclick: event_handler(|_event: MouseEvent| ())`; и сама полоса **не** использует этот компонент — `Pagination` строит собственные элементы `button.hk-pagination-item`, поэтому элементы управления полосы — настоящие кнопки, а блок этого компонента — `div`.

<!-- api:start -->
## API

### Rust

**Свойства** — `Pagination`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**Свойства** — `PaginationButton`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->
## Доступность

- Элементы управления страницами полосы — настоящие элементы `<button>`, поэтому они в порядке Tab и активируются Enter / Space; отключённые стрелки действительно отключены, что убирает их из порядка Tab и говорит скринридеру, что они недоступны. (Отдельный `PaginationButton`, если хост его всё же использует, выдаёт `div` с обработчиком щелчка — без роли, без остановки Tab.)
- Ничто не помечает текущую страницу таковой для вспомогательных технологий: `hk-pagination-active` — это класс, и ни `aria-current="page"`, ни `aria-pressed` не пишутся, поэтому выбранная страница объявляется как любой другой номер.
- У полосы нет ни ориентира, ни списка, ни роли группы, а у стрелок нет доступного имени: единственное содержимое кнопки — глиф SVG без `aria-label` и без `title`, поэтому скринридер доходит до безымянной кнопки для «предыдущая» и «следующая».
- Кнопки-многоточия — элементы `<button>` со значком многоточия, тоже безымянные; они открывают поповер, чьё содержимое (числовое поле, стрелка отправки, строка диапазона) лежит вне имени кнопки.
- Выбор размера — нативный `<select>` с опциями вида «`<n>` / page»; у него нет связанного `<label>`, поэтому элемент управления объявляется без своего назначения, кроме текста опции.
- Показание итога — простой текст без подписи, поэтому «51-100 of 250» читается как череда чисел, а не как диапазон итога.

## Связанные компоненты

- `HkCardList` — список Vue, который владеет строками, итогом, пустым состоянием и своим пейджером; замена полосе, смонтированной рядом с разрозненными строками.
- [LoadMore](./load-more.md) и [InfiniteTail](./infinite-tail.md) — рост списка на месте вместо постраничного вывода.
- [Cell](./cell.md) и [Table](./table.md) — строки, которыми управляет пейджер, и таблица Rust, для которой они были написаны.
- `ScrollProgressDock` — где вы в длинном списке, а не на какой странице.
