---
title: Дерево перетаскивания
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree` во Vue и `DragDropTree` в Rust — одна и та же устаревшая поверхность переупорядочивания дерева по обе стороны границы крейта: `div.hk-drag-drop-tree` из строк (`div.hk-drag-node`, каждая с ручкой `⋮⋮`, заголовком и своими дочерними элементами, вложенными на уровень глубже), где нажатие с отпусканием поперёк строк превращается в одно `DropEvent`. Обе половины исполняют **одну и ту же управляемую мышью машину состояний** — нажатие записывается на `mousedown`, взводится за порогом в 5px, подсвечивается построчно под указателем и фиксируется при отпускании — и ни одна из половин не использует нативный drag-and-drop HTML5. Поверхность свойств — одни и те же семь полей (`data`, `draggable`, `dropAllowed` / `drop_allowed`, `class` и три колбэка жеста `allowDrag` / `allow_drag`, `allowDrop` / `allow_drop`, `onDrop` / `on_drop`), и обе половины экспортируют вокруг неё один и тот же словарь (`DropTarget`, `DropEvent`, `DropPosition`, `DRAG_ARM_PX` и чистые правила `dragPressArmed` / `drag_press_armed`, `dragLeaveAction` / `drag_leave_action`, `dragDropMoves` / `drag_drop_moves`).

- **Это жест мыши, а не нативный HTML5-перетаскивание.** Строки в обеих половинах не несут атрибута `draggable`; переупорядочивание привязано к `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (см. «Жест»). Взаимодействие с нативным перетаскиванием, drag-image браузера и переупорядочивание касанием недоступны — задокументированные последствия перепривязки на L88 половины Rust, хранимые зеркалом дословно.
- Дерево — **представление плюс уведомление о переупорядочивании**, а не модификатор данных: `data` оно никогда не переписывает. Перемещение применяет и перерисовывает хост.
- Для обычного дерева без переупорядочивания возьмите [Tree](./tree.md); для устаревшей разметки узла — [TreeNode](./tree-node.md); для плоского списка с той же грамматикой — [HkDraggableList](./draggable-list.md) — `DRAG_ARM_PX` следует именно его правилу дистанции взведения.

## Импорт

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

Форма в Rust — обычная функция, `DragDropTree(DragDropTreeProps { … })`. Внутри `rsx!` любой prop, кроме `data`, можно опустить: `draggable` и `drop_allowed` по умолчанию `true`, три колбэка — `None`. `DragTreeNodeData` — `#[define_props]`-структура, чьи умолчания все пусты, поэтому `..Default::default()` работает, когда нужны только `item_key` и `title`. Рекурсивный рендерер строк приватен в половине Rust (`RenderDragNode`, не часть публичной поверхности); половина Vue так же рендерит строки через внутреннее замыкание, поэтому ни одна из половин не просит хост собирать строки.

## Жест

Переупорядочивание — **двухшаговый** жест, и обе половины исполняют одни и те же два шлюза:

1. **Взведение** — `mousedown` на строке лишь *записывает* нажатие (ключ, `clientX`, `clientY`); перетаскивание не публикуется, пока указатель не сдвинулся дальше `DRAG_ARM_PX` (5px, строго больше 5 — правило `dragPressArmed` / `drag_press_armed`, тот же ранний возврат `Math.hypot(...) <= ARM_PX`, что исполняет `HkDraggableList`). Взведение срабатывает от `mousemove` строки **или** от `mouseenter`, потому что быстрый рывок может покинуть строку-источник раньше, чем событие перемещения упадёт на неё; ключ источника всегда приходит из незавершённого нажатия, а не из строки, в которую вошёл указатель. Только в этот момент поднимается призрак, записывается перетаскиваемый ключ и `allowDrag` срабатывает один раз с `(key, true)` — это уведомление, а не вето.
2. **Фиксация** — отпускание на строке, с которой началось нажатие, — это CLICK, а не переупорядочивание (`dragDropMoves` / `drag_drop_moves` отвергает `from == to` — то же отвержение, что применяет правило переупорядочивания пикера заголовка), и жест отводится **без** emit. Отпускание на другой строке срабатывает `allowDrop` и затем `onDrop` с `DropEvent` и в любом случае отводит жест.

`mouseenter` на строке подсвечивает её (`hk-drag-node-drag-over`) и рисует под ней `div.hk-drop-line`, пока включено `drop_allowed`; `mouseleave` снимает подсветку. Фиксирует только основная кнопка, и строка останавливает распространение, поэтому вложенная строка не может зафиксировать второй сброс.

Уход с поверхности — заменитель `window pointerup` (`dragLeaveAction` / `drag_leave_action`): незавершённое нажатие отводится целиком (ничего не было взведено), а взведённое перетаскивание отводится, если только цель drag-over не пережила выход — именно это очищает призрак, брошенный отпусканием над хромом ОС. `mouseup` корня отводит отпускание, приземлившееся на отступ дерева.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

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

