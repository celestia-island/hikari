---
title: 추세 차트
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart 추세 차트

`HkTrendChart`는 레이블이 있는 시계열(컴포넌트는 이를 *펜*이라 부릅니다)을 굴러가는 시간 창 위에 그리고, 선택 사항인 알람 임계값 가이드를 함께 그립니다. 각 펜은 `{ label, data: [{ time, value }], thresholds? }`이고 각 임계값 그룹은 `hh` / `h` / `l` / `ll`이며, 알람 색의 점선과 파선 가로 가이드로 그려집니다.

- "이 지표가 지금 무엇을 하고 있는가"가 질문일 때 사용하십시오. CPU, 지연 시간, 큐 깊이, 요청률이 그렇습니다. 창은 전체 이력이 아니라 마지막 `timeWindowMs`(기본 5분)입니다.
- **의존성이 없습니다.** ECharts도, 캔버스도, 측정 API도, 애니메이션도 없습니다. 이 컴포넌트는 손으로 그린 선언적 SVG 서브트리이므로 첫 렌더링이 곧 완성된 프레임입니다. 스냅샷과 살아 있는 차트가 같은 마크업입니다.
- 한 창에 대한 범주별 분해는 [DonutChart](./donut-chart.md)이고, 범주 간 막대 비교는 `HkBarChart`입니다. 둘 다 시간 축을 지니지 않습니다.

## 임포트

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

Rust 형태는 일반 함수 `TrendChart(TrendChartProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고, `pens`가 없는 차트는 빈 프레임을 렌더링합니다. 투영 전체가 양쪽의 순수 함수에 있습니다(`data::trend_chart`의 `trend_geometry`, `trendGeometry.ts`의 `trendGeometry`). 렌더 레이어는 문자열을 이어 붙이기만 합니다.

## 펜, 샘플, 굴러가는 창

샘플은 `{ time: epochMs, value }`이며, 펜의 샘플은 시간 오름차순이라고 가정합니다. 컴포넌트는 정렬하지 않습니다. 창은 양끝을 포함하며 `now - timeWindowMs … now`이고, 그보다 오래되거나 새로운 것은 투영 전에 버려집니다. 같은 x에 놓이는 샘플도 실제 세그먼트를 그리므로, 밀집된 계열은 폴리라인이 되고 샘플이 하나뿐인 계열은 아무것도 그리지 않습니다(폴리라인에는 점이 두 개 필요합니다).

`now`는 **양쪽 모두에서 prop**이며 컴포넌트의 유일한 시계입니다. 생략하면 창은 모든 펜을 통틀어 가장 새로운 샘플에서 멈추고, 이것이 구분할 수 없는렌더링을 재현 가능하게 만듭니다. 타임스탬프를 넘기면 창이 거기서 끝납니다. 0 이하의 `timeWindowMs`는 0으로 나누는 대신 창을 한 순간으로 붕괴시킵니다.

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

어느 쪽도 범례를 그리지 않습니다. 펜 *레이블*은 데이터에 담겨 있지만 결코 칠해지지 않으므로 호스트가 범례를 직접 작성합니다(TSX 카드는 프레임 아래 작은 목록으로 그것을 합니다). 이는 양쪽 모두 의도된 것이고 스타일링 누락이 아닙니다.

## 임계값 가이드

펜의 `thresholds` 객체는 최대 네 값을 담습니다. `hh`와 `ll`은 파선 극단이고 `h`와 `l`은 점선 연성 한계입니다. 존재하는 값마다 투영된 y에 가로선 하나가 되며, 펜이 그 위에서 읽히도록 펜보다 **먼저** 그려집니다. 색은 테마가 아니라 고정입니다. `hh`와 `ll`은 `#FF1744`, `h`는 `#FF6D00`, `l`은 `#FFD600`이며, 이 컴포넌트가 대체한 ECharts 구현에서 물려받은 알람 사다리입니다.

`showThresholds`(기본값 `true`)는 그 모두를 끄는 스위치입니다. 표시 값 범위를 벗어난 임계값은 가장자리로 클램프되는 대신 잘려 나가므로, 넘을 수 없는 가이드는 그냥 보이지 않습니다.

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

## Vue 형태가 담는 여분

`HkTrendChart`는 Rust 미러의 프레임을 넘어서는 선택 prop을 받습니다. 차트 수준의 이름 있는 `guides`, 샘플별 점 잉크, y축 격자 숫자(`yAxisFormat`과 `yAxisClearancePx` 충돌 규칙), 기준선 x 눈금(`xTickCount` + `xTickFormat` + `xTickDomain`), 옅은 배경 `grid`, 조정 가능한 `plotPadding` 프레임, 계단식 y 범위(`yDomain`), `preserveAspectRatio` 재정의입니다. **이들이 모두 없으면 마크업은 Rust 미러와 바이트 단위로 동일합니다.** 위의 짝 예제가 양쪽에서 같아 보이는 이유가 그것입니다.

