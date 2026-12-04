---
title: PortalProvider 포털 공급자
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider 포털 공급자

`PortalProvider`는 Rust 포털 레이어입니다. 떠 있는 항목(드롭다운, 토스트, 툴팁)을 페이지 위에 쌓는 과정을 소유하고, 항목마다 레이어 하나를 그리는 구성원인 `PortalRender`를 통해 그것들을 렌더링합니다. 미러된 팝오버 컴포넌트보다 앞선 API 표면의 공급자 절반이며, `use_portal()`이 읽는 조각입니다. 몇몇 오래된 위젯(그중 검색 제안 드롭다운)이 그것을 통해 오버레이 루트에 닿습니다.

`PortalRender`는 자체 페이지가 없습니다. `PortalProvider`가 자체 출력 끝에 마운트하는 렌더러이며, 호스트가 직접 만드는 유일한 방법은 명시적 `Signal<Vec<PortalEntry>>`을 주는 것입니다(아래 "항목 렌더링" 참고).

- 자체 팝업 코드가 이미 `use_portal()`을 호출하는 **레거시** Rust 표면에서만 쓰십시오. 새 팝오버 코드는 자체 레이어링을 지닌 미러 컴포넌트([Popover](./popover.md), [Menu](./menu.md), [Tooltip](./tooltip.md))를 써야 합니다.
- 공급자는 레이어 **호스트**입니다. 컨텍스트를 게시하고, 고정 루트를 열고, 그 안에 밀려 들어온 것을 렌더링합니다. 스스로 드롭다운을 배치하거나 툴팁을 놓거나 카드를 스타일링하지 않습니다. 그것은 `PortalRender`의 항목 렌더러가 합니다.
- 모달 모양 표면은 더 이상 포털 항목이 **아닙니다**. 레거시 `PortalEntry::Modal` / `Popover` 변형은 미러 `Modal` / `Popover` 계열과 함께 폐기되었습니다. 남은 항목 종류는 `Dropdown`, `Toast`, `Tooltip` 셋입니다.

## 임포트

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

이쪽에는 **Vue 컴포넌트가 없습니다**. `packages/vue/src`는 `HkPortalProvider`를 배포하지 않습니다. Vue에서 포털은 런타임 자체의 일이며(각 팝오버, 토스트, 툴팁이 오버레이 루트(`ensureOverlayRoot()`)로 스스로 텔레포트하고 `usePopupManager()`로 자기 밴드를 등록함), 마운트할 공급자 컴포넌트가 없으므로 이것은 Rust 전용 페이지입니다.

`PortalRender`는 `hikari_components::portal::render::PortalRender`로, 그리고 루트 배럴의 `use hikari_components::*`로 도달할 수 있습니다(`pub mod render`에 있음). 반면 prelude는 그것을 **싣지 않고**, `PortalContext`는 `hikari_components::portal`에서 명시적으로 재내보내집니다.

## 공급자가 하는 일

항목 리스트 하나(`Signal<Vec<PortalEntry>>`)를 만들고, `PortalContext`(`entries`, `add_entry`, `remove_entry`, `clear_all`)로 게시하며, 자식을 렌더링한 뒤 같은 리스트에 묶인 `PortalRender`를 렌더링합니다. `use_portal()`이 그 컨텍스트를 읽고 핸들을 복제하므로, 위젯이 항목을 밀어 넣거나(`portal.add_entry.call(entry)` — 구조체가 아니라 `Callback` 필드를 호출), 하나를 빼거나(`portal.remove_entry.call(id)`), 레이어를 지울 수 있습니다(`portal.clear_all.call(())`).

항목 순서가 렌더 순서이고 스태킹 순서이기도 합니다. `PortalRender`는 `z-index: 9999` 고정 루트 안에서 항목에 `10000 + index` 번호를 매깁니다. `remove_entry`는 주어진 id와 다른 모든 것을 유지하고, `clear_all`은 리스트를 비웁니다.

> **소스 결함 — 공급자 심볼 둘 다 `rsx!`에서 도달할 수 없습니다.** `PortalProvider`는 `pub fn PortalProvider(children: Element) -> Element`로 선언되며, `#[define_props]` props 구조체가 **없는** 컴포넌트입니다. `PortalRender`는 이름 있는 props 타입 대신 인라인 `#[props(default)]` 매개변수를 받습니다. `rsx!` 블록 안에서 둘 다 실패하며, 각각 같은 매크로 오류를 냅니다.

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

둘 다 이 문서 워크스페이스의 실제 예제에서 시험했고 모두 컴파일 시간에 실패했습니다(바이너리가 만들어지지 않음). `rsx!`는 매크로가 생성했을 `<Name>Props` 구조체를 찾는데, 어느 함수도 그것을 선언하지 않기 때문입니다. `PortalProvider`는 직접 호출할 수도 없습니다. 매개변수는 맨 `Element`인데, 매크로가 호출 가능한 모양을 존재하지 않는 props 구조체로 다시 썼기 때문에 `PortalProvider(children_element)`는 타입 불일치로, `PortalProvider(PortalProviderProps { … })`는 구조체 없음 오류로 실패합니다. 직접 형태가 실제로 있는 것은 `PortalRender` 쪽이며, `PortalRender(Some(signal))`은 `rsx!` 블록 밖에서 컴파일됩니다. 둘 다 펜스의 본문이 될 수 없으므로 이 페이지는 라이브 Rust 예제를 싣지 않습니다. 아래 스니펫은 호출 지점의 모양으로 보십시오.

