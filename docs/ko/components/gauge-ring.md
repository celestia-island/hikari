---
title: 게이지 링
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing 게이지 링

`HkGaugeRing`은 선택적인 중앙 표시 주위에 동심원 백분율 링을 쌓습니다 — 바깥쪽이 먼저입니다. 각 링은 `{ pct, color, trackColor }`이고 자기 둘레의 호로 그려지므로, 72% 링은 트랙 위에 72% 스윅이 올라간 모습입니다. "이 숫자 하나가 얼마나 찼는가"를 보여주는 표면입니다: 할당 사용량, 집행된 예산, 캐시 적중률, 작업 진행도.

- 관련된 몇 개의 비율이 함께 있어야 하고 숫자 만으로는 천장에 얼마나 가까운지 보여줄 수 없을 때 쓰십시오. 그 비율들은 함께 축을 공유해야 합니다 — 보통 100%가 "소진"을 의미하는 단위입니다.
- 단일 선형 금액은 진행 바고, 하나의 전체를 부분으로 쪽내는 것은 [DonutChart](./donut-chart.md)이고, 시간에 따른 값은 [TrendChart](./trend-chart.md)입니다.
- Rust 형태는 같은 컴포넌트이며 편의 기능이 하나 더 있습니다(`rings`가 `None`일 때 `pct` / `color` / `trackColor`). 마운트 애니메이션은 없습니다.

## 임포트

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

Vue 형태는 `HkGaugeRing`이고 거기서 `rings`는 필수입니다. Rust 함수는 `GaugeRing(GaugeRingProps { … })`이고 `rings`는 `Option<Vec<GaugeRingData>>`입니다: `None`은 단일 링 편의를 취하고 `Some(vec![])`는 Vue의 "링 없음"을 재현합니다. `rsx!` 안에서 나머지 prop은 모두 생략할 수 있으며 Vue의 기본값을 취합니다.

## 링, 반지름, 링 상한

링은 바깥쪽에서 안쪽으로 배치됩니다. 첫 반지름은 `(size - strokeWidth) / 2`이고 그 다음 링마다 `strokeWidth + gap만큼` 안으로 들어가며, 다음 반지름이 두께의 절반보다 작아지면 반복은 **멈춥니다** — 작은 게이지는 넘겨준 것보다 적은 링을 조용히 그리고 겹치지 않습니다. `size`는 바깥 지름이고 루트는 양쪽 모두에서 정확히 `size × size`입니다.

`pct`는 위쪽에서만 클램프되기 때문에(`Math.min(pct, 100)`) `120`은 가득 찬 링을 그리고 `-20`은 음수 오프셋을 그립니다 — 호는 예외를 덬지지 않고 트랙 뒤로 사라집니다. 이는 양쪽 모두에서 배포된 동작이며 "고치지" 않고 유지액니다.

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

중간 게이지는 두 형태가 다르게 적히는 유일한 곳입니다: Vue는 단일 링 축약형이 없어 항상 배열을 전달하고, Rust의 `pct` / `color` / `track_color`는 `rings`가 `None`일 때만 읽힙니다. 세 번째 게이지는 의도적으로 빈 배열을 전달합니다 — `Some(vec![])`는 Vue의 `rings={[]}`이고, 표시 만 있고 링이 없는 빈 프레임입니다.

## 중앙 표시, 크기, 간격

`centerValue`는 헤드라인(`.hk-gauge-ring-value`)이고 `centerLabel`은 그 아래의 캡션(`.hk-gauge-ring-label`)입니다. 둘 다 비어 있으면 없고 둘 다 없으면 중앙 블록 전체가 사라집니다. 다른 슬롯는 없습니다 — 차트가 들어간 게이지는 호스트가 쌓는 두 개의 컴포넌트입니다.

`strokeWidth`(기본 8)와 `gap`(기본 6)은 px 단위이고 `size`에 따라 확대되지 않으므로, 링 세 개를 가진 44px 게이지는 위의 링 상한에 따라 공간이 부족해집니다. 위 예제의 크기는 그것을 감안해 고른 것으로, 120px 프레임은 링 세 개가 아니라 하나를 편안하게 담습니다.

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

## 애니메이션과 미러가 지니지 않는 것

`animate`(기본값 true)는 스윅입니다: Vue는 호를 진행도 `0`으로 렌더링하고, 애니메이션 버스를 통해 다음 프레임에 `1`로 바꾸며, 호에 `0.8s` `stroke-dashoffset` 전환을 유지합니다. `rings`가 바뀌면 램프가 다시 시작되므로 새 값은 튀지 않고 0에서 스윅됩니다.

**[D]** Rust 미러에는 램프가 없습니다: 거기서의 렌더 패스는 반응형 상태를 유지하지 못할 수 있으므로 항상 안정된 `1.0`을 전달합니다. `0.8s` 전환은 여전히 호에 출력되므로 새 `pct`를 넘겨주는 재렌더링은 이전 오프셋에서 애니메이션됩니다. 0에서 시작하는 마운트 스윅만 빠져 있습니다. `prefers-reduced-motion`은 양쪽 모두 스타일시트가 처리합니다.

색상은 두 형태 모두에서 `stroke` 표시 속성**뿐만 아니라** 인라인 `style` 선언으로도 실립니다. 이는 의도적이며 두 소스 모두에 문서화되어 있습니다: 표시 속성 안의 `var()` 참조는 모든 엔진에서 치환되지 않고, 그렇지 않으면 Firefox가 선언을 버리고 `stroke: none`을 칠해 보이지 않는 링을 그릴 수 있기 때문입니다.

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

이 픽의 Rust 카드는 위의 선언적 프레임에 고정된 `pct`를 넣은 것이 될 텍니다. 스냅샷에는 실행할 핸들러가 없으므로 쌍으로 되는 예제는 처음 두 섹션에만 둘니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**속성** — `GaugeRing`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 마크업 어디에도 역할이나 접근 가능한 이름이 없습니다: SVG는 장식적 그림이고 표시는 평범한 `div` 두 개입니다. 따라서 백분율은 호스트가 `centerValue`로 넘길 때만 텍스트로 도달할 수 있습니다 — 값이 호에만 살는 게이지는 침묵합니다.
- `centerLabel`은 DOM 순서상 값 *뒤*에 있으므로 스크린 리더는 "72%" 다음에 "사용된 토큰"을 읽습니다. 읽는 순서가 중요하다면 레이블에 명사를 앞에 두십시오("used: 72"과 `centerValue="used"`).
- 포커스를 받는 것도 없고 포커스를 넣을 수도 없습니다: 키보드 경로도, 툴팁도, 호버 상태도 없습니다. 상호작용하는 할당 컨트롤은 옆에 실제 컨트롤이 필요합니다.
- 트랙 색이 "링의 나머지"와 페이지를 구분하는 유일한 것이므로, 표면에 테마를 입히는 호스트에는 예제와 같은 `trackColor`(`rgb(var(--color-text) / 8%)`)를 전달하십시오.

## 관련 컴포넌트

- [DonutChart](./donut-chart.md) — 링이 얼마나 찼는지가 아니라 구성 부분이 중요할 때 쓰는, 하나의 전체를 부분으로 나눈 차트입니다.
