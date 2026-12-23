---
title: 진행 바
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar 진행 바

`HkProgressBar`는 가로 진행 트랙입니다: 둥근 레일 안의 하나의 채움, 세 가지 상태 잉크, 세 가지 트랙 높이, 선택적인 캡션 줄, 그리고 단일 작업이 얼마나 진행되었는지 대신 전체가 어떻게 나뉘어 있는지 보여 주는 바를 위한 분할 모드입니다.

- 둥근 타일 안의 단일 비율 — 점수, 할당 배지, 툴바의 업로드 링 — 은 [HkProgressRing](./progress-ring.md)입니다. 그쪽은 트랙이 가늘게 보일 크기에서 읽힙니다.
- 소요 시간을 알 수 없는 작업은 [HkSpinner](./spinner.md)나 [HkLoadingVeil](./loading-veil.md)의 본문이 알립니다. `value`가 없는 바도 이미 부정형 스윅을 그리지만, 무엇이 진행 중인지는 말하지 않습니다.

## 임포트

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 값, 보조 값, 상태

`value`는 `max`(기본값 `100`)에 대해 읽히고 0–100%로 클램프됩니다. 따라서 호출자가 바이트, 행, 분을 전달하고 산술은 바가 맡깁니다. `secondary`는 주요 채움 뒤에 버퍼된 채움을 그립니다 — 서버가 확인한 만큼이 밝은 채움인 업로드의 형태입니다. `status`는 잉크를 고릅니다: `loading`(기본값), `done`, `error`. 마지막 단계는 `size="md"`도 보여 줍니다 — 세 가지 트랙 높이(`xs`, `sm` — 기본값 —, `md`) 중 하나이며 아래 크기 절에서 자세히 설명합니다.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## 크기와 레이블 줄

`size`는 레일의 높이를 설정합니다: `xs`, `sm`(기본값), `md`. `showLabel`이 있으면 캡션 줄이 트랙 위에 놓이며, 기본설정은 반올림한 백분율이고 그렇지 않으면 `label`이 말하는 값입니다 — 작업 이름이나 "20 개 중 12 개"가 들어가는 경로입니다. `value`를 설정하지 않으면 트랙이 대신 부정형 스윅을 실행합니다(아래 마지막 단계).

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## 분할

`segments`는 트랙을 블록으로 전환합니다: 각 항목은 전체의 백분율이고 주어진 순서대로 왼쪽에서 오른쪽으로 배열되며, CSS 변수가 해석되도록 `rgb(var(--x) / a)` 공간 문법을 포함해 어떤 CSS 색이든 쓸 수 있습니다. 항목의 합은 100을 넘어서는 안 됩니다. 분할 모드는 `status`를 무시하고 표시할 단일 값이 없으므로 명시적인 `label`만 표시됩니다. Rust에서는 Vue의 빈 배열과 똑같이 빈 벡터도 모드를 선택합니다.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```

## 접근성

- 트랙은 자체 ARIA 역할을 노출하지 않습니다: 숫자를 담은 바는 그 숫자를 텍스트로 말해야 합니다. 채움의 너비에 의존하지 말고 자신의 `label`("40 개 중 12 개") 과 함께 `showLabel`을 쓰십시오.
- 상태 잉크만 믿지 마십시오: 채움 색이 유일한 차이이므로 `done`과 `error`도 주변 문장이나 캡션에 서 말해야 합니다.
- 부정형 스윅은 진행도나 소요 시간에 대해 아무것도 말하지 않습니다 — 무엇이 실행 중인지 말하는 짧은 텍스트 한 줄과 짝을 지어 주십시오.
- 분할은 하나의 전체를 나눈 장식일 뿐입니다: 보조 기술은 블록 너비를 더할 수 없으므로 총량을 이름붙인 캡션을 바에 지정하십시오.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**속성** — `ProgressBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## 관련 컴포넌트

- [HkProgressRing](./progress-ring.md) — 같은 비율을 원형 호로 표현한 것으로, 배지와 간결한 타일에 쓰입니다.
- [HkSpinner](./spinner.md) — 측정 가능한 너비가 없는 작업을 위한 인라인 바쁘 표시입니다.
- [HkLoadingVeil](./loading-veil.md) — 페이지 전체가 기다릴 때 쓰는 차단형 오버레이입니다.
- [HkSkeleton](./skeleton.md) — 아직 로드 중인 내용의 플레이스홀더 형태입니다.
- [HkEmptyState](./empty-state.md) — 로드가 빈 채로 끝났을 때 영역이 보여 주는 것입니다.
