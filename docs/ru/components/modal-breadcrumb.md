---
title: ModalBreadcrumb Хлебные крошки окон
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb Хлебные крошки окон

`HkModalBreadcrumb` — хлебные крошки открытых **окон**, а не страниц: центрированная полоса над шапкой приложения, перечисляющая стек слоёв — каждое модальное окно и выдвижную панель плюс любую поверхность вида выпадающего списка, которая сейчас блокирует страницу так, как это делает окно, — и позволяющая пользователю выйти из него шаг за шагом. Она не рендерит ничего вовсе, пока стек не держит два слоя, потому что одному окну не между чем навигировать.

- Слои полосы — это стек слоёв всплывающих элементов, а не маршрутизатор: для следа по маршрутам используйте обычные хлебные крошки-ссылки, а для складывающихся поверхностей см. `HkModal`, `HkDrawer` и `HkPopover`.
- Каждая крошка показывает имя одного слоя (урезанное до бюджета подписи); полный стек, верхний первым и с целыми именами, живёт в меню «…» — полоса это навигационная подсказка, а не полная опись.
- Полоса — это хром, а не диалог: она не открывает собственного окна, а просьба закрыть слои над выбором остаётся просьбой — слой, чей владелец не зарегистрировал канал закрытия, просто остаётся на месте.

## Импорт

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```
Rust-форма — обычная функция, `ModalBreadcrumb(ModalBreadcrumbProps { … })`. Внутри `rsx!` любое свойство можно опустить; опущенный `layers` — это пустой стек, который не рендерит ничего — как и шлюз `visible` во Vue.

## Стек и его крошки

Полоса сортирует переданные ей слои по `z_index` — порядку отрисовки стека, поэтому верхнее окно — последняя крошка, — и безусловно оставляет виды окна (`modal`, `drawer`) плюс любой другой вид, только пока он `blocking`. Флаг блокировки — то, что несёт поверхность вида выпадающего списка, пока причалена как нижняя шторка; привязанное десктопное меню — неблокирующее присоединение и здесь никогда не появляется. Каждый выживший слой становится одной крошкой, и текущий (верхний) берёт акцентный класс, чтобы глаз падал на то, где пользователь на самом деле находится; крошки разделены шевроном.

Слой без имени не остаётся безымянным: он откатывается к локализованному последнему средству — «Window» для вида окна, «Menu» для поверхности вида выпадающего списка, — поэтому безымянное окно всё равно читается как окно, а не как голый «Layer 3». *Пустой* заголовок берёт тот же откат, потому что `title || fallback` во Vue — проверка истинности, а не проверка на null.

`max_label_units` — самая длинная подпись, которая может отрендериться, в единицах полноширинных глифов (один иероглиф CJK — 1, один латинский глиф — 0.5), и многоточие входит в этот бюджет. Подпись, которая вписывается, рендерится байт в байт; которая не вписывается — урезается и становится нажимаемой крошкой, раскрывающей полное имя (см. последний раздел).

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```
Две половины этой пары не симметричны, и причина — источник стека. У Vue свойства `layers` нет вовсе: он читает реестр всплывающих элементов приложения, поэтому единственный способ дать полосе что-то показать — открыть настоящие окна, чего страница документации не должна после себя оставлять. Поэтому половина TSX рендерит компонент без стека, что ещё и есть честное описание его состояния по умолчанию — ничего вовсе. Половина Rust принимает стек свойством и является полной, самодостаточной полосой из трёх слоёв.

## Свёртка, триггер и меню

Когда стек шире полосы, **ведущие** слои складываются за триггером «…»; хвост продолжает рендериться обычно, а триггер остаётся смонтированным, когда открыто его меню. Какой префикс складывается, решается по измеренным ширинам во Vue и по чистой математике в Rust, но ответ одинаков в обоих: побеждает самый длинный видимый хвост, и последний слой никогда не складывается — если даже текущий слой один переполняет, он сохраняет полосу и собственное многоточие.

