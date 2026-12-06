---
title: Столбчатая диаграмма
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart Столбчатая диаграмма

`HkBarChart` рисует один столбец на каждую корзину поверх написанного вручную декларативного SVG — без библиотеки диаграмм — с направляющими на нуле, половине и «красивом» максимуме, подписью по x под каждым столбцом и подсказками при наведении, передаваемыми через собственный канал подсказок потребителя. Он намеренно прост: вызывающая сторона сама агрегирует данные и передаёт готовые корзины.

- Берите его, когда ряд подписанных величин нужно сравнить с одного взгляда — время игры по дням, количество по уровням, запросы в час.
- Разбивка тех же чисел по доле от общего — это [DonutChart](./donut-chart.md); столбчатая диаграмма отвечает на вопрос «насколько велик каждый», кольцевая — «какую часть от целого он составляет».
- Вся геометрия живёт в чистом модуле раскладки (`barLayout` в Vue, `bar_layout` в Rust), оба закреплены собственными тестами, поэтому обе формы рисуют идентичные пути из идентичных значений.

## Импорт

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

Vue-тип корзины (`HkBarChartBar`) **не** реэкспортируется из барреля; объявите собственный массив `{ label: string; value: number; hint?: string }` и дайте выводу типа сработать, либо импортируйте тип из модуля самого компонента. В Rust зеркало — обычная функция, `BarChart(BarChartProps { … })`; корзина — это `BarDatum { label, value, hint }`.

## Корзины, рамка и шкала оси

`bars` обязателен: корзины в порядке оси (от старых к новым для тренда). `width` и `height` — это viewBox SVG, по умолчанию 640×220; CSS масштабирует рисунок, поэтому рамка — это пропорция, а не бюджет в пикселях.

Вертикальный масштаб — не сырой максимум: `nice_max` округляет пик вверх по лестнице 1-2-5, поэтому пик 3 даёт ось до 5, а пик 3.7 даёт ось до 4 — ось, которая читается как «4», а не «3.7». Нулевой, отрицательный и `NaN` вход откатывается к `1`, поэтому у диаграммы всегда есть разумная ось. Три направляющие рисуются на 0, половине и «красивом» максимуме, каждая со своим значением в качестве подписи оси.

Столбцы занимают равные слоты: ширина слота — `(width − 2 × 44) / n`, столбец внутри него — 62% слота с потолком 36px, и скруглены только верхние углы (с ограничением, чтобы приземистый столбец никогда не вывернул их наизнанку).

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## Значения, подсказки и пустое состояние

`formatValue` превращает каждое число, которое пишет диаграмма, — направляющие оси, необязательные подписи над столбцами и выведенное доступное имя — в текст; по умолчанию это `String(Math.round(v))` в Vue и такое же целочисленное округление в зеркале. Передавайте форматтер, когда величины — не простые счётчики (длительность, процент, денежная сумма).

`hint` корзины попадает в `aria-label` столбца **и** в его атрибут `data-hint`; значение по умолчанию — `"{label}: {formatted value}"`. Hikari не отрисовывает нативный пузырёк подсказки — собственная подсказка хоста читает `data-hint`, поэтому одна и та же строка служит обеим целям.

Когда каждая корзина равна нулю или список пуст, компонент не рисует ничего, кроме `div.hk-bar-chart.hk-bar-chart--empty` с `emptyText` («No data»). Нулевая корзина внутри непустой диаграммы не рисует столбец вообще: нет невидимой полоски для наведения, а значит, там нечего кликать и не на что навести фокус.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## Затемнённая пара, метки слотов и поверхность дельты

Два необязательных свойства покрывают потребности гистограммы уровней. `showValues` рисует отформатированное значение маленькой подписью над каждым столбцом — нулевая корзина подписи не получает, поэтому неотыгранный слот никогда не показывает одинокую «0». `activeIndex` — голова **затемнённой пары**: столбец с этим индексом сохраняет подъём при наведении (`data-hot`), а все остальные столбцы затемняются (`data-dim`, примерно 0.45 прозрачности). Хост подключает его из событий `hover`; `null` не рисует ни одной пары.

`icon` корзины заменяет видимую подпись по x меткой — звездой supership, — спозиционированной из 24-единичного бокса lucide на 12-единичную метку, отцентрованную по оптическому центру подписи. Строка доступности по-прежнему использует `label` корзины.

Задокументированные отличия между двумя формами:

- **`select` не зеркалирован.** В Vue столбцы — это индивидуально кликабельные `<path>`, и они испускают `select(index)`; метки зеркала живут внутри непрозрачного блока `dangerous_inner_html`, куда нельзя прикрепить ни одного Rust-обработчика, поэтому зеркало не предоставляет `on_select` вообще, а не такой, который никогда не сработает. Каждый столбец сохраняет `data-hint` / `aria-label` / `tabindex="0"` из Vue, так что хост может сам делегировать по индексу корзины.
- **`formatValue` — это `Callback`.** Vue принимает обычную функцию; зеркало принимает `Option<Callback<f64, String>>`, а `None` воспроизводит значение по умолчанию из Vue.
- **Проброс атрибутов не зеркалирован.** Корень зеркала — инертный хост `display: contents`, а не корень `<svg>`, как в Vue, поэтому переданным в `<BarChart>` `class` / `style` некуда попасть.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
        }
    }
}
```

Vue-карточка — интерактивная: наведение, фокус или клик по столбцу записывают `activeIndex` со стороны хоста, и затемнённая пара следует за ним. Rust-карточка — та же диаграмма с форматтером `Callback` — снимок никогда не выполняет наведение, поэтому рисуется вообще без пары.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**Свойства** — `BarChart`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## Доступность

- svg несёт `role="img"` и `aria-label`. Без явного `ariaLabel` имя выводится склейкой каждой корзины в виде `"{label} {formatted value}"`, что годится для горстки столбцов и нечитаемо для тридцати — передавайте настоящее имя.
- Каждый столбец — это path с `tabindex="0"`, поэтому столбцы доступны с клавиатуры, а `aria-label` каждого из них — его подсказка. Таким образом, доступное содержимое диаграммы — это сумма столбцов, а не визуальная структура: верный компромисс для плоского ряда.
- Поскольку `aria-label` на path заменяет собственное содержимое path, подсказка при наведении **и есть** доступное имя; визуальная подсказка хоста и проговариваемый текст должны оставаться синхронными, поэтому оба берутся из одной строки.
- Затемнённая пара — это только цвет и прозрачность: `data-dim` снижает прозрачность столбца примерно до 45% без доступного эквивалента, поэтому скринридер слышит одни и те же подписи независимо от того, активна пара или нет.
- Оси и подписи по x — это текстовые узлы внутри того же `<svg role="img">`, а значит, скринридер берёт имя изображения и **не** обходит отдельные текстовые узлы. Не полагайтесь на то, что подписи оси будут объявлены.
- Столбцы Vue реагируют на `select` по клику; ни в одной из форм нет клавиатурного эквивалента «активировать этот столбец», поэтому детализация только по клику доступна лишь указателем.

## Связанные компоненты

- [DonutChart](./donut-chart.md) — кольцо доли от общего для такого же рода агрегата.
