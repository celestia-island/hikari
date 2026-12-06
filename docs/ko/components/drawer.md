---
title: Drawer 서랍
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer 서랍

`HkDrawer`는 도킹된 창입니다: 흐려지고 블러 처리된 배경 위로 네 가장자리 중 하나에서 미끄러져 들어오는 패널입니다. [HkModal](./modal.md)과 같은 창 문법(✕가 있는 제목 바, 스크롤되는 본문, 선택적 푸터 밴드, 포커스 트랩, Escape와 오버레이 닫기, 뒤로 가기 제스처 히스토리 항목)을 지니지만, 형상은 가운데 정렬 프레임이 아니라 도킹하는 가장자리에서 옵니다.

- 표면이 **측면 레일**(내비게이션, 필터, 리스트 옆의 상세 페인)일 때, 또는 모달처럼 느껴져서는 안 되는 의도적인 **시트**(설정 팬, 댓글 스레드, 필터 집합)일 때 사용하십시오.
- 작업이 개입처럼 느껴져야 할 때는 [Modal](./modal.md)을, 하단 시트가 모든 너비에서의 의도된 형태가 아니라 가운데 대화 상자에 대한 *휴대폰* 답일 때는 [AdaptiveDialog](./adaptive-dialog.md)를 사용하십시오.
- `side="bottom"`은 가족의 휴대폰 시트 형태입니다: 공유 시트 간격에 도킹하고, 가족의 뷰포트 공식에 상한을 두며, 홈 바 안전 영역을 푸터에 쌓습니다. 측면 도킹(`left` / `right`)은 휴대폰에서도 자기 데스크톱 형상을 유지합니다.

