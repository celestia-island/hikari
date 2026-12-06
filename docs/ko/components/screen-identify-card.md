---
title: 화면 식별 카드
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard 화면 식별 카드

`HkScreenIdentifyCard`는 “이 화면은 어느 것인가?”에 답하는 큰 번호 카드입니다 — 검은 숫자가 든 큰 정사각형 하나, 그 아래의 선택적 화면 이름, 그리고 모서리의 롤링 카운트다운 배지로 구성됩니다. 호스트([ScreenIdentifyHost](./screen-identify.md))가 주변 HUD 레이어에 마운트하는 screen-identify 계열에 속하며, 카드 자체는 프레젠테이션용으로 넘겨받은 것만 그립니다.

- 호출 지점이 호스트가 보통 제공하는 두 절반 — 페이로드·카운트다운 상태와 카드가 놓이는 레이어 — 을 이미 소유할 때만 직접 마운트하십시오. 그렇지 않으면 호스트를 한 번 마운트하고 screen-identify 컨텍스트를 통해 깜빡임을 트리거하십시오.
- 카드는 의도적으로 테마에 영향받지 않습니다: 고정된 밝은 표면과 검은 숫자라 디스플레이 벽에 붙여도 모든 테마에서 같게 읽히고 방 건너편에서도 알아볼 수 있습니다.
- 연결을 말하는 작은 상태 필은 화면 정체성이 아니라 `StatusPill`입니다 — 다른 계열이고 다른 역할입니다.

