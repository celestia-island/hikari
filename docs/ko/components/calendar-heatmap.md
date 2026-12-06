---
title: 달력 히트맵
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap 달력 히트맵

`HkCalendarHeatmap`은 GitHub 스타일의 달력 히트맵입니다. 하루에 사각형 하나, 월요일이 먼저인 요일 레일, 월 표시, 그리고 데이터인 척하지 않는 두 종류의 흐린 셀이 있습니다. 강도는 호출자가 고르는 것이 아니라 값에서 유도됩니다. 하루의 단계는 `ceil(value / max * 4)`이고 `1…4`로 클램프되며, 0이거나 음수인 날은 단계 `0`입니다. 비어 있음의 워시이고, 일부러 primary 토큰 사다리와 다른 색입니다.

- "몇 주나 몇 달에 걸쳐 날짜별로 어떻게 보였나"가 질문일 때 쓰십시오. 사용량, 지출, 사건, 체크인입니다. 계열은 빽빽해야 하고(오래된 것 → 최신, 0으로 채우기, 오늘 포함), 가져오기는 호출자가 소유하며 이 컴포넌트는 그리드를 소유합니다.
- **`<svg>` 없이, 캔버스 없이 span만** 그리므로 모든 셀이 호스트가 조회하거나 스타일링할 수 있는 실제 요소입니다.
- 전체 대비 비중으로서의 단일 숫자는 [GaugeRing](./gauge-ring.md)이고, 굴러가는 분 단위 창 위의 계열은 [TrendChart](./trend-chart.md)입니다.

## 임포트

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

두 형태 모두 데이터를 넣으면 DOM이 나옵니다. 하루는 양쪽 모두 `{ date, value }`이고 `date`는 ISO `YYYY-MM-DD` 문자열입니다. `rsx!` 안에서는 어떤 prop도 빠뜨려도 되지만 아무것도 빠뜨릴 수는 없습니다. 빈 `days`는 예외를 던지는 대신 빈 그리드를 렌더링합니다.

## 빽빽한 계열, 빈틈과 강도 척도

`days`는 계열이고, `first`는 계정의 첫 활동 날짜(없으면 `null`)이며, *오늘*이 창을 닫습니다. Vue 형태는 암묵적으로 이를 공급하고, Rust 형태는 `today` prop으로 공급합니다. 그리드는 첫 월요일까지 뒤로, 일요일까지 앞으로 채워지므로, 달 중간에 시작하는 창도 온전한 달력 그리드에 앉습니다. 셀은 세 종류로 나뉩니다:

- **day** — 실제 값으로, 단계 사다리 위에 칠해집니다.
- **gap before** — `first`보다 이른 날짜입니다. 계정이 아직 존재하지 않았습니다.
- **gap after** — `today`보다 늦은 날짜입니다. 창이 아직 거기에 닿지 않았습니다.

### 세 종류가 그려지는 방식

빈틈은 `data-gap`과 `aria-hidden="true"`를 가진 흐려진 셀이고, Vue 쪽에서는 `tooltip` 슬롯이 있을 때 호버 대상도 됩니다. "이 날짜에는 데이터가 없다"가 답이기 때문입니다. 서버가 실제로 보낸 날짜는 `today`를 지났더라도 **결코** 흐려지지 않습니다. 시계가 어긋난 곳에서 도는 계열도 자기 데이터를 유지합니다.

`max`는 창에 걸쳐 강도 척도를 고정합니다. 빼 두면 최댓값이 `days`에서 유도되므로 조용한 달과 바쁜 달이 다른 척도 위에 칠해집니다. 범위를 바꾸는 호스트는 색이 비교 가능하게 유지되도록 최고점을 넘깁니다.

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

`today`는 Rust 쪽의 prop이므로 호스트와 그 테스트가 시계를 고정할 수 있고, Vue에서는 **prop이 전혀 아니어서** 재계산마다 UTC 날짜를 읽습니다. 미러의 헤더가 그것을 델타로 기록합니다. 위의 TSX 카드들이 아무것도 넘기지 않고 Rust 카드가 명시적인 날짜를 고정하는 이유가 그것입니다. `unit`은 셀 title("March 4, 2026 · 120 calls")만 꾸미고, 다른 어디에도 칠해지지 않습니다.

## 범례, 툴바와 스크롤

머리 행은 범례 — "Less", 다섯 견본, "More" — 와 호스트가 `toolbar` 슬롯에 오른쪽으로 넣는 것입니다. 범위 탭은 그 슬롯에 속합니다. 컴포넌트 자체에는 범위 개념이 없고, 넘겨받은 빽빽한 계열을 정확히 그릴 뿐입니다.

