---
title: 화면 식별 호스트
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost 화면 식별 호스트

`HkScreenIdentifyHost`는 “이 화면은 어느 것인가?”에 답하는 접착제입니다: 창마다 한 번 마운트하면 앱의 어느 부분이든 큰 번호 카드를 요청해 몇 초 동안 화면 모서리에서 모든 것 위에 깜빡이게 할 수 있습니다. 번호 부여도 트랜스포트도 소유하지 않습니다 — 화면이 서로를 어떻게 찾고 각자 어떤 번호를 가질지는 앱이 결정하며, hikari는 유지 시간, 카운트다운, 레이어, 카드를 소유합니다.

- 셸 크롬 옆에 한 번만 마운트하십시오 — 페이지마다, 라우트마다가 아닙니다. 두 번째 호스트는 두 번째 카드를 렌더링합니다.
- 그리는 카드는 `HkScreenIdentifyCard`이며 프레젠테이션용이므로, 호출 지점이 이미 페이로드와 레이어를 소유하면 직접 마운트할 수 있습니다. 깜빡임은 이 컴포넌트가 아니라 screen-identify 컨텍스트를 통해 어디서든 트리거하십시오.
- 카드가 놓이는 레이어는 `AmbientLayer`가 소유하는 같은 띠인 주변 HUD이며, 호스트는 모서리 외에는 레이어에 대해 아무것도 고르지 않습니다.

## 임포트

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

Vue 쪽은 배럴의 실제 컴포넌트에 더해 상태 절반의 세 조각입니다 — 반응형 접근에는 `useScreenIdentify`, 어느 모듈이든 호출할 수 있는 명령형 호출에는 `showScreenIdentify` / `dismissScreenIdentify`입니다. Rust 쪽은 종류부터 다릅니다: `ScreenIdentifyHost`와 `ScreenIdentifyCard`는 크레이트 루트 컴포넌트이고(`theme::` 경로가 필요 없음), 상태 절반은 자유 함수들 — `show_screen_identify`, `dismiss_screen_identify`, `use_screen_identify` — 이며, 모듈 싱글턴이 아니라 `thread_local!` 시그널로 뒷받침됩니다. 한 페이지가 곧 한 창이기 때문입니다.

펜스를 쓰기 전에 알아야 할 한 가지: 호스트는 렌더링 시점에 그 시그널을 읽으므로, 그대로 둔 페이지는 **아무것도** 렌더링하지 않습니다. 정적 예제도 페이로드를 담아 `ScreenIdentifyCard`를 직접 마운트하면 카드를 시연할 수 있으며, 아래 두 번째 섹션이 그것을 합니다.

## 한 번 마운트하기, 그리고 연결하는 두 절반

호스트의 역할 전체는 렌더링에서 한 줄입니다: 상태가 활성이 아니면 빈 vnode를 반환하고, 그렇지 않으면 `AmbientLayer` 안에 `ScreenIdentifyCard`를 렌더링합니다. 정책은 아무것도 결정하지 않습니다 — 트랜스포트도, 번호 부여도, 앱 규칙도 없습니다.

`placement`는 카드가 놓이는 모서리입니다: `bottom-left`(기본 자리), `bottom-right`, `top-left`, `top-right`입니다. 값은 *논리적*이므로 오른쪽에서 왼쪽으로 읽는 로케일에서는 좌/우 쌍이 뒤집히고 위/아래 가장자리는 그대로입니다 — “bottom-left”는 물리적 모서리가 아니라 읽기가 시작되는 모서리를 뜻합니다. `label`은 카드로 전달되는 접근 가능한 이름 오버라이드입니다. 설정하지 않으면 카드가 번호와 선택적 화면 이름으로 자체 현지화 이름을 구성합니다.

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

새 프로세스에서는 진행 중인 깜빡임이 없으므로 카드가 비어 있게 렌더링됩니다 — 그것이 올바른 정지 상태이며, 깨진 예제가 아닙니다. 계약의 모든 분기(idle → show → tick → dismiss)는 `ScreenIdentifyState` 위의 순수 함수이므로, 호스트는 브라우저 없이도 자체 배선을 단위 테스트할 수 있습니다.

## 페이로드: 번호, 이름, 유지 시간

요청은 플리트 전체의 `number`(Rust 쪽에서는 문자열입니다 — Vue는 숫자나 문자열을 받아 어느 쪽이든 출력합니다), 번호 아래 줄에 표시할 선택적이고 안정적인 `name`, 선택적 `duration_ms`를 싣습니다. `None`은 3초의 기본 유지 시간을 취하고, `Some(0)`은 닫힐 때까지 카드를 열어 둡니다 — 카드가 깜빡임이 아니라 확인 프롬프트일 때 호스트가 원하는 “카운트다운 없음, 내가 직접 닫겠다” 모드입니다.

유지 시간은 공유 롤링 숫자로 **정수 초** 단위로 출력되므로 9초를 넘는 값은 십의 자리가 잘립니다: identify는 흘깃 보기용이며, 서식기는 한 자리 나머지를 가정합니다. 깜빡임이 진행 중일 때 두 번째 `show`가 와도 기존 마감 시간을 연장하지 않고, 새 페이로드로 깜빡임을 다시 시작하며 세대 카운터를 올리므로, 진행 중인 타이머 체인이 불일치를 알아차리고 새 타이머와 다투지 않고 멈춥니다.

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## 카드 자체, 그리고 호스트가 실어 나르는 런타임