## 임포트

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust 형태는 평범한 함수 `Drawer(DrawerProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며, 닫힌 서랍은 아무것도 렌더링하지 않습니다. `HkPad`는 크레이트 glob 밖에 있는 유일한 prop 타입입니다 — 프렐류드가 아니라 `hikari_components::utils`에 있습니다.

## 측면, 크기, 오버레이

`side`는 `left` / `right`(기본값) / `top` / `bottom`을 받습니다. `size`는 패널의 **도킹 축** 길이입니다: 세로 측면에서는 `max-width: 85vw`가 붙은 `width`가 되고, 가로 측면에서는 `max-height: 70vh`가 붙은 `height`가 됩니다. 따라서 `size="480px"`은 `right`에서 480px 너비의 레일을, `top`에서 480px 높이의 밴드를 뜻하며 70vh 상한으로 제한됩니다. CSS 길이 문자열이 계약입니다 — 은퇴한 레거시 서랍의 이름 붙은 `small` / `medium` / `large` 프리셋은 사라졌습니다.

`overlay`는 흐린 배경을 그리고 `aria-modal`에도 공급됩니다. 끄면 패널이 페이지에 홀로 남으며, 영구 레일에는 맞는 형태이지만 모달적인 것에는 틀린 형태입니다. 오버레이를 누르면 `closable` **과** `overlay`가 모두 켜져 있을 때 닫힙니다. Vue에는 그 게이트를 위한 별도 플래그가 없고, Rust 형태는 그 위에 `mask_closable`을 더합니다(기본값 `true`이므로 기본 동작은 Vue와 같습니다). 누름에는 `closable && overlay && mask_closable`이 필요합니다.

`padding`은 공유 `--hk-pad` 토큰(`none` / `xs` / `sm` / `md` / `lg`)을 통해 본문을 다시 조정합니다. 설정하지 않으면 시트의 1rem 본문 패딩을 유지합니다. Rust 호스트는 `Some(HkPad::Sm)`을 쓰고 타입을 `hikari_components::utils`에서 임포트합니다. 아래 펜스는 프렐류드 안에 머물도록 그 prop을 생략합니다. `panelClass`는 텔레포트된 패널을 위한 탈출구입니다 — attrs는 컴포넌트 루트로 흐르지, 오버레이 루트 안의 패널로 흐르지 않습니다 — 그리고 측면 수정자 뒤에 덧붙으며, 호스트가 본문과 푸터 패딩 재정의를 스코프하는 방식입니다.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

두 카드 모두 정적으로 그린 같은 열린 패널입니다: `hk-drawer-panel hk-drawer-left`, 너비 288px, 85vw 상한입니다. Rust 쪽의 `drawer_panel_style(side, size)`와 `drawer_panel_classes(side, panel_class)`는 렌더링 없이 형상을 따져 보려는 호스트를 위한 Vue `panelStyle`과 클래스 목록의 순수 쌍둥이입니다.

## 헤더, 본문, 푸터 밴드

헤더는 `title` **또는** `header` 슬롯이 있을 때 렌더링됩니다. 슬롯은 제목 span에 합쳐지는 것이 아니라 **대체합니다** — 그래서 [AdaptiveDialog](./adaptive-dialog.md)가 휴대폰 껍데기를 위해 자체 `title + slot` 블록을 조합합니다. ✕는 `closable`이 true일 때마다 그 밴드의 인라인 끝에 놓입니다. `closable: false`이면 밴드에 닫기가 없고, Escape와 오버레이도 더는 서랍을 닫지 않습니다.

본문은 스크롤러이고(`.hk-drawer-body-wrap`이 배치하고 `.hk-drawer-body`가 스크롤 영역입니다), 푸터 밴드는 `footer` 슬롯이 넘겨졌을 때만 존재합니다 — 여기에는 `footerActions` prop이 없으므로, 액션 행을 원하는 호출 지점은 슬롯에 그것을 씁니다.

**[D]** Rust 형태의 눈에 보이는 차이들입니다:

- **모션이 없고, 전환 클래스는 남습니다.** Vue의 표면 기계는 전환 하나에 `-from`과 `-to` 쌍을 적용하고 열린 패널에는 **추가 클래스를 남기지 않습니다**. 미러에는 전환 드라이버가 없으므로 열린 패널은 생애 전체에 걸쳐 `-enter-active` 클래스를 지니고 오버레이도 자기 것을 지닙니다. 들어오는 애니메이션도 없고(`-from` 프레임이 없으면 보간할 시작 상태가 없습니다) 나가는 애니메이션도 없습니다(닫으면 패널이 즉시 제거되고 떠나기 클래스는 전혀 출력되지 않습니다). 눈에 보이는 부작용이 하나 있습니다: `-enter-active` 규칙(변형만)이 `.hk-drawer-panel`에 선언된 `width` / `height` 전환을 **대체**하므로, `size` 변경을 애니메이션하는 호스트는 패널이 열린 동안 그 모프를 잃습니다. 그것은 기능이 아니라 충실도 손실입니다 — 미러는 스스로 크기를 모프하지 않습니다.
- **z 밴드가 없습니다.** Vue는 팝업 관리자에서 오버레이와 패널의 `z-index`를 씁니다(패널 = 오버레이 + 1). 미러는 아무것도 쓰지 않습니다: DOM 순서(오버레이, 그다음 패널)와 호스트의 스태킹 컨텍스트가 결정합니다. 밴드가 필요한 호스트는 `panel_class`나 자체 토큰으로 스코프하십시오.
- **`<Teleport>`가 없습니다.** `Modal` 미러처럼 서랍은 제자리에서 렌더링되며, 시트가 이미 두 레이어를 `position: fixed`로 만듭니다.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## 네 개의 도킹, 그리고 각각의 용도

`bottom`은 **휴대폰** 형상이 데스크톱 형상과 다른 유일한 도킹입니다: 767px 이하에서는 평범한 고정 밴드이기를 그치고 시트 가족에 합류합니다 — 공유 `--hk-sheet-bottom-gap` 훅에 도킹하고, 가족 공식(`100vh`/`100dvh`에서 상단 인셋을 뺀 것)에 `!important`로 상한을 두어(`size`의 인라인 `max-height`가 지도록), 가족의 12px 모서리를 취하고, 홈 바 안전 영역을 푸터 패딩에 쌓습니다. 측면 도킹은 푸터 계약을 포함해 모든 너비에서 자기 형상을 유지합니다.

`top`은 드롭다운 밴드(툴바, 공지 스트립)이며 시트 가족의 휴대폰 처리는 없이 `bottom`과 가로 형상 규칙을 공유합니다. `left` / `right`는 레일입니다: 패널은 안쪽 가장자리만 둥글고, 안쪽 가장자리에 테두리가 있으며, 같은 85vw 상한을 지닙니다.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## 상호작용

상호작용 카드는 `modelValue`를 `ref`에 둡니다: ✕, 오버레이 누름, Escape가 모두 `false`를 발생시키고, 호스트가 그것을 되쓴다. Vue는 또한 열 때 `backGuard` 히스토리 항목을 밀어 넣어(기본 켜짐, `closable`에 게이트됨) 시스템 뒤로 가기 제스처가 페이지를 탐색하는 대신 서랍을 닫게 하고, 떠나기 후 열어 준 요소로 포커스를 복원합니다. Rust 형태에는 둘 다 없습니다 — `on_close`가 유일한 닫기 채널이고 스냅샷은 그것을 결코 실행하지 않습니다. 터치 기기에서는 왼쪽/오른쪽 드로어가 수평 드래그도 따라옵니다. 패널 폭의 35%를 넘겨 드래그하거나 빠른 플릭으로 닫히며, 그보다 짧은 드래그는 되돌아옵니다.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**속성** — `Drawer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## 접근성

