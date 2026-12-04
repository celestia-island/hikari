---
title: Sidebar (legacy) Боковая панель (устаревшая)
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar (legacy) Боковая панель (устаревшая)

`Sidebar` — поверхность миграции устаревшего кода: многоуровневое навигационное дерево крейта Rust — `<nav aria-label="Sidebar navigation">`, чьи дочерние элементы — `SidebarSection`-ы, `SidebarItem`-ы и `SidebarLeaf`-ы, и каждый уровень складывает своих детей. Он держит сборку существующих страниц Rust; новому коду стоит предпочесть панель Vue, [HkSidebar](./sidebar.md).

У трёх компонентов строк нет собственных страниц, поэтому эта страница документирует их вместе с контейнером, который даёт им контекст выбора.

- Эти двое **не** являются зеркалами друг друга, несмотря на общее имя. `HkSidebar` — панель только для Vue: `<aside>` со слотами `header` / `footer`, сворачиваемая рейка значков с подглядыванием при наведении, и она не рендерит строк вовсе — меню внутрь неё кладёт хост. Этот `Sidebar` — `<nav>` на Rust, поставляющий собственное дерево из секций, элементов и листьев. Одно имя на двух языках означает два разных компонента.
- Обращайтесь к нему при миграции страницы Rust, которая уже рендерит такую форму; на новой поверхности используйте [HkSidebar](./sidebar.md), которая владеет рамкой и оставляет навигацию меню, которое оборачивает.
- След пути, а не дерево, — [Breadcrumb (legacy)](./breadcrumb-legacy.md); рейка внутри страницы над тем же документом — `Anchor`.

## Импорт

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```
Каждый — обычная функция, принимающая свою структуру свойств: `Sidebar(SidebarProps { … })`, `SidebarSection(SidebarSectionProps { … })` и так далее для остальных двух. Все четыре структуры свойств есть в prelude, и у каждого поля всех четырёх есть значение по умолчанию — строка без `id` и без заголовка законна и рендерится пустой. Единственное, что приходится писать осознанно, — вложенный слот: на `SidebarSection` и `SidebarLeaf` поле `children` пишется голо (`children: rsx! { … }`), а на `SidebarItem` это слот `items: Option<Element>`, записанный как `Some(rsx! { … })`; `SidebarItem` и `content`-слот тоже `Some(…)`.

## Контейнер и контекст выбора

`Sidebar` рендерит `<nav class="hk-sidebar">` с `role="navigation"` и жёстко зашитым `aria-label="Sidebar navigation"`, добавляет `class` и — то, что заставляет строки работать, — предоставляет `SidebarContext` всему ниже: текущий `active_id` и обратный вызов `on_select`. `SidebarLeaf` читает этот контекст, сравнивает свой `id` со `active_id`, помечает себя `data-active="true"`, когда они совпадают, и по щелчку вызывает `on_select` со своим `id`.

Поэтому форма — `Sidebar { active_id, on_select, … rows … }`, и состоянием владеет хост: нажатие на лист сообщает id, а хост передаёт новый `active_id` обратно. Не будучи элементом контекста, `SidebarItem` никогда не сообщает о нажатии.

Таблица стилей задаёт панели `width: 100%` и `height: 100%`, поэтому она заполняет любой блок, который даст хост; без родителя с размером она схлопывается до содержимого в потоке документа.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```
## Секции, элементы и листья

`SidebarSection` — группа верхнего уровня: кликабельная шапка (`div.hk-sidebar-section-header`, держащая заголовок, необязательный `secondary_title` и шеврон), которая переключает атрибут `data-expanded` на контейнере детей, чей `aria-hidden` следует за тем же состоянием. `default_expanded` — начальное значение и то, что показывает снимок; `class` добавляется после собственных классов секции и является единственным крючком стилизации секции.

`SidebarItem` — средний уровень: всегда видимая шапка, необязательный элемент `content` (хост-овый `a`, бейдж, что угодно, что строка должна показать вместо подписи) и необязательный элемент `items` — вложенные строки. Шеврон получает только элемент, у которого есть `items`, и только тогда шапка переключает: элемент без детей кликабелен, но инертен.

`SidebarLeaf` — терминальная строка: `div` с `role="button"`, `tabindex="0"`, `data-id`, `data-active` и своими дочерними элементами (плюс необязательный `secondary_label`). Это строка, сообщающая о выборе.

Вложенность произвольна: каждый дополнительный уровень `.hk-sidebar-item-children` добавляет 0.5rem отступа к padding шапки, вплоть до правила четвёртого уровня.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```
## Содержимое хоста внутри строки и классы хоста

У `SidebarItem` `content`-слот заменяет разметку подписи целиком; таблица стилей заставляет потомка `a` заполнить всю строку шапки, позиционируя его относительно отступа строки, поэтому ссылка хоста получает область нажатия во всю ширину. У `SidebarLeaf` слота содержимого нет — его дочерние элементы и есть тело строки, — поэтому ссылка там — собственный `<a>` хоста среди дочерних элементов, и указатель попадает на якорь, а не на `div`.

Все четыре компонента принимают `class`; на строке он добавляется после собственных классов строки, что и есть единственный крючок стилизации семейства — свойства `style` в нём нет нигде.

`on_select` — это `Callback<String>`: образец даёт ему тот, что пишет id в сигнал хоста, и это проводка, которую использует живая страница. Снимок никогда его не выполняет — отметки в образце приходят из одного `active_id`.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `Sidebar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**Свойства** — `SidebarSection`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**Свойства** — `SidebarItem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**Свойства** — `SidebarLeaf`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->
## Доступность

- Контейнер — настоящий `<nav>` с `aria-label`, и сводка, которую объявляет регион, — жёстко зашитое «Sidebar navigation»; у каждого экземпляра на странице одно имя, и хост не может его переименовать.
- В порядке Tab есть только лист (`role="button"`, `tabindex="0"`); секции и элементы — простые `div` с `onclick`, поэтому свёртка только для указателя. Обработки клавиш на листе тоже нет: Enter и Space ничего не делают, потому что ничто не превращает нажатие клавиши в щелчок.
- Лист объявляет себя кнопкой с текстом строки как именем, но ничто не говорит, какая строка текущая: `data-active` — атрибут, который таблица стилей читает для оттенка, а `aria-current` или `aria-pressed` не пишутся.
- Дети свёрнутой секции — `display: none` плюс `aria-hidden="true"`, поэтому они покидают и чтение, и порядок Tab вместе — последовательно, но сама шапка всё равно не выставляет скринридеру развёрнутое состояние (`aria-expanded` ставится на `div` шапки, у которого нет роли кнопки, чтобы его нести).
- Шевроны — декоративные SVG из набора значков без `aria-hidden`; они не добавляют имени ни одной строке.
- Панель Vue [HkSidebar](./sidebar.md) решает рамку (`<aside>` со слотами шапки и подвала, рейка, мобильная выдвижная панель); её навигационные строки приходят из меню, которое хост монтирует внутри.

## Связанные компоненты

- [HkSidebar](./sidebar.md) — панель Vue с тем же именем; рамка для новых поверхностей, и не зеркало этого компонента.
- [Breadcrumb (legacy)](./breadcrumb-legacy.md) — след пути на Rust, когда местоположение — путь, а не дерево.
- `Anchor` — рейка внутри страницы над одним документом.
- [Layout](./layout.md) — устаревшая рамка страницы, чей `Aside` и есть колонка, в которую обычно попадает эта панель.
