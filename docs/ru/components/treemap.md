---
title: Древовидная карта
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap Древовидная карта

`HkTreemap` — нативная древовидная карта семейства со squarified-раскладкой: ячейки нарисованы DOM, без библиотеки графиков и без `<svg>`. Ячейки раскладываются алгоритмом squarify (Bruls / Huizing / van Wijk), чтобы композиция читалась как площадь — самый большой лист — самая большая коробка, и каждая коробка несёт свою подпись и свою долю, насколько хватает места.

Порядок чтения — это лестница, а не обрезка: высокая ячейка показывает подпись, значение и долю; более низкая — только подпись; ячейка, слишком маленькая для текста, остаётся молчаливым цветным блоком, чья подсказка несёт полное описание. Визуально скрытое резюме и подсказка при наведении всегда описывают каждый лист независимо от того, что помещается на экране.

- **Интерактивную** версию — щёлкни по группе, чтобы углубиться, панорамируй и масштабируй, хлебные крошки — это [TreemapStage](./treemap-stage.md). Эта страница — статичный график; та страница — поверхность, которой ты управляешь.
- Композиция, которая является пропорцией, а не иерархией, — это `DonutChart` или `BarChart`; древовидная карта возлагает площадь на дерево.
- Форма Rust, `Treemap`, делит ядро раскладки с `TreemapStage` — буквально те же чистые функции в `data::treemap` — и отличается от Vue в трёх задокументированных местах (измерение, подсказки, форматтер).

