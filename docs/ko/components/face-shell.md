---
title: 페이스 셰
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell 페이스 셸

`HkFaceShell`은 모든 응용 페이스가 자기 크롬을 걸어 두는 단일 프레임입니다: 헤더 밴드, 선택적인 사이드바(또는 모바일 서랍)가 있는 본문 행, 패딩된 뷰포트 안에서 스크롤되거나(**document** 모드) 전체 영역을 받아 스스로 관리하는(**stage** 모드) 콘텐츠 영역, 고정 푸터 밴드, 그리고 마지막에 렌더링됩니다 오버레이 슬롯로 이루어집니다. `HkAdminShell`은 이 셸를 document 모드에 고정한 것이고, 자기 액션 바를 소유하는 콘솔이나 자기 콘텐츠 생명주기를 소유하는 캔버스는 이 컴포넌트를 직접 사용합니다.

- 페이스가 stage일 때(예: 2D 보드, 3D 장면) 또는 페이스가 자체 액션 바를 가져와 어민 래퍼의 채널을 상속해서는 안 될 때 직접 사용하십시오.
- 페이지가 평범한 문서형 콘솔일 때는 [AdminShell](./admin-shell.md)을 사용하십시오: 같은 프레임이고 액션 바 연결이 더해지며, stage 모드가 의도적으로 빠져 있습니다.
- 프레임은 두 언어 모두에서 **자체 스타일시트를 배포하지 않습니다**: 호스트의 어민 유틸리티 클래스와 몇 가지 `hk-` 레이아웃 후크만 렌더링하고, 그 크롬 시트를 배포하지 않는 호스트는 구조만 받고 옷은 받지 못합니다.

## 임포트

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell`과 그 슬롯 페이로드 타입(`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, `HkFaceShellSidebarSlot`, `HkFaceShellUserPanelSlot`, `HkFaceShellFooterSlot`)은 Vue 배럴에 있으므로, 호스트 래퍼가 자기 `slots` 객체에 타입을 붙여 슬롯별 파라미터 검사를 받을 수 있습니다. Rust 쪽에서 `FaceShell`은 **크레이트 루트** 컴포넌트이고 prop은 prelude에 있습니다. 모드 열거형은 `FaceShellContentMode`, 레일 스타일 열거형은 `FaceShellRailStyle`이고 둘 다 크레이트 루트에 있습니다.

## document 모드와 stage 모드

`content_mode`는 콘텐츠가 아니라 콘텐츠 *주변*의 호스트를 고릅니다: document 모드에서는 콘텐츠 stage가 패딩 래퍼 안의 스크롤 뷰포트(`overflow: auto`)로 감싸이므로 페이스가 페이지를 대신 스크롤해 줍니다. stage 모드에서는 stage가 발가지로 렌더링하고 페이스가 스크롤, 캔버스, 뜨는 레이어를 소유합니다. stage 자체는 두 모드에서 같습니다 — `content_key`가 있으면 가족 크로스페이드를 거쳐 페이지 교체가 디저박하게 되고, 없으면 슬롯이 그대로 렌더링됩니다.

`content_padding`은 document 모드 전용이고 뷰포트 안쪽에 적용되므로 카드 그림자가 가장자리에서 잘리지 않습니다. `content_bleed_on_mobile`은 페이지별 캔버스 참여 옵션입니다: 브레이크포인트 미만에서는 패딩의 가로 절반이 제거되고 세로 여백은 유지됩니다. 스캐너가 안전하게 다시 쓸 수 없는 패딩 값은 원본 값으로 되돌아갑니다.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

document 카드는 평범한 콘솔 페이지입니다: 패딩되고, 스크롤되며, 라우트 변경에 크로스페이드되도록 키가 잡혀 있습니다. Vue의 슬롯은 밀도 페이로드를 받는 함수이고, 미러에서 슬롯은 엘리먼트이므로 호스트가 자기 prop에서 밀도를 읽습니다.

## 오버레이 슬롯과 stage 모드가 있는 이유

stage 모드가 이 컴포넌트가 존재하는 이유입니다. 보드, 캔버스, 3D 장면은 별도의 패딩 래퍼나 프레임 자체의 스크롤 뷰포트 없이 크롬 아래 영역을 채워야 합니다. 그림 표면 위의 휠은 페이지를 스크롤하는 대신 확대해야 하므로 장면이 둘 다를 관리합니다. `contentMode: FaceShellContentMode::Stage`(Vue: `contentMode="stage"`)를 전달하면 뒤 래퍼를 둘 다 제거하고 콘텐츠 stage를 main 엘리먼트 안에 직접 렌더링됩니다.

