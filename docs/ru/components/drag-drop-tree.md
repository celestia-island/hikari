---
title: DragDropTree (legacy) Дерево перетаскивания (устаревший)
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree (legacy) Дерево перетаскивания (устаревший)

`DragDropTree` — устаревшая миграционная поверхность: поверхность переупорядочивания дерева, управляемая мышью, из Rust-крейта. Он рендерит `div.hk-drag-drop-tree` из строк (`div.hk-drag-node`, каждая с ручкой `⋮⋮`, заголовком и своими дочерними элементами, вложенными на уровень глубже) и превращает нажатие с отпусканием поперёк строк в событие сброса. В `packages/vue/src` аналога нет; поверхность переупорядочивания в библиотеке Vue — плоский перетаскиваемый список, а не дерево.

`RenderDragNode`, рекурсивная строка узла, — место, где живут нажатие, призрак и линия сброса — но это приватная `#[component] fn`, не часть публичной поверхности: её структура свойств `RenderDragNodeProps` реэкспортируется и входит в prelude, а саму функцию можно назвать только изнутри крейта, поэтому хост не может ни вызвать её, ни обернуть.

- **Это жест мыши, а не нативный HTML5 drag.** Строки больше не несут `draggable`; переупорядочивание привязано к `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (см. «Жест»). Совместимость с нативным drag, образ перетаскивания браузера и переупорядочивание касанием исчезли вместе с ним — это документированные последствия, а не отсутствующая проводка.
- Дерево — это **представление плюс уведомление о переупорядочивании**, а не мутатор данных: оно никогда не перезаписывает `data`. Хост применяет перемещение и перерисовывается.
- Для обычного дерева без переупорядочивания используйте [Tree](./tree.md); для устаревшей разметки узла — [TreeNode](./tree-node.md).

## Импорт

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` — обычная функция, `DragDropTree(DragDropTreeProps { … })`. Внутри `rsx!` любой prop можно опустить, кроме `data`: `draggable` и `drop_allowed` по умолчанию `true`, три колбэка — `None`. `DragTreeNodeData` — структура `#[define_props]`, все умолчания которой пусты, поэтому `..Default::default()` работает, когда нужны только `item_key` и `title`.

## Жест

Переупорядочивание — **двухшаговый** жест. `mousedown` по строке лишь *записывает* нажатие (`item_key`, `client_x`, `client_y`) в модульный `thread_local`; перетаскивание не публикуется, пока указатель не пройдёт `DRAG_ARM_PX` (5px, строго больше 5) — `drag_press_armed` и есть это правило, и оно срабатывает из `mousemove` строки *или* из `mouseenter`, потому что быстрый рывок может покинуть исходную строку раньше, чем событие перемещения попадёт на неё. Только в этот момент появляется призрак, записывается перетаскиваемый ключ и срабатывает `allow_drag` с `(key, true)`.

`mouseenter` на другой строке подсвечивает её (`hk-drag-node-drag-over`) и рисует под ней `div.hk-drop-line`; `mouseleave` снимает подсветку. `mouseup` фиксирует: строка останавливает всплытие, игнорирует любую кнопку, кроме основной, и вызывает `drag_commit_drop`, который — при условии, что цель это **другая** строка (`drag_drop_moves` отвергает `from == to`, поэтому отпускание на исходной строке — клик, а не переупорядочивание) — сначала вызывает `allow_drop`, затем `on_drop` с `DropEvent`, и в любом случае снимает жест.

Отпускание на отступе дерева или вне дерева снимается `mouseup` / `mouseleave` корня — ближайшим краем, которым владеет компонент, к документ-уровневому `pointerup` во Vue; `drag_leave_action` — правило за путём ухода.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

Снимок статичен: строки и их ручки рисуются, и никакого состояния жеста не существует, потому что ни один обработчик не выполнялся.

## Позиция сброса и что сообщает сброс на самом деле