`HkScreenIdentifyCard`는 모든 호스트가 공유하는 시각 문법입니다: 고정된 밝은 표면과 검은 숫자를 가진, 뷰포트에 맞춰 크기가 제한된 큰 정사각형이라 방 건너편에서도 표시가 읽히고 모든 테마에서 같아 보입니다. 숫자가 유일하게 큰 요소이며, 선택적 화면 이름과 롤링 카운트다운은 모서리 배지입니다. `seconds_left`가 0보다 크면 카운트다운이 마운트되고 0이면 배지가 완전히 숨겨집니다. `placement`와 `label`은 호스트에서와 정확히 똑같이 동작합니다. 호스트가 그저 전달하기 때문입니다.

**[D]** 상태 절반은 미러가 Vue에서 벗어나는 곳이며, Rust 호스트가 대응해야 하는 것은 바로 그 차이들입니다. Vue는 `setTimeout` + `setInterval`을 예약하는 반면, tairitsu에는 컴포넌트 범위 타이머 훅이 없으므로 미러는 세대 카운터를 통해 `platform::set_timeout` 체인 하나를 예약하고, 마감을 넘어서는 그 틱이 깜빡임을 끝냅니다. Vue의 결함 두 가지는 미러링되지 않고 수정되었습니다: 틱이 유지 타임아웃을 지우고 깜빡임을 영원히 활성 상태로 남길 수 있었고, 틱이 한 프레임 일찍 0 나머지를 그릴 수 있었습니다. 열어 두는 깜빡임(`duration_ms: 0`)은 두 구현 모두에서 체인을 예약하지 않습니다. 접근 가능한 이름은 Vue의 i18n 컨텍스트가 아니라 `hikari-i18n` 키로 구성되며, 미러는 `screen_identify_host_content`를 호스트의 결정 전체를 담은 순수 함수로 노출합니다 — idle이면 아무것도 렌더링하지 않고, 활성이면 주변 레이어에 카드를 렌더링합니다.

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

이것은 깜빡임이 진행 중일 때 호스트가 그리는 카드입니다: 숫자, 그 아래의 안정적인 이름, 배지의 3초입니다. `countdown_key`는 공유 플립 레지스트리를 위한 미러 전용 정체성입니다 — 호스트가 번호와 깜빡임 세대를 합성하므로 같은 번호의 재깜빡임이 정지 슬롯에서 시작합니다. 빈 값은 여기에서처럼 번호만으로 폴백합니다.

카드 아래의 주변 레이어가 표시를 살아남게 합니다: HUD 띠를 타는데, 그 띠는 모달 배경을 포함한 모든 팝업 위에 그려지고 자체 포인터 이벤트를 꺼 두므로 카드가 클릭을 가로막는 일이 없습니다. 카드는 `role="status"`와 접근 가능한 이름을 가지며, 레이어는 의도적으로 레이블을 갖지 않습니다. 장식용 호스트를 위한 두 번째 랜드마크는 소음만 더하기 때문입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**속성** — `ScreenIdentifyHost`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## 접근성

- 카드는 `role="status"`이고 `aria-label`은 숫자와 선택적 이름 — “Screen 3” 또는 “Screen 3, Studio left” — 으로, 또는 명시적 `label` prop이 넘어오면 그 값으로 구성됩니다. 숫자 span과 이름 span은 그 이름 붙은 상태 영역 안의 일반 텍스트입니다.
- 카운트다운 배지는 `aria-hidden`입니다: 초는 시각적 템포 신호일 뿐 스크린 리더가 필요로 하는 정보가 아니며, 상태 영역에서 변하는 숫자를 안내하는 것은 소음이 됩니다. 따라서 유지 시간은 읽히는 것이 아니라 느껴지는 것입니다.
- 카드 위의 어떤 것도 포커스 가능하지 않고 그 위의 주변 레이어는 포인터에 무반응이므로, 깜빡임은 포커스를 가로채지도 누름을 막지도 않습니다. `dismissScreenIdentify`가 버튼이 아니라 프로그램 경로로 존재하는 이유입니다.
- idle일 때 호스트가 아무것도 렌더링하지 않으므로, 상태 영역은 깜빡임이 진행 중일 때만 접근성 트리에 나타납니다 — `role="status"` 노드가 가져야 할 정중한 안내 동작이며, 영구적인 빈 영역이 아닙니다.
- 배치 값은 논리적이므로 오른쪽에서 왼쪽으로 읽는 로케일에서 뒤집히고, 위/아래 가장자리는 움직이지 않습니다. 같은 모서리 근처에 다른 크롬을 배치하는 호스트도 같은 논리 자리를 써야 합니다.

## 관련 컴포넌트

- [AmbientLayer](./ambient-layer.md) — 호스트가 카드를 놓는 HUD 띠이며, 모달 배경을 포함한 모든 팝업 위에 그리는 일을 소유하는 컴포넌트입니다.
