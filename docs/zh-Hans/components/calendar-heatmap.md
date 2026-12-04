---
title: CalendarHeatmap 日历热力图
icon: calendar-range
component:
  layer: layer3
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap 日历热力图

`HkCalendarHeatmap` 是一张 GitHub 风格的日历热力图：每天一个方块，一条周一起始的星期栏，月份标记，以及两种从不假装自己是数据的灰化格子。强度由数值推出来、而不是由调用方挑选：一天的等级是 `ceil(value / max * 4)`，夹在 `1…4` 之间，而零或负的一天是等级 `0`——那道空白的底色是刻意与主色阶梯不同的一种颜色。

- 当问题问的是「这几周、这几个月里它一天一天是什么样子」时用它——用量、花销、故障、打卡。序列被要求是密集的（从旧到新、补零、含今天）；取数归调用方，这套网格归组件。
- 它**只画 `span`，没有 `<svg>`，也没有 canvas**，所以每个格子都是宿主能查询、能加样式的真实元素。
- 单个数字占总量的多少是 [GaugeRing](./gauge-ring.md)；以分钟计的滚动窗口上的序列是 [TrendChart](./trend-chart.md)。

## 导入

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

两种形态都是纯数据进、DOM 出：两边的一天都是 `{ date, value }`，其中 `date` 是 ISO 的 `YYYY-MM-DD` 字符串。在 `rsx!` 里每个 prop 都可以省略——其实是一个都不必给：空的 `days` 渲染空网格，而不是抛错。

## 密集序列、空档与强度标尺

`days` 是序列，`first` 是账号第一次活动的日期（从未活动则为 `null`），而*今天*封住窗口——Vue 形态隐式提供它，Rust 形态则通过 `today` prop 提供。网格会向后补到它的第一个周一、向前补到周日，所以一个从月中开始的窗口仍然落在一张完整的日历网格上。格子分三种：

- **day**——一个真实的值，按等级阶梯上色。
- **gap before**——早于 `first` 的日期：账号还不存在。
- **gap after**——晚于 `today` 的日期：窗口还没走到那里。

`max` 把强度标尺钉在各窗口之间。省略它，最大值就从 `days` 推出来，这意味着清淡的一个月与繁忙的一个月画在不同的标尺上；会切换区间的宿主应当传入峰值，让颜色保持可比。

### 三种格子各自怎么画

空档是一个带 `data-gap` 与 `aria-hidden="true"` 的灰化格子；在 Vue 一侧，只要 `tooltip` 插槽存在，它也是悬停目标，因为「这一天没有数据」同样是一个答案。服务器确实发出来的日期**从不**被灰化，即便它晚于 `today`——一条跑在偏差时钟上的序列保留它的数据。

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

`today` 在 Rust 一侧是 prop（好让宿主与它的测试能钉住时钟），而在 Vue 里**根本不是 prop**，Vue 每次重算都读 UTC 当天日期——镜像的页头把这记为已记录的差异。这就是上面那些 TSX 卡片什么都不传、而 Rust 卡片钉住一个明确日子的原因。`unit` 只用来装饰格子的 title（"March 4, 2026 · 120 calls"）；它不会再被画到别处。

## 图例、工具条与滚动

头部那行是图例——「Less」、五个色块与「More」——再加上宿主放进 `toolbar` 插槽、摆在其右侧的任何东西。区间标签页就该放在这个插槽里：组件本身没有区间的概念，它画的正是你交给它的那条密集序列。

这条色带经本库自己的覆盖式滚动条横向滚动，从不使用原生滚动条，而且默认**从最新的一天打开**（`anchor="end"` 是这个镜像内建的 Vue 默认值），否则一年宽的网格会从最旧、最褪色的那一端开始。Vue 形态暴露了 `anchor`，可以改回 `start`，并且在 `days` 变化时重新停在末尾。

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

工具条在两边都是普通插槽：Rust 收一个预构造好的 `Element`，Vue 收一个渲染函数。两种形态都不给这个插槽任何状态——区间切换器是宿主自己的 `ref`。

## 悬停提示条，以及镜像省掉的东西

Vue 的 `tooltip` 插槽决定整张网格**共用的一个传送式悬停弹层**的内容（载荷 `{ cell }`，即网格渲染的那个 `CalendarCell`）。这在一年宽的尺度上很要紧：朴素地给每个格子挂一个弹层会挂载约 370 个实例，所以组件自己只保有一个，并在可见时逐帧重新锚定。没有该插槽时，旧行为仍然成立：日期格子保留它们原生的 `title`，空档格子什么都不说。

Rust 镜像**没有提示条插槽，也没有弹层运行时**——它的日期格子带着同样的可访问 `title`（由同一个模板生成，用 crate 日期层提供的 CLDR 名称），而它的空档格子保持沉默。它也没有 `anchor` prop：色带总是从最新的一天打开。

移植前还有两处差异值得知道：

- **区域设置。** Vue 通过 `Intl.DateTimeFormat` 并以显式 UTC 时区格式化；Rust 通过 `hikari_i18n` 的、由 CLDR 支撑的 `DateLocale` 格式化，由 `language` prop 选定（`None` = i18n 上下文的语言）。Vue 没有 `language` prop——它跟随自己的上下文。
- **`aria-label` 摘要。** 两边都从同一族 i18n 键（`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`）拼出 "Daily usage across N weeks"，所以两张网格播报的是同一句话。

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

## 无障碍

- 网格是 `role="img"`，配一个点明区间的 `aria-label`（"Daily usage across N weeks"），星期栏是 `aria-hidden`。因此屏幕阅读器用户拿到的是一句摘要，而不是 370 个格子——当这些数字重要时，请把它们发布到别处。
- 空档格子两边都是 `aria-hidden="true"`，所以「账号存在之前没有数据」只是视觉上的区分；同一个 `aria-hidden` 把它们整个排除在阅读顺序之外。
- 日期格子带的是 `title` 而不是 `aria-label`：提示条文字到达屏幕阅读器时是描述，而不是这个格子的名字，并且没有任何角色能让单个格子可被寻址。
- Rust 形态的本地化格子标题与 Vue 形态来自同一个模板（`{date} · {n} {unit}` / `{date} · {n}`），所以在一侧读到的标题告诉你的与另一侧相同。
- 色带从最新的一天打开；键盘用户落进的是一个横向滚动的区域，所以请让感兴趣的区间不必拖拽也能到达。

## 相关组件

- [GaugeRing](./gauge-ring.md)——对单个数字的同一套「占总量的多少」读法，用于按天网格所述历史超过页面所需的时候。