Снимок — статичный кадр: строки и их ручки рисуются, а никакого состояния жеста не существует, потому что ни один обработчик не запускался.

## Позиция сброса и что сброс на самом деле сообщает

У `DropPosition` три значения (`Before`, `After`, `Inside`), а `DropTarget` несёт `{ targetKey, position }` / `{ target_key, position }` — но путь фиксации **жёстко кодирует `Inside`** для каждого сброса, который он выдаёт, в обеих половинах. Два других варианта перечисления никогда не порождаются, поэтому хост не может построить «вставить выше / ниже» из одного `onDrop`; сообщаемая позиция всегда говорит «внутри цели». Сначала срабатывает `allowDrop` (тоже уведомление — его обработчик не может наложить вето), затем `onDrop`.

У `allowDrag` та же форма: это уведомление в момент взведения, а не проверка права. Строку, которой нельзя начинать перетаскивание, отвергают `draggable: false` на дереве или `disabled: true` на узле (обработчик нажатия проверяет и то и другое, прежде чем что-либо записать), а не возврат из колбэка. `drop_allowed: false` / `dropAllowed: false` запирает **только подсветку и линию сброса** — отпускание всё равно фиксируется.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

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

При `draggable: false` глиф `⋮⋮` исчезает с каждой ручки (он заперт на `draggable` и на том, что узел не `disabled`), тогда как строки и дочерние элементы продолжают рендериться — поэтому второе дерево читается как плоский список, ровно та форма, ради которой этот флаг существует.

## Строки, ручки и глубина

Каждый узел — это `div.hk-drag-node` (плюс `hk-drag-node-dragging` / `-drag-over` / `-disabled`), содержащий `div.hk-drag-handle` → глиф `⋮⋮` (только когда `draggable` и не `disabled`) → `div.hk-node-content` с заголовком, а во время перетаскивания ещё и `div.hk-drag-ghost`. Дочерние элементы уходят в `div.hk-node-children` с отступом из `--hi-drag-indent` таблицы стилей (24px). Для этого хрома обе половины поставляют одну и ту же таблицу стилей — половина Rust компилирует саму вендоренную зеркальную таблицу (`vue-mirror/components/HkDragDropTree.scss`; старая `styles/components/drag.scss` ушла вместе с зеркальной волной), а половина Vue импортирует ровно ту таблицу, которую зеркалит, — поэтому призрак, линия сброса и стена отключённого рисуются одинаково.

Вложенность несёт `depth`, но ничего видимого её не потребляет: таблица стилей делает отступ через вложенные обёртки `.hk-node-children`, а сам `depth` лишь спускается вниз по рекурсии. `disabled`-узел тускнеет, получает `cursor: not-allowed` и — по правилу таблицы стилей — `pointer-events: none`, что убирает из досягаемости указателя всё его поддерево, а не только сам узел.

Дерево не сплющивается и не складывается: каждый узел рендерит своих детей безусловно, поэтому большое дерево рендерится целиком и не может быть свёрнуто.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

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

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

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

- **Вся поверхность — только для указателя, в обеих половинах.** Строки — это `div`ы: ни `tabindex`, ни роли, ни привязок клавиш, и никакого эквивалента «переместить вверх / вниз». Пользователь клавиатуры или скринридера не может ничего переупорядочить и даже не может узнать, что переупорядочивание существует.
- **Никакой семантики дерева.** У корня `div.hk-drag-drop-tree` нет `role="tree"`, у строк нет `role="treeitem"` и `aria-level`, и нет `aria-grabbed` / `aria-dropeffect` (оба устарели, да их здесь и нет). Вложенность не объявляется вообще ничем.
- **Никакого живого объявления жеста.** Призрак, линия сброса и подсветка — это `div`ы с одними классами — ни текста, ни `aria-live`-региона, — поэтому изменение цели сброса невидимо для скринридера, даже если бы строка была фокусируемой.
- Ручка `⋮⋮` — простой текст в `span` без метки: читается как два вертикальных многоточия безо всякого объяснения, и это единственная вещь, говорящая, что «эту строку можно двигать».
- `disabled`-узел тускнеет и инертен для указателя, но состояние ничем не объявляется; единственный носитель — класс `hk-drag-node-disabled`.
- У жеста есть и неизбежное **начало только для указателя**: взведение требует `mousemove` дальше 5px, а сенсорный экран не производит `mousemove` вовсе, поэтому переупорядочивание недоступно на сенсорных устройствах. Хосту, которому нужно переупорядочивание касанием, нужна другая поверхность.

## Связанные компоненты

- [Tree](./tree.md) — поддерживаемое дерево со сворачиванием, выбором и клавиатурным курсором.
- [TreeNode](./tree-node.md) — устаревшая разметка узла, без жеста переупорядочивания.
- [VirtualTree](./virtual-tree.md) — устаревший вьюпорт сплющивания для больших деревьев.
- [HkDraggableList](./draggable-list.md) — поверхность переупорядочивания во Vue для плоского списка; `DRAG_ARM_PX` следует именно его правилу дистанции взведения.
