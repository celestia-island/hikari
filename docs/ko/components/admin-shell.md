---
title: 관리자 셸
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell 관리자 셸

`HkAdminShell`은 라이브러리의 일반화된 셸의 admin face입니다. 헤더 밴드, 선택적 데스크톱 사이드바(또는 모바일 서랍), 자체 패딩을 가진 스크롤 콘텐츠 영역, 상태 스트립을 위한 고정 푸터 밴드가 있는 전체 높이 프레임입니다. **문서** 모드의 `HkFaceShell`을 얇게 감싼 래퍼로, 구조적인 것은 모두 안쪽 셸에 살고 이 컴포넌트는 정확히 한 가지만 더합니다. 헤더 슬롯이 읽는 액션 바 채널입니다.

- 콘솔 페이지에 문서화된 프레임 전체가 필요할 때 쓰십시오. 위에는 크롬, 옆에는 내비게이션, 스크롤되는 콘텐츠 영역 하나, 아래에는 상태 밴드입니다.
- 자체 액션 바를 소유하는 face, 또는 자체 콘텐츠 생명주기를 관리하는 캔버스 / 3D 스테이지는 대신 `FaceShell`을 직접 사용합니다. 스테이지 모드가 여기에 prop으로 없는 이유가 그것입니다.
- 프레임 안의 밴드는 평범한 컴포넌트입니다. `header` 슬롯에는 보통 `AdminHeader`가, `footer` 슬롯에는 보통 `StatusBar`가 들어가고, 사이드바에는 콘솔이 쓰는 내비게이션이 무엇이든 들어갑니다.

## 임포트

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell`과 `HkFaceShell`은 모두 Vue 배럴에 있고, 호스트 래퍼가 그에 맞춰 타입을 지정할 수 있는 슬롯 페이로드 타입(`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, …)도 함께 있습니다. Rust 쪽에서 `AdminShell`은 **크레이트 루트** 컴포넌트이고 props가 prelude에 있으므로 `rsx!` 블록 표기가 동작합니다. 그 모듈은 안쪽 셸(`FaceShell`, `FaceShellProps`, `FaceShellContentMode`, `FaceShellRailStyle`)과 패딩 스캔 헬퍼도 재내보내며, Vue 모듈이 같은 자리에서 내보내는 것과 일치합니다.

## 프레임, 슬롯, 그리고 래퍼가 더하는 단 하나

프레임은 안쪽 셸의 것입니다. 헤더 밴드, 사이드바와 스크롤되는 메인 영역을 담은 본문 행, 호스트가 채우는 고정 푸터 밴드로 이루어집니다. 슬롯은 `header`, `sidebar`, `user_panel`(서랍 푸터), `content`, `footer`, `overlays`입니다. Vue에서 각 슬롯은 스코프 함수입니다. `header`는 `isDesktop`, `showHamburger`, `compact`, `onHamburger`, `onOpenDrawer`와 (이 래퍼를 통해) `actions`를 받고, `sidebar`는 `collapsed` / `onNavigate`와 서랍 사본에서는 `inDrawer`를 받습니다. 미러에서 슬롯은 `Element`이므로, 호스트는 자체 props에서 밀도를 읽고 주입된 `onNavigate` 대신 `on_mobile_open_change(false)`로 서랍을 닫습니다.

Vue 래퍼가 더하는 것은 액션 바입니다. `provideActionBar()`를 호출하고 등록된 액션을 슬롯 순서대로 평면 vnode 목록으로 헤더 슬롯에 넘깁니다. **[D]** 그 채널은 미러링할 수 없습니다. provide/inject 저장소는 이 tairitsu 릴리스에서 렌더 단위 훅이기 때문입니다. 따라서 미러링된 `header` 슬롯은 `actions` 매개변수를 받지 않고, Rust 호스트는 자체 헤더 요소에 액션 클러스터를 직접 넘깁니다. 가운데 구역도 반대편에서 같은 이야기입니다. Vue 셸은 위에서 제공된 바를 읽어 `center`를 중계하지만, 미러는 `AdminHeader`의 `center`를 그냥 받습니다.

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

