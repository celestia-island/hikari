---
title: Дерево
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree Дерево

`HkTree` — вложенный вид строк библиотеки: вы даёте ей массив узлов (`{ id, label, children }` плюс четыре поля отрисовки), и она рендерит один `div.hk-tree-row` на каждый видимый узел, рекурсивно входя только в открытые узлы. Каждая строка — это шеврон-переключатель, необязательный ведущий значок и подпись, или, с `tag` / `tagLabel`, тонированный чип рядом с этой подписью или вместо неё. **Та же таблица стилей** поставляется с обеих сторон (`HkTree.scss`, вложенная в крейт Rust и защищённая от расхождения), поэтому две формы рисуют одинаково.

- Узел, чьё содержимое — **JSON** — показ объекта или массива с подсказками типов и копированием по щелчку, — это [JsonTree](./json-tree.md); эта страница — общее дерево строк.
- Устаревшие поверхности дерева ([TreeNode](./tree-node.md), [VirtualTree](./virtual-tree.md), [DragDropTree](./drag-drop-tree.md)) — отдельные компоненты со своими типами данных, и теперь каждая поставляется на **обеих половинах** как зеркало ради паритета с унаследованным (`HkTreeNode` / `TreeNode`, `HkVirtualTree` / `VirtualTree`, `HkDragDropTree` / `DragDropTree`) — оно существует, чтобы страница на Rust и страница на Vue могли нарисовать одни и те же строки, а не чтобы быть выбором для новых поверхностей.
- Грамматика строки — та же, что [NavItem](./nav-item.md) использует для ссылок боковой панели: ячейка шеврона, ячейка значка, размер которой задаёт `data-size` (14/16/18px), обрезанная подпись, — но строка навигации навигирует, а строка дерева открывает.

## Импорт

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```
Rust-форма — обычная функция, `Tree(TreeProps { … })`, и это **контролируемый** компонент: Vue держит свой открытый набор в локальном `ref<Set>`, зеркало принимает его свойством `expanded_keys` и сообщает каждый переход через `on_toggle`. `TreeItem` (данные строки) и помощники `tree_*` публикуются только корнем крейта — их **нет** в prelude, поэтому блок импорта выше важен. Внутри `rsx!` любое свойство можно опустить, включая `nodes`; пустое дерево рендерит корень и больше ничего.

## Раскрытие и сворачивание

Во Vue открытый набор приватный: `expanded` — это `ref<Set<string>>`, создаваемый при настройке, нажатие шеврона его переворачивает и порождает `toggle` с полезной нагрузкой узла, и никакое свойство не может его прочитать или засеять, кроме `defaultExpandAll`, который засевает **каждый родитель** один раз — обход идёт при монтировании и снова всякий раз, когда меняются `nodes`, но `ensureExpanded` выходит, как только набор непуст (`if (expanded.value.size > 0) return;`). Сверните всё вручную, и следующее обновление `nodes` снова раскроет всё дерево; измените массив на месте, и `watch` вообще не сработает.

Зеркало тоже не может держать этот набор (`use_signal` выделяет свежий сигнал на каждом рендере), поэтому состояние — это `expanded_keys`, а `on_toggle` отдаёт вам **id** нажатой строки. Само сворачивание **нативное** (W289): раскрываемый узел рендерится как `<details class="hk-tree-node" [open]>` с целой строкой на `<summary class="hk-tree-row">` и детьми в `div.hk-tree-children`, поэтому статический вывод `render_to_html()` — включая страницы документации — сворачивается без рантайма, в том числе с клавиатуры. Собственный `onclick` summary работает рядом с нативным переключением и никогда его не останавливает: рантайм-хост по-прежнему получает `on_select` + `on_active_change` для строки и, при `expand_on_click`, запрос переключения (или ленивого `on_load`), и перерисовывает свой управляемый кадр; статическое встраивание отбрасывает обработчик и позволяет браузеру свернуть. Одно намеренное DOM-различие с Vue-деревом по состояниям: дети закрытого узла **всегда в DOM** (закрытый `<details>` скрывает их нативно) — именно это делает статическую страницу сворачиваемой. У vue-шного `defaultExpandAll` нет аналога-свойства — контролируемый компонент не может засеять себя сам, — поэтому вызовите один раз `tree_expandable_keys(&nodes)` и передайте результат как `expanded_keys`; это тот же обход в порядке документа, который выполняет Vue, и он включает ленивого родителя, у которого ещё ничего не загружено.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```
Снимок выше — застывший кадр: форма Rust рисует переданное ей открытое состояние и не запускает никакой *обработчик*. Поскольку сворачивание — нативный `<details>`, нажатие на summary контейнера в браузере действительно открывает его; два состояния всё ещё показаны как два кадра, чтобы статический читатель видел оба.

