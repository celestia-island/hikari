---
title: Заголовок окна
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar Заголовок окна

`HkTitleBar` — полоса заголовка окна гибридной оболочки — пользовательская панель заголовка Tauri или безрамочная рамка Electron. Она рендерит значок приложения, заголовок и подзаголовок слева, распорку и кластер кнопок заголовка справа (необязательные пользовательские действия, затем свернуть, развернуть / восстановить и закрыть) и **испускает** три намерения вместо обращения к API оболочки. Hikari остаётся без зависимостей: хост подключает `minimize` / `toggle-maximize` / `close` к своему окну.

Перетаскивание — чистый CSS — `app-region: drag` на полосе — плюс атрибут `data-tauri-drag-region`, на который опирается внедрённый обработчик Tauri. Полоса помечает себя глубоким регионом перетаскивания hikari, поэтому тянется вся поверхность, а двойной клик разворачивает, тогда как интерактивные потомки сохраняют собственную семантику указателя.

- Голый кластер из трёх кнопок без заголовка — [WindowControls](./window-controls.md) — эти двое соседи, а не композит: этот компонент рисует собственные кнопки и не монтирует тот.
- Внутриприложенческий заголовок внутри страницы — это `AdminHeader` / `PageHeader`; заголовок окна — обвязка окна и применяется только там, где рамкой владеет хост.
- Форма Rust, `TitleBar`, зеркалирует тот же DOM и те же три кнопки заголовка; её документированные отличия — тема последнего раздела.

## Импорт

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` — экспорт barrel-модуля по умолчанию (устаревший алиас `HTitleBar` указывает на тот же модуль); строки кнопок заголовка разрешаются через контекст i18n библиотеки, а не через свойства. `TitleBar` — обычная функция в корне крейта — `TitleBar(TitleBarProps { … })` — и `TitleBarAction` (запись пользовательского действия) тоже в корне крейта, **не** в prelude, тогда как `TitleBarProps` в prelude.

## Заголовок, подзаголовок, значок и слоты

`title` и `subtitle` — два текстовых span в левом блоке; `subtitle` рендерится только когда он truthy. `icon` — это **URL `<img src>`**, а не узел: он рендерит `.hk-titlebar-icon` с `alt=""` — значок декоративен, имя приходит из текста рядом с ним. Пустой `icon` не рендерит `<img>` вовсе.

Слот `left` **заменяет** весь блок заголовка по умолчанию, а не дополняет его, — это лазейка для хоста, которому в заголовке нужны хлебные крошки или огонёк состояния. Слот `actions` рендерится внутри `.hk-titlebar-actions` *перед* кнопками пользовательских действий и кнопками заголовка, поэтому предоставленный хостом элемент управления сидит левее трёх кнопок окна.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

Обе карточки — одни и те же три полосы, и снимок показывает ровно то, что обещает контракт разметки: вторая полоса несёт `data-maximized="true"`, и её вторая кнопка читается как `aria-label="Restore"` с глифом из наложенных прямоугольников; третья несёт только свернуть и закрыть. Заметь, что **подпись кнопки развернуть следует за `maximized`** в обеих формах — состояние — управляемое свойство на каждой стороне, поэтому хост переключает его, когда оболочка сообщает об изменении размера.

## Кнопки заголовка и пользовательские действия

`showMinimize` / `showMaximize` / `showClose` — три независимых булевых, все по умолчанию `true`; порядок рендера — пользовательские действия, свернуть, развернуть/восстановить, закрыть, и он никогда не переупорядочивается — радиус угла `:last-child` в таблице стилей зависит от того, что закрыть последняя. Только у кнопки закрыть есть дополнительный класс `hk-titlebar-btn-close` (квадратный угол окна).

`customActions` — массив `{ id, label, icon? }`: каждый рендерит `button.hk-titlebar-btn` **слева от свернуть**, где `label` используется и как `title`, и как `aria-label`, а нажатие испускает `action` с этим `id`. Значок рендерится как узел, поэтому хост передаёт любой нужный глиф. Каждая кнопка вызывает `stopPropagation` перед испусканием, поэтому нажатие на кнопку заголовка никогда не доходит до собственных жестов полосы.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

Пользовательское действие — там, где формы заметно различаются: Vue рендерит `a.icon` как узел внутри кнопки, зеркало принимает `Option<Element>` и здесь передаёт `None`, поэтому кнопка Rust пуста, кроме своего `aria-label`. Ни одна реализация не поставляет глиф по умолчанию для пользовательского действия — дай его, иначе кнопка выглядит безымянным прямоугольником с подсказкой.

**[D] два намеренных отличия.** Во-первых, подсказки кнопок заголовка: Vue читает ключи `hikari::titleBar.*` своего предустановленного набора; зеркало читает `components.hk.titleBar.{minimize,maximize,restore,close}` через `hikari_i18n::t` с английскими словами Vue как запасными вариантами. Пока пакет локали не несёт этих четырёх ключей, каждая локаль рендерит английские подписи, то есть те слова, что показывает Vue, — поэтому английский DOM идентичен, а пакет, добавивший ключи, локализует зеркало. Во-вторых, `class` хоста добавляется зеркалом после `hk-titlebar`, тогда как Vue сливает сквозной класс сам; итоговый список классов получается один и тот же.

Ещё одно отличие, которое стоит назвать прямо, потому что в снимке оно выглядит как баг: **кнопка заголовка, чей обратный вызов отсутствует, рендерится включённой и ничего не делает** в обеих формах. Это `emit` во Vue без слушателя, и зеркало намеренно это копирует — прятать — дело свойств `show_*`. (Её сосед [WindowControls](./window-controls.md) принимает противоположное решение и отключает то, что не может подключить.)

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**Свойства** — `TitleBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## Доступность

