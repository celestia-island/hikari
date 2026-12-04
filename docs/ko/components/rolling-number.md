---
title: RollingNumber 롤링 숫자
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber 롤링 숫자

`HkRollingNumber`는 값을 문자마다 하나의 셀로 렌더링하며, 숫자가 바뀌면 이전 숫자는 위로 미끄러져 나가고 새 숫자가 미끄러져 들어옵니다 — 순수한 CSS 키프레임이며, 카운터도, 의존성도 없습니다. 사용자가 바라보는 동안 움직이는 수치의 표시 장치입니다: 라이브 토큰 수, 타이머, 크레딧 잔액 같은 것입니다. 변경되지 않은 ASCII 숫자가 아닌 모든 문자는 제자리에 평범한 문자로 남으므로, `1,234.56`은 구분 기호를 그대로 유지하고 실제로 움직인 숫자만 롤링합니다.

- 값은 숫자가 아니라 문자 단위로 잘립니다: 길이가 바뀌면 셀 목록이 재구성되고 아무것도 애니메이션되지 않으며, 바뀐 `,`, `.`, `-`는 제자리에서 교체됩니다. 오직 `/^[0-9]$/`만 롤링합니다.
- 절대 변하지 않는 수치는 평범한 텍스트입니다. 열 안에서 자릿수를 정확히 맞춰야 하는 수치는 [HkPrice](./price.md)의 `tabular-nums`입니다.
- 애니메이션은 장식입니다: `prefers-reduced-motion` 아래에서는 롤링이 꺼지고 새 숫자가 정지 상태로 나타나며, 이는 같은 최종 상태입니다.

## 임포트

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 형태는 제어형입니다: `value`(`number | string`, 필수)를 전달하고 수치가 바뀌면 다시 렌더링하십시오. Rust 형태는 같은 문자 단위 상태 기계를 정지 화면으로 옮긴 것으로, 전달받은 값을 그대로 렌더링하므로 아래 예제는 정적인 판독값을 보여 줍니다.

## 문자와 셀

모든 문자가 저마다의 셀이므로, 컴포넌트는 숫자가 어디에 있는지 절대 추측하지 않습니다. 금액 수치는 자릿수 구분 쉼표와 소수점을 평범한 셀로 유지하고, 시계는 콜론을 유지하며, 백분율은 부호를 유지합니다. 롤링할 수 있는 셀은 숫자뿐입니다.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## 무엇이 롤링하는가

애니메이션을 결정하는 두 규칙이 있으며, 둘 다 문자 단위 분할에서 나옵니다. 문자의 개수가 바뀌면 — `9`에서 `10`, `99`에서 `100` — 셀 목록이 재구성되고 아무것도 애니메이션되지 않습니다. “같은” 숫자를 담고 있다고 할 수 있는 위치가 없기 때문입니다. 개수가 그대로라면 문자가 바뀐 모든 위치가 이전 숫자와 새 숫자를 담은 롤링 슬롯이 되고, 바뀌지 않은 위치는 정지 상태로 남습니다.

그다음 롤링이 확정됩니다: 키프레임이 `forwards`로 선언되므로, 확정된 셀이 놓였을 자리에 새 숫자가 이미 정지 DOM에 보이고, 다음 렌더링에서 평범한 문자 셀을 내보냅니다. 350 ms 폴백은 `animationend`가 결코 발생하지 않는 롤링을 확정합니다 — 전역 애니메이션 스위치가 키프레임을 0%에 세워 두므로, 그것이 없으면 이전 숫자가 영원히 보이는 상태로 남습니다.

애니메이션은 정지 스냅샷에 도달할 수 없으므로, 아래 Rust 예제는 확정된 판독값을 렌더링합니다. 브라우저에서는 같은 두 수치가 서로 다른 위치에서 롤링합니다.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## 인스턴스 키

Rust 미러는 렌더링 바깥에서 각 셀의 이전 문자를 `instance_key`를 키로 추적합니다. 키가 없으면 모든 키 없는 인스턴스가 하나의 슬롯을 공유하므로, 서로 다른 값을 렌더링하는 두 롤링 숫자가 롤링이 진행되는 동안 잠시 서로의 이전 숫자를 보여 줄 수 있습니다. 그런 일이 일어날 수 있으면 수치마다 구별되는 키를 전달하십시오. 이 키는 미러 전용입니다: Vue의 상태는 컴포넌트 인스턴스별이므로 prop이 필요하지 않습니다.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**속성** — `RollingNumber`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## 접근성

- 루트는 숫자를 텍스트로 담은 평범한 `<span>`이므로, 보조 기술은 값을 문자마다 하나씩이 아니라 하나의 문자열(`1,234.56`)로 읽습니다. DOM에서 포커스할 수 있는 것은 없고, 컴포넌트는 이벤트도 발생시키지 않습니다.
- 롤링은 장식일 뿐입니다: 애니메이션이 드러내는 상태는 DOM에 없고, 확정된 셀은 롤링이 끝나는 바로 그 문자를 담습니다.
- `prefers-reduced-motion: reduce`는 키프레임을 끄며, 같은 확정 경로가 적용되므로 어느 쪽이든 새 숫자는 화면에 나타납니다.
- 주변 텍스트(캡션, 테이블 헤더)로 수치에 레이블을 주십시오 — 컴포넌트는 스스로 아무것도 이름붙이지 않습니다.

## 관련 컴포넌트

- [HkPrice](./price.md) — tabular 숫자와 선택 사항인 기준 환산을 갖춘 금액 표시 원자입니다.
- [HkShareBar](./share-bar.md) — “Y 중 X” 내역을 위한 비율 막대입니다.
- [Comment](./comment.md) — 수치 주변의 텍스트를 위한 스레드형 댓글 블록입니다.
- [HkProgressBar](./progress-bar.md) — 숫자가 아니라 막대로 그린, 범위가 정해진 비율입니다.
- [HkSpinner](./spinner.md) — 숫자가 아직 보여 줄 것이 없을 때의 “아직 작업 중” 표시기입니다.
