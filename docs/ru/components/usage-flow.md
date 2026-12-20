---
title: Поток использования
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow Поток использования

`HkUsageFlow` — трёхступенчатая диаграмма Санки — вызывающий → вышестоящий → модель — поверх одного окна использования, с таблицей легенды каждого зарегистрированного модели под ней. Она отвечает на вопрос «куда ушёл трафик»: какой ключ какой бэкенд направил в какую модель и какие модели зарегистрированы, но простаивают. Компонент **намеренно глуп**: хост агрегирует строки, выбирает метрику (токены, запросы, стоимость) и поставляет строки локали; этот компонент раскладывает уже готовые числа.

- Прибегай к нему на админской или консольной поверхности, которая должна показать распределение по трём известным измерениям сразу. Макет не зависит от метрики — одни и те же строки рендерятся для любой величины.
- Ленты залиты цветом **целевого** узла, поэтому поток всегда читается как «в тот столбец».
- Двухуровневая разбивка — это [DonutChart](./donut-chart.md) плюс легенда; значение во времени — [TrendChart](./trend-chart.md). Этим компонентом владеет третье измерение.

## Импорт

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

У `HkUsageFlow` **нет аналога в Rust** в этом выпуске: крейт не поставляет `UsageFlow`, поэтому Rust-страница либо рендерит числа как таблицу, либо хостит остров Vue. Всё ниже — контракт Vue, и все три раздела — фрагменты TSX именно поэтому.

## Строки, реестр и рамка макета

`rows` — одна запись на каждую отдельную тройку `{ source, middle, target }` с метрикой как `value`. Компонент не агрегирует: если передать ему одну и ту же тройку дважды, будут нарисованы обе строки. Строка, чьё значение не является положительным числом, не вносит ничего, а набор, в котором **нет** положительных строк, рендерит пустое лицо, а не ось без столбцов.

`models` — *полный* зарегистрированный реестр. Порядок реестра фиксирует цветовой слот каждой модели, поэтому модель без трафика сохраняет свой образец и появляется как посеревшая строка легенды `--idle`, а не исчезает. Модели, обслуживавшие трафик без записи в реестре, добавляются после реестра — диаграмма показывает, что произошло, легенда показывает, что существует.

`width` / `height` — это `viewBox` SVG, в единицах макета, а не в пикселях CSS: диаграмма масштабируется к контейнеру через `preserveAspectRatio="xMidYMid meet"`, а текст подписей задан в тех же единицах, поэтому хост выбирает ширину, соответствующую своему столбцу, а не гоняется за точками перелома.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

Подпись внутри столбца отбрасывается, когда столбец слишком короток для читаемого текста (`labelVisible`), поэтому строки никогда не наслаиваются друг на друга в плотном хвосте; полезная нагрузка `data-hint` и строка легенды всё равно называют этот узел.

## Складывание длинного хвоста

`maxNodes` ограничивает число узлов на столбец и складывает хвост в одну корзину с подписью из `othersLabel` — передай локализованную строку (например, «Others»). Ограничение зажимается не меньше чем до `2` и до того, что рамка действительно может уложить, поэтому хост не может запросить макет, который не помещается. Корзина сохраняет обычную форму узла, поэтому она даёт подсказку по наведению и попадает в легенду, как любая другая.

`labelMaxChars` — бюджет усечения подписи узла в символьных единицах, где CJK считается за две, — идентификатор ключа со смешанной письменностью не получает вдвое больше места, чем латинский. Наведение по-прежнему даёт полную строку через `data-hint`.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

При `maxNodes={2}` столбец вышестоящих сохраняет свои два наибольших столбца и складывает `edge-apac` в «Others»; столбец моделей делает то же, а легенда всё равно перечисляет все четыре зарегистрированные модели с фактическим трафиком каждой.

## Числа, цвета и пустое лицо

`formatValue` форматирует каждое число легенды и каждую подсказку; оставь его вне — и используется `toLocaleString()` локали рантайма, поэтому хост, фиксирующий локаль, передаёт собственный форматтер. Столбец процентов легенды берётся из `formatFlowPercent` по **неокруглённой** доле, поэтому строки можно заново просуммировать без дрейфа.

`colors` переопределяет встроенную смысловую лестницу (выражения токенов темы). Образец легенды, заливка столбца и заливка ленты читаются из одного и того же разрешённого цвета, поэтому переопределить его один раз достаточно. `showLegend={false}` убирает таблицу, но сохраняет доступное имя диаграммы, которое тогда откатывается к собственной строке сводки доли из легенды.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

Передай `rows={[]}` — и компонент переключается на `hk-usage-flow--empty`: строка `emptyText` плюс таблица реестра, если реестр был передан, чтобы на вопрос «все зарегистрированные модели» всё ещё можно было ответить. Эта ветвь читает каждую строку как `0%` и `--idle`, и это честное состояние, а не ошибка. Пустая грань резервирует область с теми же пропорциями, что у графика (ту же площадь, которую график занял бы при ширине контейнера), а легенда реестра переносится под ней.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## Доступность

- Когда данные есть, `<svg>` в стиле пирога — `role="img"` и владеет доступным именем: `ariaLabel`, когда дан, иначе сводка доли, собранная из легенды («sonnet 71%, embed 0%»). По-столбцовые `aria-label` намеренно отсутствуют — поддерево с ролью `img` презентационно, поэтому они были бы мёртвой разметкой.
- Таблица легенды под диаграммой — настоящий текст (строки `ul` / `li` с подписью, значением и процентом) и **является** доступной разбивкой. Держи `showLegend` включённым, если только хост не рендерит те же числа где-то ещё.
- В пустом лице корень — `role="group"` с `ariaLabel` (или вовсе без имени) и `emptyText` внутри; строки легенды всё равно перечисляют каждую модель с `0`.
- Подсказки по наведению едут на `data-hint`, соглашение семейства — нативного пузыря `title` и библиотеки графиков нет, поэтому ничего не открывается само и ничего не запирает фокус.
- Ничто не фокусируемо: ни столбец, ни строка легенды не получают фокус, поэтому клавиатурный пользователь читает таблицу, а не диаграмму.

## Связанные компоненты

- [DonutChart](./donut-chart.md) — двухуровневая разбивка доли, когда третье измерение было бы более диаграммой, чем страница может прочитать.
