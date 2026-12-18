---
title: 관리자 헤더
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader 관리자 헤더

`HkAdminHeader`는 콘솔의 세 구역 상단 바입니다. 시작 쪽에는 햄버거와 로그인한 아이덴티티(아바타 트리거와 사용자 드롭다운 포함)가, 가운데 쪽에는 페이지가 소유하는 컨트롤이, 끝 쪽에는 액션 클러스터, 선택적 비상 정지, 테마 토글이 들어갑니다. 이 바는 여러분이 *어디에* 있는지를 알려 줄 뿐 *누구인지*는 말하지 않습니다. 로그인한 이름은 드롭다운의 아이덴티티 블록에 살고, 바 자체의 텍스트는 현재 뷰의 제목입니다.

- [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md)의 `header` 슬롯입니다. 셸이 바에 모바일 햄버거와 가운데 그룹 입력을 넘기고, 바는 셸이 필요로 하는 서랍 이벤트를 셸에 돌려줍니다.
- 휴대폰에서는 바가 `avatarAction="drawer"` 모드로 전환되며, 아바타가 드롭다운 대신 내비게이션 서랍을 여는 버튼이 됩니다.
- 비상 정지 클러스터는 바가 소유하는 유일한 파괴적 컨트롤입니다. 호스트마다 선택하는 방식이고 기본값은 꺼짐입니다.

## 임포트

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader`는 Vue 배럴에 그 이름과 `HAdminHeader`로 들어 있으며, 호스트 래퍼가 타입을 맞출 수 있도록 슬롯 페이로드 타입도 함께 있습니다. Rust 쪽에서 `AdminHeader`는 prelude props를 가진 **크레이트 루트** 컴포넌트라서 `rsx!` 블록 형태가 동작합니다. 보조 데이터 타입(`AdminHeaderGroup`, `AdminHeaderAvatarAction`, `LocaleOption`, `PopoverAnchorRect`)도 크레이트 루트에 있습니다. 이 바는 **두 언어 모두에서 스타일시트가 없습니다**. 쓰는 클래스는 전부 admin 토큰 시트의 호스트 유틸리티 클래스이므로, 그 크롬을 배포하지 않는 호스트는 모양 없이 마크업만 얻습니다.

## 세 구역과 아이덴티티

시작 쪽에는 차례로 햄버거(`show_hamburger`일 때), 아바타 트리거(아이덴티티가 마운트되었을 때), 서랍 모드용 스페이서, 제목(메뉴 모드에서만)이 들어갑니다. 드롭다운 표면 안에서는 아이덴티티 블록(대기 스피너 또는 이름, 이메일, 그룹 배지가 있는 프로필 카드), 항목 순서대로의 메뉴 행, `logout` 앞의 호스트 행, 가운데 구역, 끝 구역 순으로 렌더링됩니다. 아이덴티티(이름 또는 이메일)가 있는 메뉴에서는 `Avatar` 행이 `avatar-modal` 슬롯의 존재 여부를 따릅니다. 에디터가 없는 호스트는 슬롯을 넘기지 않고 이 행도 나오지 않습니다. 슬롯이 넘어온 이상 그 본문이 무엇을 그리든 행은 남습니다. 이 규칙이 관할하는 행은 `Avatar` 행 하나입니다——언어 캐스케이드, 외부 링크, 호스트 자체의 `user-menu-items` / `user-menu-extra` 행, 로그아웃은 각자의 props와 슬롯을 따릅니다. 구조상 `Avatar` 행이 없는 메뉴 형태가 둘 있습니다. 아이덴티티가 아직 로드되지 않은 동안 메뉴에는 호스트가 어떤 슬롯을 넘기든 강제 로그아웃 행 하나만 놓입니다. 또한 브랜드가 붙은 데스크톱 면(메뉴 모드에서 `brand` / `brandSrc`가 제공된 경우)은 드롭다운 자체를 마운트하지 않습니다.

`manage-identity-mounting`은 기본값이 아니라 실제 규칙입니다. 트리거는 호스트가 `username`, `user_email`, `avatar_url`, `signing_in_label` 중 하나를 제공했거나 강제 로그아웃일 때만 렌더링되며, Vue의 `identityMounted` 계산 속성과 일치합니다. 아바타 글자는 두 구현 모두 빈 이름에 대해 `?`로 대체되고, `avatar_url`은 제어된 실패 래치(`avatar_failed`)를 가진 이미지로 렌더링됩니다. 깨진 이미지는 호스트가 소유하는 상태이기 때문입니다.

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    avatarUrl="https://example.com/avatar.png"
    userGroups={[{ id: "admins", name: "Administrators" }]}
    onLogout={() => {}}
    onHamburger={() => {}}
    showHamburger
  />
);
```