두 카드가 같은 프레임을 설명합니다. Vue 카드는 두 밴드가 원래 그 컴포넌트를 위한 것이어서 헤더를 `HkAdminHeader`에, 푸터를 `HkStatusBar`에 넘깁니다. Rust 카드는 미러의 모든 슬롯이 그저 요소이므로 평범한 마크업으로 같은 슬롯 경계를 유지합니다.

## 제어된 상태 계약

Vue 셸은 모바일 서랍 플래그와 레일 장치(엿보기 체류, 유예, 고정)를 컴포넌트 안에 둡니다. 미러는 그럴 수 없습니다. 이 tairitsu 릴리스에서는 인스턴스별 신호가 렌더마다 재할당되기 때문입니다. 그래서 안쪽 셸이 예전에 저장하던 모든 것이 여기서는 **제어 prop**입니다. `mobile_open`과 `on_mobile_open_change`, `sidebar_rail_style`과 `on_sidebar_rail_style_change`, `peeking`, `pinning`, 그리고 호스트가 공급하는 `viewport_width`입니다. 레일의 포인터와 키 경계는 `on_rail_pointer_enter` / `_leave` / `_move`와 `on_rail_keydown`으로 드러나므로, 호버 엿보기 동작을 원하는 호스트는 프레임을 포크하지 않고 그 상태 기계를 구현합니다.

모든 호스트에 중요한 두 가지 크기 prop이 있습니다. `viewport_width`(기본값 `0.0`으로, "아직 측정되지 않음"을 뜻하며 데스크톱으로 읽혀 첫 페인트가 서랍을 번쩍이게 하지 않습니다)와 `mobile_breakpoint`(기본값 `1024`)입니다. 안쪽 셸은 그 두 값으로 데스크톱과 서랍을 정하고, Vue 쪽은 대신 실제 창을 측정하며 첫 페인트를 데스크톱으로 제한해 SSR과 하이드레이션이 일치하게 합니다.

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

레일 스타일과 서랍 플래그가 호스트가 다시 쓰는 값이며, 프레임 안에서는 아무것도 이를 영속화하지 않습니다. 따라서 다시 로드해도 접힘을 기억하는 콘솔은 값을 직접 저장합니다. Vue 카드는 `sidebarRailStyle`을 단방향 prop으로 바인딩합니다. 채널은 이 래퍼가 아니라 안쪽 셸이 선언하고 발생시키므로, `HkAdminShell`에 쓴 리스너는 타입 검사를 통과하지 못합니다(vue-tsc는 그곳의 `onUpdate:sidebarRailStyle`을 "does not exist on type …"으로 거부합니다). 뒤집힘을 들어야 하는 호스트는 안쪽 셸과 그 채널로 가거나, 래퍼를 유지하면서 prop을 자기가 설정하는 상태로 취급합니다. 미러는 같은 분리를 prop과 `on_sidebar_rail_style_change`로 표현합니다.

## 콘텐츠 모드, 패딩과 face의 델타

래퍼는 admin face가 정의상 문서 모드인데도 `contentMode` prop을 선언합니다. 이 선언은 엉뚱한 `content-mode="stage"` 속성이 (그곳에서는 prop인) 안쪽 셸로 통과해 프레임을 조용히 뒤집는 일을 막기 위해 존재합니다. 미러에는 그런 prop이 전혀 없습니다. 프로젝션이 `content_mode`를 문서로 고정하며, 더 강한 경로로 같은 보장을 줍니다.

`contentPadding`은 스크롤 컨테이너가 아니라 안쪽 래퍼에 적용되므로 카드 그림자가 뷰포트 가장자리에서 잘리지 않습니다. `contentBleedOnMobile`은 캔버스 페이지를 위한 페이지별 선택 사항입니다. 브레이크포인트 아래에서는 패딩의 가로 절반이 빠지고 세로 여백은 남습니다. 스캐너가 안전하게 다시 쓸 수 없는 패딩 문자열(단독 CSS 전역 키워드, 주석, 백슬래시 이스케이프, `!important`, 짝이 맞지 않는 함수나 따옴표)은 브라우저가 선언 전체를 버릴 위험을 감수하지 않고 원문 값으로 대체됩니다. `contentKey`는 콘텐츠를 패밀리 크로스페이드에 통과시켜 페이지 교체가 하드 컷이 아니라 용해되도록 합니다.