У `DropPosition` три значения (`Before`, `After`, `Inside`, первое — умолчание), и `DropTarget` несёт `{ target_key, position }` — но путь фиксации **жёстко задаёт `DropPosition::Inside`** для каждого сброса, который он эмитит. Два других варианта перечисления этим компонентом никогда не выдаются, поэтому хост не может собрать «вставить выше / ниже» только из `on_drop`; сообщаемая позиция всегда говорит «внутри цели». `allow_drop` вызывается первым (это уведомление — его обработчик возвращает unit, поэтому он не может наложить вето), затем `on_drop`.

У `allow_drag` та же форма: это уведомление в момент взведения, а не проверка разрешения. Строка, которая не должна начинать перетаскивание, отвергается через `draggable: false` на дереве или `disabled` на узле (обработчик нажатия проверяет и то, и другое до записи чего-либо), а не через возврат из колбэка.

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

Снимок статичен: он показывает те же строки с отключённым жестом. При `draggable: false` глиф `⋮⋮` исчезает с каждой ручки (он управляется `draggable` и тем, что узел не отключён), а строки и дочерние элементы продолжают рендериться — так что второе дерево читается как плоский список, и именно для этой формы и нужен этот флаг.

## Строки, ручки и глубина

Каждый узел — `div.hk-drag-node` (плюс `hk-drag-node-dragging` / `-drag-over` / `-disabled`), содержащий `div.hk-drag-handle` → глиф `⋮⋮` (только при `draggable` и не `disabled`) → `div.hk-node-content` с заголовком, и, пока идёт перетаскивание, `div.hk-drag-ghost`. Дочерние элементы идут в `div.hk-node-children`, с отступом от `--hi-drag-indent` таблицы стилей (24px).

Вложенность несёт `depth`, но ничего видимого его не потребляет: таблица стилей делает отступ через вложенные обёртки `.hk-node-children`, а сам `depth` только передаётся вниз по рекурсии (в разметку он не пишется). Отключённый (`disabled`) узел затухает, получает `cursor: not-allowed` и — по правилу таблицы стилей — `pointer-events: none`, что выводит из зоны досягаемости указателя всё его поддерево, а не только сам узел.

Дерево не уплощается и не складывается: каждый узел безусловно рендерит своих дочерних, поэтому большое дерево рендерится целиком и не может быть свёрнуто.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `DragDropTree`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- **Вся поверхность — только для указателя.** Строки — это `div`: нет `tabindex`, нет роли, нет привязок клавиш и нет аналога «переместить вверх / вниз». Пользователь клавиатуры или скринридера не может переупорядочить ничего, не может даже узнать, что переупорядочивание существует.
- **Нет семантики дерева.** У корня `div.hk-drag-drop-tree` нет `role="tree"`, у строк нет `role="treeitem"` и нет `aria-level`, и нет `aria-grabbed` / `aria-dropeffect` (оба устарели и здесь всё равно отсутствуют). Вложенность не объявляется никак.
- **Нет живого объявления жеста.** Призрак, линия сброса и подсветка — это `div` только с классами — ни текста, ни `aria-live`-региона — поэтому смена цели сброса невидима для скринридера, даже если бы строка была фокусируема.
- Ручка `⋮⋮` — обычный текст в `span` без подписи: она читается как два вертикальных многоточия без всякого объяснения, и это единственный признак, говорящий «эту строку можно перемещать».
- `disabled`-узел затухает и инертен для указателя, но ничто не объявляет состояние; класс `hk-drag-node-disabled` — единственный носитель.
- У жеста есть ещё один неизбежный **вход только через указатель**: взведение требует `mousemove` больше 5px, а сенсорный экран не порождает `mousemove` вовсе, поэтому переупорядочивание на сенсорных устройствах недоступно.

## Связанные компоненты

- [Tree](./tree.md) — поддерживаемое дерево со сворачиванием, выделением и клавиатурным курсором.
- [TreeNode](./tree-node.md) — устаревшая разметка узла, без жеста переупорядочивания.
- [VirtualTree](./virtual-tree.md) — устаревший уплощённый вьюпорт для больших деревьев.
- `HkDraggableList` — поверхность переупорядочивания во Vue, для плоского списка; именно её правило дистанции взведения повторяет `DRAG_ARM_PX`.