```hikari rust
fn top_bar() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        avatar_url: "https://example.com/avatar.png".to_string(),
        user_groups: vec![],
        signing_in_label: None,
        show_hamburger: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {top_bar()} } }
```

제목은 아바타 옆에 있고 사용자가 아니라 현재 뷰를 나타내며, 그룹 칩은 드롭다운 안의 작은 배지로 렌더링됩니다. 이 정적 프레임에는 드롭다운에 관한 어떤 것도 없습니다. 그것은 아래의 `user_menu_open`이 결정합니다.

## 드롭다운, 그 앵커와 제어된 상태

`user_menu_open`은 **미러에서** 제어 플래그입니다. Vue에서는 바가 열림 상태를 내부에서 소유하고, 그것을 심거나 읽을 prop이 없습니다. `avatarAction="menu"` 모드에서는 아바타 누름이 이를 토글하고, `"drawer"` 모드에서는 `avatarClick`을 발생시킵니다(셸이 내비게이션 서랍을 열며, 서랍은 `userPanel` 푸터에 같은 사용자 내용을 담고 있습니다). 행은 키와 함께 `on_menu_select`로 보고하며, 키는 `avatar`, `locale:<code>`, `go-to-frontend`, `logout`, `force-signout` 중 하나입니다. 바는 행 누름, Escape, 또는 호스트가 플래그를 다시 쓸 때 드롭다운을 닫고, 미러는 그 디스패치를 순수 함수 `admin_header_menu_action`으로 노출합니다.

표면은 사각형에 앵커됩니다. `menu_anchor`는 선택적 `PopoverAnchorRect`이고(미러는 `feedback::popover::anchor_rect_from_element_id`를 통해 요소 id에서 이를 측정합니다), 없으면 패널은 가장 가까운 위치 지정 조상에 고정됩니다. `menu_offset`은 간격이며, `HkMenu`처럼 기본값이 6입니다.

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    userGroups={[{ id: "admins", name: "Administrators" }, { id: "ops", name: "Operations" }]}
    localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    currentLocale="en"
    goToFrontendLabel="Go to frontend"
    logoutLabel="Sign out"
    onLocaleSelect={() => {}}
    onLogout={() => {}}
  />
);
```

```hikari rust
fn open_dropdown() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        user_groups: vec![],
        locale_options: vec![LocaleOption {
            code: "en".to_string(),
            label: "English".to_string(),
        }],
        current_locale: Some("en".to_string()),
        go_to_frontend_label: Some("Go to frontend".to_string()),
        logout_label: Some("Sign out".to_string()),
        user_menu_open: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {open_dropdown()} } }
