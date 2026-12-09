---
title: Тег (Rust)
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust) Тег (Rust)

`Tag` — нативный компонент крейта Rust (оригинал, существовавший до зеркала): исходный чип крейта Rust, `<span>`, берущий свои классы из утилит `TagClass` палитры и рендерящий голую `<button>` с глифом закрытия в 12px, когда задан `closable`. Он держит сборку существующих страниц Rust; новому коду стоит предпочесть vue-шный чип, [HkTag](./tag.md).

- Эти двое **не** являются зеркалами друг друга, несмотря на общее имя. `HkTag` — компонент только для Vue со своей таблицей стилей и стандартной кнопкой-значком в 16px для своего ×; `Tag` — этот компонент Rust с классами, выведенными из `hi-*`, и самодельной кнопкой закрытия. Одно имя на двух языках означает два разных компонента.
- Обращайтесь к нему при миграции страницы Rust, которая уже рендерит такую форму, и переходите на грамматику vue-шного чипа, когда у этой страницы появляется лицо Vue.
- Статическая подпись, которую никогда не закрывают, — это [Badge](./badge.md): то же семейство тонов, без аффорданса закрытия.

## Импорт

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```
Rust-форма — обычная функция, `Tag(TagProps { … })`. Внутри `rsx!` тон, флаг закрытия, класс и стиль все имеют значения по умолчанию, а примеры ниже задают тон явно на каждом чипе — собственное значение по умолчанию компонента `TagVariant::Default`.

## Варианты

Шесть тонов: `Default`, `Primary`, `Success`, `Warning`, `Danger` и `Info`, отображённые на варианты `TagClass` палитры. Список классов ещё и приносит утилиты вёрстки — inline-flex, центрирование, небольшой промежуток, — поэтому чип — композиция из одного элемента, и хосту не нужно добавлять классы.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```
## Ведущий глиф и классы хоста

Содержимое чипа — слот по умолчанию, поэтому глиф — просто ещё один ребёнок: собственный `Icon` крейта в 12px сидит перед текстом. `class` добавляется после собственных классов компонента, а `style` ложится на тот же `<span>`; оба — аварийные выходы для хоста, которому нужен разовый оттенок или отступ без нового компонента.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```
## Закрываемость

`closable` добавляет `<button class="hk-tag-close">`, держащую глиф `MdiIcon::Close` крейта в 12px. У кнопки нет ни текста, ни доступного имени, и `Tag` не предлагает свойства, чтобы его дать, — закрытие, которое она рендерит, это голая кнопка-глиф. Нажатие вызывает `on_close`; чип не убирает себя, поэтому списком владеет хост.

Обработчик клонируется до переезда в замыкание, потому что замыкание — `Fn` и поле заимствовано внутри него, — снимок не может нажать кнопку, поэтому образец показывает только проводку.

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `Tag`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->
## Примечания

- Глиф закрытия рисуется `Icon` крейта и не помечен `aria-hidden`; кнопка, в которой он сидит, тоже не несёт имени. На практике считайте × доступным только указателю и дайте окружающей строке клавиатурный путь к тому же действию.
- Классы чипа приходят из конструктора утилит палитры, а не из таблицы стилей компонента, поэтому тема, переопределяющая правила `.hk-tag*`, может не дотянуться до него так, как дотягивается до vue-шного чипа.
- `style` пишется в `<span>` дословно и побеждает выведенные из классов правила только там, где встроенные стили естественно побеждают — хост, которому нужно перекрасить чип, пишет свойства цвета, а не целое правило.
- Vue-чип [HkTag](./tag.md) — предпочтительное написание для новых поверхностей: он поставляет стандартный × кнопки-значка, `closeLabel` и ступень `hk-tag-<size>`, которой у этого компонента нет.

## Доступность

- Чип — `<span>` и не фокусируется; достижима только кнопка закрытия, и это настоящая `<button>`, поэтому её активируют Enter и Space.
- У кнопки закрытия нет доступного имени. Она объявляется безымянной кнопкой, поэтому пользователь скринридера не может сказать, к какому чипу она относится; если удаление важно, выведите его за пределы чипа.
- Тон только визуален — смысл несёт текст.

## Связанные компоненты

- [HkTag](./tag.md) — vue-шный чип с тем же именем; предпочтительное написание, и не зеркало этого компонента.
- [Badge](./badge.md) — статическая подпись, кодированная тоном.
- [HkCornerBadge](./corner-badge.md) — метка, привязанная к углу другого элемента.
