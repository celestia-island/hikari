---
title: LoadingVeil 로딩 베일
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil 로딩 베일

`HkLoadingVeil`은 차단형 대기입니다: 뷰포트 전체 위에 어두워지고 블러된 배경, 가운데의 스피너와 한 줄의 텍스트로 이루어지며, 작업이 끝날 때까지 모든 포인터 이벤트를 삼킨니다.

- 리스트, 카드, 폼 필드 안의 스피너는 [HkSpinner](./spinner.md)입니다 — 표면의 나머지는 계속 사용할 수 있으며, 이는 부분 재로딩에 알맞은 동작입니다.
- 답, 추소 버튼, 포커스 트랩이 필요한 대기는 대화 상자입니다. 베일은 그 중 어느 것도 소유하지 않습니다.
- 측정 가능한 비율이 있는 작업은 무조건의 스피너보다 [HkProgressBar](./progress-bar.md)나 [HkProgressRing](./progress-ring.md)로 읽을 때 더 좋습니다.

## 임포트

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## 칠과 차단

`active`가 전부입니다: `true`인 동안 베일은 토스트 대역을 포함해 모든 것 위에 칠해지고 모든 포인터 이벤트를 삼킨니다 — 두 번 탭, 스크롤, 아래 모든 것과의 상호작용이 모두 불가능합니다. `false`가 되면 베일은 트리에서 떨어집니다. 사용자에게 보이는 단일 작업의 기간에만 활성화하십시오. 요청보다 오래 살아있는 베일은 페이지를 잠긴 창으로 만듭니다.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## 레이블

`label`은 스피너 아래의 한 줄이며 호출자가 이미 현지화한 값입니다. 작업 이름을 묶어 주는 것 — "로그인 중", "내보냄 준비 중" — 이 메리 씀어진 대기와 목적을 가진 대기를 가르는 차이입니다. 레이블이 없어도 베일은 접근 가능한 이름("로딩")을 가지므로 알릴 수 있지만, 화면에 무엇이 일어나고 있는지 설명해 주는 것은 아무것도 없습니다.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```

## 접근성

- 루트는 `aria-live="polite"`를 가진 `status` 라이브 영역이므로, 베일이 나타날 때 레이블이 알려집니다 — 스피너 자체는 `aria-hidden`입니다.
- 베일은 모달이 아닙니다: 포커스를 가두지 않고, 스크롤을 잠그지 않으며, Escape로 닫히지도 않습니다. 대기 중에 도달하지 못해야 하는 것은 호출자가 비활성화하거나 제거해야 합니다. 베일은 포인터만 차단합니다.
- 레이블을 짧고 구체적으로 유지하십시오. 스크린 리더 사용자가 대기에 대해 듣는 유일한 정보입니다.
- 작업 종료는 다른 곳에서 알리십시오 — 베일을 치우는 것은 보는 사용자에게 알리지만, 보조 기술 사용자가 이 컴포넌트에서 받는 유일한 이벤트는 레이블이 트리에서 떨어지는 것입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**속성** — `LoadingVeil`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## 관련 컴포넌트

- [HkSpinner](./spinner.md) — 영역 단위의 비차단형 표시입니다.
- [HkProgressBar](./progress-bar.md) — 얼마나 진척되었는지 말할 수 있는 대기입니다.
- [HkSkeleton](./skeleton.md) — 데이터보다 레이아웃을 먼저 알 때 쓰는 플레이스홀더 형태입니다.
- [HkEmptyState](./empty-state.md) — 로드가 빈 채로 끝났을 때 표면이 보여 주는 것입니다.
- [HkModal](./modal.md) — 포커스와 Escape를 실제로 소유하는 대화 상자입니다.
