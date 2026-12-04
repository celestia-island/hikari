---
title: ShareBar 비율 막대
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar 비율 막대

`HkShareBar`는 가로 비율 막대입니다: 행 레이블, 너비가 `value / total`인 채움을 가진 트랙, 그리고 미리 포맷한 텍스트를 전달하지 않는 한 원시 값인 캡션이 있습니다. 사용량 테이블의 “Y 중 X” 행, 쿼터 패널, 또는 어떤 내역 목록 — “전체에서 이 줄은 얼마나 되는가”에 답하는 형태입니다.

- 백분율이 막대가 그리는 유일한 것입니다: 호스트가 지닌 숫자가 이미 비율일 때는 `percentOverride`가 이를 직접(0–100) 정하고, 그렇지 않으면 `value / total`이며, `total`이 양수가 아니면 0으로 읽습니다.
- 레이블과 상태를 갖춘 막대로 그린 한정된 수량은 [HkProgressBar](./progress-bar.md)입니다. 비율 막대는 언제나 어떤 비교의 한 줄입니다.
- 전체가 없는 단일 수치는 [HkRollingNumber](./rolling-number.md)나 [HkPrice](./price.md)에 속합니다. 막대는 이웃과 비교해 읽히도록 존재합니다.

## 임포트

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 형태는 비제어형이고 상태가 없습니다: 모든 숫자가 렌더링할 때마다 prop에서 도출되므로, `value`가 바뀌면 채움을 다시 렌더링할 뿐입니다. Rust 형태도 같은 prop에서 같은 기하 구조를 도출합니다.

## 전체에 대한 비율

`value`는 분자, `total`은 분모이고, 채움의 너비는 분수를 유지한 채 클램프된 백분율입니다(`1 / 3`은 `33.333…%`를 채우며, `33%`가 아닙니다) — 시트가 너비에 전환을 걸기 때문에, 반올림된 값은 눈에 띄게 채움과 캡션을 어긋나게 만들 것입니다. 캡션은 `toLocaleString()`을 거친 원시 `value`이므로 `8,231`의 자릿수 구분이 나타납니다.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## 캡션과 색

`caption`은 미리 포맷한 텍스트이며 원시 숫자보다 우선합니다 — `8,231` 대신 `41%`를 보여 줘야 하는 사용량 테이블이 원하는 동작입니다. `color`는 시트의 primary 대신 어떤 CSS 색으로든 채움을 칠합니다. 옵션을 두지 않으면 테마의 잉크가 유지됩니다. 둘 다 표시 전용입니다 — 안내는 항상 레이블과 소수점 한 자리 비율을 씁니다.

Rust 미러는 캡션의 폴백 숫자를 en-US 자릿수 구분 형태로 렌더링하는데, 이는 크레이트에 참조할 로케일 표가 없기 때문입니다. 로케일을 지정하지 않은 Vue 호스트도 같은 숫자를 인쇄합니다.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## 백분율 덮어쓰기

`percentOverride`는 나눗셈을 완전히 건너뛰고 0–100으로 클램프됩니다: 호스트가 이미 비율(`41.2`)을 지니고 있어서 원시 `value` / `total` 쌍이 막대가 그려야 할 숫자가 아닐 때 사용하십시오. 음수이거나 100을 넘는 덮어쓰기 값은 트랙 밖으로 그리는 대신 클램프됩니다.

Rust 미러는 옵트인 복사 경로(`on_copy`)로 막대를 확장합니다: 핸들러를 전달하면 행이 활성화 표면이 되어 클릭, Enter, Space에서 막대 자체의 접근 가능한 텍스트와 함께 발생합니다. Vue의 막대는 복사 동작을 소유하지 않으므로, 이 prop에는 Vue 대응물이 없습니다.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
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
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**속성** — `ShareBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 접근성

- 루트는 `aria-label="<label>: <share>%"`를 가진 `role="img"`이며 소수점 한 자리를 씁니다(`glm-5.2: 41.2%`). 따라서 막대는 세 개의 따로 떨어진 span이 아니라 하나의 수치로 안내됩니다.
- 행 레이블은 `title`을 가진 평범한 텍스트이므로, 잘린 레이블도 호버 시 읽을 수 있습니다. 캡션은 흐린, tabular 숫자 텍스트입니다.
- 표준 노드에서 포커스할 수 있는 것은 없고 어떤 이벤트도 발생하지 않으므로, 막대는 Tab 순서에 정지점을 추가하지 않습니다.
- Rust의 `on_copy` 확장은 role을 `button`으로 바꾸고 `tabindex="0"`을 추가합니다: 그러면 행이 Enter와 Space에 응답하며, 발생시키는 페이로드는 `aria-label`과 같은 문자열이므로 복사 계약이 안내 문구와 어긋날 수 없습니다. 행을 활성화할 수 있어야 하는 곳에서만 사용하십시오.
- 색은 장식입니다: 비율은 텍스트에 있으며, 채움만으로 전달되는 일은 없습니다.

## 관련 컴포넌트

- [HkRollingNumber](./rolling-number.md) — 값이 바뀌면 숫자가 롤링하는 라이브 판독값입니다.
- [HkPrice](./price.md) — 해당 통화의 정밀도로 포맷한 금액 하나입니다.
- [HkProgressBar](./progress-bar.md) — 자체 상태 의미를 갖춘, 레이블이 붙은 한정된 수량입니다.
- [Comment](./comment.md) — 내역 행 옆 텍스트를 위한 댓글 블록입니다.