## 항목 렌더링

`PortalRender`는 `entries: Option<Signal<Vec<PortalEntry>>>`(기본 `None`은 아무것도 렌더링하지 않음 — 루트도, `div`도 없음)를 받아 각 항목을 세 렌더러 중 하나로 매핑합니다.

- **`Dropdown`** — 뷰포트를 덮는 `position: fixed` 오버레이, `pointer-events: auto`, 시트의 어둡거나 투명한 오버레이 면(`mask_mode`), 그리고 항목의 `strategy`로 배치된 드롭다운 표면입니다. `Fixed(x, y)`는 그 좌표에 떨어뜨리고, `TriggerBased { placement }`는 `trigger_rect`에서 계산하며, `MouseBased`도 `TriggerBased` 경로에 떨어집니다. 오버레이 클릭은 항목을 닫고, `close_on_select`이면 안쪽 `.hk-menu-item` 클릭도 닫습니다.
- **`Toast` 항목** — `position`(`TopLeft` … `BottomRight`, 기본 `BottomRight`)으로 여섯 위치 중 하나에 고정된 `position: fixed` 상자(`hk-toast`)이고, 뷰포트 가장자리에서 16px 들어와 있습니다.
- **`Tooltip` 항목** — `trigger_rect`와 `placement`(12방향 전부)에서 배치되고 뷰포트 안쪽 8px로 클램프되는 말풍선이며, 선택적 화살표 요소를 갖습니다.

항목은 두 단계로 애니메이션합니다. 애니메이션 프레임 요청으로 `Appearing` → `Visible`, 200ms 뒤 `Disappearing` → 제거입니다. 그래서 모션과 함께 열고 닫는 표면이 뚝 끊겨 제거되지 않습니다. non-wasm 호스트에서는 애니메이션 분기가 컴파일 아웃되고 항목은 목표 상태로 렌더링되며, `use_animated_portal_entry`는 각 단계를 로그하기도 합니다. 다른 곳의 미러들이 이 레이어를 쓰지 않는 이유가 그것입니다.

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## 항목 타입

`PortalEntry`가 입력 계약이고, 세 변형이 각 렌더러가 필요한 것을 지닙니다.

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }` — `trigger_rect`는 뷰포트 좌표의 `(x, y, width, height)`이고, `children: Element`입니다.
- `Toast { id, position, children }` — `position: ToastPosition`, `children: Element`입니다.
- `Tooltip { id, trigger_rect, placement, content, arrow }` — `content`는 **`String`**이므로, 이 레이어를 통한 툴팁은 구조상 평문입니다.

`PortalContext`는 `entries`, `add_entry`, `remove_entry`, `clear_all`만 지닙니다. `add_toast` / `add_dropdown` / `add_tooltip` 헬퍼는 **없습니다**. 모든 푸시는 호출자가 세 `PortalEntry` 변형 중 하나로 만듭니다.

`generate_portal_id()`는 `PORTAL_ID_COUNTER`에서 프로세스 고유 id(`portal-0`, `portal-1`, …)를 발급하므로, 항목을 밀어 넣는 호스트가 키를 발명할 필요가 없습니다.

<!-- api:start -->
## API

### Rust

**속성** — `PortalProvider`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**속성** — `PortalRender`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## 접근성

- 포털 루트는 `pointer-events: none`과 `z-index: 9999`를 가진 고정 `div`입니다. 역할도, 랜드마크도, 이름도 더하지 않으므로, 포털이라는 이유로 그 안의 무언가가 다르게 알려지는 일은 없습니다.
- 포커스는 관리되지 않습니다. 드롭다운이나 토스트 항목을 밀어 넣어도 포커스를 옮기지도, 가두지도, 제거 시 돌려주지도 않습니다. 포커스 순환("여기서 열었으니 닫으면 여기로" 계약)이 필요한 호스트는 항목 자체 둘레에 구현해야 합니다.
- `Dropdown`의 오버레이는 클릭으로 닫히지만 대화 상자가 아닙니다. `role="dialog"`도, `aria-modal`도, Escape 처리도 없습니다. 따라서 포털 드롭다운은 보조 기술에 모달로 자신을 알리지 않습니다.
- 툴팁 항목은 말풍선을 놓지만 트리거에 `aria-describedby`를 붙이지 않고 콘텐츠에 `role="tooltip"`을 주지 않으므로, 스크린 리더 사용자는 그것에서 아무것도 듣지 못합니다. 텍스트가 핵심적이면 같은 문장을 실제 [Tooltip](./tooltip.md)으로 전달하십시오.
- 토스트 항목의 렌더러는 비공개 `ToastPortalEntry`이고(상자는 `div.hk-toast`), 공개 컴포넌트가 아니어서 어떤 호스트도 직접 조합하지 않으며, 라이브 영역은 그 안의 토스트 콘텐츠에서 와야 합니다.
- Escape, 스크롤 잠금, 포커스 복원은 모두 호스트의 것입니다. 레이어는 키보드 입력을 결코 읽지 않습니다.

## 관련 컴포넌트

- [Popover](./popover.md) — 새 코드가 써야 하는 미러된 앵커 레이어입니다.
- [Tooltip](./tooltip.md) — 자체 레이어링을 가진 앵커 호버 말풍선입니다.
- [Menu](./menu.md) — `Dropdown` 항목이 앞선 드롭다운 계열입니다.
- [Toast](./toast.md) — 토스트 이야기의 컴포넌트 쪽에 있는 모서리 스택입니다.
