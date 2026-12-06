---
title: 도넛 차트
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart 도넛 차트

`HkDonutChart`는 도넛 링과 청크로 나뉜 DOM 범례를 그립니다: 정사각 viewBox 위의 경로 세그먼트(안쪽 반지름 40%, 바깥 68%, 12시에서 시작해 입력 순서대로 시계 방향), 각 몫을 인라인으로 보여 주며 고정 높이 열로 쌓이는 범례 행, 그리고 조각 하나와 그 범례 행을 띄우면서 나머지를 흐리게 만드는 짝지은 호버 포커스가 그것입니다.

- 질문이 "전체에서 얼마나 차지하는가"일 때 사용하십시오 — 합이 맞아떨어지고 비율로 비교되어야 하는 값들의 집합입니다.
- 몫이 아니라 크기로 비교해야 하는 계열은 [BarChart](./bar-chart.md)입니다. 도넛은 정규화하고 막대 차트는 그러지 않습니다.
- 기하는 순수 모듈(Vue에서는 `donutSlices`, Rust에서는 `donut_slices`)에 있고 자체 테스트로 고정되므로, 두 형태는 동일한 항목에서 동일한 호를 계산합니다.

## 임포트

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry`와 `HkDonutSlice`는 배럴에서 이름으로 내보내집니다. Rust에서 미러는 평범한 함수로 `DonutChart(DonutChartProps { … })`이며, 항목은 `DonutEntry { key, label, value, color, icon }`입니다.

## 항목, 몫, 기본 채움 사다리

`entries`는 필수입니다. 각 항목은 `{ key, label, value, color?, icon? }`입니다: `key`는 호버 포커스와 select 페이로드에 쓰이는 안정적인 식별자이고, `label`은 현지화된 이름이며, `value`는 원시 크기입니다. 몫은 **보이는 합**을 기준으로 계산되므로 0 이하 항목은 버려지고 나머지가 다시 정규화됩니다. 항목이 하나뿐이고 100%이면 180° 두 조각으로 나뉩니다. 단독 360° 호는 퇴화하기 때문입니다.

색상은 미리 확정됩니다: 항목 자체의 `color`가 우선하고, 색이 없는 항목은 100%에서 내려가는 `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))`의 열 단계 사다리를 탑니다 — 토큰만으로 이루어지므로 테마를 바꾸면 JavaScript 없이도 링이 다시 칠해집니다. 의도한 모습을 원한다면 개수를 내림차순으로 넘기십시오.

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

## 범례, 그 열과 가운데 캡션

범례는 `div.hk-donut__legend`이며, 각각 `legendRows`개(기본값 5) 행을 담은 `div.hk-donut__legend-col` 열들을 품습니다. 각 행은 색 점, 레이블, 그리고 `%`를 붙인 정수 백분율로 된 몫입니다. `showLegend`(기본값 `true`)를 끄면 범례 전체가 사라지고, 어느 경우에도 링은 접근 가능한 이름을 유지합니다.

행의 백분율은 원시 몫을 `Math.round`한 **정수**이며, 조각의 힌트가 쓰는 숫자와 같습니다 — 소수 둘째 자리 `percent`를 다시 반올림하면 범례와 어긋날 수 있으므로, 구현은 한 번만 반올림해서 저장합니다.

`centerValue`는 링 안쪽에 선택적 캡션을 그리고 상자의 가운데에 고정합니다. 자유 텍스트이므로 그 안에 계산되는 것은 없고, 합계를 넣을지 개수를 넣을지 레이블을 넣을지는 호스트가 정합니다. `size`(기본값 150)는 정사각 링의 고유 너비와 높이이자 그 viewBox이므로, 더 큰 링은 확대된 그림이 아니라 더 큰 그림입니다.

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

## 빈 상태, 힌트, 호버 포커스

모든 항목이 0이거나 목록이 비어 있으면 컴포넌트는 `emptyText`("No data")를 담은 `div.hk-donut.hk-donut--empty`만 렌더링합니다 — 링도 범례도 없습니다.

`hintOf`는 각 조각의 호버 텍스트를 만듭니다; 기본값은 `"{label} · {value} · {percentInt}%"`입니다. 이 문자열은 조각의 `aria-label`과 `data-hint`, 그리고 그 범례 행의 `data-hint`에 들어갑니다 — hikari는 브라우저 기본 제목 풍선을 그리지 않으므로 호스트의 툴팁이 이 속성을 읽습니다.

조각이나 그 범례 행에 호버하면 쌍이 띄워지고(`is-hot`) 블록의 형제들이 흐려지며(`is-dim`) 어떤 도형도 크기가 바뀌지 않습니다. 미러의 호버 상태는 `entries`가 바뀔 때마다 지워집니다. 포인터를 누른 채인 채로 호버된 요소가 언마운트되면 `mouseleave`가 발생하지 않을 수 있어서, 죽은 키가 남으면 포인터가 일부러 다시 들어오기 전까지 차트 전체가 흐려지기 때문입니다.

두 형태 사이의 문서화된 차이는 다음과 같습니다:

- **호버 포커스는 미러링되지 않습니다.** 짝지은 띄우기는 인스턴스별 반응형 `hovered` 값을 필요로 하는데 Rust 형태는 이를 금지합니다; 클래스는 미러링된 시트에 남지만 미러는 결코 내보내지 않습니다.
- **`select`는 범례 행에만 연결됩니다.** Vue는 각 조각 `<path>`에서도 emit하는데, 그 조각들은 불투명한 `dangerous_inner_html` 덩어리 안에 있어 Rust 리스너를 붙일 수 없습니다. 따라서 `showLegend: false`이면 미러에는 **클릭 채널이 전혀 없습니다**.
- **범위 지정된 `legendIcon` 슬롯은 `DonutEntry::icon`이 됩니다** — 행의 텍스트 레이블 대신 렌더링되는 선택적 노드로, 색 점과 행 힌트는 Vue 슬롯과 똑같이 유지됩니다.
- **`hintOf`는 Rust에서 `Callback<DonutSlice, String>`입니다**; `None`이면 Vue의 기본값을 재현합니다. 속성 전달(`class` / `style`)은 미러링되지 않습니다.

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

Vue 카드는 상호작용하는 쪽입니다: 조각이나 범례 행을 클릭하면 항목의 `key`가 발생합니다. Rust 카드는 같은 차트에 사용자 지정 힌트 포매터를 붙인 것이며, 스냅샷은 포인터를 움직이지 않으므로 호버 띄우기도 선택도 없이 그립니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `select` | `string` |

### Rust

**속성** — `DonutChart`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 루트는 `role="img"`와 `aria-label`을 가진 div입니다. 명시적 `ariaLabel`이 없으면 이름은 범례 요약입니다 — 모든 조각을 `"{label} {percentInt}%"`로 쉼표로 이어 붙인 것으로, 조각이 몇 개일 때는 읽을 만하지만 열 개가 넘으면 쓸 수 없습니다. 실제 이름을 넘기십시오.
- 도넛은 **하나의 이미지**로 낭독됩니다. 같은 하위 트리 안의 범례 행, 색 점, 백분율은 개별적으로 도달할 수 없습니다: 스크린 리더 사용자는 표가 아니라 요약을 얻습니다. 조각별 내역이 필요한 호스트는 차트 옆에 자체 리스트를 렌더링해야 합니다.
- 각 조각 경로에는 `tabindex="0"`과 힌트를 담은 `aria-label`이 있으므로, 조각들은 `role="img"` 컨테이너 안에 있음에도 Tab 정지점입니다. 이는 알아 둘 가치가 있는 모순입니다: 포커스는 조각으로 들어가지만 주변 구조는 노출되지 않습니다.
- 쌍 포커스는 색과 불투명도만 사용하며(`is-hot` / `is-dim`) 접근 가능한 대응 요소가 없습니다 — 포인터가 링 위를 지나갈 때 스크린 리더는 아무 변화도 듣지 못합니다.
- 범례 행은 `data-hint` 속성과 클릭 핸들러를 가진 div이지 버튼이 아닙니다: 포커스할 수 없고 역할도 없으므로, 범례 자체의 `select` 경로는 포인터 전용입니다.
- 기본 채움 사다리는 primary 토큰의 열 단계 믹스로, 범주형 팔레트가 아니라 정렬된 명도 단계입니다 — 사다리 중간의 인접한 조각들은 명도가 비슷합니다. 범례 없이도 조각을 구분해야 한다면 명시적 `color`를 넘기십시오.

## 관련 컴포넌트

- [BarChart](./bar-chart.md) — 같은 집계를 몫이 아니라 비교 가능한 크기로 그린 차트입니다.
