---
title: Skeleton 스켈레톤
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton 스켈레톤

`HkSkeleton`은 반짝이며 흐르는 플레이스홀더 블록입니다: 콘텐츠가 들어올 자리에 알맞은 크기의 둥근 막대를 세워 두어, 데이터가 도착할 때 레이아웃이 튀지 않고 형태를 유지하게 합니다.

- 사이 간격이 한 단계인 행 묶음 전체는 [HkSkeletonList](./skeleton-list.md)입니다. 이는 Vue 전용이며 이 원자를 조합합니다.
- 저장, 로그인, 이동처럼 형태가 알려지지 않은 대기는 [HkSpinner](./spinner.md)입니다. 스켈레톤은 답의 형태가 이미 알려져 있을 때만 의미가 있습니다.
- 로딩이 아무것도 없이 끝나면 플레이스홀더는 빈 영역이 아니라 [HkEmptyState](./empty-state.md)로 교체됩니다.

## 임포트

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 너비, 높이, 반경

`width`와 `height`는 CSS 길이이므로, 카드 위 텍스트 한 줄은 너비 `100%`에 높이 `16px`이고 전형적인 아바타는 원형 반경을 가진 정사각형입니다. `radius`는 모서리 처리를 정합니다 — 원에는 `"50%"`를 전달하거나, 시트가 아는 어떤 토큰이든 전달하십시오. `animated`(기본적으로 켜짐)는 반짝임 스윕을 실행합니다. 이를 끄면 정지된 블록이 되며, 자주 다시 로드되는 영역에는 이쪽이 더 차분한 선택입니다.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## 톤

`tone`은 블록의 잉크를 고릅니다: `primary`(기본값) 또는 `muted`로, 이미 틴트가 깔린 표면 위에 플레이스홀더가 놓일 때 쓰는 더 조용한 회색입니다. 두 톤 모두 반짝이며, 바뀌는 것은 정지 상태의 색뿐입니다.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## Rust 미러의 행

Rust 미러는 Vue에 없는 편의 기능을 하나 더 유지합니다: `rows`는 시트 자체의 리스트 컨테이너 안에 N개의 쌓인 줄을 렌더링하며, 마지막 행을 제외한 모든 행이 전체 폭이고, 마지막 행은 블록이 단단한 막대가 아니라 텍스트처럼 읽히도록 60%를 차지합니다. `rows`가 하나(또는 없음)이면 정확히 Vue 원자입니다 — 아래 API 주석을 참조하시고, Vue 쪽에서는 [HkSkeletonList](./skeleton-list.md)를 선호하십시오.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```

## 접근성

- 모든 블록은 `aria-hidden`입니다: 플레이스홀더는 장식이며, 스크린 리더가 빈 div 더미를 안내해서는 안 됩니다.
- 대기 상태는 대신 컨테이너에서 안내하십시오 — 로딩 중인 영역에 `aria-busy="true"`를 설정하고, 데이터가 도착하면 해제하십시오.
- 반짝임은 스타일시트 애니메이션입니다. 인스턴스별로 멈출 수 있는 prop은 `animated={false}` 외에는 없습니다. 움직임이 방해가 될 곳에서는 이 정지 변형을 제공하십시오.
- 블록의 크기는 실제 콘텐츠의 치수에서 정하십시오. 로드 시 레이아웃을 바꾸는 플레이스홀더는 플레이스홀더가 없는 것보다 나쁩니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**속성** — `Skeleton`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## 관련 컴포넌트

- [HkSkeletonList](./skeleton-list.md) — 하나의 간격과 하나의 톤으로 된, 이 블록들의 묶음입니다.
- [HkSpinner](./spinner.md) — 형태를 알 수 없는 대기를 위한 바쁨 표시기입니다.
- [HkEmptyState](./empty-state.md) — 아무것도 없이 끝난 로딩을 위한 패널입니다.
- [HkProgressBar](./progress-bar.md) — 트랙으로 보여 주는 측정 가능한 대기입니다.
