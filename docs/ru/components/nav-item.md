---
title: NavItem Навигационная строка
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem Навигационная строка

`HkNavItem` — одна строка навигационного списка, и она выбирает свой элемент по тому, чем строка *является*: `<button>` для действия на странице, `<a>` для пункта назначения или группа-аккордеон, чьи дочерние элементы — ссылки-фрагменты. Все три ветви делят одну грамматику строки (метрические токены из таблицы стилей элементов меню библиотеки), поэтому боковая панель, собранная из этих строк, сохраняет единую высоту, ячейку значка и заливку при наведении, куда бы ни вела каждая строка.

- Строка — это один пункт назначения или одна группа. Полоса, складывающая строки в боковую панель приложения, сама выставляющая активный маршрут и порождающая событие навигации, — это [NavSidebar](./nav-sidebar.md).
- Прокручиваемая панель, в которой живёт стопка строк, — это [Sidebar](./sidebar.md); эта страница охватывает только строку.
- Замыкающий шеврон — правый шеврон из набора значков библиотеки, и он поворачивается на четверть оборота при открытии группы; элементом управления группы служит сама строка, а не отдельная кнопка раскрытия.

## Импорт

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```
Rust-форма — обычная функция, `NavItem(NavItemProps { … })`. Внутри `rsx!` любое свойство можно опустить. Зеркало переименовывает массивное свойство `children` во Vue в `sub_items` — `children` сохраняет своё значение слота (слот по умолчанию во Vue), — и переносит два куска внутреннего состояния Vue на свойства, о чём и третий раздел ниже.

## Какой элемент рендерит строка

Ветвь решается в фиксированном порядке: непустой список дочерних строк побеждает `to`, `to` побеждает `href`, а строка без всего этого — просто кнопка. Ветвь важна не только разметкой:

- ветвь `to` несёт `aria-current="page"`, пока `active`, ветвь `href` — нет;
- обе ветви-якоря порождают `click`, и отключённый якорь сохраняет форму `href`, но приглушается и проглатывает нажатие (`aria-disabled` плюс шлюз таблицы стилей), тогда как отключённая кнопка несёт нативный атрибут `disabled` и поэтому пропускается порядком Tab;
- ветвь-группа рендерит обёртку-`div` вокруг своей кнопки, а дочерние элементы существуют, только пока группа открыта.

Каждый `to` / `href` проходит через белый список URL библиотеки (`http:`, `https:`, `mailto:`, `tel:`, пути от `/`, фрагменты `#` и `./` / `../` проходят; всё остальное становится инертным `"#"`). Дочерние строки — исключение: они всегда ведут на `#<child.id>` в том же документе, потому что фрагмент не может нести схему.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```
## Слоты значка и подписи

Содержимое строки — два слота, каждый обёрнут в собственный span, только когда он что-то несёт: `icon` для ведущего глифа и `default` для подписи. Таблица стилей владеет ячейкой значка (16px) и обрезает подпись многоточием, поэтому длинное имя усекается, а не расширяет строку.

У дочерней строки есть собственная третья ячейка: `badge`, небольшая пилюля, прижатая к встроенному концу. Бейдж существует только у дочерних строк — `NavItemChild` во Vue — единственное место, где он читается, — поэтому строка верхнего уровня, которой нужен счёт, кладёт его в слот подписи.

В зеркале Rust значок — типизированный `MdiIcon`, а не компонент, и `icon_slot: Some(empty_vnode())` намеренно сохраняет пустую ячейку значка, что и есть поведение проверки присутствия слота во Vue, когда функция слота ничего не возвращает.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```
## Группа-аккордеон и два способа ею управлять

Во Vue состояние открытия группы-аккордеона приватно: компонент держит ref `expanded`, начинающийся закрытым, кнопка группы переворачивает его, и дочерние строки появляются внутри группы. Ничто снаружи не может прочитать состояние, и ни одно событие не сообщает о перевороте — нажатие кнопки никогда не доходит и до события `click` (вместо обработчика строки выполняется собственный обработчик группы). Поэтому хост, которому нужно знать, открыта ли группа, во Vue не получит этого от компонента; он перерендерит группу со своим списком дочерних элементов или использует собственную разметку аккордеона.

Зеркало Rust не может держать это состояние внутри компонента — хуки тела компонента в фреймворке ограничены областью рендера, — поэтому оно выставляет флаг контролируемым свойством: `expanded` говорит, рендерится ли группа открытой, а нажатие вызывает `on_toggle` со значением, которое она *приняла бы* (`!expanded`). Хост хранит флаг и передаёт его обратно. Из того же ограничения следуют две дальнейшие дельты зеркала: Vue проверяет присутствие массива дочерних элементов, поэтому пустой `[]` всё ещё рендерит оболочку аккордеона, тогда как зеркало проверяет пустоту (Rust-`Vec` не различает «отсутствует» и «пуст»); и глиф стрелки — разметка значка библиотеки, смонтированная на хосте, инертном к отрисовке, что является деталью рендеринга, а не поведения.

Поскольку зеркало не владеет состоянием, `NavItem` с `sub_items` и `expanded: false` рендерит в снимке ниже свёрнутую оболочку и никаких дочерних элементов — шеврон единственное видимое различие между двумя строками, пока хост не перевернёт флаг.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Свойства** — `NavItem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->
## Доступность

- Элемент следует за задачей строки, поэтому нативная семантика достаётся бесплатно: кнопка нажимается Enter или Space, ссылка открывается Enter, а отключённое состояние доходит до вспомогательных технологий через `disabled` (кнопка) или `aria-disabled` (якорь).
- `active` на строке `to` добавляет `aria-current="page"`. Тот же `active` на строке `href` или простой кнопке меняет только визуал — у этих ветвей нет семантики текущей страницы, — поэтому строку, помечающую текущее место, стоит строить через `to`.
- Кнопка группы — `<button type="button">`, подписанная своим слотом подписи, а шеврон поворачивается классом, а не объявляется; кнопка не несёт `aria-expanded` ни в одной форме, поэтому открытое/закрытое состояние группы-аккордеона сегодня только визуально.
- Кольцо фокуса рисуется внутри блока самой строки (`outline-offset: -2px`), что держит его видимым для дочерних строк, сидящих внутри блока дочерних элементов с отступом.
- Отключённый якорь остаётся в порядке Tab, хотя пройти по нему нельзя; отключённая кнопка — нет. Выбирайте ветвь осознанно, когда строка недоступна, а не недостижима.

## Связанные компоненты

- [NavSidebar](./nav-sidebar.md) — готовая полоса из этих строк, с сопоставлением маршрутов и событием навигации.
- [Sidebar](./sidebar.md) — прокручиваемая панель, держащая стопку строк, с необязательной рейкой значков.
- [Breadcrumb](./breadcrumb.md) — горизонтальный след, для иерархии над страницей, а не навигации внутри неё.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — круговой элемент управления, сворачивающий панель строк до её рейки значков.