`hidden_count` — сколько ведущих слоёв сидит за триггером, и он зажимается так, чтобы хвост всегда оставлял как минимум текущий слой. Триггер — настоящая `<button>` с `aria-haspopup="dialog"` и `aria-expanded`, следующим за меню; меню, которое он открывает, перечисляет каждый слой, верхний первым, с полными именами, до которых зажим полосы никогда не дотягивается. Выбор строки просит хост закрыть всё, что сложено над этим слоем.

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```
Свёрнутая полоса выше есть только в форме Rust; её пара TSX — тот же пустой `<HkModalBreadcrumb />`, что и в предыдущей паре, который без стека реестра не рендерит ничего.

## Чем различаются две формы

Vue измеряет живой DOM: закадровый клон каждой крошки — линейка полосы, шапка приложения даёт ей осевую линию, `ResizeObserver` заново решает свёртку, когда подмена веб-шрифта сдвигает блок, а медленный тик заново выводит верх. Полоса ещё и телепортируется в оверлейный корень, публикует свою верхнюю полосу на `<body>` для семейства шторок и владеет Escape для двух своих поповеров.

**[D]** У зеркала Rust **нет API измерений**: `hidden_count`, `strip_top_px` и `max_width_px` поставляются хостом, `None` рисует по резервной геометрии (один промежуток сверху плюс половина высоты полосы в 43px), а клон всё равно рендерится, чтобы хост, который его измеряет, получил ту же линейку. Математика, превращающая измерения в эти значения, экспортируется простыми функциями — `modal_breadcrumb_fold_count`, `modal_breadcrumb_content_budget`, `modal_breadcrumb_strip_top`, `modal_breadcrumb_sheet_band`.

**[D]** Нет ни телепорта, ни оверлейного корня, ни реестра всплывающих элементов: полоса рендерится там, где её поставили, список слоёв приходит свойством `layers`, а меню поэтому не может убрать собственную зарегистрированную шторку так, как это делает меню Vue — хост, чей поповер меню регистрируется как блокирующий слой, должен сам оставить этот id вне `layers`. **[D]** Escape принадлежит зеркалированному `Popover` для его собственной панели; хост, которому нужна полоса внутри более широкой цепочки Escape, монтирует её там. Строки «все слои» — это DOM-крючки `HkMenuPanel` / `HkMenuActionItem` (`hk-menu-list`, `hk-menu-action-item`), отрисованные этим компонентом, а не экземпляры тех компонентов.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**Свойства** — `ModalBreadcrumb`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->
## Доступность

- Полоса — это `<nav>` с подписью «Window layers» и `aria-live="polite"`: присоединение или уход слоя объявляется как обновление региона, а не меняется молча под пользователем. Держите стек неглубоким — глубокий стек превращает каждое открытие в всплеск повторных объявлений.
- Подпись — `hikari::modal.stackLabel` на стороне Vue и `components.hk.modalBreadcrumb.stackLabel` на стороне Rust — один и тот же английский литерал под двумя пространствами имён ключей, — поэтому перевод, добавленный только в один словарь, оставит две формы говорящими на разных языках.
- Измерительный клон — `aria-hidden="true"`, поэтому пользователь скринридера слышит каждый слой один раз, а не дважды: линейка — полная копия каждой крошки в её натуральной ширине, и без этого атрибута она удвоила бы полосу в дереве доступности.
- Урезанная подпись — это `<button>`, чьё доступное имя — **полное** имя слоя, а не урезанная строка; неурезанная подпись — простой текст без остановки фокуса. Поэтому урезанная крошка достижима с клавиатуры, а её активация открывает поверхность раскрытия.
- Триггер «…» — `<button>` с `aria-label` «All layers», `aria-haspopup="dialog"` и `aria-expanded`, поэтому его состояние объявляется до появления меню; само меню — список `role="menu"` из строк `role="menuitem"` с отмеченным выбранным текущим слоем.
- Закрытие меню, раскрытия или шторки по Escape — работа зеркалированного `Popover` на стороне Rust; на стороне Vue полоса слушает Escape, пока открыта любая из поверхностей.

## Связанные компоненты

- [DockBar](./dock-bar.md) — другой кусок хрома, парящий над краем страницы; этот охватывает верх.
- `HkModal` — слой окна, чьё имя несёт крошка.
- `HkDrawer` — боковой слой, входящий в стек точно как модальное окно.
- `HkPopover` — владеет формой «привязанной панели или шторки», которую используют и меню, и раскрытие.
