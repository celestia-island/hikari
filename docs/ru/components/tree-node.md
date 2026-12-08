---
title: Узел дерева
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

`HkTreeNode` во Vue и `TreeNode` в Rust — одна и та же унаследованная строка дерева по обе стороны границы крейта: собранная вручную `<li class="hk-tree-node">` — ячейка стрелки, полоса содержимого с отступом, подпись — плюс, пока открыто, вложенный `<ul class="hk-tree-node-children">` из дочерних строк, построенных из собственного типа данных. Поверхность свойств — одни и те же десять полей на обеих половинах (`nodeKey` / `node_key`, `label`, `nodeChildren` / `node_children`, `icon`, `disabled`, `expanded`, `selected`, `level`, `class` и отчёт о щелчке: `click`-emit Vue против `onclick` Rust), а флаг открытия у обеих внутренний — `expanded` засевает его один раз, и более поздние изменения свойства не читаются обратно. Это зеркало ради паритета с унаследованным: оно существует, чтобы страница на Rust и страница на Vue могли нарисовать одни и те же строки, а не чтобы новые поверхности его выбирали.

- Дерево, к которому должна потянуться новая поверхность, — [Tree](./tree.md): контролируемый, управляемый данными компонент с `role="tree"`, сворачиванием, выбором и клавиатурным курсором. `TreeNode` не несёт ни одного из этих механизмов.
- Полезная нагрузка JSON, отрендеренная деревом, — [JsonTree](./json-tree.md); очень большой сначала плоский, затем вложенный список — [VirtualTree](./virtual-tree.md); переупорядочивание строк указателем — [DragDropTree](./drag-drop-tree.md).

## Импорт

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Форма Rust — четыре обычные функции — `TreeNode(TreeNodeProps { … })` плюс три внутренние части, каждая принимает свою структуру свойств; все четыре структуры есть в prelude, а тип данных `TreeNodeData` — нет, поэтому хост, который его строит, импортирует его из корня крейта. У каждого поля `TreeNodeProps` есть значение по умолчанию, кроме `node_key` и `label`, поэтому внутри `rsx!` эти два — единственные обязательные свойства. Форма Vue — один компонент с теми же полями в написании Vue, где `nodeChildren` принимает `TreeNodeData[] | null` — `null` — это `None` Rust, а *пустой массив* всё равно делает родительскую строку.

## Строка и состояние, которое она держит сама

Обе половины рендерят один и тот же скелет: строка — это `li` (Vue) / `li` (Rust) с `role="treeitem"`, `data-node-key`, `data-level` и `hk-tree-node-parent`, добавляемым, когда ей передали `node_children`, плюс `hk-tree-node-selected` / `hk-tree-node-disabled` по флагам. Полоса содержимого внутри неё (`div.hk-tree-node-content`) владеет нажатием: на родителе она переворачивает сигнал открытия и сообщает о щелчке (`click` / `onclick`); ячейка стрелки внутри неё переключает тот же сигнал с `stop_propagation`, поэтому нажатие шеврона никогда не бывает нажатием строки. Отключённая строка проглатывает оба, и её стрелка рендерится пустым `span.hk-tree-node-arrow-placeholder`.