**[D]** 문서화된 델타를 요약합니다. `sidebarPeekDelay`와 `sidebarPeekGrace`는 엿보기 상태 기계와 함께 은퇴했습니다(전달된 밀리초 값은 아무것도 구성하지 못하는데, 체류 타이머가 미러링되지 않은 `useSidebarRail`에 살기 때문입니다). 액션 바 채널은 위에서 설명한 대로 사라졌습니다. `onSidebarRailStyleChange`는 래퍼를 통해 의미를 유지합니다. 그리고 `contentMode`는 prop이 아닙니다. 이 face *가* 문서 모드이기 때문입니다. 프레임은 셸 자체의 `data-*` 훅도 지닙니다. `data-shell-booting`은 마운트 전 브레이크포인트 게이트를 위해 Vue에 있지만, 폭이 첫 페인트부터 prop인 미러에서는 의미가 없습니다.

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

카드는 캔버스 쪽에 가까운 페이지를 휴대폰 bleed에 선택하고 푸터 밴드의 높이를 명시적으로 확보합니다. "호스트가 자체 고정 바를 프레임 바깥에 둔다"는 경우이며, prop이 존재하는 이유가 그것입니다. 푸터 슬롯도 prop도 없으면 아무것도 확보되지 않습니다.

`contentPadding`을 넘기지 않으면 지오메트리는 안쪽 셸의 반응형 콘텐츠 여백에 맡겨집니다 — 뷰포트를 따르는 좌우 여백과 각 콘텐츠 가장자리의 드래그 레일. [FaceShell](./face-shell.md) 참조. 명시적 `contentPadding`은 여전히 호스트의 문자 그대로 판단이며 chrome은 렌더링하지 않습니다. 위의 문단들은 명시적 형태를 설명합니다.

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**속성** — `AdminShell`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## 접근성

- 프레임은 자신이 조합하는 영역 주위에 실제 `header`, `main`, `footer` 요소를 렌더링하므로, 셸이 페이지의 최상위 레이아웃일 때 밴드가 `banner` / `main` / `contentinfo` 랜드마크가 됩니다. article 안에 중첩하면 범위가 한정됩니다.
- 사이드바는 `<aside>`(또는 그를 감싸는 레일 호스트 래퍼)입니다. 이름이 붙어 있을 때만 `complementary` 랜드마크가 되므로, 그 안의 내비게이션은 제목으로 시작하거나 nav 자체가 레이블을 가져야 합니다.
- 모바일 서랍은 자체 포커스와 닫기 동작을 가진 실제 `Drawer`이며, 프레임은 언제 마운트할지만 결정합니다. `mobile_open`은 호스트가 제어하므로, 플래그를 다시 쓰는 것을 잊은 호스트는 스크림 뒤에 서랍을 열어 둔 채로 남깁니다.
- 헤더 슬롯이 렌더링하는 햄버거는 슬롯 자체의 컨트롤(`showHamburger`)에서 옵니다. 프레임은 하나도 그리지 않으므로 토글의 접근 가능한 이름은 헤더의 책임입니다(`AdminHeader`는 자체 버튼용으로 하나를 공급합니다).
- 푸터 밴드는 툴바 z-index를 가진 `position: fixed`이므로 그 아래로 스크롤된 콘텐츠는 시각적으로 가려집니다. 밴드 높이(채워진 `footer` 슬롯 또는 명시적 `footer_height`)를 확보해야 마지막 행까지 닿을 수 있습니다.

## 관련 컴포넌트

- [AdminHeader](./admin-header.md) — 이 셸의 `header` 슬롯에 들어가는 세 구역 상단 바로, 모바일 햄버거와 사용자 드롭다운을 갖습니다.