## 임포트

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard`는 Vue 배럴에서 카드의 기본 내보내기이며(`ScreenIdentifyPlacement` 타입도 함께), 호스트가 같은 모듈을 다시 내보냅니다. Rust 쪽에서는 `ScreenIdentifyCard`와 `ScreenIdentifyCardProps`가 모두 **크레이트 루트**입니다 — `theme::` 경로도, 추가 임포트도 필요 없습니다. 카드의 props가 프렐루드되어 있기 때문입니다. 이 배치의 다른 `theme::` 미러와 달리 `rsx!` 블록 표기도 이 컴포넌트에서는 동작합니다:

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

여기 예제들은 카드를 크기가 지정된 컨테이너로 감싸기 때문에 명시적 호출 형태(`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`)를 씁니다. 호출 형태는 헬퍼의 반환 타입을 분명하게 유지합니다.

## 숫자, 이름, 레이블

`number`는 필수이며 카드가 외치는 값입니다: 관례상 플리트 전체에서 1부터 시작하는 화면 번호이지만 어떤 짧은 레이블이든 됩니다. Rust 미러는 이를 `String`으로 받습니다. 카드가 출력만 하기 때문입니다 — Vue는 숫자나 문자열을 받아 어느 쪽이든 같은 방식으로 출력합니다. `name`은 그 아래에 출력되는 안정적인 화면 이름(창 레이블, 방 이름, 사용자 호칭)이며, 비어 있거나 없으면 그 줄은 렌더링되지 않습니다.

`label`은 구성된 접근 가능한 이름을 오버라이드합니다. 설정하지 않으면 카드가 숫자와, 있을 경우 이름으로 이름을 구성합니다: 현지화된 “Screen {number}” 또는 “Screen {number}, {name}” 문장입니다. 다른 어순의 로케일처럼 다른 문구를 원하는 호스트는 문장의 스타일을 바꾸지 말고 `label`을 넘겨야 합니다.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

같은 카드의 세 가지 형태입니다: 숫자만, 숫자와 이름, 그리고 구성된 문장이 화면을 어색하게 명명할 경우를 위한 명시적 레이블입니다. 가운데 카드의 이름 줄은 기계 앞에 서 있는 사람에게 숫자를 읽히게 하고, 숫자는 방 건너편에서 읽히게 합니다.

## 카운트다운 배지와 모서리

`secondsLeft`(Vue) / `seconds_left`(미러)가 카운트다운 계약의 전부입니다: 0보다 크면 모서리에 롤링 숫자 배지가 마운트되고, 0이거나 없으면 완전히 숨겨집니다. 유지 시간 자체를 위한 prop은 없습니다 — 카드는 타이머를 소유하지 않고 상태 절반이 계산한 숫자를 렌더링할 뿐입니다. 덕분에 카드는 정적 스냅샷에서도 쓸 수 있고, 타이밍을 브라우저 없이 테스트할 수 있습니다.

`placement`는 카드를 배치합니다: `bottom-left`(기본값), `bottom-right`, `top-left`, `top-right`입니다. 값은 물리적이 아니라 논리적이므로 오른쪽에서 왼쪽으로 읽는 로케일에서 좌/우 쌍이 뒤집히고 위/아래 가장자리는 제자리에 남습니다. 시트는 가로 쌍에 `inset-inline-*`을, 세로 쌍에 `top` / `bottom`을 키로 씁니다. Rust 쪽의 `countdown_key`는 미러 전용 prop입니다: 공유 플립 레지스트리가 키를 잡는 정체성이라 같은 번호의 재깜빡임이 이전 깜빡임에서 내려오는 애니메이션 없이 정지 슬롯에서 숫자를 시작합니다. 빈 값은 숫자만으로 폴백합니다.

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

네 모서리 중 둘, 각각 2초가 남은 상태입니다. 각 카드가 지니는 `data-placement` 속성이 시트가 모서리 기하를 키 잡는 근거이므로, 값과 보이는 위치가 어긋날 수 없습니다.

## 계약상 프레젠테이션용, 그리고 호스트의 역할

카드는 아무것도 소유하지 않습니다: 넘겨받은 숫자, 이름, 초를 그리고 반환합니다. identify가 identify처럼 *느껴지게* 하는 모든 것 — 유지 시간, 틱, 자동 닫기, 두 번째 요청에서의 재시작, 카드를 창 위에 유지하는 레이어 — 은 상태 절반과 호스트에 속합니다. 이 분리가 같은 카드를 정적 문서 미리보기, 테스트, 라이브 앱에서 행동 분기 없이 쓸 수 있게 하는 이유입니다.

**[D]** 미러는 카운트다운을 크레이트 자체의 숫자 컴포넌트를 거쳐 전달하므로 생성된 DOM에 같은 방식으로 이름을 붙입니다. 재현할 수 없는 것은 Vue가 공짜로 얻는 재마운트이며, 바로 그것이 `countdown_key`가 존재하는 이유입니다. 접근 가능한 레이블은 `hikari-i18n` 키(`components.hk.screenIdentify.label` / `labelNamed`)로 구성되며 Vue가 하는 것과 같은 `{number}` / `{name}` 치환을 씁니다. 비어 있지 않은 `label`은 두 구현 모두에서 우선합니다.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

0초 카드는 열어 둔 상태(요청의 `duration_ms: 0`)이며, 카운트다운할 유지 시간이 없으므로 배지가 없고 호스트가 닫을 때까지 카드가 남습니다. 두 구현 모두 정확히 이렇게 렌더링합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**속성** — `ScreenIdentifyCard`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## 접근성

- 카드는 `role="status"`이며 구성된 문장 — “Screen 7” 또는 “Screen 7, Studio left” — 또는 명시적 `label`로 명명됩니다. `role="status"`는 정중한 라이브 영역이므로 숫자는 무언가에 포커스되었을 때만이 아니라 카드가 나타날 때 안내됩니다.
- 카운트다운 배지는 `aria-hidden` span 안에 있습니다: 매 틱 변하는데, 째깍거리는 숫자를 안내하면 중요한 유일한 안내를 묻어 버리기 때문입니다. 유지 시간은 읽히는 것이 아니라 느껴지도록 한 것입니다.
- 카드는 포커스 가능한 엘리먼트와 클릭 대상을 노출하지 않습니다. 사라지기를 원하는 사용자는 유지 시간이 끝나거나 호스트의 `dismissScreenIdentify`에 의존합니다. Tab으로 이동할 닫기 버튼은 의도적으로 없습니다.
- 이름 줄은 이름 붙은 영역 안의 일반 텍스트이지 두 번째 이름이 아니므로, 스크린 리더는 숫자에 이어 이름 없는 조각이 아니라 문장 하나를 듣습니다.
- 배치는 논리적(인라인 시작 인지)이므로 시각적 모서리가 뒤집혀도 안내 위치는 바뀌지 않습니다. 같은 모서리에 이웃 크롬을 배치하는 호스트도 같은 논리 값을 써야 합니다.

## 관련 컴포넌트

- [ScreenIdentifyHost](./screen-identify.md) — 이 카드를 주변 HUD 레이어에 마운트하고 유지 시간, 카운트다운, 트리거 채널을 소유하는 컴포넌트입니다.
