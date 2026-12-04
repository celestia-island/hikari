---
title: NavItem 내비게이션 항목
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem 내비게이션 항목

`HkNavItem`은 내비게이션 리스트의 행 하나이며, 그 행이 *무엇인지*에 따라 요소를 고릅니다. 페이지 내 동작에는 `<button>`, 목적지에는 `<a>`, 자식이 프래그먼트 링크인 아코디언 그룹에는 그룹 요소입니다. 세 분기 모두 하나의 행 문법(라이브러리의 메뉴 항목 시트에서 온 치수 토큰)을 공유하므로, 이 행들로 만든 사이드바는 각 행이 어디로 연결되든 높이, 아이콘 셀, 호버 워시 하나를 유지합니다.

- 행 하나는 목적지 하나 또는 그룹 하나입니다. 행을 앱 사이드바로 쌓고, 활성 경로를 대신 정해 주고, navigate 이벤트를 발생시키는 띠는 [NavSidebar](./nav-sidebar.md)입니다.
- 행 묶음이 사는 스크롤 가능한 패널은 [Sidebar](./sidebar.md)이고, 이 페이지는 행만 다룹니다.
- 뒤쪽 셰브론은 라이브러리 아이콘 세트의 오른쪽 셰브론이며, 그룹이 열리면 사분의 일 회전합니다. 그룹 컨트롤은 행 자체이지 별도의 펼치기 버튼이 아닙니다.

## 임포트

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

Rust 형태는 평범한 함수 `NavItem(NavItemProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있습니다. 미러는 Vue의 `children` 배열 prop을 `sub_items`로 바꾸고(`children`은 슬롯 의미인 Vue의 기본 슬롯을 유지함), Vue 내부 상태 두 가지를 prop으로 옮기며, 그것이 아래 세 번째 절의 주제입니다.

## 행이 렌더링하는 요소

분기는 정해진 순서로 결정됩니다. 비어 있지 않은 자식 행 리스트가 `to`를 이기고, `to`가 `href`를 이기며, 어느 것도 없는 행은 평범한 버튼입니다. 이 분기는 마크업 이상의 의미가 있습니다.

- `to` 분기는 `active`일 때 `aria-current="page"`를 가지지만 `href` 분기는 그렇지 않습니다.
- 두 앵커 분기는 모두 `click`을 발생시키며, 비활성 앵커는 `href` 모양을 유지하되 흐리게 보이고 누름을 삼킵니다(`aria-disabled`와 스타일시트의 게이트). 반면 비활성 버튼은 네이티브 `disabled` 속성을 가지므로 Tab 순서에서 건너뜁니다.
- 그룹 분기는 버튼 둘레에 래퍼 `div`를 렌더링하고, 자식은 그룹이 열려 있는 동안에만 존재합니다.

모든 `to` / `href`는 라이브러리의 URL 허용 목록을 통과합니다. `http:`, `https:`, `mailto:`, `tel:`, `/`로 시작하는 경로, `#` 프래그먼트, `./` / `../`는 통과하고 그 밖의 것은 비활성 `"#"`이 됩니다. 자식 행은 예외입니다. 프래그먼트는 스킴을 지닐 수 없으므로, 자식 행은 항상 같은 문서의 `#<child.id>`로 연결합니다.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## 아이콘과 레이블 슬롯

행의 콘텐츠는 슬롯 둘이고, 각각 무언가를 담을 때만 자체 `span`으로 감싸집니다. 앞쪽 글리프에는 `icon`, 레이블에는 `default`입니다. 스타일시트가 아이콘 셀(16px)을 소유하고 레이블에 말줄임표를 적용하므로, 긴 이름은 행을 넓히는 대신 잘립니다.

자식 행에는 자체 셀이 하나 더 있습니다. 인라인 끝으로 밀린 작은 필 `badge`입니다. 배지는 자식 행에만 존재하며(Vue의 `NavItemChild`가 그것을 읽는 유일한 곳), 개수가 필요한 최상위 행은 대신 레이블 슬롯에 넣습니다.

Rust 미러에서 아이콘은 컴포넌트가 아니라 타입이 있는 `MdiIcon`이고, `icon_slot: Some(empty_vnode())`는 의도적으로 빈 아이콘 셀을 유지합니다. 슬롯 함수가 아무것도 반환하지 않을 때 Vue의 슬롯 존재 검사가 그렇게 동작합니다.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## 아코디언 그룹, 그리고 그것을 구동하는 두 가지 방법

