---
title: Кольцевая диаграмма
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart Кольцевая диаграмма

`HkDonutChart` рисует кольцо плюс DOM-легенду, разбитую по колонкам: сегменты-пути на квадратном viewBox (внутренний радиус 40%, внешний 68%, старт в 12 часов и по часовой стрелке в порядке входных данных), строки легенды, которые складываются в колонки фиксированной высоты с долей, показанной прямо в строке, и парный фокус при наведении, который приподнимает сегмент и его строку легенды, притушивая остальные.

- Используйте его, когда вопрос — «какую долю от целого»: набор счётчиков, которые складываются и которые нужно сравнивать как дроби.
- Ряд, который нужно сравнивать как величины, а не как доли, — это [BarChart](./bar-chart.md); кольцевая диаграмма нормализует, столбчатая — нет.
- Геометрия живёт в чистом модуле (`donutSlices` во Vue, `donut_slices` в Rust) и закреплена собственными тестами, поэтому обе формы считают идентичные дуги из идентичных записей.

## Импорт

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` и `HkDonutSlice` экспортируются из barrel по имени. В Rust зеркало — обычная функция, `DonutChart(DonutChartProps { … })`; запись — это `DonutEntry { key, label, value, color, icon }`.

## Записи, доли и умолчательная лестница заливок

`entries` обязателен. Каждая запись — `{ key, label, value, color?, icon? }`: `key` — стабильная идентичность, используемая для фокуса при наведении и полезной нагрузки `select`, `label` — локализованное имя, `value` — исходная величина. Доли считаются от **показанной суммы**, поэтому неположительные записи отбрасываются, а всё остальное перенормируется. Одна запись на 100% разбивается на две половины по 180°, потому что одинокая дуга на 360° вырождается.

Цвета разрешаются заранее: собственный `color` записи выигрывает, а запись без цвета идёт по десятиступенчатой лестнице `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))`, убывающей от 100% — чисто токены, поэтому смена темы перекрашивает кольцо без всякого JavaScript. Передавайте счётчики в убывающем порядке ради задуманного вида.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## Легенда, её колонки и подпись в центре

Легенда — это `div.hk-donut__legend`, содержащий колонки `div.hk-donut__legend-col` по `legendRows` строк в каждой (по умолчанию 5). Каждая строка — цветная точка, подпись и доля в виде целого процента с `%`. `showLegend` (по умолчанию `true`) при выключении убирает всю легенду; кольцо в любом случае сохраняет своё доступное имя.

Процент в строке — **целое** `Math.round` от исходной доли, и это то же число, что использует подсказка сегмента — повторное округление `percent` с 2 знаками могло бы разойтись с легендой, поэтому реализация округляет один раз и сохраняет результат.

`centerValue` рисует необязательную подпись внутри кольца, привязанную к середине рамки. Это свободный текст: ничего в него не вычисляется, поэтому итог, счётчик или подпись — выбор хоста. `size` (по умолчанию 150) — собственная ширина и высота квадратного кольца и его viewBox, так что большее кольцо — это больший рисунок, а не масштабированный.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## Пустое состояние, подсказки и фокус при наведении

Когда все записи нулевые или список пуст, компонент рендерит `div.hk-donut.hk-donut--empty` с `emptyText` ("No data") и больше ничего — ни кольца, ни легенды.

`hintOf` строит текст наведения каждого сегмента; по умолчанию это `"{label} · {value} · {percentInt}%"`. Строка попадает в `aria-label` и `data-hint` сегмента и в `data-hint` его строки легенды — hikari не рисует нативного пузыря заголовка, поэтому подсказка хоста читает атрибут.

Наведение на сегмент или его строку легенды приподнимает пару (`is-hot`) и притушивает соседей блока (`is-dim`) без перемасштабирования фигур. Зеркальное состояние наведения очищается всякий раз, когда меняются `entries`, потому что наведённый элемент может размонтироваться под удерживаемым указателем, не вызвав `mouseleave` — иначе мёртвый ключ притушил бы всю диаграмму, пока указатель намеренно не вернётся в неё.

Документированные отличия двух форм:

- **Фокус при наведении не зеркалируется.** Парный подъём требует реактивного значения `hovered` на каждый экземпляр, чего Rust-форма не допускает; классы остаются в зеркальной таблице стилей, но зеркало их никогда не выдаёт.
- **`select` подключён только на строках легенды.** Vue также эмитит его из каждого сегмента `<path>`; они живут внутри непрозрачного блока `dangerous_inner_html`, куда никакой слушатель Rust не прицепится. Поэтому с `showLegend: false` у зеркала **нет вообще никакого канала клика**.
- **Скоуп-слот `legendIcon` становится `DonutEntry::icon`** — необязательный узел, рендерящийся вместо текстовой подписи строки; цветная точка и подсказка строки остаются, точно как слот во Vue.
- **`hintOf` в Rust — это `Callback<DonutSlice, String>`**; `None` воспроизводит умолчание Vue. Проброс атрибутов (`class` / `style`) не зеркалируется.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
        }
    }
}
```

Карточка Vue — интерактивная: клик по сегменту или по строке легенды эмитит `key` этой записи. Карточка Rust — та же диаграмма с пользовательским форматтером подсказок; снимок никогда не запускает указатель, поэтому он рисуется без подъёма при наведении и без выделения.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `select` | `string` |

### Rust

**Свойства** — `DonutChart`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

## Доступность

- Корень — div с `role="img"` и `aria-label`. Без явного `ariaLabel` имя — это сводка легенды: каждый сегмент в виде `"{label} {percentInt}%"`, соединённые запятыми — это читается для горстки сегментов и бесполезно для дюжины; передайте настоящее имя.
- Кольцевая диаграмма объявляется как **одно изображение**. Строки легенды, цветные точки и проценты в том же поддереве отдельно недостижимы: пользователь скринридера получает сводку, а не таблицу. Хост, которому нужна разбивка по сегментам, должен отрисовать собственный список рядом с диаграммой.
- У каждого пути сегмента есть `tabindex="0"` и его подсказка как `aria-label`, поэтому сегменты — точки остановки Tab, хотя они и находятся внутри контейнера `role="img"`. Это противоречие, о котором стоит знать: фокус попадает в сегменты, но окружающая структура не раскрывается.
- Парный фокус — только цвет и непрозрачность (`is-hot` / `is-dim`), без доступного аналога — скринридер не слышит изменений, когда указатель движется по кольцу.
- Строки легенды — это div с атрибутом `data-hint` и обработчиком клика, а не кнопки: они не фокусируемы и не имеют роли, поэтому собственный путь `select` легенды доступен только указателю.
- Умолчательная лестница заливок — десятиступенчатая смесь основного токена, то есть упорядоченная шкала оттенков, а не категориальная палитра — соседние сегменты в середине лестницы близки по светлоте. Передавайте явные `color`, когда сегменты нужно различать без легенды.

## Связанные компоненты

- [BarChart](./bar-chart.md) — тот же агрегат, нарисованный как сравнимые величины вместо долей.