## Поведение щелчка и выбор

Нажатие строки порождает `select` с полезной нагрузкой узла; с `expandOnClick` оно **ещё и** переключает родителя, поэтому одно нажатие и выбирает, и открывает. Нажатие шеврона отдельно и останавливает всплытие (обработчик строки его никогда не видит), поэтому нажатие шеврона переключает без выбора.

Зеркало сохраняет два имени, но меняет полезную нагрузку на **id** строки (`on_select` / `on_toggle`, оба `EventHandler<String>`) и добавляет состояние выбора, которого у Vue нет: Vue только порождает событие, он ничего не рисует и не держит набор. `selected_keys` — контролируемое свойство, выбранная строка сообщает `data-selected` и `aria-selected="true"`, а родитель скатывает своё поддерево через `tree_selection_state` в `data-selection="all|partial"`. Оба маркера инертны к отрисовке — в канонической таблице стилей нет правила для выбранной строки или флажка, — поэтому разметки флажка в строке нет; возьмите подкласс, чтобы нарисовать состояние сами.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```
## Статус, чипы и размеры

`status` — свободный токен отрисовки, который ложится на строку как `data-status`; таблица стилей знает шесть из них — `completed` (приглушённая, зачёркнутая подпись), `failed` (текст опасности), `in_progress` / `running` (средняя насыщенность), `warning` (текст предупреждения) и `muted` (приглушённый) — а любая другая строка просто инертна. `tag` превращает саму подпись в чип, `tagLabel` оставляет простую подпись и добавляет чип перед ней; когда заданы оба, побеждает `tagLabel`. `size` — `xs` / `sm` / `md`, и по умолчанию **`sm`** с обеих сторон (высота строки 22 / 28 / 34px, подпись 0.75 / 0.75 / 0.875rem).

На стороне Rust различаются типы, а не поведение: `icon` — типизированный `MdiIcon`, рисуемый при vue-шном `size: 13`, вместо компонента, `TreeItem` — это `Vec<TreeItem>` детей вместо необязательного массива, а устаревшее поле `TreeNodeData::disabled` исчезло — Vue выражает «неактимвно» через `status`, который таблица стилей действительно рисует.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```
## Взаимодействие: шеврон и курсор, который добавляет зеркало

Во Vue поддержки клавиатуры нет вовсе: корень дерева не берёт фокус, строки — простые `div`, и единственный способ открыть узел — его шеврон. Зеркало добавляет стандартный курсор дерева на фокусируемом корне (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, указывающий на id строки с префиксом хоста): ArrowDown / ArrowUp обходят плоский список без заворачивания, ArrowRight открывает закрытого родителя и иначе входит в открытого, ArrowLeft закрывает открытого родителя и иначе выходит к нему, Home / End прыгают к концам, а Enter или Space выбирают. Разрешение живёт в `tree_keydown_action` и сообщается через `on_active_change`; `id_prefix` держит id строк уникальными, когда несколько деревьев делят страницу.

