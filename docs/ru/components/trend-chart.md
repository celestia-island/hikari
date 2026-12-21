---
title: График тренда
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart График тренда

`HkTrendChart` рисует подписанные временные ряды — компонент называет их *перьями* — поверх скользящего временного окна, с необязательными направляющими порогов тревоги. Каждое перо — `{ label, data: [{ time, value }], thresholds? }`, а каждая группа порогов — `hh` / `h` / `l` / `ll`, рисуемая пунктирными и точечными горизонтальными направляющими в цветах тревоги.

- Прибегай к нему, когда вопрос — «что эта метрика делает прямо сейчас»: CPU, задержка, глубина очереди, частота запросов. Окно — последние `timeWindowMs` (по умолчанию пять минут), а не вся история.
- Он **без зависимостей**: нет ECharts, нет canvas, нет API измерения, нет анимации. Компонент — нарисованное вручную декларативное поддерево SVG, поэтому первый рендер *и есть* готовый кадр — снимок и живой график — одна и та же разметка.
- Категориальная разбивка по одному окну — [DonutChart](./donut-chart.md); сравнение столбцами по категориям — `HkBarChart`. У обоих нет оси времени.

## Импорт

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

Форма Rust — обычная функция, `TrendChart(TrendChartProps { … })`. Внутри `rsx!` любое свойство можно опустить; график без `pens` рендерит пустую рамку. Вся проекция живёт в чистых функциях на обеих сторонах — `trend_geometry` в `data::trend_chart`, `trendGeometry` в `trendGeometry.ts` — а слой рендеринга только склеивает строки.

## Перья, выборки и скользящее окно

Выборка — `{ time: epochMs, value }`, и выборки пера предполагаются в возрастающем порядке времени; компонент ничего не сортирует. Окно замкнуто с обоих концов, `now - timeWindowMs … now`, и всё более старое или более новое отбрасывается до проекции. Выборки, попавшие на один и тот же x, всё равно рисуют настоящий сегмент, поэтому плотный ряд — это ломаная, а ряд из одной выборки не рисует ничего (ломаной нужны две точки).

`now` — **свойство на обеих сторонах**, и это единственные часы в компоненте. Опусти его, и окно застынет на самой новой выборке по всем перьям, и именно это делает неразличимый рендер воспроизводимым; передай метку времени, и окно кончится там. Неположительный `timeWindowMs` схлопывает окно в мгновение вместо деления на ноль.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

Ни одна сторона не рисует легенду: *подписи* перьев несутся в данных, но никогда не рисуются, поэтому ключ пишет сам хост (карточка TSX делает это небольшим списком под рамкой). Это намеренно на обеих сторонах, а не пробел в стилизации.

## Направляющие порогов

Объект `thresholds` пера держит до четырёх значений: `hh` и `ll` — пунктирные крайние, `h` и `l` — точечные мягкие пределы. Каждое присутствующее значение становится одной горизонтальной линией на своей спроецированной y, нарисованной **до** перьев, чтобы перо оставалось читаемым поверх неё. Цвета фиксированы, а не тематизированы: `hh` и `ll` — `#FF1744`, `h` — `#FF6D00`, `l` — `#FFD600` — лестница тревоги, которую компонент унаследовал от сборки на ECharts, которую он заменил.

`showThresholds` (по умолчанию `true`) — рубильник для всех них. Порог за пределами отображаемого диапазона значений отсекается, а не зажимается к краю, поэтому направляющая, через которую нельзя перейти, просто не показывается.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## Дополнения, которые несёт форма Vue

`HkTrendChart` принимает необязательные свойства за пределами рамки Rust-зеркала: именованные направляющие уровня графика (`guides`, пунктирные линии уровней с подписями у левого края), заливку точек на выборку (`TrendPoint.fill` / `.hint`), номера линий сетки оси y (`yAxisFormat` плюс правило коллизий `yAxisClearancePx`), базовые деления оси x (`xTickCount` + `xTickFormat` + `xTickDomain`), бледную фоновую `grid`, настраиваемую рамку `plotPadding`, ступенчатую протяжённость по y (`yDomain` с `padToMultiple` / `minSpan` / `floorAtZero`) и переопределение `preserveAspectRatio`. **Когда все они отсутствуют, разметка побайтово идентична разметке Rust-зеркала** — поэтому парные примеры выше выглядят одинаково на обеих сторонах.