`grid`(기본 `false`)는 축 추가 기능이 정의한 눈금 위치에만 옅은 잉크를 그립니다. 가로선에는 `yAxisFormat`(아래·중간·위 세 줄)이 필요하고, 세로선에는 `xTickCount`와 `xTickFormat`이 필요합니다. 눈금이 없으면 격자도 없습니다.

`plotPadding`은 viewBox px 단위의 부분 여백 맵 `{ top?, right?, bottom?, left? }`입니다. 빠뜨린 변은 전체 크기 프레임의 기본 여백(위 30 / 오른쪽 20 / 아래 40 / 왼쪽 50)을 유지하므로, 콤팩트 카드는 전체 크기의 여백을 물려받지 않고 높이를 플롯에 쓸 수 있습니다. `HkMetricCard`는 `{ top: 4, right: 8, bottom: 20, left: 32 }`를 전달합니다.

`xTickDomain`(기본 `"data"`)은 x 눈금이 덮는 범위를 고릅니다. `"data"`는 기존 규칙 그대로입니다 — 눈금이 **표시 중인** 샘플에 고르게 놓이고 개수는 존재하는 샘플 수로 잘리므로, 샘플이 하나뿐이면 축이 납작해집니다. `"window"`는 대신 롤링하는 `timeWindowMs` 창 전체에 라벨을 붙여, 샘플이 하나씩 도착해도 눈금이 자리에 머뭅니다. 각 라벨은 여전히 `xTickFormat`으로 포맷됩니다.

같은 마크업을 Vue를 마운트하지 않고 순수 문자열로 얻을 수도 있습니다. `renderTrendChartSvg(pens, options)`가 패키지 루트에서 내보내지므로, 호스트가 정적 내보내기를 인라인하거나 `data:` URL로 설정할 수 있습니다. `trendGeometry`, `trendPenColor`, `trendWindowEnd`와 `TREND_CHART_*` 상수가 함께 내보내집니다.

**[D]** Rust 미러는 그 공유 프레임에서 멈춥니다. `grid`, `plotPadding`, `xTickDomain`은 prop으로 기록만 하고 구현하지 않으며, `guides`도, 점도, 축 텍스트도, `yDomain`도, `preserveAspectRatio`도 없으며, 각 선 아래의 면적 채움은 항상 렌더링합니다. Vue의 기본 프레임도 마찬가지이므로 기본 그림은 맞지만, 여분은 Vue 쪽에만 존재합니다. 호스트 속성 폴스루(`<HkTrendChart>`의 `class` / `style`)도 Vue 전용입니다. 배치가 필요하면 Rust 차트를 `div`로 감싸십시오.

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

위의 `guides` 항목은 일부러 `TrendGuide[]` 주석 대신 인라인으로 적었습니다. `HkTrendChart.tsx`는 자기 모듈에서 `TrendGuide`와 `TrendYDomain`을 재내보내지만, `packages/vue/src/index.ts`는 그 두 이름에 이르지 못합니다. `import { type TrendGuide } from "@celestia-island/hikari"`는 현재 `TS2305`이고, `TrendPen`, `TrendPoint`, `AlarmThresholds`는 배럴을 통해 들어옵니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**속성** — `TrendChart`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 루트는 **양쪽 모두** 역할도 접근 가능한 이름도 없는 `div`이고 펜 레이블은 결코 렌더링되지 않습니다. 스크린 리더는 차트에서 아무것도 얻지 못하므로 호스트가 텍스트 대안을 제공해야 합니다. 캡션, `figure` / `figcaption` 짝, 또는 같은 숫자의 인접 테이블입니다.
- 모든 잉크 레이어는 장식입니다. `<svg>`가 `aria-hidden`에 해당하는 비가시성을 지니는 것은 그 안에 텍스트가 전혀 없기 때문일 뿐입니다. 임계값 가이드, 면적 채움, 폴리라인은 접근 가능한 콘텐츠가 없는 경로입니다.
- 상호작용 가능한 것은 없습니다. 호버 리드아웃도, 십자선도, 툴팁도, 키보드 경로도 없고 컴포넌트는 포커스를 결코 주장하지 않습니다. 사용자가 조회해야 하는 차트는 옆에 숫자를 공개해야 합니다.
- 색 사다리(펜 인덱스에 따라 테마 primary → success → warning → error → info)와 고정 알람 색이 한 펜을 다른 펜과 구별하는 유일한 채널이므로, 한 프레임에 펜이 둘보다 많은 호스트는 색조 외의 다른 방법으로도 구분해야 합니다.

## 관련 컴포넌트

- [DonutChart](./donut-chart.md) — 시간 축 대신 전체 대비 비율 분해를 위한, 같은 무의존성 SVG 접근 방식입니다.