`overlays`는 푸터 밴드 뒤, 셸 루트 안에서 렌더링하므로 페이스가 소유한 뜨는 레이어(도구 팔레트, 미니맵, 토스트 스택)가 어디로도 텔레포트되지 않고 프레임 자체의 밴드 위에 놓입니다.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

그 펜스에서 주의할 이름이 둘 있습니다: `content_mode`는 Vue의 `contentMode`를 미러에서 쓴 이름이고, 열거형의 변형은 `FaceShellContentMode::Stage`입니다. 오버레이 슬롯는 `Option<Element>`이므로 `Some(…)`이 필요합니다.

## 사이드바, 서랍, 레일

사이드바는 선택 사항이고 두 가지 삶을 삽니다. 데스크톱에서는 `sidebar_width`(기본 `224px`)의 `<aside>`로 렌더링하고 `sidebar_collapsed`이 설정되면 완전히 숨겨집니다. 모바일(`mobile_breakpoint` 기본 `1024` 미만)에서는 호스트가 `mobile_open`으로 열고 `on_mobile_open_change`로 되돌려 받는 `Drawer` 안으로 옮겨집니다. `nav_title`은 서랍에 이름을 붙이고, `drawer_panel_class`는 그 패널에 범위 후크를 더하며, `user_panel`은 서랍의 푸터입니다.

`sidebar_collapsible`은 아이콘 레일 기능을 켜는데, 레일 패널과 크로스페이드 세대, 토글을 가진 `aside.hk-sidebar-rail-host`이고 레일 너비는 `sidebar_collapsed_width`(기본 `56px`)입니다. Vue는 그 기하학을 `useSidebarRail`(호버 재류, 유예 시간, Escape, 고정)으로 구동하고, 미러는 기하학을 따릅으며 기계의 입력을 `rail_style`, `peeking`, `pinning`과 포인터/키 가장자리로 prop과 콜백에 노출합니다.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

Vue 카드는 슬롯 페이로드(`collapsed`, `peeking`, `inDrawer`)에서 밀도를 읽고, Rust 카드는 자기 쪽에 같은 값(`rail_style`, `peeking`, 그리고 넘겨준 너비)을 가집니다. 미러의 슬롯는 엘리먼트이고 파라미터를 실을 수 없기 때문입니다.

## 상태, 뷰포트, 문서화된 차이

`viewport_width`는 Vue의 실시간 측정에 대한 미러의 답입니다: `0.0`은 "아직 측정 안 됨"을 의미하고 데스크톱으로 읽히므로 첫 페인트가 모바일 서랍을 번쩍이지 않으며, 호스트가 측정된 너비를 나중에 주입합니다. Vue는 대신 살아 있는 창을 측정하고, SSR과 클라이언트가 일치하도록 첫 페인트를 데스크톱으로 제한하며, 마운트 전 창을 `data-shell-booting`으로 표시해 CSS가 좁은 사이드바를 휴대폰 화면에서 배제할 수 있게 합니다.

**[D]** 나머지 차이는 미러 자체 파일 헤더가 지적하는 것과 같습니다: 레일 기계는 호스트 것이고(재류, 유예 시간, Escape, 고정은 제어 된 prop과 콜백입니다), 레일 교체와 토글은 형제 미러들로 구성되고 교체는 세대를 평범한 `Element`로 받으므로 스코프 된 `{ rail }` 파라미터는 사라졌습니다. 스코프 슬롯는 제어 상태가 되고(`sidebar` / `user_panel`은 엘리먼트기 때문에 밀도는 prop에서 옵니다), `contentKey`는 Vue에서 숫자를 받지만 여기서는 `String`을 받습니다(호스트가 포맷하고 값은 신원일 뿐입니다). 모바일 서랍에 텔레포트는 없으며(패널은 자기 시트에서 `position: fixed`), `transitions`의 `onTransitionend` 후크는 이주해 대응물이 없으므로 패널을 고정하는 호스트가 고정 창을 스스로 끝내야 합니다.

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

`mobile_open`이 설정된 390px 뷰포트가 휴대폰 형태입니다: 데스크톱 사이드바는 사라지고 서랍("내비게이션" 제목)이 내비를 담당합니다. 플래그가 제어 되므로 서랍 안에서 닫으려는 누름은 `on_mobile_open_change(false)`로 돌아옵니다.

## 반응형 콘텐츠 여백

