---
title: ModalBreadcrumb 모달 브레드크럼
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb 모달 브레드크럼

`HkModalBreadcrumb`는 페이지가 아니라 열린 **창**의 브레드크럼입니다. 앱 헤더 위에 떠 있는 가운데 정렬 띠로, 레이어 스택(모든 모달과 서랍, 그리고 지금 창처럼 페이지를 막고 있는 드롭다운 종류 표면)을 나열하고 사용자가 그 밖으로 되돌아나갈 수 있게 합니다. 스택에 레이어가 두 개 쌓이기 전에는 아무것도 렌더링하지 않습니다. 창이 하나면 이동할 곳이 없기 때문입니다.

- 띠의 레이어는 라우터가 아니라 팝업 레이어 스택입니다. 경로를 따라가는 이동 경로에는 평범한 링크 브레드크럼을 쓰고, 쌓이는 표면에 대해서는 `HkModal`, `HkDrawer`, `HkPopover`를 보십시오.
- 각 크럼은 레이어 이름 하나를 보여 줍니다(레이블 예산에 맞게 잘림). 전체 스택은 맨 위부터, 온전한 이름으로 "…" 메뉴에 있습니다. 띠는 내비게이션 보조 수단이며 전체 목록이 아닙니다.
- 띠는 크롬이지 대화 상자가 아닙니다. 자체 창을 열지 않으며, 고른 레이어 위를 닫아 달라는 요청은 부탁일 뿐입니다. 소유자가 닫기 채널을 등록하지 않은 레이어는 그대로 남습니다.

## 임포트

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

Rust 형태는 평범한 함수 `ModalBreadcrumb(ModalBreadcrumbProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있고, 생략한 `layers`는 빈 스택이며 아무것도 렌더링하지 않습니다. Vue의 `visible` 게이트와 같습니다.

## 스택과 그 크럼

띠는 받은 레이어를 `z_index`로 정렬하고(스택의 칠하기 순서이므로 맨 위 창이 마지막 크럼), 창 종류(`modal`, `drawer`)는 조건 없이 유지하며, 다른 종류는 `blocking`인 동안에만 유지합니다. 바닥 시트로 도킹되어 있는 동안 드롭다운 종류 표면이 지니는 것이 blocking 플래그입니다. 앵커된 데스크톱 메뉴는 비차단 부착물이므로 여기에 나타나지 않습니다. 살아남은 레이어마다 크럼 하나가 되고, 현재(맨 위) 크럼은 강조 클래스를 받아 시선이 사용자가 실제로 있는 곳에 닿게 하며, 크럼은 셰브론으로 구분됩니다.

이름이 없는 레이어도 이름 없는 채로 남지 않습니다. 지역화된 최후 수단(창 종류면 "Window", 드롭다운 종류 표면이면 "Menu")으로 폴백하므로, 이름 없는 창도 그냥 "Layer 3"가 아니라 창으로 읽힙니다. *빈* 제목도 같은 폴백을 받습니다. Vue의 `title || fallback`은 null 검사가 아니라 truthiness 검사이기 때문입니다.

`max_label_units`는 레이블이 렌더링될 수 있는 최대 길이로, 전각 글리프 단위입니다(CJK 한자 하나는 1, 라틴 글리프는 0.5). 말줄임표도 그 예산 안에 포함됩니다. 들어가는 레이블은 바이트 그대로 렌더링되고, 들어가지 않는 레이블은 잘려 온전한 이름을 드러내는 탭 가능한 크럼이 됩니다(마지막 절 참고).

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

이 쌍의 두 반쪽은 대칭이 아니며, 이유는 스택의 출처에 있습니다. Vue에는 `layers` prop이 아예 없습니다. 앱의 팝업 레지스트리를 읽으므로, 띠에 보여 줄 무언가를 주는 유일한 방법은 실제 창을 여는 것이고, 문서 페이지가 그것을 남겨 둘 수는 없습니다. 따라서 TSX 반쪽은 스택 없이 컴포넌트를 렌더링하는데, 그것이 *또한* 그 기본 상태의 정직한 서술입니다. 아무것도 없습니다. Rust 반쪽은 스택을 prop으로 받고, 완전하고 자족적인 세 레이어 띠입니다.

## 접기, 트리거, 메뉴

스택이 띠보다 넓으면 **앞쪽** 레이어가 "…" 트리거 뒤로 접힙니다. 꼬리는 정상적으로 계속 렌더링되고, 트리거는 그 메뉴가 열려 있는 동안 항상 마운트된 채로 있습니다. 어떤 접두부가 접힐지는 Vue에서는 측정된 폭으로, Rust에서는 순수 계산으로 결정되지만 양쪽의 답은 같습니다. 가장 긴 가시 꼬리가 이기고, 마지막 레이어는 결코 접혀 사라지지 않습니다. 현재 레이어 하나조차 넘친다면 그것이 띠와 자체 말줄임표를 차지합니다.

`hidden_count`는 트리거 뒤에 놓인 앞쪽 레이어 수이며, 꼬리가 현재 레이어를 적어도 하나는 유지하도록 클램프됩니다. 트리거는 `aria-haspopup="dialog"`와 메뉴를 따르는 `aria-expanded`를 가진 실제 `<button>`입니다. 그것이 여는 메뉴는 모든 레이어를 맨 위부터 온전한 이름으로 나열하며, 띠의 클램프가 거기에는 미치지 않습니다. 행을 고르면 호스트에 그 레이어 위로 쌓인 모든 것을 닫아 달라고 요청합니다.

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```

