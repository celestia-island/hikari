---
title: Узел дерева (устаревший)
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode (legacy) Узел дерева (устаревший)

`TreeNode` — поверхность миграции устаревшего кода: **собранная вручную строка дерева** крейта Rust. Один вызов рендерит `<li class="hk-tree-node">` — ячейку стрелки, строку содержимого с отступом, подпись — плюс, пока открыто, вложенный `<ul class="hk-tree-node-children">` из дочерних `TreeNode`, построенных из собственного типа данных. Его три внутренних части тоже отдельные компоненты: `TreeNodeArrow` — шеврон открытия/закрытия, `TreeNodeContent` — полоса с отступом, по которой щёлкают, `TreeNodeLabel` — пара «значок плюс текст».

`packages/vue/src` не поставляет аналога — ближайшее vue-шное написание — [HkTree](./tree.md), которое владеет той же идеей вложенных строк с массивом данных вместо вложенных вызовов компонентов. Новому коду Rust стоит использовать [Tree](./tree.md); эта страница держит сборку существующих страниц и документирует, что четыре части на самом деле делают.

- **Не зеркало `Tree`.** `TreeNode` несёт собственный тип данных (`TreeNodeData`: `key` / `label` / `children` / `disabled`), владеет своим открытым состоянием, не имеет состояния выбора, отрисовки статуса, типа значка и поддержки клавиатуры. `Tree` — контролируемая замена, зеркалящая Vue, — см. [Tree](./tree.md) о дельтах.
- У трёх внутренних частей нет собственных страниц; они документированы здесь вместе с компонентом, который их размещает.
- Полезная нагрузка JSON, отрендеренная деревом, — [JsonTree](./json-tree.md); очень большой сначала плоский, затем вложенный список — [VirtualTree](./virtual-tree.md); переупорядочивание строк указателем — [DragDropTree](./drag-drop-tree.md).

## Импорт

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```
Каждый — обычная функция, принимающая свою структуру свойств: `TreeNode(TreeNodeProps { … })`, `TreeNodeArrow(TreeNodeArrowProps { … })`, `TreeNodeContent(TreeNodeContentProps { … })`, `TreeNodeLabel(TreeNodeLabelProps { … })`. Все четыре структуры свойств есть в prelude; тип данных `TreeNodeData` — **нет**, поэтому хост, который его строит, импортирует его из корня крейта. У каждого поля `TreeNodeProps` есть значение по умолчанию, кроме `node_key` и `label`, поэтому внутри `rsx!` эти два — единственные обязательные свойства.

## Строка и состояние, которое она держит сама

`TreeNode` рендерит `li` с `role="treeitem"`, `data-node-key`, `data-level` (всегда `"0"` — см. заметку о дефекте ниже) и тремя ARIA-строками, записанными как атрибуты, которые рендерер выдаёт с **подчёркиваниями**, а не с дефисами: `aria_expanded` (флаг открытия, или `"false"` для листа), `aria_selected` и `aria_disabled`, — поэтому ни одна вспомогательная технология не видит их как ARIA (см. заметку о дефекте ниже). Он ещё добавляет `hk-tree-node-parent`, когда ему передали `node_children`, плюс `hk-tree-node-selected` / `hk-tree-node-disabled` по флагам.

**Два дефекта в исходниках, воспроизведённые в снимке:** три атрибута записаны с **подчёркиваниями**. Позиция атрибута в `rsx!` не преобразует ключ snake_case в дефисный, поэтому разметка несёт `aria_expanded` / `aria_selected` / `aria_disabled`, которых вспомогательные технологии не читают, — компонент не объявляет состояния вовсе. У `TreeNodeArrow` была та же проблема с `aria_hidden` — она **исправлена** в [#1833](https://github.com/celestia-island/hikari/pull/1833). Отдельно `data-level` пишется из `usize` через `"data-level": level`, что писатель атрибутов выдаёт как **строковый индекс** `"0"` для любого значения; настоящая глубина всё равно доходит до отступа, потому что `level` ещё и передаётся `TreeNodeContent` целым числом. Ни то ни другое не поведение, которое эта страница может обещать, — считайте оба багами для исправления в компоненте, а не контрактом.

Флаг открытия **внутренний**: `expanded` засевает сигнал (`use_signal(() => props.expanded)`), и стрелка и строка содержимого переворачивают один и тот же сигнал, — поэтому хост может задать начальное состояние, но не может прочитать его обратно, и нет события, сообщающего о перевороте. `level` пишется только в `data-level`; отступ — работа внутреннего `TreeNodeContent`, который умножает `level` на 24px.

Дети строятся из `node_children`, `Vec<TreeNodeData>`, на `level + 1` — рекурсивный вызов с `key`, `label`, `children` и `disabled` ребёнка. Заметьте, чего рекурсия **не** переносит: `icon`, `expanded`, `selected` и `onclick` родителя отбрасываются, поэтому вложенная строка всегда закрыта, пока кто-нибудь по ней не щёлкнет, и никогда не наследует обработчик нажатия родителя.

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```
Снимок — застывший кадр: `expanded: true` рисует открытое состояние, а обработчики нажатий никогда не выполняются.

## Три внутренние части

