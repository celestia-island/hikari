---
title: 日曆熱力圖
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap 日曆熱力圖

`HkCalendarHeatmap` 是 GitHub 風格的日曆熱力圖：每天一個方格、一條週一開頭的星期軌、月份標記，以及兩種從不假裝是資料的變灰格子。強度由值推導，不是由呼叫方選的：某一天的等級是 `ceil(value / max * 4)`，夾限在 `1…4`，而零或負數的一天是等級 `0`——那層空白底色，刻意用與主色 token 階梯不同的顏色。

- 當問題是「這幾週或這幾個月逐日看起來如何」——用量、支出、事故、打卡——時用它。序列被要求是密集的（從舊到新、補零、包含今天）；抓取由呼叫方負責，這個元件負責格線。
- 它**只畫 span，不用 `<svg>`、不用 canvas**，所以每個格子都是宿主可以查詢或設定樣式的真元素。
- 單一數字佔總量的比例是 [GaugeRing](./gauge-ring.md)；以分鐘為滾動窗的序列是 [TrendChart](./trend-chart.md)。

## 匯入

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

兩種形態都是資料進、DOM 出：在兩側，一天都是 `{ date, value }`，`date` 是 ISO `YYYY-MM-DD` 字串。在 `rsx!` 裡每個 prop 都可以省略——空的 `days` 渲染空格線而不是拋錯。

## 密集序列、空隙與強度刻度

`days` 是序列，`first` 是帳號的第一個活動日（或 `null` 表示從未），而*今天*封住視窗——Vue 形態隱式提供，Rust 形態經由 `today` prop 提供。格線往前補到第一個週一、往後補到週日，所以從月中開始的視窗仍落在完整的日曆格上。格子分成三種：

- **day** —— 真實的值，畫在等級階梯上。
- **gap before** —— 比 `first` 更早的日期：帳號當時還不存在。
- **gap after** —— 比 `today` 更晚的日期：視窗還沒到那裡。

### 三種格子如何畫出

空隙是帶 `data-gap` 與 `aria-hidden="true"` 的變灰格子；在 Vue 一側，當 `tooltip` 插槽存在時它也是懸停目標，因為「這個日期沒有資料」也是答案。伺服器真的送出過的日期**永遠不**變灰，即使超過 `today` 也一樣——跑在偏掉時鐘上的序列會保住它的資料。

`max` 把強度刻度釘住，跨視窗一致。省略它，最大值就從 `days` 推導，那意味著安靜的一個月與忙碌的一個月會畫在不同刻度上；切換範圍的宿主請傳峰值，好讓顏色仍可比。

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

`today` 在 Rust 一側是 prop（好讓宿主與其測試能釘住時鐘），而在 Vue 裡**根本不是 prop**，它每次重算時讀 UTC 日期——鏡像的檔頭把這記為已記載的差異。這就是上面 TSX 卡片什麼都不傳、而 Rust 卡片釘住明確一天的原因。`unit` 只裝飾格子的標題（「March 4, 2026 · 120 calls」）；它不在別處被畫出。

## 圖例、工具列與滾動

頭列是圖例——「Less」、五個色塊與「More」——加上宿主放進它右側 `toolbar` 插槽的任何東西。範圍標籤頁就該放那個插槽：元件本身沒有範圍概念，它只畫被交給它的那條密集序列。

這條條帶經由函式庫自己的覆蓋滾動條水平滾動，從不用原生滾動條，而且它**預設開啟在最一天**（`anchor="end"` 是這個鏡像烤入的 Vue 預設），因為一年寬的格線否則會從褪色的最舊邊緣開始。Vue 形態暴露 `anchor` 以便回到 `start`，並在 `days` 變更時重新停到尾端。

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

工具列在兩側都是單純的插槽：Rust 取一個預先建好的 `Element`，Vue 取渲染函式。兩種形態都不給插槽任何狀態——範圍切換器是宿主自己的 `ref`。

## 懸停提示，以及鏡像省略了什麼

Vue 的 `tooltip` 插槽為整個格線決定**單一共用、teleport 的懸停彈出層**的內容（負載 `{ cell }`，就是格線渲染的 `CalendarCell`）。在年寬時這很要緊：天真的逐格彈出層會掛載約 370 個實例，所以元件擁有一個，並在可見時逐幀重新錨定。沒有插槽時較舊的行為成立：日格保留原生 `title`，空隙格什麼都不說。

Rust 鏡像**沒有提示插槽，也沒有彈出層執行環境**——它的日格帶同樣的可及 `title`（由同一模板建出，用 crate 日期層所提供的 CLDR 名稱），而空隙格保持沉默。它也沒有 `anchor` prop：條帶永遠開在最一天。

移植之前還有兩個差異值得知道：

- **語言。** Vue 經由 `Intl.DateTimeFormat` 格式化，明確指定 UTC 時區；Rust 經由 `hikari_i18n` 由 CLDR 支援的 `DateLocale` 格式化，由 `language` prop 選擇（`None` = i18n context 的語言）。Vue 沒有 `language` prop——它跟著自己的 context。
- **`aria-label` 摘要。** 兩者都從同一組 i18n key（`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`）建出「Daily usage across N weeks」，所以兩個格線播報同一句話。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**屬性** — `CalendarHeatmap`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 格線是 `role="img"` 並帶命名範圍的 `aria-label`（「Daily usage across N weeks」），而星期軌是 `aria-hidden`。螢幕閱讀器使用者因此得到一句摘要，而不是 370 個格子——當數字要緊時，請在別處發布它們。
- 空隙格在兩側都是 `aria-hidden="true"`，所以「帳號存在之前沒有資料」只是視覺上的區別；同一個 `aria-hidden` 讓它們完全不在閱讀順序裡。
- 日格帶 `title`，不是 `aria-label`：提示文字以描述的形式到達螢幕閱讀器，而不是格子的名稱，也沒有哪個角色讓單一格可被尋址。
- Rust 形態的本地化格子標題來自與 Vue 形態相同的模板（`{date} · {n} {unit}` / `{date} · {n}`），所以在一側讀到的標題所告訴你的事，與另一側相同。
- 條帶開在最一天；鍵盤使用者會落進一個水平滾動的區域，所以請讓感興趣的範圍不必拖曳也到得了。

## 相關元件

- [GaugeRing](./gauge-ring.md) —— 單一數字的同類「佔總量比例」讀法，當逐日格線比頁面需要的歷史更多時。