## Импорт

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` — экспорт по умолчанию barrel для этого модуля (`HkTreemap`, с `HTreemap` как псевдонимом), и он же экспортирует два типа, нужных хосту: `HkTreemapNode` и `HkTreemapValueFormatter`. `Treemap` — обычная функция в корне крейта, `Treemap(TreemapProps { … })`, а `TreemapNode` — имя в корне крейта, **не** в прелюдии (`TreemapProps` — в ней).

## Модель узла

Узел — это `{ id, label, value, color?, children?, labelItalic? }`. Узел с **непустым списком `children` является группой**: его собственное `value` никогда не используется с доверием, оно выводится из потомков, поэтому передавай `0` и позволь раскладке сложить листья. Узел без детей — лист, и его `value` — его площадь.

`color` — необязательный непрозрачный цвет sRGB — `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` / `rgba()` или `hsl()` / `hsla()`. Ячейки нарисованы DOM, поэтому технически во время рендера сработал бы любой цвет CSS, но контрастным «чернилам» подписи и легенде всё равно нужно разбираемое конкретное значение, поэтому неразбираемые или полупрозрачные цвета откатываются к унаследованному цвету палитры. Парсер строг на стороне Rust (строка с мусором в конце вроде `"10x"` не разбирается и откатывается, тогда как `parseFloat` в JavaScript усек бы её).

`labelItalic` помечает ведро, которое явно **неизвестно** или не отнесено к категории — оно отрисовывает подпись курсивом, чтобы коробка не читалась как обычная категория, — и наследуется потомками.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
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
    <HkTreemap nodes={nodes} height={240} />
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
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

Группа `api` выше объявляет `value: 0` **нарочно**: её реальный вес (64) приходит от двух её детей, и легенда всё равно печатает `api 64 (64%)`, потому что раскладка выводит итог. Обе карточки шириной 480px по построению — карточка Vue передаёт `height={240}` и позволяет графику измерить собственную ширину, карточке Rust явно сказано `width: 480.0`, что и есть отличие в измерении ниже.

## Раскладка, легенда и лестница

График рисует один плоский список ячеек в одном координатном пространстве: группа вносит цветную **плиту** (заливку группы, `aria-hidden`), **полосу заголовка** (не выше 22px, несущую подпись группы плюс её значение и долю) и затем своих детей, которые едут над плитой в порядке отрисовки. Порядок глубины — это порядок отрисовки, поэтому вложенным ячейкам не нужен учёт z-index.

`showLegend` (по умолчанию `true`) рисует категориальную полосу легенды над графиком: один элемент на **видимый лист**, с образцом цвета, подписью, значением и процентом. `emptyText` (по умолчанию «No data») — пустое состояние. `valueFormatter` — это `(value: number) => string`; без него значение по умолчанию — `String(value)` — зеркало пишет его как `Option<Callback<f64, String>>`, и `None` — в точности то же значение по умолчанию.

Лестница вычисляется для каждой ячейки по её нарисованным ширине и высоте против фиксированных порогов (минимум 24px ширины для подписи, 56×40 для значения и доли). Поэтому большая коробка раскрывает больше, и строка метаданных всегда читает `value · percent`.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

Ведро курсивом — и есть суть этой пары: `unattributed` отрисовывается с `hk-treemap__label--unknown` и в ячейке, и в легенде, поэтому явное ведро «мы не знаем, кто это» никогда не читается как обычная категория с именем «unattributed». Форматтер — то место, где две стороны расходятся в коде: свойство-функция в Vue, `Callback<f64, String>` в Rust — одинаковый вывод, разные трубы.

## Измерение, подсказки и числовой текст

Три отличия важны при сравнении двух форм, и все три структурные, а не косметические.

- **Нет API измерения в Rust.** Vue измеряет элемент графика (`ResizeObserver` → `clientWidth` / `clientHeight`) и раскладывает в измеренную коробку, поэтому график адаптивен и заполняет родителя. У зеркала такого API нет: оно принимает коробку холста как свойства `width` / `height` (по 320 по умолчанию) и пишет `height` в `.hk-treemap__body`. Хост должен передавать ширину, на которой он на самом деле отрисовывает, иначе ячейки разложатся в неверный прямоугольник.
- **Нет подсказки на ячейку в Rust.** Vue оборачивает каждую ячейку в `HkTooltip`, чья обёртка *является* абсолютной рамкой ячейки, поэтому наведение на коробку показывает плавающее описание. Зеркальный `Tooltip` не имеет свойства `style` и имеет обёртку `position:relative`, поэтому не может служить этой рамкой; зеркало вместо этого кладёт тот же текст подсказки в нативный `title` каждой ячейки. Информация та же, представление — платформенное.
- **`summary_id` становится заботой хоста.** Vue выделяет id визуально скрытого абзаца резюме через `useId()`, уникально для экземпляра и безопасно для SSR. Зеркало по умолчанию использует литерал `hk-treemap-summary`, поэтому **две древовидные карты на одной странице делят один id**, если хост не передаст разные `summary_id` — а дубликаты id значат, что `aria-describedby` обоих графиков указывает на первый абзац. Передавай по одному на график.

Числовой текст тоже отличается на краях: `toFixed(1)` округляет половину от нуля, `{:.1}` в Rust округляет половину к чётному, а `1e21` печатается иначе. Для обычных значений, которые несёт график, двое согласны; точный процент на середине может и нет.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**Свойства** — `Treemap`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## Доступность

- Регион графика — один `role="img"`, названный `ariaLabel` (по умолчанию «Treemap»), и он `aria-describedby` на скрытый абзац резюме всякий раз, когда есть данные. Поэтому пользователи скринридера получают имя графика и полное текстовое описание каждого видимого листа — `api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)` — вместо того чтобы обходить десятки неподписанных коробок.
- Каждая нарисованная ячейка также несёт собственный `role="img"` и `aria-label` (`label: value · percent`) плюс соответствующий `title`. Поскольку регион-родитель уже является изображением с описанием, эти вложенные имена в основном избыточны для скринридера и полезны для наведения указателем; они безвредны, а не несущие.
- Цветная плита группы — `aria-hidden="true"` — это заливка позади детей, а не содержимое.
- Маркер `labelItalic` — **только визуальный**: ничто ни в разметке, ни в доступном имени не говорит «неизвестно». Если различие важно, положи его в текст подписи («unattributed»), как делает пример выше.
- Видимая легенда — обычный `<ul>` из элементов `<li>` с подписью как текстом; она читаема, а её образец цвета — `aria-hidden`. Она дублирует информацию резюме, поэтому скринридер встречает одни и те же цифры дважды — прими это или задай `showLegend={false}`, когда резюме — единственное описание, которое ты хочешь.
- Цвета — вход хоста, и цвет текста выводится из собственной яркости каждой сплошной плиты (контраст WCAG) с откатом к чистому чёрному, когда ни белый, ни почти чёрный из семейства не проходят AA. **Полупрозрачный** цвет не измеряется — он откатывается к текстовому токену темы, — поэтому заливка с низкой альфой всё равно может дать подписи с низким контрастом; передавай непрозрачные цвета.
- В статичном графике ничто не фокусируемо: ни одна ячейка не кнопка, ни одна остановка не добавляется в порядок Tab, и нет способа с клавиатуры достичь подсказки конкретной ячейки. Для этого и существует [TreemapStage](./treemap-stage.md) — её ячейки — настоящие кнопки.

## Связанные компоненты

- [TreemapStage](./treemap-stage.md) — интерактивный собрат: то же ядро раскладки, с углублением, панорамированием и масштабированием и активируемыми с клавиатуры ячейками.
