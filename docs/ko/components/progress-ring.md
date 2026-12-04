---
title: ProgressRing 진행 링
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing 진행 링

`HkProgressRing`은 원형 진행 호입니다: 선택적 중심을 두른 스트로크 링으로 픽셀 단위로 크기가 정해지고, `success` / `exception` 잉크, 선택적 배경 트랙, 중앙 백분율, 그리고 호출자가 중앙에 넣고 싶은 것을 위한 슬롯를 가집니다.

- 길이로 읽히는 비율 — 실제 단계가 있는 작업, 파일 전송, 저장 공간 분할 — 은 [HkProgressBar](./progress-bar.md)입니다. 그쪽에서는 눈으로 남은 트랙을 한눈에 판단합니다.
- 측정 가능한 비율이 없는 작업은 그릴 호가 없습니다: 0에서 멈춘 링 대신 [HkSpinner](./spinner.md)을 쓰십시오.

## 임포트

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 값, 크기, 변형

`value`는 0–100 백분율이고, 호출자가 이미 반올림한 숫자를 가지고 있으면 `pct`가 우선합니다. `size`는 바깥 지름(픽셀)이고 `strokeWidth`는 뚝의 두께이며, 기하학은 이 두 값으로 계산되므로 어떤 쌍이든 깔끔한 링을 그립니다. `variant`는 호의 색을 바꿉니다: `normal`(기본값), `success`, `exception`. `showTrack`은 배경 원을 그립니다. 링이 자체 다이얼 위에 놓일 때는 그것을 끄십시오.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## 중심

`showLabel`은 링 지름의 5분의 1 크기로 반올림한 백분율을 표시합니다. 기본 슬롯은 그것을 자신의 내용으로 대체합니다 — 전송이 끝났을 때 체크 글리프, 개수, 캡션 — 숫자만으로 링이 무엇을 측정하는지 말할 수 없을 때 쓰는 형태입니다. Rust 미러에서 그 슬롯는 `overlay` 엘리먼트 prop이고, overlay가 있으면 Vue와 똑같이 내장 레이블을 억제합니다.

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## 분할

`segments`는 단일 채움 대신 항목마다 호 하나를 그립니다: 각 값은 전체 링의 백분율이고, 호는 이리를 들어 배열되며, 이웃 호와는 절대 닿지 않도록 사이에 1% 간격이 파집니다. 값은 100%까지 남은 만큼으로 클램프되고, 아무것도 남지 않는 호는 건너뜁니다. 이 모드에서는 `value`, `pct`, `variant`가 무시되고 접근 가능한 총합은 분할의 합이 됩니다. 색은 인라인 `stroke`로 쓰이므로 `rgb(var(--x) / a)`가 해석됩니다.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```

## 접근성

- 루트는 `progressbar`입니다: `aria-valuenow`(백분율 또는 분할의 합)와 최솟값 0, 최대값 100을 내보내므로 링은 따로 캡션이 없어도 읽힐 수 있습니다.
- 호는 완전한 원에서 dash 오프셋으로 자른 것이므로 값은 어느 픽셀 크기에서도 확대와 인쇄에서 살아남습니다 — 링에서 숫자를 전달하는 데 색상만에 의존하는 곳은 없습니다.
- 분할 모드에서 총합은 소수 한 자리로 반올림되고 100으로 클램프되며, 호 자체는 개별적으로 알려지지 않습니다.
- 링은 상호작용하지 않습니다. 포커스도 키보드 입력도 받지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**속성** — `ProgressRing`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## 관련 컴포넌트

- [HkProgressBar](./progress-bar.md) — 같은 비율을 트랙으로, 분할과 캡션 줄을 포함해 표현한 것입니다.
- [HkSpinner](./spinner.md) — 링이 멈춘 것처럼 읽힐 자리에서 쓰는 무기한 바쁘 표시입니다.
- [HkSkeleton](./skeleton.md) — 링이 측정하는 대상의 플레이스홀더 형태입니다.
- [HkEmptyState](./empty-state.md) — 대기가 아무것도 없이 끝났을 때 보여 주는 패널입니다.
- [HkIconButton](./icon-button.md) — 링을 버튼 안에 두려는 경우의 아이콘 전용 트리거입니다.
