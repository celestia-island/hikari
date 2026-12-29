---
title: 창 컨트롤
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls 창 컨트롤

`HkWindowControls`는 이미 자체 창 크롬을 가진 호스트를 위한 최소화 / 최대화 / 닫기 묶음입니다. 하나의 `.hk-window-controls` div 안에 테두리 없는 아이콘 버튼 세 개를 렌더링하고, 셸에 동작 수행을 요청하며, 셸의 최대화 상태를 다시 읽어 가운데 글리프가 로컬 추측이 아니라 실제 창을 따르게 합니다.

모드는 **의도적으로 명시적**입니다. `variant`는 기본값이 없는 필수 prop이고 정확히 두 값 중 하나입니다. `standard`는 콘텐츠 높이의 머리를 위한, 머리 크롬의 크기 단을 쓰는 고스트 버튼 세 개이며 호스트가 표준 오른쪽 가장자리 인셋을 유지합니다. `flush`는 호스트 높이를 채우는 가장자리 밀착 사각형으로, 닫기 버튼이 프레임에 닿아야 하는 실제 얇은 캡션을 위한 것입니다. variant를 생략하면 아무것도 렌더링되지 않습니다.

- 제목, 부제목, 이 버튼들을 한 스트립에 담은 **캡션 바**는 [TitleBar](./title-bar.md)입니다. 둘은 형제이고 어느 쪽도 상대를 마운트하지 않습니다.
- 이 묶음은 데스크톱 셸을 가정합니다. `resolveWindowApi()`는 Tauri의 `__TAURI__` 창 API나 그 `__TAURI_INTERNALS__` IPC 표면을 찾습니다. 셸이 없거나, Apple 플랫폼이거나, variant가 유효하지 않으면 컴포넌트는 `null`을 렌더링합니다.
- Rust 형태인 `WindowControls`는 그 세 게이트 중 둘을 prop으로 유지하고 차이를 명시합니다. "델타"를 참조하십시오.

