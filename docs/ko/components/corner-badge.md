---
title: CornerBadge 모서리 배지
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge 모서리 배지

`HkCornerBadge`는 고정 표식입니다: 점, `N+` 상한이 있는 알림 개수, 또는 짧은 사용자 지정 레이블을 기본 슬롯에 있는 것의 모서리에 — 또는 옆에 — 놓습니다. 직접 만든 “트리거 위의 배지”들이 모두 수렴한 하나의 컴포넌트이며, 기본적으로 장식입니다: 기준 엘리먼트가 이미 드러내는 상태를 시각화할 뿐이고, `label` 프로퍼티를 줬을 때만 무언가를 알립니다.

- 슬롯은 **기준 엘리먼트**이지 레이블 텍스트가 아닙니다. 슬롯을 레이블 용도로도 쓰면 기준 엘리먼트 자식의 텍스트가 배지로 새어 들어갔고, 그것이 바로 이 컴포넌트가 없애는 버그입니다.
- 콘텐츠 흐름의 일부인 독립형 상태 알약에는 [Badge](./badge.md)를, 닫을 수 있는 엔터티 칩에는 [Tag](./tag.md)를 쓰세요.

## 임포트

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

Rust 미러는 `hikari_components::theme` 아래에 있습니다 — 이 페이지의 컴포넌트는 크레이트 루트가 아니라 크레이트의 테마 모듈에 있으므로, `use hikari_components::*;`로는 `CornerBadge`가 스코프에 들어오지 않고 그 모듈에서 이름을 임포트해야 합니다. `CornerBadgeVariant`와 `CornerBadgePlacement` 열거형도 같은 모듈에서 함께 따라오며, 아래의 각 예제는 예제가 단독으로 컴파일되기 때문에 그 임포트를 반복합니다.

`rsx!` 컴포넌트 블록은 경로가 아니라 식별자만 받으므로 `theme::CornerBadge { … }`는 파싱되지 않습니다. 임포트는 예제들이 쓰는 것과 같이 `rsx!` 앞에 오는 블록 범위 `use`여야 합니다.

Rust 형태는 평범한 함수 `CornerBadge(CornerBadgeProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고, 컴포넌트의 자식이 기준 엘리먼트입니다.

## 개수, 상한, 사용자 지정 텍스트

`count`는 숫자를 렌더링합니다. `0`은 `showZero`가 아니면 표식을 숨기며(알림 의미론), `max`를 넘는 개수는 `{max}+`로 렌더링되고, `max`와 같은 개수는 그대로의 숫자로 렌더링됩니다. 개수가 없으면 `text`가 레이블이며, 빈 문자열이면 표식을 숨깁니다. 개수 형태가 `text`보다 우선합니다.

표식 자체는 `label`이 주어지지 않는 한 `aria-hidden`이므로, 여기서 개수는 시각적 주장에 그칩니다: 호스트가 이름을 붙여 주기 전까지는 아무것도 알리지 않습니다.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## 점

`dot`은 텍스트가 전혀 없는 순수한 점 형태 — 신호등 표식 — 를 렌더링합니다. `dot`이 설정되면 텍스트 해석이 개수를 숨겼더라도 항상 표시되며, 그때 표식은 점 자체의 기하 구조를 유지합니다.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## 배치와 오프셋

여섯 가지 배치는 두 계열로 나뉩니다. `top-right`, `top-left`, `bottom-right`(기본값), `bottom-left`는 기준 엘리먼트를 **덮습니다**: 표식이 모서리에 중심을 두고 절반이 가장자리에 걸칩니다. `right`와 `left`는 표식을 기준 엘리먼트 옆의 래퍼 흐름에 수직 가운데 정렬로 두므로 기준 엘리먼트 자체의 박스와 텍스트를 절대 가리지 않습니다 — 버튼 그룹과 탭 트리거의 기본값입니다.

`offset`은 추가 여백을 픽셀 단위로 나타낸 수입니다. 모서리 배치에서는 표식을 모서리에서 밀어내고, 측면 배치에서는 공유 간격에 더해집니다. 기본값인 `0`은 “모서리에 붙어 있음”을 뜻하며, 이때는 사용자 지정 속성을 전혀 기록하지 않습니다.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**속성** — `CornerBadge`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## 접근성

- `label`이 없으면 표식은 `aria-hidden="true"` 장식이므로 완전히 건너뛰어집니다. 기준 엘리먼트가 이미 같은 내용을 말하고 있을 때는 이것이 맞는 동작입니다. 개수를 다른 어디에서도 알리지 않는다면 `label`을 넘기세요 — 그러면 표식이 그 `aria-label`을 가진 `role="img"`가 되며, 이것이 개수가 스크린 리더에 도달하는 유일한 경로입니다.
- 표식은 `pointer-events: none`을 설정하고 포커스를 받지 않으므로, 기준 엘리먼트에서 클릭이나 Tab 정지점을 빼앗는 일이 없습니다.
- 측면 배치(`right` / `left`)는 문서 순서상 기준 엘리먼트 뒤에 읽힙니다. 스타일시트는 `left`에서 DOM을 바꾸지 않고 기준 엘리먼트보다 앞으로 옮기므로, 레이블은 그 자체로 의미가 통하게 유지하세요.
- 레이블은 완전한 문구로 읽혀야 합니다 — “128”이 아니라 “읽지 않은 메시지 128개”처럼 적으세요. “128”은 주어 없는 맨 숫자로 알려집니다.

## 관련 컴포넌트

- [Badge](./badge.md) — 기준 엘리먼트의 모서리가 아니라 콘텐츠 흐름을 위한 독립형 톤 코드 레이블입니다.
- [Tag](./tag.md) — 닫을 수 있는 엔터티 칩입니다.
- [HkAvatar](./avatar.md) — 보통 이 표식을 얹는 둥근 신원 칩입니다.
