---
title: Search Поиск
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search Поиск

`Search` — устаревшая миграционная поверхность: обрамлённое поле поиска с ведущей лупой, завершающим действием и выпадающим списком подсказок для запросов, которые ты ему отдаёшь. Оно владеет своим текстом, фильтрует подсказки по подстроке и открывает выпадающий список из портала, чтобы панель не обрезалась контейнером поля. Это устаревшая миграционная поверхность, сохраняемая для существующих страниц; нового кода должна предпочитать [SearchInput](./search-input.md) — голое поле поиска, которое оставляет панель подсказок хосту.

- Прибегай к нему при миграции страницы, которая уже использует эту форму: поле поиска, фильтрующее собственный список подсказок и открывающее панель портала при фокусе.
- Поле неуправляемое — оно хранит то, что набрано, — а каждое нажатие клавиши сообщается в `on_search`, поэтому хост может фильтровать и снаружи.
- Для простого поля поиска [SearchInput](./search-input.md) поставляется с тем же ведущим глифом и элементом очистки, но без выпадающего списка.

## Импорт

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — обычная функция, `Search(SearchProps { … })`. Внутри `rsx!` любое свойство можно опустить, кроме трёх обязательных — `value`, `placeholder` и `suggestions`. Примеры ниже опускают импорты, которые страница только что показала.

## Значение, подсказка в поле и подсказки

`value` задаёт начальное значение поля, `placeholder` подписывает его, пока оно пусто, а `suggestions` — пул запросов. Подсказки фильтруются по подстроке без учёта регистра по тому, что поле держит сейчас; пока поле пусто, выпадающий список остаётся закрытым (и пул не показывается вовсе). Снимок не может открыть выпадающий список — он открывается по фокусу, — поэтому примеры показывают поле в покое.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## Завершающее действие: очистка, отправка, загрузка

Завершающий слот всегда держит ровно один элемент управления. Пока в поле есть текст и оно включено, это кнопка очистки (`allow_clear`, включена по умолчанию); когда поле пусто, это стрелка отправки, которая сообщает значение в `on_search`; пока задан `loading`, это глиф спиннера, и оба действия уступают; а при выключенном `allow_clear` непустое поле сохраняет и стрелку отправки.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## Как сообщаются запросы и выбор

`on_search` срабатывает со всем значением поля на каждое нажатие клавиши, по стрелке отправки и с выбранной подсказкой, когда по подсказке кликают в выпадающем списке; `on_suggestion_click` срабатывает с той же подсказкой чуть раньше, а `on_clear` срабатывает, когда кнопка очистки опустошает поле. `glow` переключает подсветку поля (включена по умолчанию), а `class` / `style` попадают на внешнюю обёртку.

Примеры на этой странице строят поверхность портала, которая нужна выпадающему списку, перед деревом: `Search` читает контекст портала у своих предков, поэтому голый `Search` без него паникует. Настоящий хост вместо этого ставит провайдер портала вокруг всей страницы; фрагмент ниже — минимальная подмена для снимка.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `Search`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## Замечания

- Поле неуправляемое: оно стартует из `value` и дальше держит собственный текст. Изменение `value` со стороны хоста не возвращает каретку назад — читай поле через `on_search` и считай `value` начальным значением.
- Выпадающий список — запись портала, позиционированная под полем, поэтому он выходит за пределы переполнения самого поля; `Search` требует контекст портала выше по дереву и паникует без него. Список закрывается по Escape (пока фокус в поле), при выборе подсказки и по кнопке очистки.
- Выбор подсказки устанавливает в поле эту подсказку, затем сообщает её в `on_suggestion_click` (если он дан) и в `on_search`.
- Подсказки предлагаются только пока в поле есть текст, поэтому пустое поле ничего не открывает — пустое действие — стрелка отправки.
- `glow` переключает предустановку подсветки, которую несёт обёртка поля; размытие, интенсивность и цвет этой предустановки фиксирует этот компонент, а не свойства.

## Доступность

- Поле — `<input type="search">`: оно несёт собственную поисковую семантику платформы, а `placeholder` — единственная подпись, поэтому дай странице видимую подпись или собственный `aria-label`.
- Завершающие элементы управления очистки и отправки — кнопки со значками без `aria-label`; пользователь скринридера не отличит их по глифам. Когда действие важно, отрази его в видимой обвязке.
- Клавиатура: Escape закрывает выпадающий список подсказок, пока фокус в поле; Enter — собственный браузера, компонент его не перехватывает.
- Выпадающий список не имеет ролей listbox, поэтому его подсказки на практике доступны только указателем; для всего важного дай эквивалентный видимый путь.

## Связанные компоненты

- [SearchInput](./search-input.md) — голое поле поиска: ведущий глиф, элемент очистки, без выпадающего списка.
- [AutoComplete](./auto-complete.md) — поле с подсказками, чей выпадающий список инлайновый, а не в портале.
- [Input](./input.md) — общее текстовое поле, с подписью, подсказкой и строкой ошибки.
