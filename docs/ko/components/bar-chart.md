---
title: 막대 차트
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart 막대 차트

`HkBarChart`는 차트 라이브러리 없이 손으로 작성한 선언적 SVG 위에 버킷마다 막대 하나를 그립니다. 0, 절반, 보기 좋은 최댓값에 기준선이 있고, 막대마다 아래에 x 레이블이 있으며, 호버 힌트는 사용자 자체의 툴팁 채널로 전달됩니다. 설계상 단순합니다. 호출자가 집계해서 확정된 버킷을 넘깁니다.

- 레이블이 붙은 크기의 계열을 한눈에 비교해야 할 때 쓰십시오. 일별 플레이 시간, 등급별 개수, 시간당 요청입니다.
- 같은 숫자의 전체 대비 비중 분석은 [DonutChart](./donut-chart.md)입니다. 막대 차트는 "각각이 얼마나 큰가"에 답하고, 도넛은 "전체의 얼마인가"에 답합니다.
- 모든 기하 구조는 순수 레이아웃 모듈에 살며(Vue는 `barLayout`, Rust는 `bar_layout`), 둘 다 자체 테스트로 고정되어 있어 두 형태가 같은 값에서 똑같은 경로를 그립니다.

## 임포트

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

버킷에 대한 Vue 타입(`HkBarChartBar`)은 배럴에서 재내보내지지 **않습니다**. 자체 `{ label: string; value: number; hint?: string }` 배열을 선언해 추론하게 하거나, 컴포넌트 자체 모듈에서 타입을 임포트하십시오. Rust에서 미러는 평범한 함수 `BarChart(BarChartProps { … })`이고, 버킷은 `BarDatum { label, value, hint }`입니다.

## 버킷, 프레임과 축 사다리

`bars`는 필수입니다. 축 순서의 버킷이며 추세라면 오래된 것 → 최신입니다. `width`와 `height`는 SVG viewBox로 기본값이 640×220이고, CSS가 그림을 확대/축소하므로 프레임은 픽셀 예산이 아니라 비율입니다.

세로 스케일은 원시 최댓값이 아닙니다. `nice_max`는 최고점을 1-2-5 사다리로 올림하므로 최고점 3은 축을 5까지, 최고점 3.7은 4까지 그립니다. "3.7"이 아니라 "4"로 읽히는 축입니다. 0, 음수, `NaN` 입력은 `1`로 대체되어 차트에 언제나 온당한 축이 있습니다. 세 기준선은 0, 절반, nice 최댓값에 그려지며 각각 값이 축 레이블로 붙습니다.

막대는 동일한 슬롯입니다. 슬롯은 `(width − 2 × 44) / n` 폭이고, 안의 막대는 슬롯의 62%로 36px까지만이며, 위쪽 모서리만 둥글고(납작한 막대가 그것을 뒤집지 않도록 클램프됩니다) 반올림됩니다.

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

## 값, 힌트와 빈 상태

`formatValue`는 차트가 쓰는 모든 숫자 — 축 기준선, 선택적 막대 위 레이블, 유도된 접근 가능한 이름 — 를 텍스트로 바꿉니다. 기본값은 Vue에서 `String(Math.round(v))`이고 미러에서도 같은 정수 반올림입니다. 크기가 단순한 개수가 아니라면(기간, 백분율, 통화) 포매터를 넘기십시오.

버킷의 `hint`는 막대의 `aria-label`**과** `data-hint` 속성에 들어갑니다. 기본값은 `"{label}: {formatted value}"`입니다. hikari는 네이티브 툴팁 말풍선을 렌더링하지 않습니다. 호스트 자체 툴팁이 `data-hint`를 읽으며, 같은 문자열이 두 목적을 모두 수행하는 이유입니다.

모든 버킷이 0이거나 목록이 비어 있으면 컴포넌트는 `emptyText`("No data")를 담은 `div.hk-bar-chart.hk-bar-chart--empty` 하나 외에는 아무것도 그리지 않습니다. 비어 있지 않은 차트 안의 0 버킷도 막대를 전혀 그리지 않습니다. 호버할 보이지 않는 가느다란 조각이 없으므로, 클릭하거나 포커스할 것도 없습니다.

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

## dim 쌍, 슬롯 마크와 델타 표면