Vue에서 아코디언 그룹의 열림 상태는 비공개입니다. 컴포넌트가 닫힌 채로 시작하는 `expanded` ref를 들고, 그룹의 버튼이 그것을 뒤집으며, 자식 행이 그룹 안에 나타납니다. 밖에서는 그 상태를 읽을 수 없고, 뒤집힘을 보고하는 이벤트도 없습니다. 버튼 누름은 `click` 발생에도 결코 도달하지 않습니다(행 핸들러 대신 그룹 자체 핸들러가 실행됨). 따라서 그룹이 열려 있는지 알아야 하는 호스트는 Vue에서 이 컴포넌트로 그것을 얻을 수 없고, 자체 자식 리스트로 그룹을 다시 렌더링하거나 자체 아코디언 마크업을 써야 합니다.

Rust 미러는 그 상태를 컴포넌트 안에 둘 수 없습니다(프레임워크의 컴포넌트 본문 훅은 렌더 범위에 묶임). 그래서 플래그를 제어된 prop으로 노출합니다. `expanded`는 그룹이 열린 채로 렌더링되는지 말하고, 누르면 `on_toggle`을 그 값이 *될* 값(`!expanded`)과 함께 호출합니다. 호스트가 플래그를 저장하고 되돌려 넘깁니다. 같은 제약에서 미러 델타가 두 개 더 따릅니다. Vue는 자식 배열의 존재를 검사하므로 빈 `[]`도 아코디언 껍데기를 렌더링하지만, 미러는 비어 있음을 검사합니다(Rust `Vec`은 "없음"과 "빔"을 구별할 수 없음). 그리고 화살표 글리프는 페인트에 관여하지 않는 호스트에 마운트한 라이브러리 아이콘의 마크업이며, 이는 동작이 아니라 렌더링 세부 사항입니다.

미러는 상태를 소유하지 않으므로, 아래 스냅숏에서 `sub_items`와 `expanded: false`를 가진 `NavItem`은 접힌 껍데기를 렌더링하고 자식은 없습니다. 호스트가 플래그를 뒤집기 전까지 셰브론이 두 행 사이의 유일한 가시적 차이입니다.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**속성** — `NavItem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## 접근성

- 요소가 행의 일을 따르므로 네이티브 의미가 공짜로 옵니다. 버튼은 Enter나 Space로 눌리고, 링크는 Enter로 따라가며, 비활성 상태는 `disabled`(버튼)나 `aria-disabled`(앵커)를 통해 보조 기술에 도달합니다.
- `to` 행의 `active`는 `aria-current="page"`를 더합니다. `href` 행이나 평범한 버튼에 같은 `active`를 주면 시각만 바뀝니다. 그 분기에는 현재 페이지 의미가 없으므로, 현재 위치를 표시하는 행은 `to`로 만드십시오.
- 그룹의 버튼은 레이블 슬롯으로 이름이 붙은 `<button type="button">`이고, 셰브론은 알려지는 대신 클래스로 회전합니다. 버튼은 어느 형태에서도 `aria-expanded`를 갖지 않으므로, 오늘날 아코디언 그룹의 열림/닫힘 상태는 시각적일 뿐입니다.
- 포커스 링은 행 자체의 상자 안에 그려지므로(`outline-offset: -2px`), 들여 쓴 자식 블록 안에 놓인 자식 행에서도 보입니다.
- 비활성 앵커는 따라갈 수 없어도 여전히 Tab 순서에 있습니다. 비활성 버튼은 그렇지 않습니다. 행이 도달 불가능한 것이 아니라 사용 불가능할 때는 분기를 의도적으로 고르십시오.

## 관련 컴포넌트

- [NavSidebar](./nav-sidebar.md) — 이 행들의 즉시 쓸 수 있는 띠로, 경로 매칭과 navigate 이벤트를 갖춥니다.
- [Sidebar](./sidebar.md) — 행 묶음을 담는 스크롤 가능한 패널로, 선택적 아이콘 레일을 갖습니다.
- [Breadcrumb](./breadcrumb.md) — 페이지 안 내비게이션이 아니라 페이지 위의 계층을 위한 가로 이동 경로입니다.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — 행 패널을 아이콘 레일로 접는 원형 컨트롤입니다.