Атрибуты состояния — единственное место, где половины видимо различаются до сих пор, — дефект, который несёт половина Rust и который половина Vue не воспроизводит: Rust пишет три атрибута через ключи `rsx!`, которые остаются **snake_case**, поэтому разметка несёт `aria_expanded` / `aria_selected` / `aria_disabled`, которые вспомогательные технологии не читают. У шеврона была та же проблема с `aria_hidden`, и она **исправлена** в [#1833](https://github.com/celestia-island/hikari/pull/1833) — теперь шеврон скрыт от вспомогательных технологий точно так же, как у половины Vue. `data-level` дефектом никогда не был: писатель атрибутов проводит `usize` через целый путь и выдаёт **настоящую** глубину дословно — вложенная строка несёт `data-level="1"` — ровно то, что половина Vue пишет в `data-level` (проверено по отрисованному снапшоту). Поэтому канал глубины и отступ общие: `data-level` плюс встроенный `padding-left: level * 24px` полосы содержимого. Считайте три подчёрочных написания багами для исправления в том компоненте, а не контрактом.

Флаг открытия **внутренний**: `expanded` засевает его (`use_signal(|| props.expanded)` в Rust, `ref(props.expanded)` во Vue), и стрелка и полоса содержимого переворачивают одну и ту же ячейку — поэтому хост может задать начальное состояние, но не может прочитать его обратно, и нет события, сообщающего о складывании. Дети строятся из `node_children` на `level + 1`, и рекурсия переносит только поля данных: `icon`, `expanded`, `selected` и отчёт о щелчке родителя отбрасываются, поэтому вложенная строка всегда закрыта, пока кто-нибудь по ней не щёлкнет.

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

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

Снимок — застывший кадр: `expanded: true` рисует открытое состояние, а нажатие не выполняется.

## Значок, подпись и три внутренние части

`icon` принимает отрендеренный элемент в Rust (`Option<Element>`) и компонент во Vue (`PropType<Component>`); в любом случае он приземляется внутри `span.hk-tree-node-icon` перед подписью. `TreeNodeLabel` — половина подписи — это **фрагмент** из двух span: ячейка значка (только когда значок был передан) и `span.hk-tree-node-label` с текстом. Он не вносит собственной обёртки, и ни одна половина её не изобретает.

`TreeNodeArrow` — ячейка шеврона: включённый, он рендерит `span.hk-tree-node-arrow` (плюс `hk-tree-node-arrow-expanded`, пока открыто), держащий шеврон в 14px — указывающий **вниз** при открытии и **вправо** при закрытии, что таблица стилей Vue рисует как поворот того же глифа, — ставит `"aria-hidden": "true"` на span (это подчёрочное написание **исправлено** в [#1833](https://github.com/celestia-island/hikari/pull/1833)) и останавливает всплытие перед переключением. В отключённом виде обе половины рендерят span-плейсхолдер и не подключают никакого обработчика вовсе, поэтому у отключённой строки нет шеврона, по которому щёлкать. `TreeNodeContent` — полоса строки: `div.hk-tree-node-content`, `padding-left: {level * 24}px` и `hi-tree-node-disabled` при отключении (префикс `hi-` — собственное написание исходника, здесь не опечатка — зеркало Vue несёт тот же буквальный класс на полосе).

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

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

## Использование частей отдельно (половина Rust)

Три внутренних компонента публичны и собираемы сами по себе в Rust — хост, которому нужна другая грамматика строки (более тяжёлый отступ, подпись без шеврона), может собрать `TreeNodeContent` + `TreeNodeLabel` сам. Зеркало Vue рендерит их встроенно и не экспортирует отдельных частей, поэтому это дорожка только для Rust. Две вещи, которые надо знать до этого:

- `TreeNodeContent.onclick` и `TreeNodeArrow.onclick` **не необязательны**: `EventHandler<MouseEvent>` без `Option`, поэтому вызов `rsx!` должен передать обработчик **голо** — `onclick: noop.clone()`, а не `Some(…)`. У каждого типа ещё есть написанный вручную `Default`, ставящий пустой обработчик, поэтому `..Default::default()` их заполняет.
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

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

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

- `li` — `role="treeitem"`, но её контейнер — разметка хоста: ни одна половина не выдаёт собственного `role="tree"`, а дочерний `ul` — `role="group"` только пока открыт. Оберните верхний уровень сами и поставьте `aria-label` на эту обёртку, поскольку в компоненте ничто не называет дерево.
- **Половины различаются в том, что видит скринридер.** Половина Vue пишет правильные `aria-expanded` / `aria-selected` / `aria-disabled`; ключи атрибутов половины Rust вырождаются в `aria_expanded` / `aria_selected` / `aria_disabled`, поэтому никакая вспомогательная технология не читает её состояние. `aria_hidden` шеврона **исправлен** в [#1833](https://github.com/celestia-island/hikari/pull/1833), и глиф больше не протекает как элемент без метки. `data-level` несёт настоящую глубину в **обеих** половинах (Rust рендерит `usize` дословно — вложенная строка читается `data-level="1"`); `aria-level` не пишет ни одна.
- `data-node-key` — единственная стабильная ручка хоста на строку, потому что ни одна половина не пишет `id`; проводка в духе `aria-activedescendant` невозможна по той же причине.
- **Клавиатурного пути не существует ни на одной половине.** `li` не фокусируется, а полоса содержимого — простой `div` с обработчиком щелчка: ни `tabindex`, ни привязок клавиш, ни скользящего курсора. `Tree` добавляет ровно это (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, стрелки); миграция — способ получить доступ с клавиатуры.
- Отключение не объявляется нигде: строка в смысле DOM остаётся кликабельной — обработчики проверяют флаг, а не браузер — а `pointer-events: none` таблицы стилей Vue на полосе — это отрисовка, не семантика.

## Связанные компоненты

- [Tree](./tree.md) — поддерживаемое дерево на обоих языках; цель миграции для этого компонента.
- [JsonTree](./json-tree.md) — полезная нагрузка JSON как раскрываемое дерево.
- [VirtualTree](./virtual-tree.md) — устаревшее уплощающее дерево для больших наборов данных.
- [DragDropTree](./drag-drop-tree.md) — устаревшая поверхность переупорядочивания указателем для строк дерева.