위의 접힌 띠는 Rust 형태뿐입니다. TSX 대응물은 앞 쌍과 같은 빈 `<HkModalBreadcrumb />`이고, 레지스트리 스택이 없으면 아무것도 렌더링하지 않습니다.

## 두 형태가 다른 점

Vue는 살아 있는 DOM을 측정합니다. 모든 크럼의 오프스크린 복제본이 띠의 자이고, 앱 헤더가 중심선을 주며, `ResizeObserver`가 웹폰트 교체로 상자가 움직이면 접기를 다시 결정하고, 느린 타이머가 맨 위를 다시 도출합니다. 또한 띠는 오버레이 루트로 텔레포트하고, 시트 계열을 위해 상단 띠를 `<body>`에 게시하며, 자체 팝오버 둘의 Escape를 소유합니다.

**[D]** Rust 미러에는 **측정 API가 없습니다**. `hidden_count`, `strip_top_px`, `max_width_px`는 호스트가 넘기며, `None`이면 폴백 지오메트리(위 간격 하나에 띠 높이 43px의 절반을 더한 값)로 칠해지고, 복제본은 여전히 렌더링되므로 그것을 측정하는 호스트도 같은 자를 얻습니다. 측정값을 그 값들로 바꾸는 계산은 평범한 함수로 내보냅니다. `modal_breadcrumb_fold_count`, `modal_breadcrumb_content_budget`, `modal_breadcrumb_strip_top`, `modal_breadcrumb_sheet_band`입니다.

**[D]** 텔레포트도, 오버레이 루트도, 팝업 레지스트리도 없습니다. 띠는 놓인 자리에서 렌더링되고, 레이어 목록은 `layers` prop으로 도착하며, 따라서 메뉴는 Vue의 메뉴처럼 자기가 등록한 시트를 스스로 내리지 못합니다. 메뉴 팝오버가 blocking 레이어로 등록되는 호스트는 그 id를 `layers`에서 직접 빼야 합니다. **[D]** Escape는 자체 패널에 대해 미러된 `Popover`가 소유합니다. 띠를 더 넓은 Escape 체인 안에 두어야 하는 호스트는 거기에 마운트하십시오. 전체 레이어 행은 이 컴포넌트가 렌더링하는 `HkMenuPanel` / `HkMenuActionItem` DOM 훅(`hk-menu-list`, `hk-menu-action-item`)이며, 그 컴포넌트들의 인스턴스가 아닙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**속성** — `ModalBreadcrumb`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

## 접근성

- 띠는 `aria-live="polite"`를 가진, "Window layers"로 이름이 붙은 `<nav>`입니다. 레이어가 들어오거나 나가면 사용자 몰래 바뀌지 않고 영역 업데이트로 알려집니다. 스택을 얕게 유지하십시오. 깊은 스택은 열 때마다 재알림의 폭발을 일으킵니다.
- 레이블은 Vue 쪽이 `hikari::modal.stackLabel`이고 Rust 쪽이 `components.hk.modalBreadcrumb.stackLabel`입니다. 두 키 네임스페이스 아래의 같은 영어 리터럴이므로, 한 사전에만 번역을 추가하면 두 형태가 서로 다른 언어를 쓰게 됩니다.
- 측정 복제본은 `aria-hidden="true"`이므로 스크린 리더 사용자는 각 레이어를 두 번이 아니라 한 번 듣습니다. 자는 모든 크럼을 자연 폭으로 복사한 것이고, 속성이 없으면 접근성 트리에서 띠가 두 배가 될 것입니다.
- 잘린 레이블은 접근 가능한 이름이 잘린 문자열이 아니라 **온전한** 레이어 이름인 `<button>`입니다. 잘리지 않은 레이블은 포커스 정지점이 없는 평문입니다. 따라서 잘린 크럼은 키보드로 도달할 수 있고, 활성화하면 드러내기 표면이 열립니다.
- "…" 트리거는 `aria-label` "All layers", `aria-haspopup="dialog"`, `aria-expanded`를 가진 `<button>`이므로 메뉴가 나타나기 전에 상태가 알려집니다. 메뉴 자체는 현재 레이어가 선택으로 표시된 `role="menuitem"` 행들의 `role="menu"` 리스트입니다.
- 메뉴, 드러내기, 시트에서 빠져나오는 Escape는 Rust 쪽에서는 미러된 `Popover`의 일입니다. Vue 쪽에서는 두 표면 중 하나라도 열려 있는 동안 띠가 Escape를 듣습니다.

## 관련 컴포넌트

- [DockBar](./dock-bar.md) — 페이지 가장자리 위에 떠 있는 크롬의 다른 하나입니다. 이쪽은 상단을 가로지릅니다.
- `HkModal` — 크럼이 이름을 지니는 창 레이어입니다.
- `HkDrawer` — 모달과 똑같이 스택에 합류하는 측면 레이어입니다.
- `HkPopover` — 메뉴와 드러내기가 함께 쓰는 앵커 또는 시트 형태를 소유합니다.
