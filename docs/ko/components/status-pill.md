---
title: StatusPill 상태 필
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill 상태 필

`HkStatusPill`은 생존 상태를 가진 무엇이든을 위한 간결한 건강 표시기입니다: 허브 연결, 엣지 노드, 스테이션 같은 것입니다. 하나의 필이 색 점, 그 옆의 선택 사항인 단어, 선택 사항인 왕복 지연, 선택 사항인 버전을 담으며 — 그 외에는 아무것도 담지 않아서, 헤더, 테이블 셀, 노드 목록에 인라인으로 놓일 수 있습니다.

- 이 필은 “살아 있는가, 얼마나 멀리 있는가”에 답합니다. 건강 상태에 제목, 상태 줄, 뒤쪽 동작이 필요할 때 그 행은 [HkStatusRow](./status-row.md)입니다.
- 정중하게 안내해야 하는 상태는 필의 `role="status"`에 속하고, 실은 개수나 배지인 상태는 레이블에 속하며 이곳에 속하지 않습니다.
- 점만으로는 스크린 리더에 아무것도 말하지 않습니다: 상태가 중요할 때마다 필에 `label`을 주십시오.

## 임포트

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## 상태

네 가지 상태이며 기본값은 `unknown`입니다: `ok`(라이브 점이 맥동합니다), `warn`, `error`, `unknown`입니다. 상태는 루트에 붙는 순수한 CSS 수정자이므로 — 필은 자체 상태를 갖지 않습니다 — 점의 색, 맥동, 그리고 reduced-motion 옵트아웃이 모두 클래스에서 따라옵니다.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## 지연과 버전 판독값

`latencyMs`는 왕복 수치에 `ms` 단위를 붙여 덧붙이고, `version`은 서비스 버전을 덧붙입니다. 둘 다 존재할 때만 조건이 충족됩니다: `0`의 지연은 실제 판독값이므로 렌더링되고, 없는 지연은 아무것도 렌더링하지 않습니다. 빈 `label`이나 `version`도 span을 렌더링하지 않습니다.

단위는 i18n 표에서 옵니다(Vue 키 `hikari::statusPill.ms`, Rust 키 `components.hk.statusPill.ms`). 둘 다 선행 공백을 기본값으로 두어 숫자와 단위가 하나의 span을 공유합니다.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**속성** — `StatusPill`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## 접근성

- 루트는 `role="status"`를 가진 `span`이므로, 상태 변화는 장식이 아니라 라이브 영역 업데이트로 안내됩니다.
- 점은 `aria-hidden="true"`입니다. 접근 가능한 내용은 레이블, 지연, 버전 텍스트이며, 그 순서입니다.
- 레이블이 없는 필은 그 판독값들을 통해서만 무언가를 안내합니다. 상태 자체가 스크린 리더 사용자에게 중요할 때는 `label`을 전달하십시오 — 점의 색은 그들에게 제공되지 않습니다.
- `ok`의 맥동은 애니메이션일 뿐입니다: reduced-motion 미디어 쿼리가 이를 멈추고, 상태는 정적인 점과 레이블로 계속 읽을 수 있습니다.

## 관련 컴포넌트

- [HkStatusRow](./status-row.md) — 온전한 상태 카드 행입니다: 레일, 칩, 제목에 상태 줄을 더하고 선택 사항인 동작이 붙습니다.
- [HkIconChip](./icon-chip.md) — 행과 카드 안에서 쓰이는 장식용 선행 글리프입니다.
- [HkTagDotRow](./tag-dot-row.md) — 같은 간결한 인라인 발상이지만 판독값이 아니라 토글 컨트롤로서의 것입니다.
