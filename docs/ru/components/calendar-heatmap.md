---
title: Календарная тепловая карта
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap Календарная тепловая карта

`HkCalendarHeatmap` — календарная тепловая карта в стиле GitHub: один квадрат на день, рейка дней недели с понедельника, маркеры месяцев и два типа приглушённых ячеек, которые никогда не притворяются данными. Интенсивность выводится из значения, а не выбирается вызывающим кодом: уровень дня равен `ceil(value / max * 4)`, ограничен `1…4`, а нулевой или отрицательный день имеет уровень `0` — пустую заливку, которая намеренно отличается по цвету от лестницы основных токенов.

- Обращайтесь к нему, когда вопрос звучит как «как это выглядело день за днём на протяжении недель или месяцев» — использование, расходы, инциденты, отметки о посещении. От серии требуется плотность (от самого старого к самому новому, с нулями, включая сегодня); загрузку выполняет вызывающий код, а сеткой владеет этот компонент.
- Он рисует **только span, без `<svg>` и без canvas**, так что каждая ячейка — настоящий элемент, который хост может запросить или стилизовать.
- Отдельное число как доля от целого — это [GaugeRing](./gauge-ring.md); серия по скользящему окну в минутах — [TrendChart](./trend-chart.md).

## Импорт

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

Обе формы — это просто данные на входе и DOM на выходе: день — это `{ date, value }` на любой стороне, где `date` — строка ISO `YYYY-MM-DD`. Внутри `rsx!` любое свойство можно опустить — ровно кроме ничего: пустой `days` рендерит пустую сетку, а не бросает исключение.

## Плотная серия, пропуски и шкала интенсивности

`days` — это серия, `first` — дата первой активности аккаунта (или `null`, если её никогда не было), а *сегодня* закрывает окно — неявно задаётся формой Vue и свойством `today` в форме Rust. Сетка дополняется назад до первого понедельника и вперёд до воскресенья, поэтому окно, начинающееся в середине месяца, всё равно попадает на полную календарную сетку. Ячейки бывают трёх видов:

- **день** — реальное значение, раскрашенное по лестнице уровней.
- **пропуск до** — дата раньше `first`: аккаунта тогда ещё не существовало.
- **пропуск после** — дата позже `today`: окно до неё не дошло.

### Как рисуются эти три вида

Пропуск — это приглушённая ячейка с `data-gap` и `aria-hidden="true"`; на стороне Vue она также является целью наведения, когда существует слот `tooltip`, потому что «для этой даты данных нет» — тоже ответ. Дата, которую сервер действительно прислал, **никогда** не приглушается, даже после `today` — серия, идущая по сбитым часам, сохраняет свои данные.

`max` фиксирует шкалу интенсивности между окнами. Если его не указать, максимум выводится из `days`, а значит, тихий месяц и загруженный месяц раскрашиваются в разных шкалах; хост, переключающий диапазоны, передаёт пик, чтобы цвета оставались сопоставимыми.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const START = Date.UTC(2026, 0, 5); // Mon 2026-01-05
const frame: CSSProperties = { width: "780px" };

const days: HkCalendarHeatmapDay[] = [];
for (let i = 0; i < 12 * 7; i += 1) {
  const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
  const weekday = new Date(START + i * 86_400_000).getUTCDay();
  const value = weekday === 0 || weekday === 6 ? 0 : ((i * 37) % 11) * 12;
  days.push({ date, value });
}

export default () => (
  <div style={frame}>
    <HkCalendarHeatmap days={days} first="2026-01-05" max={480} unit="calls" />
  </div>
);
```

```hikari rust
// Mon 2026-01-05 forward, one dense row per day (weekends zero-filled).
// Seven rows per Monday, weekends zero-filled. `heatmap_week` is the one
// helper both Rust examples share; it is plain date arithmetic on the ISO
// string, so a sample never needs a clock.
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| {
            let value = match offset {
                5 | 6 => 0.0,
                _ => (((week * 7 + offset) * 37) % 11) as f64 * 12.0,
            };
            HeatmapDay {
                date: format!("{}{:02}", &monday[..8], day_of_month + offset),
                value,
            }
        })
        .collect()
}

