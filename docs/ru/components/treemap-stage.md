---
title: Сцена древовидной карты
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage Сцена древовидной карты

`HkTreemapStage` — древовидная карта, в которую можно **щёлкнуть, чтобы приблизиться**. Щелчок по ячейке группы входит в неё — её дети заново раскладываются на весь холст, поэтому у ячеек, бывших полосками, внезапно появляется место для подписей, метаданных и вложенной структуры — и появляются хлебные крошки плюс плавающий элемент возврата, чтобы можно было выбраться обратно. Щелчки по листу порождают выбор вместо входа.

Сцена не второй рендерер: она переиспользует чистую вёрстку `HkTreemap` (squarify, тематический раствор) и её хром ячеек дословно, и она всегда импортирует `HkTreemap`, а не наоборот. Это направление намеренно и необычно: составные части библиотеки обычно монтируются *своим* родителем, тогда как здесь **сцена зависит от диаграммы**, потому что сцена — это диаграмма плюс камера и путь входа. Ни одна страница не ставит `parent` на другую — см. заметку в конце первого раздела.

- Статическая диаграмма, без входа вглубь, без камеры и без ячеек, активируемых с клавиатуры, — это [Treemap](./treemap.md). Используйте её, когда композицию читают, а не оперируют ею.
- Иерархия, которой нужно дерево с раскрываемыми строками, а не кодирование площадью, — это `Tree` / `DragDropTree`.
- Форма Rust, `TreemapStage`, сохраняет ту же вёрстку и хром ячеек; камера и путь входа становятся контролируемыми свойствами, а у мини-карты и полосы масштаба нет аналога.

## Импорт

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```
`HkTreemapStage` — экспорт по умолчанию barrel для модуля (псевдоним `HTreemapStage`); он принимает ту же форму `HkTreemapNode`, которую принимает диаграмма, и это и есть знак зависимости, описанной выше, на уровне импорта. `TreemapStage` — обычная функция в корне крейта, `TreemapStage(TreemapStageProps { … })`, и `TreemapStageProps` есть в prelude, а `TreemapNode` — нет.

## Вход вглубь, превью и хлебные крошки

Каждая ячейка — активируемый элемент управления: группы **входят вглубь** по щелчку, листья **выбираются** (`select` с id листа). Оба пути есть и на клавиатуре — ячейка `role="button"` с `tabindex="0"` и обрабатывает Enter и Space через `preventDefault`, поэтому всё взаимодействие входа вглубь имеет клавиатурный эквивалент.

Группа, достаточно большая для подразделения, рисует своих детей **на месте** как неинтерактивное превью, чтобы оператор увидел часть композиции до выбора входа. Пороги одинаковы с обеих сторон: группа рисует превью начиная с 120×90 пикселей в масштабе, рекурсирует ниже 90×70, останавливается на глубине 3 и требует минимума 2px, — а превью использует ту же лестницу с учётом масштаба, что и подписи, поэтому группа, становящаяся большой на более высокой ступени масштаба, раскрывает и своё нутро.

В корне **нет ни шапки, ни заголовка**. После входа появляется `header` с `nav`-хлебными крошками: кнопка корня, подписанная `ariaLabel`, затем один `span` на каждый шаг, содержащий разделитель и кнопку этого шага, с `data-last` и `aria-current="page"` на последнем. Нажатие любой крошки обрезает путь до этой глубины. Плавающий элемент возврата в правом нижнем кластере (рядом с мини-картой) снимает один уровень.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage nodes={nodes} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```
Обе карточки находятся на уровне **корня**, и это честный предел снимка: форма Rust — застывшее изображение, поэтому она не может показать уровень вглубь, если хост его не передал. Что она показывает — превью: ячейка группы `api` уже рисует внутри себя двух своих детей как блоки `hk-treemap-stage__nested-cell` с `data-depth="0"`, — и эти превью и есть то, что делает группу похожей на входимую до щелчка. В карточке TSX нажатие `api` переходит на этот уровень, и появляются хлебные крошки.

## Камера: масштаб, панорамирование и мини-карта

Камера масштабирует и транслирует слой ячеек. Полоса масштаба свисает со сворачиваемой мини-карты в правом нижнем углу и шагает между 50% и 200% ступенями по 10%; перетаскивание мини-карты панорамирует; колесо масштабирует вокруг локальной точки холста под указателем. Более крупные ступени увеличивают ячейки, что выталкивает больше из них за пороги лестницы подписей и метаданных — «детали появляются, когда масштабируешь» — свойство вёрстки, а не отдельного рендерера.