- 패널이 곧 대화 상자입니다: `role="dialog"`, `overlay`에 묶인 `aria-modal`(따라서 배경이 꺼진 패널은 비모달로 알려집니다), `title`에서 온 `aria-label`, 포커스를 받을 수 있도록 `tabindex="-1"`입니다. Vue는 제목이 없으면 `aria-label` 속성을 완전히 떨어뜨리므로 제목 없는 서랍은 이름이 없습니다 — 그리고 제목이 `header` 슬롯에서 오는 서랍은 다른 방식으로 스스로 이름을 대야 합니다(자체 콘텐츠의 `aria-labelledby`, 또는 title).
- Vue는 패널 안에서 Tab을 가두고, 열기 단계가 도착하면 첫 포커스 가능 요소에 포커스하며, 떠나기 후 열어 준 요소로 포커스를 돌려줍니다. ✕는 i18n 키 `hikari::drawer.close`("Close")로 이름 붙은 실제 버튼입니다. Escape는 `closable`일 때만 닫으며, 이미 키를 소비한 중첩 컨트롤에 양보합니다.
- 오버레이는 role도 탭 정지도 없는 포인터 닫기 표면입니다. 같은 결과에 이르는 키보드 경로는 Escape입니다. 오버레이 누름은 `closable`(그리고 `overlay`)에 게이트되므로, 닫을 수 없는 레일은 엉뚱한 탭으로 닫히지 않습니다.
- 휴대폰에서 하단 도킹은 전체 화면 페이지가 아니라 시트입니다: 상단 인셋 아래로 상한이 유지되어 그 위의 창 스택 크롬이 계속 보이고, 푸터는 홈 바 안전 영역을 비워 둡니다.
- **[D]** Rust 패널은 `aria-label`을 *무조건* 씁니다 — 서랍에 제목이 없으면 `aria-label=""`입니다 — rsx 속성을 조건부로 생략할 수 없기 때문입니다. 호스트가 그 속성에 닿아 하나를 추가할 수는 없습니다. 헤더 슬롯만 있는 서랍은 그 콘텐츠 안에서 레이블을 붙이십시오. 보조 기술은 빈 레이블을 무시하므로, 실제 결과는 잘못 이름 붙은 대화 상자가 아니라 이름 없는 대화 상자입니다.
- Rust 패널에는 Tab 트랩도 포커스 복원도 없으며, Escape는 포커스가 패널 안에 있을 때만 닿습니다 — Rust 전용 페이지는 서랍을 연 뒤 포커스를 그 안으로 옮겨야 합니다(패널은 `tabindex="-1"`로 포커스 가능합니다).
- 터치 기기에서 왼쪽/오른쪽 패널은 드래그로 닫는 면이 되기도 합니다(폭의 35%, 또는 빠른 플릭). 오버레이와 마찬가지로 포인터 전용이며, 키보드로 닫는 경로는 여전히 Escape입니다. 이 제스처는 `closable`의 영향을 받습니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 같은 창 문법을 지닌 가운데 정렬 프레임입니다.
- [AdaptiveDialog](./adaptive-dialog.md) — 이 서랍의 하단 도킹을 휴대폰 껍데기로 쓰는 대화 상자입니다.
- [ConfirmDialog](./confirm-dialog.md) — 결정이 두 버튼 선택일 때의 컴팩트한 확인입니다.
- [ProgressDialog](./progress-dialog.md) — 닫을 수 없는 진행 창입니다.
- [MenuPanel](./menu-panel.md) — 보통 레일의 본문을 채우는 행 컨테이너입니다.
