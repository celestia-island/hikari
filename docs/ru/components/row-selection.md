---
title: RowSelection Выбор строки
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection Выбор строки

`RowSelection` — поверхность миграции устаревшего кода: элемент выбора одной строки для крейта Rust — ввод, который таблица стилей держала бы вне поля зрения под нарисованным вручную элементом управления (у его класса сегодня нет правила в таблице стилей — см. «Доступность»), отмеченный по `selected_keys` хоста и сообщающий ключ строки при нажатии. Это половина колонки выбора на строку; колонка, рисующая каждую строку и строку «выбрать всё», — [Selection](./selection.md).

Новому коду стоит использовать у `HkTable` столбец `selectable`, который рендерит один флажок на строку и свой заголовок «выбрать всё» и сообщает выбранные строки через `v-model:selectedRows`. Отдельный флажок, не про строки вовсе, — это `HkCheckbox`.

- Обращайтесь к `RowSelection` при миграции страницы Rust, рисующей собственную разметку строк и нуждающейся в элементе управления в её голове; на новой таблице используйте у `HkTable` режим `selectable`.
- Две формы, которые он может рисовать, — флажок с глифом-галочкой и радиокнопка с залитой точкой, выбираемые `selection_type`.
- Колонкой, владеющей каждой строкой, является [Selection](./selection.md); ячейки данных рядом с ней — [Cell](./cell.md).

## Импорт

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```
`RowSelection` — обычная функция, `RowSelection(RowSelectionProps { … })`. Внутри `rsx!` `row_key` можно опустить (пустая строка), хотя это единственное поле без значения по умолчанию — его заполняет макрос, — поэтому каждое свойство имеет значение; `selected_keys` по умолчанию пуст, `selection_type` — `SelectionType::Checkbox`, `class` — `""`, а `on_select` — `None`. `RowSelectionProps` есть в prelude, а `SelectionType` — нет (берите его из `hikari_components`, когда его называете).

## Один флажок

Элемент управления — `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input` (ввод, который таблица стилей держала бы вне поля зрения, если бы какая-нибудь таблица стилей покрывала его класс — см. «Доступность») → `span.hk-row-selection-custom`, получающий `hk-row-selection-checked`, когда `row_key` есть в `selected_keys`. Отмеченный флажок добавляет внутрь этот span SVG-галочку; неотмеченный оставляет его пустым.

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```
## Форма радиокнопки

`selection_type: SelectionType::Radio` меняет рисуемый элемент на точку: отмеченная радиокнопка рендерит `span.hk-row-selection-radio-dot` вместо галочки, а каждый экземпляр делит `name="hk-selection-radio-group"`, чтобы браузер держал их взаимоисключающими.

Имя атрибута ввода записано как сырой идентификатор (`r#type`), поэтому в DOM никогда не попадает атрибут `type`, в каком бы режиме он ни был. Видимую форму и общий `name` даёт `selection_type`; «type» за ним не следует — см. «Доступность».

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```
## В строке и классы хоста

Компонент не принимает содержимого строки: это элемент управления, и хост ставит его рядом с собственной разметкой строки (образцы выше кладут рядом `span` во flex-ряду). `class` попадает на внешний `div` после `hk-row-selection`, поэтому это и есть способ хоста переодеть элемент управления одной строки; свойства `style` нет.

`on_select` — это `EventHandler<String>`, срабатывающий с `row_key`, когда ввод меняется. Компонент не держит собственного состояния — `selected_keys` и есть вся истина, поэтому хост, не возвращающий новый список обратно, видит галочку там, где она была. Снимок никогда не выполняет обработчик.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `RowSelection`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
## Доступность

- **Ввод не является нативным флажком.** Зеркало пишет атрибут как сырой идентификатор (`r#type`), который rsx выдаёт дословно: разметка — `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`. В DOM не попадает атрибут `type`, поэтому ничто не объявляется флажком — а класс, который скрыл бы блок (`hk-row-selection-input`), не имеет правила ни в одной таблице стилей, поэтому нетипизированный ввод ещё и рендерится как видимое непозиционированное поле. Проверено рендерингом компонента.
- Нажатие на нарисованный блок всё равно переключает строку, потому что `<label>` оборачивает и ввод, и span; само состояние верно, неверна только его выставляемая роль.
- У ввода **нет доступного имени**: нет ни `<label for>`, ни текста внутри label, ни `aria-label`. Его имя пусто, поэтому смысл должен дать текст строки — вне элемента управления, как в образцах.
- Нарисованный span декоративен (глиф-галочка или точка), но это голый `<span>` без `aria-hidden`; ничто не помечает его таковым.
- Поскольку живого атрибута `type` нет вовсе, строка формы радиокнопки тоже не объявляется радиокнопкой. Используйте `HkRadioGroup` хоста там, где значение «выбери одно из этих» важно, — режим радиокнопок в `Selection` несёт тот же отсутствующий атрибут и не может его заменить.
- Ничто не пишет `aria-selected` или `aria-current` на строку; состояние выбора живёт только во вводе.

## Связанные компоненты

- [Selection](./selection.md) — вся колонка выбора, включая строку «выбрать всё».
- `HkTable` — таблица Vue, чей столбец `selectable` является встроенной заменой этому элементу управления.
- `HkCheckbox` — отдельный флажок с подписью, когда выбор — не строка таблицы.
- [Cell](./cell.md) — ячейки данных, с которыми сочетается строка.
- [Table](./table.md) — страница компонента для таблицы Rust, для которой этот элемент управления писался.
