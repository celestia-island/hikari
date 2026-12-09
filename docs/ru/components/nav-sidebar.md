---
title: Боковая панель навигации
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar Боковая панель навигации

`HkNavSidebar` — готовая полоса навигации: дай ей по одной записи на маршрут приложения, и она отрисует по одной строке каждую, отметит строку, чей маршрут совпадает с текущим, и сообщит о нажатии событием navigate с целевым маршрутом. Это кратчайший путь от массива маршрутов до работающей боковой панели — строки — это [NavItem](./nav-item.md), поэтому полоса наследует грамматику той строки, а панель вокруг неё — это [Sidebar](./sidebar.md).

- Когда навигация твоя — группы, заголовки, подвал, сворачиваемая рейка со значками — собирай строки напрямую из [NavItem](./nav-item.md) внутри [Sidebar](./sidebar.md); этот компонент всегда отрисовывает один плоский список.
- Маршруты полосы сравниваются как простые строки, поэтому он подходит хосту, который владеет своей маршрутизацией. Цепочка предков над страницей — дело [Breadcrumb](./breadcrumb.md).
- Два его свойства делают не то, на что намекают их имена — `collapsed` в Vue не меняет ничего, а форма Rust отрисовывает полосу без панели. Оба задокументированы ниже, а не оставлены тебе на самостоятельное обнаружение.

## Импорт

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `NavSidebar(NavSidebarProps { … })`; свойство Vue `navItems` там называется `items`. Внутри `rsx!` любое свойство можно опустить, а опущенный список отрисовывает пустую полосу.

## Записи, активный маршрут и значки-метки

Каждая запись — это `{ key, icon, label, route, disabled?, badge? }`. `icon` — это *имя* — один из двадцати ключей собственной таблицы значков компонента (`chart`, `plug`, `bot`, `cpu`, `zap`, `folder`, `radio`, `monitor`, `box`, `link`, `key`, `shield`, `bar`, `gauge`, `mic`, `settings`, `panels`, `bell`, `share`, `manifest`) — а не имя компонента глифа; ключ вне таблицы не рисует значка, но сохраняет пустую ячейку значка, чтобы подписи оставались выровненными.

`currentRoute` сравнивается с `route` каждой записи полным равенством строк: без сопоставления по префиксу, без нормализации концевого слеша, поэтому `/dashboard/` и `/dashboard` — разные маршруты. Нажатие испускает `navigate` с маршрутом нажатой записи — полоса сама никогда не меняет активную строку, поэтому хост решает, вступит ли маршрут в силу.

`badge` отрисовывает небольшую пилюлю после подписи, с доступным именем «‹badge› pending» («3 pending»). Она пропускается, когда строка значка пуста. В Vue этот текст подписи жёстко задан на английском; форма Rust отрисовывает тот же текст через пакет переводов (`components.hk.navSidebar.badgePending`, `"{badge} pending"`), поэтому хост может перевести его там.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## Панель и почему `collapsed` ничего не делает

В Vue полоса смонтирована внутри `<HSidebar width="224px">`: оформление панели, прокручиваемое тело и граница — это [Sidebar](./sidebar.md), а этот компонент поставляет лишь `<nav>` и его строки. Эта ширина — литерал внутри компонента, поэтому полоса всегда шириной 224px внутри любой колонки, которую даст ей хост.

`collapsed` объявлен на этом компоненте и затем никогда не передаётся в панель — рендер Vue передаёт `width` и ничего больше. Поэтому полоса остаётся полной ширины с видимыми подписями, что бы ни говорил флаг, а форма Rust сохраняет свойство для паритета поверхности и воспроизводит тот же рендер вместо изобретения свёрнутого макета, которого форма Vue показать не может. Чтобы получить рейку со значками, используй собственную рейку [Sidebar](./sidebar.md) (её свойства `collapsible` / `collapsed`) или собери строки сам.

Форма Rust **не** отрисовывает панель: `Sidebar` крейта — нативный компонент крейта Rust (оригинал, существовавший до зеркала), поэтому зеркала `HkSidebar` для композиции пока нет. `NavSidebar` отрисовывает ровно ту полосу `<nav>`, которую Vue вкладывает в панель, и оставляет панель хосту, экспортируя ширину, которую он должен использовать, как `nav_sidebar_panel_width()` (`"224px"`).

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

Две строки выше одинаковы нарочно: `collapsed` инертен на обеих сторонах.

## Значки и два словаря

Vue разрешает ключ значка каждой записи в компонент lucide, поэтому полоса рисует то, что несёт этот набор. Зеркало Rust разрешает те же двадцать ключей в намеренно небольшое перечисление `MdiIcon` крейта: девять — точные соответствия (`zap`, `mic`, `settings`, `panels`, `bell`, `box`, `chart`, `bar`, `manifest`), а остальные одиннадцать — ближайший глиф, какой есть в минимальном наборе — `plug` — двусторонняя стрелка, `folder` — раскрытая книга, `radio` — стрелка вправо, `monitor` — расщепление колонок, `link` — ветвь, `key` — тег, `shield` — круг с галочкой, `share` — горизонтальное расширение, а `cpu` / `bot` — куб и диалоговый пузырь. Неизвестный ключ — промах на обеих сторонах и оставляет ячейку значка пустой. `nav_sidebar_icon(key)` — чистое отображение, если хосту нужно поставить тот же глиф в другом месте.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `navigate` | — |

### Rust

**Свойства** — `NavSidebar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## Доступность

- Полоса — это ориентир (landmark) `<nav>`. Она не несёт собственного доступного имени ни на одной стороне, а её строки — кнопки, а не ссылки, поэтому «перейти» — это нажатие кнопки, которая затем меняет страницу: вспомогательные технологии не объявляют это как навигацию между страницами.
- Активная строка помечается визуально и через `data-active`, но не через `aria-current` — этот атрибут принадлежит ветви `to` из [NavItem](./nav-item.md), которую эта полоса не использует. Поэтому текущий маршрут — это лишь изменение цвета и насыщенности.
- Запись с `disabled` отрисовывает нативно отключённую кнопку, поэтому она пропускается порядком Tab и объявляется отключённой. (В якорных ветвях [NavItem](./nav-item.md) тот же флаг оставляет строку фокусируемой.)
- Пилюля значка не несёт `aria-hidden`; её доступное имя («3 pending») берётся из `aria-label` на пилюле, поэтому счётчик читается после подписи, а не как её часть.
- Форма Rust вносит только `<nav>` и его строки: любой ориентир, который хост обернёт вокруг них, а также собственная прокрутка и поведение фокуса панели — ответственность хоста.

## Связанные компоненты

- [NavItem](./nav-item.md) — та единственная строка, из которой собрана эта полоса, с её аккордеонной группой и якорными формами.
- [Sidebar](./sidebar.md) — панель и рейка со значками, в которые смонтирована полоса Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — круглый элемент управления, сворачивающий панель в её рейку со значками.
- [Breadcrumb](./breadcrumb.md) — цепочка над страницей, для иерархии, а не для навигации приложения.
- [ModalBreadcrumb](./modal-breadcrumb.md) — полоска цепочки окон, когда навигацией является стек открытых оверлеев.
