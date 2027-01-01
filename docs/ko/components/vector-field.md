---
title: 벡터 필드
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField`는 실제 임베딩 벡터 하나를 비교 가능한 그림으로 바꿉니다. 모든 차원이 구 또는 정육면체 안의 점이 되고, 고정된 직교 투영이 그 모양을 canvas 2D 플롯에 비춥니다.

양수, 음수, 영 값은 각각 다른 테마 잉크를 쓰고 점의 크기와 불투명도는 `|value| / max|value|`에 따라 여덟 단계로 나뉘므로, 768·1024·3072차원 행이 한눈에 달라 보입니다.

- 플롯 아래 캡션은 `model` 속성과 차원 수로 만들어지며(`"DeepSeek Embedding · 768 dims"`처럼 로케일 템플릿을 사용), 원본 임베딩을 라벨과 분리합니다.
- 차원 수와 `shape`가 같으면 배치는 결정적입니다. 난수도 지어낸 값도 없으므로 같은 벡터는 항상 같은 필드를 그립니다.
- `null`과 `[]`는 빈 상태(로컬라이즈된 빈 상태 문구와 점선 윤곽)를 그리고, `NaN`이나 무한대 항목은 건너뛰며 통계에 포함하지 않습니다.

## 가져오기

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

이 컴포넌트는 Vue 전용(Rust 대응 없음)이며, 같은 패키지 진입점이 순수 헬퍼 `vectorFieldStats`, `vectorFieldPoints`, `vectorFieldFrame`과 별칭 `HVectorField`도 내보냅니다.

## 필드가 그려지는 방식

구는 `n`개 차원 중 `i`번째를 구면 Fibonacci 격자(Vogel 1979의 황금각 나선, Roberts 2018)에 놓고, 정육면체는 이를 밑이 2, 3, 5인 3D Halton 수열(Halton 1960)에 놓습니다. 두 뷰는 고정된 직교 투영(요 45°, 이어서 피치 `atan(1 / sqrt(2))`)을 공유해 정육면체를 구와 같은 단위 원판에 맞춥니다.

- 값은 점의 위치를 옮기지 않고 부호(음수·영·양수 잉크)와 여덟 단계 크기 사다리로 표현되므로, 강한 차원이 약한 차원 위에서 읽힙니다.
- 표의 행에서는 `size={40}`과 `:show-caption="false"`로 `HkVectorField` 하나를 붙이고, 상세 패널에서는 더 큰 `size`와 기본 캡션을 쓸 수 있습니다.
- canvas는 `--hk-vector-field-ink-positive`, `--hk-vector-field-ink-negative`, `--hk-vector-field-ink-zero`, `--hk-vector-field-ink-frame`을 읽으므로, 하드코딩 색 없이 밝은/어두운 테마를 따릅니다.

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

`vector={null}` 또는 `vector={[]}`를 넘기면 로컬라이즈된 빈 상태 캡션과 점선 윤곽이 나오고 `canvas` 요소는 생기지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## 접근성

- 플롯은 `role="img"`이며, `ariaLabel`이 있으면 그것을, 없으면 차원 수·최소·최대·평균·L2 노름의 로컬라이즈된 요약을 접근 가능한 이름으로 씁니다.
- 캡션과 요약은 hikari의 열한 로케일 `hikari::vectorField.*` 키에서 나옵니다. 호스트는 `ariaLabel`로 플롯 이름을 덮어쓰고 `formatValue`로 요약 숫자를 포맷할 수 있습니다.
- canvas 자체는 `aria-hidden="true"`이며, 빈 상태에서는 플롯의 접근 가능한 이름이 이미 빈 상태를 말하므로 캡션도 보조 기술에서 숨깁니다.
- 한 행의 모든 차원이 canvas 하나를 공유하므로 수십 행 × 수백~수천 차원도 차원당 DOM 노드를 늘리지 않습니다. `ResizeObserver`와 리스너 정리는 다시 그리기를 보이는 배치 안에 묶어 둡니다.

## 관련 컴포넌트

- [CalendarHeatmap](./calendar-heatmap.md)은 시간에 따른 값 격자를 보여 줍니다. 벡터 필드는 같은 생각을 한 벡터의 차원에 적용한 것입니다.
- [GaugeRing](./gauge-ring.md)은 이 컴포넌트가 텍스트 요약으로 보여 주는 통계를 위한 간결한 단일 값 표시입니다.