let starts = [
    "2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02", "2026-02-09",
    "2026-02-16", "2026-02-23", "2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23",
];
let days: Vec<HeatmapDay> = starts
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:780px",
        CalendarHeatmap {
            days,
            first: Some("2026-01-05".to_string()),
            max: Some(480.0),
            today: Some("2026-03-29".to_string()),
            unit: "calls".to_string(),
        }
    }
}
```

`today` — свойство на стороне Rust (так что хост и его тесты могут зафиксировать часы) и **вообще не свойство во Vue**, который читает дату UTC при каждом пересчёте — заголовок зеркала фиксирует это как документированное расхождение. Вот почему карточки TSX выше ничего не передают, а карточка Rust фиксирует явный день. `unit` только украшает заголовок ячейки ("4 марта 2026 г. · 120 calls"); больше нигде он не отрисовывается.

## Легенда, панель инструментов и прокрутка

Строка заголовка — это легенда — «Меньше», пять образцов и «Больше» — плюс всё, что хост помещает в слот `toolbar` справа от неё. Этот слот — место для вкладок диапазона: у самого компонента нет понятия диапазона, он рисует ровно ту плотную серию, которую ему передали.

Полоса прокручивается горизонтально через собственную оверлейную полосу прокрутки библиотеки, никогда через нативную, и по умолчанию **открывается на самом новом дне** (`anchor="end"` — значение по умолчанию Vue, которое вшивает это зеркало), потому что сетка шириной в год иначе начинается с поблекшего самого старого края. Форма Vue выставляет `anchor`, чтобы вернуться к `start`, и заново ставит позицию в конец всякий раз, когда меняется `days`.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import { ref } from "vue";

const START = Date.UTC(2026, 1, 2); // Mon 2026-02-02

function build(weeks: number): HkCalendarHeatmapDay[] {
  const out: HkCalendarHeatmapDay[] = [];
  for (let i = 0; i < weeks * 7; i += 1) {
    const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, value: ((i * 13) % 9) * 4 });
  }
  return out;
}

const weeks = ref(26);
const series = build(26);

const tabs = [
  { label: "26 weeks", weeks: 26 },
  { label: "52 weeks", weeks: 52 },
];

export default () => (
  <div style={{ width: "700px" }}>
    <HkCalendarHeatmap
      days={series}
      first="2026-02-02"
      unit="requests"
      v-slots={{
        toolbar: () => (
          <div style={{ display: "flex", gap: "6px" }}>
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => { weeks.value = tab.weeks; }}
                aria-pressed={weeks.value === tab.weeks}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| HeatmapDay {
            date: format!("{}{:02}", &monday[..8], day_of_month + offset),
            value: (((week * 7 + offset) * 13) % 9) as f64 * 4.0,
        })
        .collect()
}

let days: Vec<HeatmapDay> = ["2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23"]
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:700px",
        CalendarHeatmap {
            days,
            first: Some("2026-02-02".to_string()),
            today: Some("2026-08-01".to_string()),
            unit: "requests".to_string(),
            toolbar: Some(rsx! {
                div { style: "display:flex;gap:6px",
                    Button { size: ButtonSize::Sm, "26 weeks" }
                    Button { size: ButtonSize::Sm, "52 weeks" }
                }
            }),
        }
    }
}
```

Слот панели инструментов — простой слот на обеих сторонах: Rust принимает один заранее собранный `Element`, Vue принимает функцию рендера. Ни одна из форм не даёт слоту состояния — переключатель диапазона — это собственный `ref` хоста.

## Подсказки при наведении и что опускает зеркало

Слот `tooltip` во Vue определяет содержимое **одного общего телепортированного всплывающего окна при наведении** для всей сетки (полезная нагрузка `{ cell }`, тот же `CalendarCell`, который рендерит сетка). Это важно на ширине года: наивный поповер на каждую ячейку монтирует ~370 экземпляров, поэтому компонент владеет единственным и заново привязывает его каждый кадр, пока тот видим. Без слота действует прежнее поведение: ячейки-дни сохраняют свой нативный `title`, ячейки-пропуски ничего не говорят.