```

Vue 카드는 드롭다운 내용(그룹, 로케일, 행 레이블)을 구성하지만 열림 상태는 내부에 둡니다. Vue에서는 바가 `userMenuOpen`을 소유하고 미리 열어 둘 prop이 없습니다. Rust 카드는 `user_menu_open: true`를 넘기며, 미러에서는 이것이 제어 prop이라 허용되므로 그 카드는 열린 표면을 그립니다. 아이덴티티 블록이 먼저, 그다음 로그아웃에 위험 잉크와 현재 로케일에 체크가 붙은 행들이 옵니다. 둘을 나란히 놓으면 두 API가 형태에서 갈라지는 유일한 지점입니다. Vue는 드롭다운 엔진(내부의 `HkMenu`)을 숨기고, 미러는 그 상태를 노출합니다.

## 액션 클러스터, 비상 정지와 델타

`actions`(Vue) / `header_actions`(미러)는 끝 구역의 클러스터로 순서대로 렌더링되는 vnode의 평면 목록입니다. `AdminShell` 안에서는 Vue 래퍼가 자신이 제공하는 액션 바에서 그 목록을 공급하므로 대부분의 호스트는 이를 넘기지 않습니다. `FaceShell`을 직접 쓰는 face는 자기 목록을 넘깁니다.

비상 정지는 `show_emergency_stop`으로 선택하며, 대기 상태와 작동 상태의 레이블/툴팁 쌍(`emergency_stop_label` / `.._title`과 `.._active_label` / `.._active_title` 변형), `emergency_stop_active` 잉크(`is-active`), 진행 중인 누름을 위한 `emergency_stop_loading`이 있습니다. `emergency_stop_extra`가 그 뒤에 렌더링되고, `theme_toggle`이 그다음에 옵니다. `center`는 페이지가 소유하는 가운데 그룹(필터 스트립, 세그먼트 선택기)으로, Vue에서는 셸의 가운데 채널에서 오고 미러에서는 평범한 prop입니다.

**[D]** 문서화된 델타입니다. `avatar_failed`와 `menu_avatar_failed`는 내부 이미지 래치가 아니라 제어 prop입니다(호스트가 URL이 바뀔 때 초기화합니다). 드롭다운 *엔진*은 미러링되지 않습니다. Vue의 `HkMenu`는 레벨 경로와 호버 이탈 대기 시간을 소유하지만, 미러는 선택 패널 표면에 `hk-menu-level` 하나를 렌더링하고 행 누름, Escape, 또는 호스트 플래그로 닫습니다. `chrome`은 `--chrome` 인셋 클래스만 고르고, 창 컨트롤 자체는 호스트의 자체 슬롯으로 도착합니다. 대기 아이덴티티 클러스터는 `on_force_sign_out.is_some()`에서 마운트되므로 레이블 없는 핸들러도 트리거를 만듭니다. 그리고 Vue의 `user-menu-extra` 꼬리 밴드에는 아직 미러가 없습니다.

```hikari tsx
import { HkAdminHeader, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkAdminHeader
      title="Providers"
      username="ada"
      userEmail="ada@example.com"
      actions={[<HkIconButton icon="Settings" aria-label="Settings" key="s" />]}
      showEmergencyStop
      emergencyStopActive
      emergencyStopActiveLabel="Stop engaged"
      emergencyStopLabel="Stop all jobs"
      emergencyStopLoading={false}
      onEmergencyStop={() => {}}
    />
    <HkAdminHeader avatarAction="drawer" signingInLabel="Signing in…" onAvatarClick={() => {}} />
  </div>
);
```

```hikari rust
fn action_wing() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        show_emergency_stop: true,
        emergency_stop_active: true,
        emergency_stop_active_label: "Stop engaged".to_string(),
        emergency_stop_label: "Stop all jobs".to_string(),
        center: Some(tairitsu_vdom::VNode::Text(VText::new("Region: cn-east"))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {action_wing()} } }