## 임포트

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls`는 자기 모듈의 기본 내보내기이며 배럴에서도 내보내지고, 렌더링이 게이트하는 Apple 검사인 `isApplePlatform`과 `WindowControlsVariant` 타입 별칭도 함께 내보냅니다. Rust 형태는 일반 함수 `WindowControls(WindowControlsProps { … })`이고, `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring`은 **프렐류드에 없는** 크레이트 루트 이름이므로 `hikari_components::*`에서 임포트하십시오.

## 두 모드

`standard`는 16px Lucide 글리프(복원 글리프는 더 작은 14px)를 가진 `button.hk-window-controls__btn` 세 개를, 넉넉한 간격과 닫기 버튼 호버의 작은 둥근 빨간 워시와 함께 렌더링합니다. `flush`는 `hk-window-controls--flush` 수정자를 더하고, 반경을 없애고, 각 버튼을 호스트 높이로 늘이고, 글리프를 14 / 12 / 14px로 줄입니다. 수정자 클래스를 만들어 내는 것은 `flush`뿐이며 `--standard`는 없습니다. 같은 종료 워시는 호스트 자체 캡션도 쓸 수 있는 표준 수정자입니다. `HkIconButton`에 공유 `hk-window-close`와 나란히 `hk-window-close--exit`를 붙이면, 이 클러스터와 제목 표시줄의 닫기 버튼이 읽는 것과 같은 `--hk-window-close-exit-*` 토큰 쌍에서 빨간 바탕과 흰 글리프를 가져옵니다.

루트는 `data-tauri-drag-region="false"`를 지니며, 이것이 주변 캡션 바가 이 묶음 자체의 클릭을 창 드래그로 삼키지 않게 합니다.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

이 페이지에서 눈에 보이는 Rust 쌍둥이가 없는 유일한 카드이며, 그 이유는 누락이 아니라 사실입니다. **Vue 컴포넌트는 브라우저 탭에서 렌더링할 수 없습니다.** 렌더 게이트는 `isApplePlatform()` → `resolveWindowApi()` → variant 검사이고, 일반 페이지에서 `resolveWindowApi()`는 아무것도 반환하지 않으므로 TSX 예제는 `null`을 마운트했을 것입니다. Rust 미러에는 그런 프로브가 없고 호스트가 서술한 것을 그대로 렌더링하므로, 그 카드는 세 경우를 모두 보여 줍니다. standard, 최대화된 flush 묶음, 그리고 아무것도 칠하지 않는 명시적 `variant: None`(프레임의 빈 세 번째 자리)입니다.

그 비대칭이 이 페이지에서 가장 중요한 것입니다. **Vue 컴포넌트는 셸 통합이고, Rust 컴포넌트는 셸 상태의 렌더링입니다.** 페이지를 브라우저에서 미리 보는 호스트는 Vue에서 컨트롤을 얻지 못하고 Rust에서 전체 묶음을 얻습니다.

## 최대화 상태와 배선

`maximized`에서 두 구현은 반대 경로를 탑니다. Vue는 이를 소유합니다. 로컬 `ref`에 `watchMaximizedState(win, …)`가 값을 넣으며, 이 공유 런타임 헬퍼는 셸을 한 번 읽고 모든 리사이즈 이벤트에서 다시 읽으며, 셸이 이벤트를 결코 발행하지 않을 때만 제한된 폴링으로 대체합니다. 그 감시자가 유일한 읽기 경로이고, `toggleMaximize`는 호출 뒤 `isMaximized()`를 다시 읽으므로 셸이 오래된 리사이즈를 발행해도 글리프가 거짓말하지 않습니다. 미러는 `maximized`를 prop으로 받고 세 의도를 `on_minimize` / `on_toggle_maximize` / `on_close`로 보고하는데, tairitsu에는 창 API도 신호 상태도 없기 때문입니다.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

두 Rust 묶음을 비활성 도출 규칙을 눈에 보이게 한 것으로 읽으십시오(실제로 렌더링해 검증했습니다. 캡처된 마크업은 첫 묶음의 닫기 버튼과 두 번째 묶음의 최소화 및 최대화에 정확히 `disabled=""`를 담고 있습니다). **[D]** 미러는 콜백이 `None`인 버튼을 비활성화합니다. 첫 묶음은 살아 있는 최소화와 살아 있는 최대화, 그리고 **`disabled`인 닫기**를 가집니다. 두 번째는 살아 있는 닫기와 비활성화된 최소화 + 최대화를 가집니다. 이것이 미러의 유일한 동작 추가이며, Vue 자체 소스가 셸 호출 거부는 "작동하는 버튼처럼 보여서는 결코 안 된다"고 말하기 때문에 존재합니다. 배선 없는 글리프는 모양을 유지하되 살아 있는 것으로 읽혀서는 안 됩니다. 반대로 Vue는 항상 세 개의 살아 있는 핸들러를 선언하고 거부를 `ignore(pending)`에서 삼키므로, 거부된 셸 호출은 버튼을 활성 상태로, 글리프를 원래대로 둡니다.

완전히 배선된 묶음은 둘이 바이트 단위로 동일합니다. 콜백 세 개가 모두 있으면 미러는 `disabled` 속성을 전혀 발생시키지 않고, 글리프 크기, `aria-label`, 클래스 쌍이 같은 Lucide 마크업입니다.

위의 TSX 카드가 가장 짧은 정직한 형태입니다. 렌더링될 셸 안의 flush 묶음 하나입니다.

## 델타

- **[D] 비활성 도출**(위)이 유일한 동작 차이입니다.
- **[D] 레이블은 i18n에서 읽습니다.** Vue는 영어 리터럴 `Minimize` / `Maximize` / `Restore` / `Close`를 하드코딩하고, 미러는 같은 영어 단어를 대체값으로 하여 `components.hk.windowControls.{minimize,maximize,restore,close}`를 해석합니다. 따라서 영어 DOM은 동일하고, 네 키를 담은 번들은 이 묶음을 지역화합니다.
- **[D] `class`**는 미러에서 마지막에 덧붙여지고, Vue는 폴스루 클래스를 직접 병합합니다.
- 호스트 사실 세 가지(Apple 플랫폼, 유효하지 않은 variant, 셸 없음)는 미러에서 prop 하나로 접힙니다. `variant: Option<WindowControlsVariant>`이며 `None`은 빈 노드를 반환합니다. macOS(운영체제가 신호등을 소유합니다)와 셸 없는 모든 프리뷰에서는 `None`을 넘기십시오.
- 미러는 호스트가 미러링하고 싶어 할 순수 결정 함수를 노출합니다. `window_controls_button_disabled`, `window_controls_label`, `window_controls_buttons`, `window_controls_root_classes`입니다. Vue 쪽은 같은 지식을 렌더 함수 안에 두며, 내보내지는 `isApplePlatform()`만 예외입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**속성** — `WindowControls`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## 접근성

- 각 컨트롤은 `aria-label`이 붙은 `<button type="button">`("Minimize", "Maximize" / "Restore", "Close")이고 그 안의 글리프는 `aria-hidden="true"`이므로, 이름은 레이블이고 오직 레이블뿐입니다. 로케일 번들이 있는 런타임에서는 미러의 이름이 그 번들의 번역이며 영어가 아닙니다.
- 가운데 버튼의 이름은 제어되는 상태에 따라 바뀝니다. 최대화된 창은 "Maximize"가 아니라 "Restore"로 낭독됩니다. 두 구현 모두 이것을 같은 prop에 고정하므로, `maximized`를 뒤집는 것을 잊은 호스트는 레이블도 틀리게 남깁니다. 레이블은 prop이 말하는 것에 대한 정직한 보고입니다.
- `disabled`인 컨트롤(미러의 도출된 상태)은 Tab 순서에서 건너뛰어지고 사용 불가능한 `button`으로 낭독됩니다. 이름은 유지하므로, 스크린 리더 사용자는 아무것도 찾지 못하는 대신 닫기가 존재하지만 이용 불가능함을 듣습니다.
- 어떤 글리프도 노출되지 않습니다. 이 묶음은 접근성 트리에 이름 세 개 외에는 아무것도 기여하지 않습니다. 그룹 역할도 루트의 `aria-label`도 없으므로 세 버튼이 집합으로 낭독되지 않으며, 주변 캡션 바의 맥락이 이들을 창 크롬으로 읽히게 합니다.
- 포커스 순서는 렌더 순서대로 왼쪽에서 오른쪽이며(최소화, 최대화/복원, 닫기), 이는 닫기를 마지막에 둡니다. 운영체제 관례입니다. 컴포넌트는 로빙 tabindex도 키보드 트랩도 더하지 않습니다.
- 루트는 `data-tauri-drag-region="false"`를 지니므로 버튼 어디를 눌러도 누름일 뿐 창 드래그가 아닙니다. 터치와 프레임 가장자리를 정확히 클릭하는 사용자에게 중요합니다.

## 관련 컴포넌트

- [TitleBar](./title-bar.md) — 호스트가 이미 캡션 행을 갖지 않았을 때 쓰는, 자체 세 버튼과 제목을 그리는 캡션 바입니다.
