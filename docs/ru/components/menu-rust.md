---
title: Меню (Rust)
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu (Rust) Меню (Rust)

`Menu` — более старый контейнер меню в крейте Rust: `<ul role="menu">`, чей список классов приходит из палитры (`hk-menu` плюс маркеры inline / mode / compact / popover), а дочерние элементы — строки. `MenuItem` — одна строка, а `SubMenu` — сворачиваемая группа строк. Эта страница документирует **нативный компонент крейта Rust (оригинал, существовавший до зеркала)** — она держит сборку существующих страниц Rust; новые поверхности должны использовать меню Vue, [HkMenu](./menu.md).

У `MenuItem` и `SubMenu` нет собственных страниц; они документированы здесь вместе с контейнером, который даёт им контекст.

- Общее имя — и есть ловушка. [HkMenu](./menu.md) — каскадное меню только для Vue, построенное на поверхности выпадающего списка; этот `Menu` — встроенный список Rust со своими компонентами строк, и **ничто во Vue его не зеркалирует**.
- Обращайтесь к нему при миграции страницы Rust, которая уже рендерит такую форму: статический, всегда видимый список действий или ссылок. Для меню, открывающегося от триггера, используйте Vue-меню [HkMenu](./menu.md); для контейнера меню без собственных строк — нынешний [MenuPanel](./menu-panel.md).
- Подсостояние, нужное живому меню, — какая строка активна, какая группа открыта — захвачено замыканием внутри этих компонентов; хост не видит ничего из него. Прочитайте третий раздел, прежде чем полагаться на выбор.

## Импорт

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```
Каждый — обычная функция, принимающая свою структуру свойств: `Menu(MenuProps { … })`, `MenuItem(MenuItemProps { … })`, `SubMenu(SubMenuProps { … })`. Три структуры свойств есть в prelude; `MenuMode` и `MenuItemHeight` — нет. У каждого поля есть значение по умолчанию, кроме `MenuItem::height` и `SubMenu::height` — эти две не объявляют `#[default]`, поэтому блок `rsx!` для строки обязан назвать высоту (`MenuItemHeight::Default` или один из двух вариантов плотности).

И `Menu`, и `SubMenu` принимают элемент `children`. Пишите его **голо** (`children: rsx! { … }`) на `Menu` и на `SubMenu`; `Some(…)` вокруг любого из них — ошибка типа.

## Контейнер, режимы и плотность

`Menu` строит один список классов на своём `<ul>`: `hk-menu`, `hk-menu-inline` при `inline`, класс режима (`hk-menu-vertical` по умолчанию, `hk-menu-horizontal` под `MenuMode::Horizontal`), `hk-menu-compact` при `compact`, `hk-menu-popover` при `in_popover`, затем `class`. `<ul>` несёт `role="menu"` и рендерит `children` дословно — контейнер не добавляет ни строк, ни разделителей, ни собственных заголовков.

`default_active` засевает сигнал, который не читает ни одна строка, `mode` и `compact` — два презентационных переключателя, а `glow` / `in_popover` лишь едут через контекст, который читает `MenuItem` (см. ниже). `on_select` объявлено и никогда не вызывается: ни одна строка не сообщает ему о выборе.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```
## Строки: `MenuItem` и `SubMenu`

`MenuItem` рендерит `li.hk-menu-item[role="menuitem"]` с `data-key` = `item_key`, флагом отключения как (нестандартным) атрибутом `aria_disabled` = `"true"` / `"false"`, обработчиком щелчка, а внутри — `div.hk-menu-item-inner`, держащий необязательный `span.hk-menu-item-icon` вокруг `icon` и `span.hk-menu-item-content` вокруг `children`. `class` добавляется к собственным классам строки, а `height` добавляет один из `hk-menu-height-default` / `-compact` / `-extra-compact`.

Щелчок по строке проходит только когда она не отключена: он вызывает `onclick` с мышиным событием, затем — если строка сидит внутри `Menu` с `request_close` — вызывает этот обратный вызов закрытия. Это единственный кусок поведения уровня меню, в котором участвует строка, и он существует для случая поповера: нажатая внутри всплывающего блока строка закрывает его.

`SubMenu` рендерит `li.hk-menu-submenu[role="none"]` с `data-key`, полосой заголовка и вложенным `<ul role="menu">`. Полоса заголовка — это `div` (а не кнопка), несущий класс высоты, тот же атрибут `aria_disabled`, необязательный значок, `span` с `title` и глиф `Arrow`, указывающий вниз пока открыто и вправо пока закрыто. Нажатие на заголовок переключает сигнал, засеянный из `default_expanded`, если группа не отключена. Видимость вложенного списка пишется встроенно: `display: block` / `none`, `opacity` 1 / 0, `translateX(0)` / `translateX(-8px)`, плюс фиксированный `padding-left: 1em`, — и его `aria-hidden` следует за открытым состоянием.

`item_key` и `level` переносятся, но не читаются для вёрстки: вложенность — это `children` хоста, а не `level`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```
`default_expanded` по умолчанию равно `false`, поэтому обе группы выше рендерят свои вложенные списки закрытыми; установите `true` (как делает первая группа следующего примера), чтобы увидеть строки. Повторное закрытие — нажатие пользователя, которого снимок никогда не выполняет.