- Каждая кнопка заголовка — настоящий `<button type="button">`, несущий и `title`, и `aria-label` с одной и той же строкой, поэтому подсказка и доступное имя никогда не расходятся: «Minimize», «Maximize» или «Restore», «Close». Подпись следует за управляемым свойством `maximized`, поэтому средняя кнопка развёрнутого окна объявляет «Restore».
- Глифы — декорация: они внедряются как доверенная статичная разметка на хосте `style="display:contents"` с `aria-hidden="true"` на `<svg>`, поэтому они ничего не добавляют к имени и не занимают рамку в макете.
- Значок приложения — `<img alt="">` — явно декоративен. Окну, чья единственная идентичность — значок, нужно свойство `title` или слот `left` с настоящим текстом.
- Имя пользовательского действия — его `label`, используемая и для `title`, и для `aria-label`. Пустая `label` оставляет кнопку безымянной, а случай `icon: None` в зеркале оставляет её ещё и без видимого содержимого.
- Корень полосы — `<div>` без роли: это не панель инструментов, и он не управляет фокусом. Порядок Tab идёт по кнопкам в порядке рендера (пользовательские действия, свернуть, развернуть, закрыть), и кнопка закрыть — последняя остановка перед следующим регионом страницы, чего и ждёт пользователь в правом верхнем углу.
- Комментарий в исходном коде самой полосы говорит, что выделение текста на поверхности отключено (кнопки заголовка — обвязка, а не содержимое), поэтому не рассчитывай выделить текст заголовка; зеркало копирует то же правило через общую таблицу стилей.
- Перетаскивание — жест указателя без клавиатурного эквивалента; собственные сочетания оболочки хоста (и три кнопки) — клавиатурный путь. Зеркало рендерит тот же маркер `data-drag-region`, но не добавляет JS-логики перетаскивания — CSS-регион перетаскивания платформы и есть весь механизм на обеих сторонах.

## Связанные компоненты

- [WindowControls](./window-controls.md) — самостоятельный кластер свернуть / развернуть / закрыть для хостов, у которых уже есть собственная строка заголовка.