`grid` (по умолчанию `false`) рисует бледную краску ТОЛЬКО на позициях делений, заданных дополнениями осей: горизонтальные линии требуют `yAxisFormat` (три — низ, середина, верх), вертикальные — `xTickCount` и `xTickFormat`. Нет делений — нет сетки.

`plotPadding` — частичная карта отступов `{ top?, right?, bottom?, left? }` в px viewBox: опущенная сторона сохраняет отступ рамки полного размера (30 сверху / 20 справа / 40 снизу / 50 слева), поэтому компактная карточка может потратить высоту на график, а не наследовать желоба полноразмерного графика — `HkMetricCard` передаёт `{ top: 4, right: 8, bottom: 20, left: 32 }`.

`xTickDomain` (по умолчанию `"data"`) выбирает, что охватывают деления оси x. `"data"` сохраняет прежнее правило: деления распределяются по ПОКАЗАННЫМ выборкам, а их число урезается до количества существующих выборок, поэтому страница с одной выборкой схлопывает ось. `"window"` вместо этого подписывает всё скользящее окно `timeWindowMs`, так что деления стоят на месте, пока выборки приходят по одной; каждая подпись по-прежнему форматируется `xTickFormat`.

Та же разметка доступна и как чистая строка без монтирования Vue: `renderTrendChartSvg(pens, options)` экспортируется из корня пакета, поэтому хост может вставить статичный экспорт инлайном или задать его как URL `data:`. Рядом экспортируются `trendGeometry`, `trendPenColor`, `trendWindowEnd` и константы `TREND_CHART_*`.

**[D]** Rust-зеркало останавливается на этой общей рамке: оно лишь записывает `grid`, `plotPadding` и `xTickDomain` в своих props, не реализуя их, и у него нет `guides`, нет точек, нет текста осей, нет `yDomain` и нет `preserveAspectRatio`, и оно всегда рисует заливку области под каждой линией — рамка Vue по умолчанию тоже, поэтому базовые картинки совпадают, но дополнения существуют только на стороне Vue. Проброс атрибутов хоста (`class` / `style` на `<HkTrendChart>`) тоже только во Vue; оберни график Rust в `div`, когда ему нужно размещение.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

Записи `guides` выше написаны инлайном, а не через аннотацию `TrendGuide[]`, намеренно: `HkTrendChart.tsx` реэкспортирует `TrendGuide` и `TrendYDomain` из собственного модуля, но `packages/vue/src/index.ts` не доходит до этих двух имён — `import { type TrendGuide } from "@celestia-island/hikari"` сегодня даёт `TS2305`, тогда как `TrendPen`, `TrendPoint` и `AlarmThresholds` приходят через barrel-модуль.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**Свойства** — `TrendChart`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## Доступность

- Корень — `div` без роли и без доступного имени на **обеих** сторонах, а подписи перьев не рендерятся никогда. Скринридер не получает от графика ничего, поэтому текстовую альтернативу должен предоставить хост: подпись, пару `figure` / `figcaption` или соседнюю таблицу тех же чисел.
- Каждый слой «чернил» — декорация: `<svg>` несёт невидимость, эквивалентную `aria-hidden`, только потому, что в нём нет текста — направляющие порогов, заливки областей и ломаные — это пути без доступного содержимого.
- Ничто не интерактивно. Нет показания по наведению, нет перекрестия, нет подсказки и нет клавиатурного пути; компонент никогда не заявляет фокус. Графику, который пользователь должен допрашивать, нужны опубликованные рядом числа.
- Цветовая лестница (основной цвет темы → success → warning → error → info, по индексу пера) и фиксированные цвета тревог — единственный канал, разделяющий одно перо от другого, поэтому хост с более чем двумя перьями на одном кадре должен различать их ещё чем-то, помимо оттенка.

## Связанные компоненты

- [DonutChart](./donut-chart.md) — тот же подход без зависимостей на SVG для разбивки доли от целого, а не оси времени.
