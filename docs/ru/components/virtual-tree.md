---
title: Виртуальное дерево
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree` во Vue и `VirtualTree` в Rust — одно и то же устаревшее устройство оконной виртуализации по обе стороны границы крейта: вьюпорт прокрутки для большого уже развёрнутого дерева. Обе половины сплющивают всё дерево `data` в один список пар `(node, depth)`, задают размер распорке как `rows × item_height` и рендерят только строки внутри окна прокрутки плюс `overscan` дополнительных строк выше и ниже — каждая прибита через `top: index × item_height` с `padding-left: depth × 24px`. Поверхность свойств — те же шесть полей (`data`, `height`, `itemHeight` / `item_height`, `overscan`, `class` и отчёт о прокрутке: свойство `onScroll` Vue против `on_scroll` Rust). Это зеркало, существующее ради паритета с унаследованным компонентом: оно существует, чтобы страница на Rust и страница на Vue могли нарисовать одно и то же окно, а не чтобы новые поверхности его выбирали.

- **Он не складывается.** Каждый узел всегда развёрнут — обход сплющивания рекурсивно спускается в каждого потомка без условий, и у компонента нет ни множества открытых узлов, ни шеврона, ни переключателя. Это устройство оконной виртуализации, а не элемент управления деревом.
- Для настоящего дерева со складыванием, выделением и клавиатурным курсором используйте [Tree](./tree.md); для нагрузки JSON — [JsonTree](./json-tree.md); для устаревшей разметки узла — [TreeNode](./tree-node.md).

## Импорт

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

Rust-форма — обычная функция, `VirtualTree(VirtualTreeProps { … })`. `VirtualTreeNodeData` (тип данных) **не** в prelude — берите его из корня крейта. Внутри `rsx!` любое свойство можно опустить, кроме `data`: `height` по умолчанию `"400px"`, `item_height` — `32`, `overscan` — `5`, `on_scroll` — `None`. Vue-форма принимает те же поля в vue-шном написании и требует `data`.

## Окно и как оно двигается

`height` — строка CSS, а не число: обе половины сохраняют её дословно для инлайнового стиля вьюпорта и ещё разбирают её, чтобы вычислить, сколько строк помещается (`container_height / item_height`, с округлением вверх). Разбор — это `height.parse::<f64>().unwrap_or(400.0)` Rust-формы, и Vue-половина зеркалит **полную грамматику `f64`**: разбирается **безразмерное** десятичное число с необязательной экспонентой, а также `inf` / `infinity` / `nan` (регистр не важен, знак допустим) — `"NaN"` разбирается в NaN, `"inf"` — в ±Infinity; всё остальное — значение по умолчанию `"400px"`, любая строка с единицами (`"60vh"`, `"24rem"`) и пустая строка — разбор не проходит и откатывается к `400.0`. Дальнейшее зеркалит насыщение Rust `as usize`: количество из NaN/±Inf насыщается, поэтому высота `"NaN"` оставляет видимой только `overscan`-подкладку, а `"inf"` расширяет окно на всё дерево. Vue-половина применяет ту же грамматику и то же насыщение, поэтому и на этих необычных значениях оба окна двигаются одинаково. Распорка получает размер из количества сплющенных строк, поэтому полоса прокрутки отражает всё дерево, хотя в DOM существует только окно строк.

Прокрутка — это место, где половины приходят к одному числу разной проводкой: позиция — это сигнал/ref, а обработчик, который её пишет, — событие прокрутки вьюпорта. Обработчик Rust компилируется **только для `wasm32`** (он читает смещение через помощник платформы `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`), поэтому на любой другой цели его окно никогда не сдвигается; Vue-половина привязывает нативное событие `scroll` и читает `scrollTop` напрямую, поэтому тот же колбэк (`onScroll` / `on_scroll`, несущий смещение) работает в любом браузере и просто никогда не срабатывает на сервере. Обе оконные арифметики — одни и те же три строки: `start = floor(scrollTop / item_height)`, видимое количество `ceil(window / item_height)` и строки `overscan`, добавленные к обоим концам.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

Снимок неподвижен: без прокрутки окно стоит на смещении 0, и строки под видимым слотом просто не построены.

## Строки, глубина и таблица стилей, которая наконец совпадает

Строка — `div`, несущий **тот же** класс, что и корень, — `hk-virtual-tree` — плюс инлайновую абсолютную позицию и атрибут `data-key` с id узла; внутри неё `span.hk-tree-node-content` держит заголовок. Корень и строки поэтому делят одно имя класса и различимы только по инлайновому `overflow: hidden; height: …` корня и по отсутствию `data-key` у корня. Глубина доходит только до инлайнового `padding-left`, поэтому вложенность визуальна. `disabled` добавляет `hk-tree-node-disabled` и **не** мешает строке рендериться: обработчика клика у строки нет вовсе, поэтому отключённый узел отличим от включённого только покраской.

Поиск строк стоит знать, прежде чем ставить это перед большим деревом: для каждой видимой строки компонент ищет во всём сплющенном списке id узла, чтобы восстановить его индекс, — O(n)-сканирование на каждую видимую строку на каждом рендере, поэтому стоимость растёт с деревом — ровно то, что компонент должен был избегать. Дублирующиеся id оседают на слот первого вхождения, в обеих половинах.

**История таблицы стилей:** собственная таблица крейта (`styles/components/virtual-scroll.scss`) стилизовала имена `hk-virtual-scroll-*`, которые этот компонент никогда не выпускает, — несоответствие, оставившее строки Rust некрашеными. Та старая таблица ушла вместе с зеркальной волной, и половина Rust теперь компилирует вендоренную зеркальную таблицу (`vue-mirror/components/HkVirtualTree.scss`) прямо из реестра: таблица, соответствующая разметке рантайма, — единственная покраска семейства, и из неё рендерят обе половины.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

## Поведение, к которому вызывающему коду стоит готовиться

- **Каждый узел видим.** Отфильтровать, сложить или спрятать ветку невозможно; чтобы показать частичное дерево, подайте урезанное `data`.
- **Окно получает размер до того, как известны данные — и на изменение половины расходятся.** В половине Rust `container_height` закрепляется один раз (мемо больше не читает `height`), поэтому изменение `height` в рантайме не пересчитывает видимое количество; половина Vue переразбирает `height` реактивно (`computed`), и то же изменение двигает её окно.
- **Отчёт о прокрутке заперт средой.** Rust-половина сообщает только под wasm; Vue-половина сообщает на каждом настоящем событии прокрутки. Статический снимок рендерит нулевое окно в обеих — поэтому на этой странице нет примера взаимодействия.
- **Смещения по-узловые, а не по-оконные.** Видимые строки рендерятся из их абсолютного индекса в сплющенном списке, поэтому срез — это окно **всех** строк, начинающееся рядом со смещением прокрутки, — строки `overscan` выше начала включаются на каждом рендере, а дерево короче окна рендерится целиком.
- **Нет состояния загрузки и пустого состояния.** Пустое `data` рендерит оболочку с распоркой нулевой высоты в обеих половинах.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

### Rust

**Свойства** — `VirtualTree`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## Доступность

- **Корень не является поименованным регионом.** Корень — простой `div.hk-virtual-tree` без `role="tree"`, без `aria-label`; строки равным образом не несут ни `role="treeitem"`, ни `aria-level`. Скринридер получает набор `div` с текстом, где вложенность выражена только отступом, — а строки делят имя класса корня, поэтому даже селектор на стороне хоста не отличит их без `data-key`.
- **Вьюпорт не является регионом прокрутки, в который может войти клавиатурный пользователь.** Скроллер — `div.hk-virtual-tree-viewport` с `overflow-y: auto` и без `tabindex`, поэтому это не точка фокуса; строки, которые окно не отрендерило, вообще отсутствуют в дереве доступности — объявляемое содержимое меняется, пока пользователь указателя прокручивает.
- **Ни одна строка не фокусируема, и ничего не выбрано и не развёрнуто.** Нигде нет `aria-selected`, `aria-expanded` или `aria-disabled`, а `disabled` несётся инертным именем класса, поэтому отключённый узел объявляется точно как включённый.
- Распорка (`position:absolute; height: rows × item_height; pointer-events: none`) — пустой `div`; для читателя она безвредна, но это единственный элемент, который сообщает странице длину списка, и он не экспонируется.
- Поскольку в DOM существует только видимое окно, **поиск по странице и «прочитать всё» скринридера видят лишь часть списка**. Для доступного большого списка хосту нужны собственные элементы управления (фильтр, постраничный переход), а не чистый виртуализатор.

## Связанные компоненты

- [Tree](./tree.md) — поддерживаемое дерево со складыванием, выделением и клавиатурным курсором.
- [TreeNode](./tree-node.md) — устаревшая разметка узла, которую этот компонент сплющивает.
- [JsonTree](./json-tree.md) — просмотрщик JSON с настоящим корнем `role="tree"`.
- [DragDropTree](./drag-drop-tree.md) — устаревшая поверхность переупорядочивания над той же идеей данных дерева.
