---
title: 카운트다운 숫자
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit 카운트다운 숫자

`HkCountdownDigit`은 한 칸짜리 롤링 카운트다운 셀입니다 — `5s`, `4s`, `3s` — 나가는 숫자는 위로 넘어가 사라지고 들어오는 숫자는 아래에서 밀려 들어옵니다. 값이 바뀔 때마다 플립 쌍을 다시 만들어 두 키프레임이 모두 처음부터 다시 시작하므로, 롤링이 다시 렌더링된 것이 아니라 한 번 딸깍 넘어간 것처럼 읽힙니다. 자기 완결적입니다: 두 키프레임이 컴포넌트 자체의 인라인 `<style>` 엘리먼트로 전달되므로, 스타일시트를 임포트하지 않고도 어디서든 동작합니다.

- 이것은 시계가 아니라 *한 셀*입니다: 완전한 `HH:MM:SS` 카운트다운은 이런 셀의 행이고, 숫자마다 셀 하나씩, 각자 값에 따라 구동됩니다. 마지막 셀을 제외한 나머지에 `unit={null}`을 넘기면 단위가 반복되지 않고 행 전체가 하나의 길이로 읽힙니다.
- 뒤따르는 `s` 단위는 0.75em 크기와 60% 불투명도로 칠해져서, 셀이 숫자와 경쟁하지 않으면서도 기간으로 읽힙니다.
- 남은 시간을 느끼는 것이 아니라 정확히 읽어야 할 때는 옆에 평문 판독값을 두세요 — 롤링은 호스트가 이미 아는 숫자 위의 장식입니다.

## 임포트

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## 정적 단계

셀은 `String(value)`를 렌더링합니다 — 정수, 평범한 소수, `0`. 아래 Vue 예제는 실제로 동작합니다: 1초에 한 번 5부터 세고 바뀔 때마다 롤링합니다. Rust 펜스는 같은 값들을 정지 행으로 렌더링하는데, 스냅샷은 한 프레임만 담아 0.3초 플립을 표현할 수 없기 때문입니다. 그 안의 각 셀은 정지 상태의 숫자를 보여 줍니다.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## 롤링의 한 프레임

한 프레임은 쌍입니다: 나가는 조각(`hk-flip-out`, 위로 애니메이션되어 빠져나감)과 들어오는 조각(`hk-flip-in`, `1ch` 창 안에서 절대 배치되고 아래에서 애니메이션됨)입니다. 첫 렌더링은 값을 자기 자신과 짝지으므로 아무것도 움직이지 않습니다. 값이 바뀌면 이전 레이블을 나가게 하고 슬롯 세대를 올리며, 같은 값이 반복되면 아무 일도 일어나지 않습니다. Rust 미러는 그 세대로 슬롯의 키를 잡으며, 이는 키 있는 자식 diff를 통해 표현된 Vue의 `:key` 증가입니다.

Rust에서는 플립 기억이 `instance_key`로 키를 잡은 스레드별 레지스트리에 있습니다. 미러에는 인스턴스별 컴포넌트 상태가 없어서 한 화면의 두 숫자는 서로 다른 두 키가 필요하기 때문입니다. 아래 Vue 예제는 실제로 동작합니다(누르면 값을 바꿔 롤링을 다시 시작). Rust 펜스는 서로 다른 키로 값을 렌더링하며, 게이트가 한 번만 렌더링하므로 정지 프레임을 보여 줍니다.

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**속성** — `CountdownDigit`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## 접근성

- 셀은 텍스트로 이루어진 `span`입니다: 숫자와 `s` 단위가 순서대로 모두 읽힙니다. 보조 기술에서 숨겨지는 것도, 정중히 알려지는 것도 없습니다 — 셀은 라이브 영역을 선언하지 않습니다.
- 매초 움직이는 카운트다운을 라이브 영역으로 감싸면 스크린 리더가 폭주하게 됩니다. 대신 *마감 시각*(셀 바깥의 한 문장)이나 굵직한 마일스톤만 알리고, 롤링 셀은 조용한 시각 피드백으로 남겨 두세요.
- 플립은 애니메이션일 뿐입니다. 애니메이션을 멈추는 독자(`prefers-reduced-motion`)도 정지 상태의 숫자를 보며, 그것은 모션이 끝나는 값과 같습니다.
- 미러는 언마운트 훅 없이 스레드 수명 동안 플립 기억을 유지하므로, 다시 마운트된 인스턴스는 새 슬롯을 시작하지 않고 기존 슬롯을 재사용합니다. 독자에게는 보이지 않지만, 한 화면의 두 셀이 `instance_key`를 공유하면 안 되는 이유가 바로 이것입니다.

## 관련 컴포넌트

- [HkDateTag](./date-tag.md) — 움직이는 기간이 아니라 활성 로케일에 맞춰 형식화된 고정 시점입니다.
- [HkStatusPill](./status-pill.md) — 남은 초보다 서비스 상태가 더 중요할 때 카운트다운 옆에 두는 간결한 판독값입니다.
- [HkSpinner](./spinner.md) — 셀 숫자가 없을 때 쓰는 무기한 대기 지표입니다.