Щелчок по строке тоже сообщает активную строку, поэтому курсор следует за указателем, и хосту не нужно подключать их отдельно. В форме Rust эти же два отчёта (`on_select`, затем `on_active_change`) едут на `onclick` summary для строки-контейнера и на `onclick` `div` строки для листа; при `expand_on_click` клик по контейнеру дополнительно запрашивает переключение (`on_toggle`), а для родителя, у которого ещё ничего не загружено, — ленивую загрузку (`on_load`).

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```
Форма Rust только декларативна — снимок не выполняет обработчиков, — поэтому те же состояния достигаются передачей свойств, которые хост сохранил бы. Нативное сворачивание `<details>` — единственное взаимодействие, на которое статический снимок *отвечает* в браузере; всё остальное (выбор, управляемое переключение) требует рантайм-хоста.

## Ленивая загрузка и видимый список

Ленивая загрузка — расширение зеркала: Vue всегда получает всё дерево. Узел, построенный через `.expandable()`, объявлен родителем, у которого ещё ничего не загружено, рендерит родительский шеврон, а **запрос раскрытия** на нём порождает `on_load` один раз, пока включён `lazy`, — единственный триггер загрузки. `loading_keys` метит запрашиваемые строки как `data-loading`, что инертно к отрисовке (спиннера в таблице стилей нет). Внутри компонента ничего не выделяется и не запоминается: хост заполняет `children` и убирает ключ. `tree_ancestor_path` даёт предков узла, чтобы хост мог открыть цепочку к нему; `tree_subtree_keys` даёт всё поддерево узла, что и потребляет скатывание выбора.

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**Свойства** — `Tree`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->
## Доступность

- Корень — `role="tree"` с `tabindex="0"` и без собственного доступного имени — свойства `aria-label` нет, поэтому дерево объявляется безымянным деревом. Назовите его из окружающего заголовка или положите подпись в собственную разметку хоста над ним.
- Каждая строка — `role="treeitem"` с `aria-level`. Дети открытого узла живут в `div.hk-tree-children`, **обёрнутом в `role="group"`** (форма ARIA `treeitem > group > treeitem`), поэтому вспомогательные технологии получают и номер уровня, и объявленную границу группы; направляющая линия — декоративный CSS.
- Шеврон-`span` не несёт ни `aria-expanded`, ни подписи ни в одной форме: открытое состояние — это атрибут `data-open` и повёрнутый глиф, что только визуально. **В Rust строка-контейнер — нативный `<summary aria-expanded>`**: фокусируем, сворачивается с Enter / Space и объявляется из собственной семантики элемента `<details>` (статическое встраивание не пересинхронизирует атрибут `aria-expanded` при пользовательском сворачивании — авторитетно нативное объявление disclosure), в дополнение к курсору дерева (ArrowRight / ArrowLeft). Во Vue строки — простые `div`, и клавиатурного пути нет вовсе — здесь зеркало Rust опережает половину Vue.
- Во Vue ничто в дереве не фокусируется — корень не берёт остановки Tab, и ни одна строка не элемент управления, — поэтому дерево Vue доступно только указателем. Фокусируемый корень зеркала, `aria-activedescendant` и курсор — доступный путь, а `aria-selected` / `data-selected` — единственные объявляемые факты о выборе.
- Ячейка значка — декоративный глиф без подписи, а строка статуса объявляется только как текст своей подписи: `completed` / `failed` / `muted` никогда не становятся словами, поэтому хост, которому нужно озвучить состояние, должен положить его в подпись или в соседний текст.

## Связанные компоненты

- [JsonTree](./json-tree.md) — та же грамматика строк, применённая к полезной нагрузке JSON: контейнеры, подсказки типов и копирование по щелчку.
- [NavItem](./nav-item.md) — строка боковой панели, с ветвями ссылки и аккордеона вместо семантики дерева.
- [TreeNode](./tree-node.md) — устаревший узел со своими частями стрелки / содержимого / подписи, отзеркаленный на обеих половинах (`HkTreeNode` / `TreeNode`).
- [DragDropTree](./drag-drop-tree.md) — устаревшая поверхность переупорядочивания, отзеркаленная на обеих половинах (`HkDragDropTree` / `DragDropTree`), когда строки нужно ещё и перемещать.