`TreeNodeArrow` — ячейка шеврона. Включённый, он рендерит `span.hk-tree-node-arrow` (плюс `hk-tree-node-arrow-expanded`, пока открыто) с `Arrow` в 14px — собственным глифом стрелки крейта, указывающим **вниз** при открытии и **вправо** при закрытии, — ставит `"aria-hidden": "true"` на span (исправлено в [#1833](https://github.com/celestia-island/hikari/pull/1833)) и останавливает всплытие до вызова своего `onclick`, чтобы обработчик строки никогда не видел нажатия шеврона. Отключённый, он рендерит вместо этого пустой `span.hk-tree-node-arrow-placeholder` и не подключает обработчика вовсе, поэтому у отключённой строки нет шеврона, по которому щёлкать.

`TreeNodeContent` — полоса строки: `div.hk-tree-node-content`, `padding-left: {level * 24}px`, `hi-tree-node-disabled` при отключении (префикс `hi-` — собственное написание исходника, здесь не опечатка) и его `onclick`, запертый на тот же флаг. `TreeNodeLabel` — **фрагмент** из двух span: `span.hk-tree-node-icon` (только когда передан элемент `icon`) и `span.hk-tree-node-label` с текстом, — поэтому он не вносит собственной обёртки.

Чтение трёх вместе объясняет проводку свойств в `TreeNode`: внешний узел передаёт `TreeNodeContent` `onclick`, переворачивающий сигнал открытия (только для родителя) и затем вызывающий `onclick` хоста; а `TreeNodeArrow` он передаёт собственный обработчик, который переворачивает и останавливает всплытие. Поэтому отключённый узел проглатывает оба: строка содержимого проверяет `!disabled` до вызова чего-либо, а стрелка рендерится как плейсхолдер.

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```
## Использование частей отдельно

Три внутренних компонента публичны и собираемы сами по себе — крейт этого не запрещает, и хост, которому нужна другая грамматика строки (более тяжёлый отступ, подпись без шеврона), может собрать `TreeNodeContent` + `TreeNodeLabel` сам. Две вещи, которые надо знать до этого:

- `TreeNodeContent.onclick` и `TreeNodeArrow.onclick` **не необязательны**: `EventHandler<MouseEvent>` без `Option`, поэтому вызов `rsx!` должен передать обработчик **голо** — `onclick: noop.clone()`, а не `Some(…)`, — это форма, в которой их передаёт сам `TreeNode`. У каждого типа ещё есть написанный вручную `Default`, ставящий пустой обработчик, поэтому `..Default::default()` их заполняет, а значение обработчика клонируемо, поэтому одно замыкание может обслужить несколько вызовов (пример ниже делает ровно это).
- `TreeNodeContent.children` необязателен, а `TreeNodeLabel.label` **обязателен** — строка подписи, построенная без него, не компилируется.

Результат больше не `TreeNode`: класс родителя, `data-node-key`, `data-level` и три ARIA-атрибута приходят из внешнего `<li>`, поэтому собранная вручную строка теряет всё это и вместе с этим те крохи семантики, которые у компонента были.

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `TreeNode`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Свойства** — `TreeNodeArrow`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**Свойства** — `TreeNodeContent`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**Свойства** — `TreeNodeLabel`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->
## Доступность

- `li` — `role="treeitem"`, но её контейнер — разметка хоста: компонент не выдаёт собственного `role="tree"`, а дочерний `ul` — `role="group"` только пока открыт. Хост, вкладывающий узлы без предка `role="tree"`, порождает роль осиротевшего элемента — оберните верхний уровень (и поставьте `aria-label` на эту обёртку, поскольку в `TreeNode` ничто не называет дерево).
- **Атрибуты состояния не читаются вспомогательными технологиями.** `aria-expanded` / `aria-selected` / `aria-disabled` доходят до DOM как `aria_expanded` / `aria_selected` / `aria_disabled` (проверено в отрендеренном снимке); `aria-hidden` на шевроне **исправлено** в [#1833](https://github.com/celestia-island/hikari/pull/1833). Поэтому скринридер видит `treeitem` без развёрнутого, выбранного или отключённого состояния, а глиф-шеврон выставляется как встроенный элемент без подписи. Исправление ключей атрибутов — изменение компонента, а не настройка хоста.
- `aria-level` не пишется вовсе, а `data-level` — его замена — рендерится как `"0"` на каждой строке (см. заметку о дефекте выше), поэтому ни объявленная структура, ни атрибут данных не несут глубины. Только вложенность и отступ в 24px на уровень говорят, где сидит строка.
- `data-node-key` — единственная стабильная ручка хоста на строку, потому что компонент не пишет `id`; проводка в духе `aria-activedescendant` невозможна по той же причине.
- **Клавиатурного пути не существует.** `li` не фокусируется, а строка содержимого — простой `div` с обработчиком щелчка: ни `tabindex`, ни привязок клавиш, ни скользящего курсора. Дерево `TreeNode` можно открыть только указателем. `Tree` добавляет ровно это (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, стрелки); миграция — способ получить доступ с клавиатуры.
- Отключение не объявляется нигде (атрибут `aria-disabled` не переживает подчёркивание), а строка в смысле DOM остаётся кликабельной — обработчик проверяет флаг, а не браузер: нет ни атрибута `disabled`, ни удаления из порядка Tab (в нём и так ничего нет).

## Связанные компоненты

- [Tree](./tree.md) — поддерживаемое дерево на обоих языках; цель миграции для этого компонента.
- [JsonTree](./json-tree.md) — полезная нагрузка JSON как раскрываемое дерево.
- [VirtualTree](./virtual-tree.md) — устаревшее уплощающее дерево для больших наборов данных.
- [DragDropTree](./drag-drop-tree.md) — устаревшая поверхность переупорядочивания указателем для строк дерева.