## Состояние, до которого хост не дотягивается

Три куска состояния живут внутри этих компонентов и не выставлены:

- **открытые группы.** `SubMenu` владеет собственным сигналом; нажатие переворачивает его, и ничто не сообщает новое значение. Хост не может прочитать, открыта ли группа, не может открыть её снаружи и не может сохранить выбор.
- **выбор.** `Menu::default_active` засевает сигнал, который не читает ни одна строка, а у `MenuItem` нет ни свойства `active`, ни активного класса: ни одна строка не может выглядеть выбранной. `on_select` никогда не вызывается, поэтому хост должен владеть собственным представлением о «текущей строке» и рисовать его в `class` или в `children` строки.
- **свечение.** `MenuItem::glow` и `Menu::glow` / `Menu::in_popover` решают, обёрнута ли строка хромом `Glow`: `should_glow` — это собственный флаг строки ИЛИ (меню в поповере И свечение меню включено). Заголовок `SubMenu` всегда идёт через обёртку свечения, и его обёртка ещё и сбрасывает флаг `block`, который ставит обёртка `MenuItem`, поэтому две обёртки не совсем одной формы.

`request_close` — это `Callback<()>` на меню, который вызывает каждый включённый `MenuItem` после своего обработчика; `SubMenu` его не читает и не передаёт вниз, поэтому строка внутри группы не закрывает меню.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```
Две группы различаются только `default_expanded`: первая рендерит свой вложенный список с `display: block`, вторая — с `display: none` и `aria-hidden="true"`. Этот флаг и есть всё различие — ни анимации, ни измерений.

<!-- api:start -->
## API

### Rust

**Свойства** — `Menu`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**Свойства** — `MenuItem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**Свойства** — `SubMenu`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->
## Доступность

- Контейнер — настоящий `ul[role="menu"]`, каждый `MenuItem` — `li[role="menuitem"]`, а `SubMenu` — `li[role="none"]`, оборачивающий полосу заголовка и вложенный `ul[role="menu"]`. Роли на месте, но ничто не реализует обещанное ими поведение: ни навигации стрелками, ни скользящего `tabindex`, ни `aria-activedescendant`, ни управления фокусом, ни обработки клавиши Menu. Пользователь клавиатуры достигает строк, только если хост сделает их фокусируемыми.
- Заголовок `SubMenu` — это `div`, а не кнопка: у него нет роли, нет `tabindex` и нет клавиатурной активации, поэтому группу можно открыть только указателем. Её открытое состояние тоже не объявляется — вложенный список несёт `aria-hidden`, но заголовок не несёт `aria-expanded` и не управляет целью `aria-controls`.
- Флаг отключения доходит до DOM как атрибут **`aria_disabled`** — с подчёркиванием, потому что так его пишет рендер, — поэтому вспомогательные технологии `aria-disabled` вообще не видят; обработчик щелчка строки флаг проверяет, но элемент остаётся фокусируемым, и ничто в DOM не заявляет состояние скринридеру, поэтому отключённая строка визуально приглушена и в остальном молчит.
- Глиф стрелки внутри заголовка `SubMenu` — это встроенный SVG без `aria-hidden`, поэтому скринридер может остановиться на нём и ничего не объявить.
- Обёртка свечения вставляет `div` между `li` и его содержимым, когда строка светится; это только презентация, но это ещё один элемент, который надо учитывать, когда хост стилизует строки селекторами вроде `:first-child`.

## Связанные компоненты

- [HkMenu](./menu.md) — нынешнее меню на стороне Vue: каскадный поповер или вариант встроенной боковой панели, и не зеркало этого компонента.
- [MenuPanel](./menu-panel.md) — сегодняшний контейнер меню на обоих языках, когда список — это простая, всегда открытая панель строк.
- [MenuActionItem](./menu-action-item.md) — нынешняя грамматика строки для действия меню, с ячейкой значка и состояниями, которых этой поверхности не хватает.
- [NavItem](./nav-item.md) — навигационная строка, выбирающая свой элемент по тому, чем строка является, если список — это маршруты, а не действия.