`contentPadding`을 넘기지 않는 셸은 자체 반응형 지오메트리를 렌더링합니다: 위아래 여백은 `1.5rem`, 좌우 콘텐츠 여백은 뷰포트를 따릅니다 — `clamp(16px, 4vw, 128px)`, 휴대폰의 16px 하한에서 대형 화면의 128px까지. 각 콘텐츠 가장자리에는 드래그 레일이 붙습니다: 어느 레일을 드래그해도 이 기기 전용의 하나의 수동 폭이 설정되고, 양쪽 여백은 함께 움직이며 같게 유지되며, `[16px, min(128px, 10vw)]`로 실시간 클램프되고(넓은 화면에서 저장한 값은 뷰포트가 좁아지면 함께 줄어듭니다), 그 하나의 값으로 테마 저장소에 영속화되고, 어느 레일이든 두 번 클릭하거나 레일에 포커스를 둔 채 Delete/Backspace를 누르면 공식으로 돌아갑니다. 레일은 실제 separator입니다: 화살표 키로 움직이고(Shift는 더 넓게 한 걸음), 공유 현재 폭이 separator의 값입니다. 레일은 보조 기술을 위해 측별로 이름을 가지며, separator 값에는 px 단위가 붙고, 포커스된 레일에서 Delete/Backspace를 누르면 공유 여백이 초기화됩니다.

어느 쪽 레일이든 포인터를 올리거나 키보드로 포커스(focus-visible)하거나 드래그하면 미러 쌍의 양쪽이 함께 켜집니다: 두 레일의 핸들과 공유 [EdgeGlow](./edge-glow.md) 페인터가 한꺼번에 밝아져 양쪽 콘텐츠 가장자리 안쪽에 옅은 내부 발광을 그립니다(한쪽만 켜지는 일은 없습니다). 드래그하면 두 콘텐츠 가장자리가 나란히 움직입니다. 레일과 발광은 데스크톱 문서 레이아웃에만 존재합니다: 휴대폰은 공식의 16px 하한을 유지하고 chrome은 전혀 없으며, 스테이지 페이스는 완전히 자체 지오메트리를 가지고, 명시적 `contentPadding`을 넘긴 셸은 그것을 문자 그대로 받아들여 레일을 절대 렌더링하지 않습니다 — 명시적 padding은 호스트의 판단입니다. `contentPaddingAdjustable`(기본 켜짐)은 반응형 padding은 원하지만 드래그 chrome은 원치 않는 호스트를 위한 옵트아웃입니다. Delta [D]: Rust 미러는 같은 반응형 padding 공식을 렌더링하지만 드래그 레일·수동 폭·내부 발광은 Vue 런타임 chrome이라 미러는 재현하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**속성** — `FaceShell`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## 접근성

- 프레임은 실제 `header`, `main`, `footer` 엘리먼트를 렌더링하므로 프레임이 페이지의 최상위 레이아웃일 때 그 밴드는 `banner` / `main` / `contentinfo` 랜드마크가 되고, article이나 section 안에 중첩하면 범위가 좁혀집니다.
- 사이드바는 `<aside>`이고 이름이 있을 때만 `complementary` 랜드마크이므로, 내부의 내비게이션이 제목을 가지거나 nav에 레이블이 붙어야 합니다. 레일 호스트도 같은 `aside` 엘리먼트를 유지합니다.
- 모바일 서랍은 미러의 `Drawer`입니다: 패널의 모달 동작은 그것이 소유하고, 이 프레임은 언제 마운트할지만 소유합니다. `mobile_open`이 제어 되므로 플래그를 되쓰지 않으면 서랍이 내용 위에 열린 채로 남습니다.
- 햄버거 버튼은 프레임이 그리지 않습니다: `header` 슬롯가 `showHamburger` / `onHamburger`를 받고 호스트가 거기서 렌더링됩니다 컨트롤이 자기 접근 가능한 이름을 소유합니다(Vue: `Header`의 토글은 자기 레이블을 가집니다).
- 푸터 밴드는 툴바의 z 인덱스에 고정됩니다. 그 높이를 확보하는 것(채워진 `footer` 슬롯 또는 명시적 `footer_height`) 이 마지막 내용 행이 그 위에서 도달 가능하게 해 줍니다.
- 프레임은 자체 포커스 관리를 가지지 않습니다: 포커스 순서는 DOM을 따릅며(헤더, 사이드바/서랍, 콘텐츠, 푸터), 서랍 자체의 트랩이 유일한 모달 동작입니다.

## 관련 컴포넌트

- [AdminShell](./admin-shell.md) — 이 프레임을 document 모드에 고정하고, 어민 액션 바 채널을 더하며 stage 모드가 없는 것입니다.
