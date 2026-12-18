---
title: Пагинация
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Пагинация

`HkPagination` — это панель с номерами страниц: стрелки назад/вперёд, свёрнутый ряд страниц (первая, окно вокруг текущей, последняя, многоточие на каждом свёрнутом участке) и, по желанию, строка общего счёта и выбор размера страницы. Она существует, чтобы списки с известным числом страниц перестали занимать хвост «загрузить ещё», и чтобы каждая страница списка показывала один и тот же вид пагинатора.

- Это **управляемый** компонент, он ничего не хранит: `page` входит, каждый запрос выходит как есть через `update:page` (и событие `change`) — без ограничения, без локальной копии. Значением владеет хост; хост, игнорирующий запрос, сохраняет свою страницу.
- `pageCount` — это деление самого хоста, здесь оно никогда не вычисляется: продюсер, знающий размер окна и итог, сам считает страницы и присылает число. Панель рисует то, что ей сказали.
- Когда длина списка действительно неизвестна (лента, растущий хвост), используйте [LoadMore](./load-more.md) — пагинатору нужно авторитетное число страниц.

## Импорт

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

Форма Rust — обычная функция `Pagination(PaginationProps { … })`; внутри `rsx!` элементная форма — `Pagination { … }`, и все пропсы, кроме `page` / `page_count`, можно опустить. Пара `update:page` + `change` из Vue — это там один `on_page_change`, а строка `size` — перечисление `PaginationSize`: `Small`, `Medium` (по умолчанию), `Large`.

## Свёрнутый ряд страниц

Ряд показывает страницу 1, окно шириной `siblings` вокруг текущей, страницу `pageCount` и отметку `…` на каждом месте, где участок страниц был свёрнут. Якоря всегда несут края: страница окна, которая И ЕСТЬ край, и есть якорь, и квадрат никогда не рисуется дважды. `siblings` по умолчанию `1`, что держит пять квадратов и две стрелки на длинном ряде — форму, которую пользователь считает с одного взгляда. Вырожденный `pageCount` (`<= 1`) рисует единственный квадрат первой страницы, без многоточия.

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## Общий счёт и выбор размера

`showTotal` рисует локализованную строку «начало–конец из всего» и требует И `total`, И `pageSize` — без любого из них строка исчезает, а не печатает угаданный знаменатель. `showSizer` рисует `<select>` размера с историческим списком по умолчанию (`10 / 20 / 50 / 100`) плюс размер хоста, когда его в списке нет; выбор порождает `update:pageSize` + `sizeChange`, а `pageCount` пересчитывает ХОСТ (панель никогда не повторяет деление и ограничение).

## Подключение к странице

Панель сообщает о намерении, данными владеет страница: держите `page` в ref (или модели данных surface), перезапрашивайте на `change` и рисуйте возвращённое окно. `disabled` отклоняет каждый элемент панели — стрелки, квадраты, выбор — для снимка, которому нельзя листать.

## Доступность

- Панель — ориентир `<nav>` с `aria-label` («Пагинация»): экранный диктор называет её, и пользователь может прыгать между панелями длинного документа.
- Текущий квадрат несёт `aria-current="page"` — состояние объявляет сам кнопка, а не обёртка.
- Стрелки — настоящие кнопки с локализованными `aria-label` («Предыдущая страница» / «Следующая страница») и рисуют `disabled` на своих концах; выключенная стрелка выпадает из порядка табуляции, а не объявляется сломанной.
- Отметки `…` — это span с `aria-hidden`: свёрнутые страницы — не доступные элементы управления, а многоточие — не кнопка; объявлять его значило бы подразумевать несуществующее действие.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**Свойства** — `Pagination`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## Связанные компоненты