스트립은 네이티브 스크롤바가 아니라 라이브러리 자체의 오버레이 스크롤바로 가로 스크롤하며, 기본적으로 **가장 최신 날짜에서 열립니다**(이 미러가 구워 넣은 Vue 기본값인 `anchor="end"`입니다). 그렇지 않으면 1년 폭 그리드가 흐려진 가장 오래된 가장자리에서 시작하기 때문입니다. Vue 형태는 `start`로 되돌릴 `anchor`를 노출하며, `days`가 바뀔 때마다 끝에 다시 주차합니다.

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

툴바는 양쪽 모두 평범한 슬롯입니다. Rust는 미리 만든 `Element` 하나를, Vue는 렌더 함수를 받습니다. 어느 형태도 슬롯에 상태를 주지 않습니다. 범위 전환기는 호스트 자체의 `ref`입니다.

## 호버 툴팁, 그리고 미러가 빼는 것

Vue의 `tooltip` 슬롯은 그리드 전체를 위한 **하나의 공유되고 텔레포트되는 호버 팝업**의 내용을 정합니다(페이로드는 `{ cell }`으로, 그리드가 렌더링하는 같은 `CalendarCell`입니다). 이것은 1년 폭에서 중요합니다. 순진하게 셀마다 팝오버를 두면 약 370개의 인스턴스가 마운트되므로, 컴포넌트가 하나를 소유하고 보이는 동안 프레임마다 앵커를 다시 잡습니다. 슬롯이 없으면 이전 동작이 유지됩니다. day 셀은 네이티브 `title`을 유지하고 빈틈 셀은 아무 말도 하지 않습니다.

Rust 미러는 **툴팁 슬롯도 팝업 런타임도 없습니다**. day 셀은 같은 접근 가능한 `title`을 지니고(같은 템플릿에서 만들며, 크레이트의 날짜 레이어가 공급하는 CLDR 이름을 씁니다) 빈틈 셀은 조용합니다. `anchor` prop도 없어서, 스트립은 언제나 가장 최신 날짜에서 열립니다.

이식하기 전에 알아 둘 두 가지 차이가 더 있습니다:

- **로케일.** Vue는 명시적 UTC 시간대의 `Intl.DateTimeFormat`으로 포맷하고, Rust는 `hikari_i18n`의 CLDR 기반 `DateLocale`로 포맷하며, `language` prop(`None`이면 i18n 컨텍스트의 언어)으로 고릅니다. Vue에는 `language` prop이 없고 자체 컨텍스트를 따릅니다.
- **`aria-label` 요약.** 둘 다 같은 i18n 키 패밀리(`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`)에서 "Daily usage across N weeks"를 만들므로, 두 그리드가 같은 문장을 낭독합니다.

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

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**속성** — `CalendarHeatmap`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 그리드는 `role="img"`에 범위를 이름 붙인 `aria-label`("Daily usage across N weeks")을 가지며, 요일 레일은 `aria-hidden`입니다. 따라서 스크린 리더 사용자는 370개의 셀이 아니라 요약 문장 하나를 얻습니다. 숫자가 중요하다면 다른 곳에 게시하십시오.
- 빈틈 셀은 양쪽 모두 `aria-hidden="true"`이므로 "계정이 생기기 전에는 데이터 없음"은 시각 전용 구별입니다. 같은 `aria-hidden`이 그것들을 읽기 순서에서 완전히 빼냅니다.
- day 셀은 `aria-label`이 아니라 `title`을 지닙니다. 툴팁 텍스트는 셀의 이름이 아니라 설명으로 스크린 리더에 닿고, 개별 셀을 주소 지정 가능하게 만드는 role은 없습니다.
- Rust 형태의 현지화된 셀 title은 Vue 형태와 같은 템플릿(`{date} · {n} {unit}` / `{date} · {n}`)에서 오므로, 한쪽에서 읽은 title은 다른 쪽과 같은 것을 알려 줍니다.
- 스트립은 가장 최신 날짜에서 열립니다. 키보드 사용자는 가로로 스크롤된 영역에 도착하므로, 끌지 않고도 관심 범위에 닿을 수 있게 하십시오.

## 관련 컴포넌트

- [GaugeRing](./gauge-ring.md) — 페이지에 일별 그리드가 필요한 것보다 많은 이력일 때, 하나의 수치에 대해 같은 "전체 대비 비중" 읽기를 제공합니다.
