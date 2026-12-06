---
title: CalendarHeatmap
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap

`HkCalendarHeatmap` is a GitHub-style calendar heatmap: one square per day, a Monday-first weekday rail, month markers and two greyed cell kinds that never pretend to be data. Intensity is derived from the value, not chosen by the caller: a day's level is `ceil(value / max * 4)`, clamped to `1…4`, and a zero or negative day is level `0` — the empty wash, which is a different color from the primary-token ladder on purpose.

- Reach for it when the question is "how did this look day by day over weeks or months" — usage, spending, incidents, check-ins. The series is asked to be dense (oldest → newest, zero-filled, inclusive of today); the caller owns the fetch, this component owns the grid.
- It draws **spans only, no `<svg>` and no canvas**, so every cell is a real element a host can query or style.
- A single number as a share of a total is [GaugeRing](./gauge-ring.md); a series over a rolling window of minutes is [TrendChart](./trend-chart.md).

## Import

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

Both forms are plain data in, DOM out: a day is `{ date, value }` on either side, with `date` an ISO `YYYY-MM-DD` string. Inside `rsx!` every prop may be omitted except nothing at all — an empty `days` renders the empty grid rather than throwing.

## The dense series, the gaps and the intensity scale

`days` is the series, `first` is the account's first activity date (or `null` for never), and *today* closes the window — supplied implicitly by the Vue form and through the `today` prop by the Rust form. The grid is padded back to its first Monday and forward to a Sunday, so a window that starts mid-month still lands on a full calendar grid. Cells fall into three kinds:

- **day** — a real value, painted on the level ladder.
- **gap before** — a date earlier than `first`: the account did not exist yet.
- **gap after** — a date later than `today`: the window has not reached it.

### How the three kinds are drawn

A gap is a dimmed cell with `data-gap` and `aria-hidden="true"`; on the Vue side it is also a hover target when the `tooltip` slot exists, because "there is no data for this date" is an answer. A date the server actually shipped is **never** dimmed, even past `today` — a series that runs over a skewed clock keeps its data.

`max` pins the intensity scale across windows. Leave it out and the maximum is derived from `days`, which means a quiet month and a busy month are painted on different scales; a host that switches ranges passes the peak so the colors stay comparable.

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

`today` is a prop on the Rust side (so a host and its tests can pin the clock) and **not a prop at all in Vue**, which reads the UTC date on every recompute — the mirror's header records that as the documented delta. That is why the TSX cards above pass nothing and the Rust card pins an explicit day. `unit` only decorates the cell title ("March 4, 2026 · 120 calls"); it is not painted anywhere else.

## Legend, toolbar and scrolling

The head row is a legend — "Less", the five swatches and "More" — plus whatever the host puts in the `toolbar` slot to the right of it. That slot is where range tabs belong: the component itself has no range concept, it draws exactly the dense series it was handed.

The strip scrolls horizontally through the library's own overlay scrollbar, never a native one, and it **opens on the newest day** by default (`anchor="end"` is the Vue default this mirror bakes in), because a year-wide grid otherwise starts at the faded oldest edge. The Vue form exposes `anchor` to opt back to `start`, and re-parks at the end whenever `days` changes.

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

The toolbar is a plain slot on both sides: Rust takes one prebuilt `Element`, Vue takes a render function. Neither form gives the slot any state — a range switcher is the host's own `ref`.

## Hover tooltips, and what the mirror leaves out

Vue's `tooltip` slot decides the content of **one shared, teleported hover popup** for the whole grid (payload `{ cell }`, the same `CalendarCell` the grid renders). That matters at year width: a naive per-cell popover mounts ~370 instances, so the component owns a single one and re-anchors it per frame while visible. Without the slot the older behaviour stands: day cells keep their native `title`, gap cells say nothing.

The Rust mirror has **no tooltip slot and no popup runtime** — its day cells carry the same accessible `title` (built from the same template, with the CLDR names the crate's date layer supplies) and its gap cells stay silent. It also has no `anchor` prop: the strip always opens on the newest day.

Two more differences worth knowing before porting:

- **Locale.** Vue formats through `Intl.DateTimeFormat` with an explicit UTC zone; Rust formats through `hikari_i18n`'s CLDR-backed `DateLocale`, selected by the `language` prop (`None` = the i18n context's language). Vue has no `language` prop — it follows its own context.
- **`aria-label` summary.** Both build "Daily usage across N weeks" from the same i18n key family (`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`), so the two grids announce the same sentence.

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

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**Props** — `CalendarHeatmap`

| Prop | Type | Default | Description |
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

## Accessibility

- The grid is `role="img"` with an `aria-label` naming the range ("Daily usage across N weeks"), and the weekday rail is `aria-hidden`. A screen-reader user therefore gets one summary sentence and not 370 cells — publish the numbers elsewhere when they matter.
- Gap cells are `aria-hidden="true"` on both sides, so "no data before the account existed" is a visual-only distinction; the same `aria-hidden` keeps them out of the reading order entirely.
- Day cells carry a `title`, not an `aria-label`: the tooltip text reaches a screen reader as a description, not as the cell's name, and there is no role that makes an individual cell addressable.
- The Rust form's localized cell titles come from the same template as the Vue form's (`{date} · {n} {unit}` / `{date} · {n}`), so a title read on one side tells you the same thing as the other.
- The strip opens at the newest day; a keyboard user lands in a horizontally scrolled region, so keep the interesting range reachable without dragging.

## Related components

- [GaugeRing](./gauge-ring.md) — the same "share of a total" reading for one figure, when a per-day grid is more history than the page needs.