```

첫 번째 카드는 페이지가 소유하는 가운데 그룹이 있는 작동 중인 비상 정지입니다. 두 번째는 대기 아이덴티티 서랍 모드로, 아바타가 서랍 여는 버튼이 되고 제목과 아이덴티티가 모두 바에서 빠집니다. 미러의 `signing_in_label`도 같은 선택 방식입니다. 이를 넘기면 아직 사용자 이름이 없어도 클러스터가 마운트됩니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `showHamburger` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `chrome` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<VNode[]>` | `() => []` | — |
| `username` | `String` | `""` | — |
| `avatarUrl` | `String` | `""` | — |
| `userEmail` | `String` | `""` | — |
| `userGroups` | `Array as PropType<{ id: string; name: string }[]>` | `() => []` | — |
| `avatarAction` | <code>String as PropType&lt;"menu" &#124; "drawer"&gt;</code> | `"menu"` | — |
| `signingInLabel` | `String` | `undefined` | — |
| `onForceSignOut` | `Function` | `undefined` | — |
| `forceSignOutLabel` | `String` | `undefined` | — |
| `showEmergencyStop` | `Boolean` | `false` | — |
| `emergencyStopActive` | `Boolean` | `false` | — |
| `emergencyStopActiveLabel` | `String` | `""` | — |
| `emergencyStopActiveTitle` | `String` | `""` | — |
| `emergencyStopLabel` | `String` | `""` | — |
| `emergencyStopTitle` | `String` | `""` | — |
| `emergencyStopLoading` | `Boolean` | `false` | — |
| `avatarMenuLabel` | `String` | `undefined` | — |
| `avatarTriggerLabel` | `String` | `undefined` | — |
| `localeMenuLabel` | `String` | `undefined` | — |
| `localeOptions` | `Array as PropType<LocaleOption[]>` | `() => []` | — |
| `currentLocale` | `String` | `undefined` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `logoutLabel` | `String` | `undefined` | — |
| `adminGroupLabel` | `String` | `undefined` | — |
| `goToFrontendLabel` | `String` | `undefined` | — |
| `brandSrc` | `String` | `undefined` | — |
| `brandAlt` | `String` | `""` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**속성** — `AdminHeader`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The open view's title — the bar labels WHERE you are, never who you are (empty hides the node). |
| `show_hamburger` | `bool` | `false` | Show the hamburger (mobile: the shell's drawer trigger). |
| `compact` | `bool` | `false` | Compact bar (`s-glass-header--compact`). |
| `chrome` | `bool` | `false` | Chrome inset (`s-glass-header--chrome`): pass true iff the bar renders the window controls, so the right inset follows the window-controls contract instead of the content inset. |
| `header_actions` | `Vec<Element>` | `[]` | The action cluster (Vue: `actions`, the action-bar channel's rows). |
| `header_action_slots` | `Vec<(PageActionRegistration, Element)>` | `[]` | The header action cluster WITH slot identity (Vue: the ranked `provideActionBar` registrations, relayed as the header slot's `actions` VNodes). |
| `username` | `String` | `""` | Signed-in name: the avatar fallback letter, the dropdown identity block and the pending-state branch. |
| `avatar_url` | `String` | `""` | Avatar image URL (empty renders the letter fallback). |
| `user_email` | `String` | `""` | Signed-in email (the dropdown identity block's second line). |
| `user_groups` | `Vec<AdminHeaderGroup>` | `[]` | Permission groups (the dropdown's badge row). |
| `avatar_action` | `AdminHeaderAvatarAction` | `AdminHeaderAvatarAction::Menu` | What the avatar trigger does (Vue: `avatarAction`). |
| `signing_in_label` | `Option<String>` | `None` | Pending-identity label (also the opt-in that mounts the cluster while the identity is still loading). |
| `force_sign_out_label` | `Option<String>` | `None` | Pending-state escape hatch label (see `AdminHeaderProps::on_force_sign_out`). |
| `show_emergency_stop` | `bool` | `false` | Show the emergency-stop button. |
| `emergency_stop_active` | `bool` | `false` | The stop is currently engaged (`is-active`). |
| `emergency_stop_active_label` | `String` | `""` | Engaged label (Vue: `emergencyStopActiveLabel`). |
| `emergency_stop_active_title` | `String` | `""` | Engaged tooltip (Vue: `emergencyStopActiveTitle`). |
| `emergency_stop_label` | `String` | `""` | Resting label (Vue: `emergencyStopLabel`). |
| `emergency_stop_title` | `String` | `""` | Resting tooltip (Vue: `emergencyStopTitle`). |
| `emergency_stop_loading` | `bool` | `false` | Busy state: renders `is-loading` and disables the button. |
| `avatar_menu_label` | `Option<String>` | `None` | Dropdown label overrides (fall back to the i18n bundle). |
| `avatar_trigger_label` | `Option<String>` | `None` | Accessible label for the avatar trigger (`aria-label`). |
| `locale_menu_label` | `Option<String>` | `None` | Language row label override. |
| `locale_options` | `Vec<LocaleOption>` | `[]` | The offered locales (the Language cascade); empty hides the row. |
| `current_locale` | `Option<String>` | `None` | The active locale code (the cascade's check). |
| `logout_label` | `Option<String>` | `None` | Logout row label override. |
| `admin_group_label` | `Option<String>` | `None` | The "Administrators" chip label override. |
| `go_to_frontend_label` | `Option<String>` | `None` | "Go to frontend" row label: the row is hidden unless provided. |
| `avatar_failed` | `bool` | `false` | CONTROLLED trigger-image failure latch (Vue: `avatarFailed` inside HkAvatarButton). |
| `menu_avatar_failed` | `bool` | `false` | CONTROLLED dropdown-image failure latch (Vue: `menuAvatarFailed`). |
| `user_menu_open` | `bool` | `false` | CONTROLLED dropdown visibility (Vue: `userMenuOpen`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the dropdown against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `menu_offset` | `f64` | `6.0` | Gap between the bar and the surface (Vue: HkMenu's `offset` default 6). |
| `center` | `Option<Element>` | `None` | Page-owned centre group (filter strips, segmented pickers). |
| `emergency_stop_extra` | `Option<Element>` | `None` | Extra controls appended after the emergency stop. |
| `theme_toggle` | `Option<Element>` | `None` | The right wing's trailing control (Vue: `slots['theme-toggle']`). |
| `avatar_modal` | `Option<Element>` | `None` | Host-owned avatar editor, rendered after the bar (Vue: the scoped `avatar-modal` slot — the host owns its open state, see the header). |
| `menu_identity` | `Option<Element>` | `None` | Host-owned identity block for the dropdown (Vue: the `identity` slot). |
| `user_menu` | `Option<Element>` | `None` | Host-owned dropdown body; wins over the built-in rows. |
| `user_menu_items` | `Option<Element>` | `None` | Host-owned account rows seated directly above the logout row (Vue: the `user-menu-items` slot, carried by HkMenu's `before-item` splice). |
| `items` | `Option<Vec<AdminHeaderMenuItem>>` | `None` | Host-owned dropdown rows (Vue: the `items` prop). |
| `on_hamburger` | `Option<EventHandler<()>>` | `None` | Hamburger pressed (Vue: the `hamburger` emit). |
| `on_avatar_click` | `Option<EventHandler<()>>` | `None` | Avatar trigger pressed in DRAWER mode (Vue: the `avatarClick` emit). |
| `on_user_menu_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired dropdown state (Vue: HkMenu's `update:open`). |
| `on_menu_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row key; see `admin_header_menu_action` for the dispatch Vue performs on the same key. |
| `on_force_sign_out` | `Option<EventHandler<()>>` | `None` | The pending-state escape hatch (Vue: the `onForceSignOut` function prop; its PRESENCE mounts the cluster). |
| `on_emergency_stop` | `Option<EventHandler<()>>` | `None` | Emergency stop pressed (Vue: the `emergencyStop` emit). |
| `on_locale_select` | `Option<EventHandler<String>>` | `None` | A language child was chosen (Vue: the `localeSelect` emit). |
| `on_go_to_frontend` | `Option<EventHandler<()>>` | `None` | The frontend row was chosen (Vue: the `goToFrontend` emit). |
| `on_logout` | `Option<EventHandler<()>>` | `None` | The logout row was chosen (Vue: the `logout` emit). |
| `on_avatar_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (sets the controlled `avatar_failed`). |
| `on_menu_avatar_error` | `Option<EventHandler<()>>` | `None` | The dropdown image failed to load (sets `menu_avatar_failed`). |

<!-- api:end -->

## 접근성

- 바는 `<header>`입니다. 셸 프레임 안에서는 페이지의 `banner`가 되지 않고 셸로 범위가 정해지며, 창 제목 아래에 앉은 크롬 밴드에는 그것이 맞는 랜드마크입니다.
- 아바타 트리거는 `user_menu_open`을 반영하는 `aria-haspopup`과 `aria-expanded`를 가진 `<button>`입니다. 접근 가능한 이름은 `avatar_trigger_label` prop(또는 Vue의 `avatarTriggerLabel`)이므로, 아바타만 있는 트리거를 렌더링하는 호스트는 반드시 넘겨야 합니다. 빈 alt의 이미지와 글자 스팬은 이름을 만들어 주지 않습니다.
- 햄버거는 레이블 스팬 안에 햄버거 글리프를 담은 실제 버튼이므로, 접근 가능한 이름은 호스트가 공급한 렌더링 텍스트에서 나옵니다. 셸은 그것을 보일지만 결정합니다.
- 드롭다운 표면은 `role="menu"` 레벨을 가지며, 항목마다 `hk-menu-row` 버튼 하나, 예약된 체크 열(`data-on` / `data-checked`), 로그아웃 행의 위험 잉크가 있습니다. `HkMenu`가 렌더링하는 것과 같은 문법이라, 키보드 사용자는 링크 목록이 아니라 메뉴를 만나게 됩니다.
- 비상 정지는 실제 버튼이고, 로딩 중에는 `disabled`, 작동 중에는 `is-active`를 갖습니다. 보이는 레이블은 작동 상태에서 `emergency_stop_active_label`, 그 밖에는 `emergency_stop_label`이고, `title` 속성이 대응하는 툴팁을 담습니다. 컴포넌트가 문자열을 현지화하지 않고 그대로 렌더링하므로 둘 다 넘겨야 합니다.
- 대기 아이덴티티 블록은 메뉴 행 대신 스피너와 `signing_in_label` 문장을 렌더링하므로, 조작할 아이덴티티가 없는 동안 행 액션은 낭독되지 않습니다. 이 모드는 별도의 상태 메시지가 아니라 부재하는 것으로 낭독됩니다.

## 관련 컴포넌트

- [AdminShell](./admin-shell.md) — 이 바를 위해 만들어진 프레임입니다. 모바일 햄버거 입력과 가운데 채널을 제공하고, `header` 슬롯에 바를 마운트합니다.