선택적 prop 둘이 티어 히스토그램의 요구를 담습니다. `showValues`는 포맷된 값을 각 막대 위의 작은 레이블로 그리고, 0 버킷에는 레이블이 붙지 않으므로 재생되지 않은 슬롯이 엉뚱한 "0"을 보여 주는 일이 없습니다. `activeIndex`는 **dim 쌍**의 머리입니다. 그 인덱스의 막대는 호버 리프트(`data-hot`)를 유지하고 나머지 막대는 흐려집니다(`data-dim`, 약 0.45 불투명도). 호스트가 `hover` 이벤트에서 이것을 연결하며, `null`이면 쌍을 그리지 않습니다.

버킷의 `icon`은 보이는 x 레이블을 마크 — 슈퍼십 별 — 로 대체하여, 24 단위 lucide 박스에서 레이블의 광학적 중심에 둔 12 단위 마크로 배치합니다. 접근 가능한 문자열은 여전히 버킷의 `label`을 씁니다.

두 형태 사이의 문서화된 델타입니다:

- **`select`는 미러링되지 않습니다.** Vue의 막대는 개별 클릭 가능한 `<path>`이고 `select(index)`를 발생시킵니다. 미러의 마크는 Rust 리스너를 붙일 수 없는 불투명한 `dangerous_inner_html` 덩어리 안에 살기 때문에, 미러는 결코 발생할 수 없는 `on_select` 대신 아예 노출하지 않습니다. 막대마다 Vue의 `data-hint` / `aria-label` / `tabindex="0"`을 유지하므로, 호스트가 버킷 인덱스로 직접 위임할 수 있습니다.
- **`formatValue`는 `Callback`입니다.** Vue는 평범한 함수를 받고, 미러는 `Option<Callback<f64, String>>`을 받으며 `None`이 Vue의 기본값을 재현합니다.
- **속성 통과는 미러링되지 않습니다.** 미러의 루트는 Vue의 `<svg>` 루트가 아니라 무력한 `display: contents` 호스트이므로, `<BarChart>`에 넘긴 `class` / `style`이 도착할 곳이 없습니다.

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

Vue 카드는 상호작용하는 쪽입니다. 막대에 호버하거나 포커스하거나 클릭하면 호스트가 `activeIndex`를 쓰고 dim 쌍이 따라갑니다. Rust 카드는 `Callback` 포매터를 쓴 같은 차트이며, 스냅샷은 호버를 실행하지 않으므로 쌍 없이 그려집니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**속성** — `BarChart`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## 접근성

- svg는 `role="img"`와 `aria-label`을 지닙니다. 명시적 `ariaLabel`이 없으면 이름은 모든 버킷을 `"{label} {formatted value}"`로 이어 붙여 유도되며, 막대 몇 개에는 쓸 만한 대체값이지만 서른 개에는 읽을 수 없습니다. 진짜 이름을 넘기십시오.
- 각 막대는 `tabindex="0"`을 가진 path이므로 막대는 키보드로 닿을 수 있고 각각의 `aria-label`은 그 힌트입니다. 따라서 차트의 접근 가능한 내용은 막대들의 합이며 시각적 구조가 아닙니다. 평면 계열에는 그것이 맞는 거래입니다.
- path의 `aria-label`이 path 자체의 내용을 대체하므로, 호버 힌트가 곧 접근 가능한 이름입니다. 호스트의 시각적 툴팁과 낭독되는 텍스트는 동기화된 채로 있어야 하고, 그래서 둘 다 같은 문자열에서 옵니다.
- dim 쌍은 색과 불투명도뿐입니다. `data-dim`은 막대 불투명도를 약 45%로 낮추지만 접근 가능한 대응물이 없으므로, 스크린 리더는 쌍이 활성인지 아닌지와 무관하게 같은 레이블을 듣습니다.
- 축과 x 레이블은 같은 `<svg role="img">` 안의 텍스트 노드이므로, 스크린 리더는 이미지의 이름을 가져가고 개별 텍스트 노드를 **지나가지 않습니다**. 축 레이블이 낭독된다고 기대하지 마십시오.
- Vue의 막대는 클릭 시 `select`에 반응합니다. 두 형태 어디에도 "이 막대를 활성화"의 키보드 대응물이 없으므로, 클릭 전용 드릴다운은 포인터 전용입니다.

## 관련 컴포넌트

- [DonutChart](./donut-chart.md) — 같은 종류의 집계에 대한 전체 대비 비중 링입니다.