Мини-карта по умолчанию **свёрнута** в свою полупрозрачную кнопку-значок карты (наведение делает её непрозрачной), а кнопка сворачивания на её полосе масштаба складывает её обратно. И `zoomPercent`, и `minimapCollapsed` при желании контролируются: передайте их, чтобы управлять камерой снаружи, опустите — и компонент владеет состоянием и всё равно порождает `update:zoomPercent` / `update:minimapCollapsed`.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```
Эта пара — состояние вглубь, которое не могла показать первая пара. Карточке Rust передан `drill_path: ["api"]`, поэтому она рендерит уровень вглубь: `header` с хлебными крошками (крошка корня «Treemap», затем крошка `api` с `aria-current="page"`), двух детей, заново разложенных на весь холст, и плавающую кнопку возврата. Карточка TSX держит те же данные с **внешне контролируемым масштабом**, чтобы показать другой протокол: `v-model:zoomPercent` отдаёт камеру хосту, а `onSelect` сообщает об активации листа.

**[D] камера и путь входа в Rust — свойства, во Vue — ref-ы.** Vue владеет `drillPath`, `zoom` и `pan` внутри и порождает только протоколы масштаба и свёртки; у зеркала нет сигнального состояния нигде в крейте, поэтому ими владеет хост, а компонент выставляет рёбра активации: `on_drill` (группа активирована — добавьте этот id в `drill_path`), `on_select` (лист активирован) и `on_pop` (крошка или кнопка возврата попросила `drill_path[..len]`). Чистые помощники `treemap_stage_resolve_drill`, `treemap_stage_rescale_pan`, `treemap_stage_step_zoom` и `treemap_stage_clamp_zoom` позволяют хосту точно воспроизвести поведение Vue, включая правило «обновление, убравшее шаг, обрезает путь и сбрасывает камеру» — которое становится явным решением хоста, а не наблюдателем.

## Что зеркало оставляет хосту

Три части сцены не имеют аналога в Rust, и каждая — намеренное отсутствие, а не упущение:

- **Ни мини-карты, ни полосы масштаба.** `HkMinimap` не зеркалирован в этой волне, а жесту колеса нужны `drawnScale` / геометрия указателя, которыми крейт не владеет. Поэтому `minimap_collapsed` управляет только **логическим отступом кнопки возврата** (`12 + (30|160) + 8`), чтобы хост, монтирующий собственный кластер элементов управления в этом углу, получил точное размещение Vue; ступени экспортируются как `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM`.
- **Нет API измерений.** Vue измеряет холст (`clientWidth` / `clientHeight`); зеркало принимает блок как свойства `width` / `height` (по 320 по умолчанию). Передавайте реальную отрендеренную ширину.
- **Нет подсказки на ячейку.** Vue оборачивает каждую ячейку в `HkTooltip`; зеркалированная `Tooltip` не может быть рамкой ячейки с абсолютным позиционированием, поэтому ячейка несёт нативный `title` рядом со своим `aria-label` — тот же текст, платформенная подача.

Ключи i18n следуют тому же образцу, что и остальной слой: Vue читает `hikari::treemap.drillPath` / `hikari::treemap.back`, зеркало читает `components.hk.treemap.*` с теми же английскими откатами («Drill path», «Back»).

**Заметка об этой паре страниц.** `HkTreemapStage` импортирует `HkTreemap`; обратное никогда не верно. Поэтому две страницы — **плоские соседи** в навигации (`order` 490 и 500, обе без `parent`), а не композит и его ребёнок. Группа-композит подразумевала бы, что сцена — часть диаграммы, тогда как зависимость идёт наоборот: диаграмма — переиспользуемое ядро вёрстки, а сцена — поверхность, построенная на нём. Если вы ищете правила вёрстки, которым подчиняется ячейка, они документированы на [Treemap](./treemap.md); если хотите оперировать композицией — вы на верной странице.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**Свойства** — `TreemapStage`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->
## Доступность

- Холст — `role="application"`, названный `ariaLabel` (по умолчанию «Treemap»). Это сильная роль — она говорит вспомогательным технологиям, что моделью взаимодействия владеет хост, — и она здесь честна, потому что сцена действительно перехватывает стрелки, Enter и Space, а не оставляет их браузерным семантикам прокрутки и кнопки.
- Каждая ячейка — `role="button"` с `tabindex="0"`, её имя — полный текст ячейки (`label: value · percent`), и Enter / Space активируют её через `preventDefault`. Группы входят вглубь, листья выбираются, и снаружи эти двое неразличимы — пользователю скринридера говорят «api: 64 · 64%, button», и только исход раскрывает, что это было.
- Вложенные блоки превью внутри ячейки группы `aria-hidden="true"` с обеих сторон, поэтому превью никогда не удваивает объявление детей, в которых вы вот-вот окажетесь.
- Хлебные крошки — `nav` с `aria-label` «Drill path»; разделители `aria-hidden`, а крошка текущего уровня несёт `aria-current="page"`. Каждая крошка — настоящая кнопка, поэтому выход обратно — обычный путь Tab и Enter, а элемент возврата — дополнение, а не единственный способ выйти.
- Элемент возврата — кнопка, чьё единственное имя — `aria-label` «Back»; глиф-шеврон декоративен.
- Пустые состояния — текст: `.hk-treemap__empty`, когда данных нет вовсе, и `.hk-treemap-stage__empty` уровня сцены, когда уровень вглубь опустел (группа, чьи дети все исчезли после обновления). Оба объявляются как обычный текст.
- Масштаб и панорамирование не имеют клавиатурного эквивалента ни в одной реализации — полоса масштаба и мини-карта суть аффордансы указателя, а колесо только для указателя. Пользователь клавиатуры может войти вглубь и вернуться, но не может изменить камеру; если страница зависит от определённой ступени, чтобы быть читаемой, задайте `zoomPercent` из хоста, а не просите пользователя прокручивать.

## Связанные компоненты

- [Treemap](./treemap.md) — статическая диаграмма, на которой строится эта сцена: то же ядро вёрстки, тот же хром ячеек и наследуемая aria-сводка.
