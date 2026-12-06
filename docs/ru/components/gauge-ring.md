---
title: Кольцевой индикатор
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing Кольцевой индикатор

`HkGaugeRing` складывает концентрические процентные кольца — начиная с внешнего — вокруг необязательного отцентрированного показания. Каждое кольцо — это `{ pct, color, trackColor }`, и оно рисуется дугой своей окружности, поэтому кольцо 72% — это дорожка с заливкой 72% поверх неё. Это поверхность «насколько заполнена эта одна величина»: использование квоты, потраченный бюджет, доля попаданий в кеш, прогресс задачи.

- Прибегай к нему, когда несколько связанных долей должны быть вместе, а одно число не показало бы, насколько ты близок к потолку. Эти доли должны делить ось — обычно единицу, где 100% означает «исчерпано».
- Единичная линейная величина — это индикатор выполнения; разбиение одного итога на части — [DonutChart](./donut-chart.md); значение во времени — [TrendChart](./trend-chart.md).
- Форма Rust — тот же компонент с одним дополнительным удобством (`pct` / `color` / `trackColor`, когда `rings` равно `None`) и без анимации при монтировании.

## Импорт

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

Форма Vue — `HkGaugeRing`; там `rings` обязателен. Функция Rust — `GaugeRing(GaugeRingProps { … })`, а `rings` — это `Option<Vec<GaugeRingData>>`: `None` берёт удобство с одним кольцом, `Some(vec![])` воспроизводит «вообще без кольца» из Vue. Внутри `rsx!` любое другое свойство можно опустить, и оно принимает значение по умолчанию Vue.

## Кольца, радиусы и предел колец

Кольца раскладываются снаружи внутрь. Первый радиус — `(size - strokeWidth) / 2`; каждое следующее кольцо шагает внутрь на `strokeWidth + gap`, и цикл **останавливается**, как только следующий радиус оказался бы меньше половины штриха — маленький индикатор молча рисует меньше колец, чем ты передал, а не накладывает их друг на друга. `size` — внешний диаметр, и корень с обеих сторон ровно `size × size`.

`pct` ограничивается только сверху (`Math.min(pct, 100)`), поэтому `120` рисует полное кольцо, а `-20` рисует отрицательное смещение — дуга исчезает за дорожкой вместо исключения. Это поставляемое поведение с обеих сторон, сохранённое, а не «исправленное».

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

Среднее кольцо — единственное место, где две формы записываются по-разному: у Vue нет сокращения для одного кольца, и он всегда передаёт массив, а `pct` / `color` / `track_color` в Rust читаются только когда `rings` равно `None`. Третий индикатор намеренно передаёт пустой массив — `Some(vec![])` это `rings={[]}` во Vue, пустая рамка с показанием и без кольца.

## Центральное показание, размеры и зазоры

`centerValue` — заголовок (`.hk-gauge-ring-value`), а `centerLabel` — подпись под ним (`.hk-gauge-ring-label`); оба отсутствуют, когда пусты, а весь центральный блок исчезает, когда пусты оба. Другого слота нет — индикатор с графиком внутри это два компонента, сложенных хостом.

`strokeWidth` (по умолчанию 8) и `gap` (по умолчанию 6) указаны в px и не масштабируются `size`, поэтому индикатор 44px с тремя кольцами исчерпывает место согласно пределу колец выше. Размеры в примерах выше выбраны с учётом этого: рамка 120px спокойно несёт одно кольцо, а не три.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## Анимация и что зеркало не несёт

`animate` (по умолчанию true) — это заливка: Vue рендерит дуги при прогрессе `0`, переключает на `1` на следующем кадре через шину анимации и держит переход `stroke-dashoffset` длительностью `0.8s` на дуге. Изменение `rings` перезапускает разгон, поэтому новое значение заливается с нуля, а не прыгает.

**[D]** У Rust-зеркала нет разгона: оно всегда передаёт устоявшееся `1.0`, потому что проход рендера там не может держать реактивное состояние. Переход `0.8s` всё равно выдаётся на дугу, поэтому повторный рендер с новым `pct` анимируется от своего предыдущего смещения; отсутствует только разгон от нуля при монтировании. `prefers-reduced-motion` обрабатывается таблицей стилей, с обеих сторон.

Цвета едут **встроенными объявлениями `style`, а также** атрибутом представления `stroke`, в обеих формах. Это намеренно и документировано в обоих источниках: ссылка `var()` внутри атрибута представления подставляется не на каждом движке, и Firefox иначе отбросил бы объявление и нарисовал `stroke: none` — невидимое кольцо.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```

Карточка Rust для этого примера была бы декларативной рамкой выше с фиксированным `pct`; у снимка нет обработчика, который можно запустить, поэтому парные примеры остаются в первых двух разделах.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**Свойства** — `GaugeRing`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

## Доступность

- В разметке нигде нет ни роли, ни доступного имени: SVG — декоративный рисунок, а показание — два простых `div`. Поэтому процент достижим как текст, только когда хост передаёт его в `centerValue` — индикатор, чьё значение живёт только в дуге, молчит.
- `centerLabel` стоит *после* значения в порядке DOM, поэтому скринридер прочитает "72%", затем "Tokens used". Ставь существительное первым в подписи ("used: 72" с `centerValue="used"`), если порядок чтения важен.
- Ничто не фокусируемо, и ничего нельзя получить фокусом: нет клавиатурного пути, нет подсказки, нет состояния наведения. Интерактивному элементу управления квотой нужен настоящий элемент управления рядом.
- Цвет дорожки — единственное, что отделяет «остаток кольца» от страницы, поэтому передавай тот же `trackColor`, что и в примерах (`rgb(var(--color-text) / 8%)`), в хост, который тематизирует поверхность.

## Связанные компоненты

- [DonutChart](./donut-chart.md) — один итог, разбитый на части, когда важны части, а не только то, насколько заполнено кольцо.
