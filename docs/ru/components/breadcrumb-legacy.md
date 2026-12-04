---
title: Breadcrumb (legacy) Хлебные крошки (устаревшие)
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb (legacy) Хлебные крошки (устаревшие)

`Breadcrumb` — устаревшая поверхность миграции: путь-след крейта Rust — `<nav aria-label="Breadcrumb">`, вмещающий `BreadcrumbItem`ы, каждый из которых является ссылкой (или простым span), за которой следует шеврон-разделитель. `BreadcrumbSeparator` — тот же шеврон как самостоятельный элемент. Он сохраняет сборку существующих страниц Rust; новый код должен предпочитать след Vue, [HkBreadcrumb](./breadcrumb.md).

У трёх частей нет собственных страниц — `BreadcrumbItem` и `BreadcrumbSeparator` описаны здесь вместе с контейнером, который их упорядочивает.

- Эти два компонента **не** являются зеркалами друг друга, несмотря на общее имя. `HkBreadcrumb` — компонент только для Vue, который принимает один массив `items` (`{ label, to }`) и рендерит `<ol>`, элементы которого он порождает сам; этот `Breadcrumb` — контейнер Rust, дочерние элементы которого пишет хост, с выбором ссылки или span для каждого элемента на основе `href` и `onclick`, и он не рендерит ни элемента списка, ни собственного `separator`. Одно и то же имя в двух языках означает два разных компонента.
- Обращайтесь к нему при миграции страницы Rust, которая уже рендерит такую форму; на новой поверхности используйте [HkBreadcrumb](./breadcrumb.md), который владеет семантикой списка и размерными шагами.
- След разделов в боковой панели — это [Sidebar (legacy)](./sidebar-legacy.md); одиночная ссылка «назад к списку» — это `Link`.

## Импорт

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

Каждая часть — обычная функция, принимающая свою структуру свойств: `Breadcrumb(BreadcrumbProps { … })`, `BreadcrumbItem(BreadcrumbItemProps { … })`, `BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`. Две структуры свойств с полями — `BreadcrumbProps` и `BreadcrumbItemProps` — находятся в прелюдии; `BreadcrumbSeparator` объявляет свой единственный параметр встроенно, поэтому его структуры там нет. У каждого поля всех трёх есть значение по умолчанию, поэтому внутри `rsx!` любое свойство можно опустить — включая `item_key`, которое тогда рендерится как пустая строка. Два написания **не** работают, и оба проистекают из скользящего правила обязательного слота: замыкающие `children` у `Breadcrumb` нужно писать в чистом виде (`children: rsx! { … }`), и `children` элемента — так же (`children: rsx! { span { "Home" } }` — обратите внимание на замыкающую запятую); `Some(…)` вокруг любого из них — ошибка типа.

## След и его элементы

`Breadcrumb` строит свой список классов из палитры (`hk-breadcrumb` плюс flex-row и промежуток 0.5rem), добавляет `class` и записывает `aria-label="Breadcrumb"` на `<nav>`. Его дочерние элементы — это элементы, по порядку, и больше ничего — компонент не добавляет ни листового элемента, ни замыкающего разделителя.

`BreadcrumbItem` принимает три формы, определяемые двумя его полями: с `href` он рендерит `<a class="hk-breadcrumb-link">`; без `href`, но с `onclick` — `<span class="hk-breadcrumb-link">`, который всё ещё несёт обработчик; без обоих — `<span class="hk-breadcrumb-current">`. В каждой форме `span.hk-breadcrumb-separator` с шевроном добавляется **после** подписи, поэтому след из трёх элементов рисует три шеврона, и последний тянется за текущей страницей. `item_key` по умолчанию равна пустой строке, и разметка её вообще не читает.

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## Нажатие вместо ссылки, и `class`

Элемент с `onclick` и без `href` — это собственный случай роутера хоста: span не получает фокус и не несёт роли, но обработчик подключён, а правило таблицы стилей `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` заставляет текст последнего элемента читаться как текущая страница и отнимает у него pointer events — поэтому обработчик клика принадлежит элементам **до** последнего.

`class` у контейнера добавляется после классов палитры, а `class` у элемента — после собственных классов этого элемента; оба являются лазейками для задания отступов отдельного следа.

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## Самостоятельный разделитель

`BreadcrumbSeparator` рендерит `span.hk-breadcrumb-separator` и принимает одну строку `separator`, по умолчанию пустую. Пустая означает 16px SVG-шеврон; любое непустое значение вместо этого записывается как текст, так что `separator: "›".to_string()` даёт символьный разделитель. Обратите внимание, что это **не** `separator` из `BreadcrumbProps` — тот объявлен у контейнера, по умолчанию равен `"/"`, и никакой путь кода его не читает, поэтому он никогда не доходит до элемента или страницы.

Элемент уже добавляет собственный шеврон, поэтому разделитель, поставленный между элементами, удваивает разделитель: используйте самостоятельный элемент с элементами, чей шеврон вы подавили, или как разделитель в написанном вручную следе.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `Breadcrumb`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**Свойства** — `BreadcrumbItem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Свойства** — `BreadcrumbSeparator`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- Контейнер — настоящий `<nav>` с именем "Breadcrumb", поэтому пользователь экранного диктора получает ориентир `navigation`, к которому можно перейти. Два следа на одной странице порождают два ориентира с одинаковым именем; разделите их или переименуйте один в разметке хоста.
- Списка **нет**: элементы — это `div` со ссылками и span, поэтому число уровней и «текущая страница» не объявляются. `aria-current="page"` не записывается ни одним из компонентов — текущий элемент помечается только классом `hk-breadcrumb-current` и правилом таблицы стилей для last-child.
- Шеврон-разделитель — встроенный SVG без `aria-hidden` и без заголовка, поэтому экранный диктор может остановиться на нём и не объявить ничего. Замыкающий шеврон последнего элемента — обычный виновник; след Vue [HkBreadcrumb](./breadcrumb.md) опускает разделитель после последнего элемента.
- Элемент, ставший кликабельным через `onclick` без `href`, — это `<span>`: он не получает фокус и не имеет роли, поэтому действие доступно только указателем. Дайте хосту настоящую ссылку (с `href`) всякий раз, когда следом нужно управлять с клавиатуры.
- Pointer events последнего элемента удалены таблицей стилей, что является правильной формой для «вы здесь» и неправильным местом для меню.

## Связанные компоненты

- [HkBreadcrumb](./breadcrumb.md) — след Vue с тем же именем; предпочтительное написание для новых поверхностей и не зеркало этого компонента.
- [Sidebar (legacy)](./sidebar-legacy.md) — дерево разделов в Rust, когда след — это боковая панель, а не путь.
- [Stepper](./stepper.md) — нумерованная полоса последовательности, когда важно положение в потоке, а не место в иерархии.