У зеркала Rust **нет ни слота tooltip, ни среды выполнения поповера** — его ячейки-дни несут тот же доступный `title` (построенный из того же шаблона, с именами CLDR, которые поставляет слой дат крейта), а его ячейки-пропуски молчат. У него также нет свойства `anchor`: полоса всегда открывается на самом новом дне.

Ещё два различия, которые стоит знать до портирования:

- **Локаль.** Vue форматирует через `Intl.DateTimeFormat` с явной зоной UTC; Rust форматирует через `DateLocale` из `hikari_i18n`, опирающийся на CLDR, выбираемый свойством `language` (`None` = язык из контекста i18n). У Vue нет свойства `language` — он следует собственному контексту.
- **Сводка в `aria-label`.** Оба строят "Daily usage across N weeks" из одной семьи ключей i18n (`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`), так что обе сетки объявляют одно и то же предложение.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";

const START = Date.UTC(2026, 3, 6); // Mon 2026-04-06

const days: HkCalendarHeatmapDay[] = Array.from({ length: 35 }, (_, i) => ({
  date: new Date(START + i * 86_400_000).toISOString().slice(0, 10),
  value: i % 5 === 0 ? 0 : (i % 7) * 3,
}));

const describe = (cell: { kind: string; date: string; value?: number }): string =>
  cell.kind === "day" ? `${cell.date}: ${cell.value ?? 0} builds` : `${cell.date}: no data`;

export default () => (
  <div style={{ width: "520px" }}>
    <HkCalendarHeatmap
      days={days}
      first="2026-04-06"
      unit="builds"
      v-slots={{
        tooltip: ({ cell }: { cell: { kind: string; date: string; value?: number } }) => (
          <span>{describe(cell)}</span>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**Свойства** — `CalendarHeatmap`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `days` | `Vec<HeatmapDay>` | `[]` | The dense daily series, oldest → newest, inclusive of today. |
| `first` | `Option<String>` | `None` | The account's first activity date (Vue: `first`, null = never). |
| `unit` | `String` | `""` | The unit the legend/tooltip names ("" = unitless values). |
| `max` | `Option<f64>` | `None` | Peak day pinned across windows; `None` derives it from `days`. |
| `cell_size` | `f64` | `14.0` | Square-cell scale (Vue: `cellSize`, default 14). |
| `cell_gap` | `f64` | `3.0` | Gap between cells (Vue: `cellGap`, default 3). |
| `today` | `Option<String>` | `None` | The UTC "today" the window is clamped against (Vue calls `todayIso()`); `None` = the host's UTC today. |
| `language` | `Option<hikari_i18n::Language>` | `None` | The label locale; `None` = the i18n context's active language. |
| `toolbar` | `Option<Element>` | `None` | The `toolbar` slot, right of the legend (range tabs / controls). |

<!-- api:end -->

## Доступность

- Сетка имеет `role="img"` с `aria-label`, называющим диапазон ("Daily usage across N weeks"), а рейка дней недели — `aria-hidden`. Поэтому пользователь экранного диктора получает одно сводное предложение, а не 370 ячеек — публикуйте числа в другом месте, когда они важны.
- Ячейки-пропуски на обеих сторонах имеют `aria-hidden="true"`, поэтому «нет данных до появления аккаунта» является чисто визуальным различием; тот же `aria-hidden` полностью исключает их из порядка чтения.
- Ячейки-дни несут `title`, а не `aria-label`: текст подсказки доходит до экранного диктора как описание, а не как имя ячейки, и нет роли, которая делала бы отдельную ячейку адресуемой.
- Локализованные заголовки ячеек в форме Rust берутся из того же шаблона, что и у формы Vue (`{date} · {n} {unit}` / `{date} · {n}`), поэтому заголовок, прочитанный на одной стороне, сообщает то же, что и на другой.
- Полоса открывается на самом новом дне; пользователь клавиатуры попадает в горизонтально прокрученную область, поэтому держите интересующий диапазон достижимым без перетаскивания.

## Связанные компоненты

- [GaugeRing](./gauge-ring.md) — то же чтение «доля от целого» для одной величины, когда посуточная сетка содержит больше истории, чем нужно странице.
