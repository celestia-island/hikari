---
title: 내비게이션 사이드바
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar 내비게이션 사이드바

`HkNavSidebar`는 즉시 쓸 수 있는 내비게이션 띠입니다. 앱 라우트마다 항목 하나를 주면 각각 행 하나를 렌더링하고, 경로가 현재 경로와 같은 행을 표시하며, 누름을 대상 경로와 함께 navigate 이벤트로 보고합니다. 라우트 배열에서 동작하는 사이드바까지의 가장 짧은 경로입니다. 행은 [NavItem](./nav-item.md)이므로 띠는 그 행 문법을 물려받고, 그 둘레의 패널은 [Sidebar](./sidebar.md)입니다.

- 내비게이션이 여러분의 것일 때(그룹, 헤더, 바닥, 접히는 아이콘 레일)는 [Sidebar](./sidebar.md) 안에서 [NavItem](./nav-item.md)으로 행을 직접 만드십시오. 이 컴포넌트는 항상 평평한 리스트 하나를 렌더링합니다.
- 띠의 라우트는 평범한 문자열로 비교되므로, 라우팅을 직접 소유하는 호스트에 적합합니다. 페이지 위의 조상 이동 경로는 [Breadcrumb](./breadcrumb.md)의 일입니다.
- prop 둘이 이름이 암시하는 대로 동작하지 않습니다. `collapsed`는 Vue에서 아무것도 바꾸지 않고, Rust 형태는 패널 없이 띠를 렌더링합니다. 둘 다 여러분이 발견하게 두지 않고 아래에 문서화합니다.

## 임포트

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `NavSidebar(NavSidebarProps { … })`이고, Vue의 `navItems` prop은 거기서는 `items`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있고, 생략한 리스트는 빈 띠를 렌더링합니다.

## 항목, 활성 라우트, 배지

각 항목은 `{ key, icon, label, route, disabled?, badge? }`입니다. `icon`은 글리프 컴포넌트의 이름이 아니라 *이름*입니다. 컴포넌트 자체 아이콘 표의 스무 개 키(`chart`, `plug`, `bot`, `cpu`, `zap`, `folder`, `radio`, `monitor`, `box`, `link`, `key`, `shield`, `bar`, `gauge`, `mic`, `settings`, `panels`, `bell`, `share`, `manifest`) 중 하나입니다. 표 밖의 키는 아이콘을 그리지 않되 빈 아이콘 셀을 유지하므로 레이블 정렬이 흐트러지지 않습니다.

`currentRoute`는 각 항목의 `route`와 정확한 문자열 동등성으로 비교합니다. 접두 일치도, 끝 슬래시 정규화도 없으므로 `/dashboard/`와 `/dashboard`는 다른 라우트입니다. 누르면 누른 항목의 라우트와 함께 `navigate`를 발생시키고, 띠는 활성 행을 스스로 바꾸지 않으므로 라우트가 실제로 적용될지는 호스트가 정합니다.

`badge`는 레이블 뒤에 작은 필을 렌더링하며, 접근 가능한 이름은 "‹badge› pending"("3 pending")입니다. 배지 문자열이 비어 있으면 건너뜁니다. Vue에서 그 레이블 텍스트는 영어로 하드코딩되어 있고, Rust 형태는 같은 텍스트를 번역 번들(`components.hk.navSidebar.badgePending`, `"{badge} pending"`)을 통해 렌더링하므로 그쪽에서는 호스트가 번역할 수 있습니다.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## 패널, 그리고 `collapsed`가 아무것도 하지 않는 이유

Vue에서 띠는 `<HSidebar width="224px">` 안에 마운트됩니다. 패널 크롬, 스크롤 본문, 테두리는 [Sidebar](./sidebar.md)의 것이고, 이 컴포넌트는 `<nav>`와 그 행들만 제공합니다. 그 폭은 컴포넌트 안의 리터럴이므로, 띠는 호스트가 주는 어떤 열 안에서든 항상 224px 폭입니다.

`collapsed`는 이 컴포넌트에 선언되어 있지만 패널로 전달되지 않습니다. Vue의 렌더는 `width`만 넘깁니다. 따라서 띠는 플래그가 무엇을 말하든 레이블을 보인 채 전체 폭을 유지하고, Rust 형태는 표면 동등성을 위해 prop을 유지하며, Vue 형태가 보여 줄 수 없는 접힌 레이아웃을 발명하는 대신 같은 렌더를 재현합니다. 아이콘 레일을 얻으려면 [Sidebar](./sidebar.md) 자체의 레일(그것의 `collapsible` / `collapsed` prop)을 쓰거나 행을 직접 만드십시오.

Rust 형태는 패널을 **렌더링하지 않습니다**. 크레이트의 `Sidebar`는 Rust 크레이트 고유 컴포넌트(미러 이전의 원본)이므로, 조합할 `HkSidebar` 미러가 아직 없습니다. `NavSidebar`는 Vue가 패널에 중첩하는 `<nav>` 띠만 정확히 렌더링하고 패널은 호스트에 남기며, 사용해야 할 폭을 `nav_sidebar_panel_width()`(`"224px"`)로 내보냅니다.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

위의 두 행은 의도적으로 동일합니다. `collapsed`는 양쪽에서 무효입니다.

## 아이콘, 그리고 두 가지 어휘

Vue는 각 항목의 아이콘 키를 lucide 컴포넌트로 해석하므로, 띠는 그 세트가 지닌 것을 칠합니다. Rust 미러는 같은 스무 개 키를 크레이트의 의도적으로 작은 `MdiIcon` 열거형에 대응시킵니다. 아홉 개는 정확한 대응물(`zap`, `mic`, `settings`, `panels`, `bell`, `box`, `chart`, `bar`, `manifest`)이고, 나머지 열한 개는 최소 세트가 가진 가장 가까운 글리프입니다. `plug`는 양방향 화살표, `folder`는 펼친 책, `radio`는 오른쪽 화살표, `monitor`는 열 분할, `link`는 분기, `key`는 태그, `shield`는 체크 원, `share`는 가로 확장, `cpu` / `bot`은 정육면체와 말풍선입니다. 알 수 없는 키는 양쪽 모두 빗나가며 아이콘 셀을 비워 둡니다. 호스트가 같은 글리프를 다른 곳에 두어야 한다면 `nav_sidebar_icon(key)`가 순수 매핑입니다.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `navigate` | — |

### Rust

**속성** — `NavSidebar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## 접근성

- 띠는 `<nav>` 랜드마크입니다. 양쪽 모두 자체 접근 가능한 이름을 갖지 않고, 행은 링크가 아니라 버튼이므로, "navigate"는 버튼을 눌러 페이지가 바뀌는 일입니다. 보조 기술은 그것을 페이지 간 이동으로 알리지 않습니다.
- 활성 행은 시각적으로 그리고 `data-active`로 표시되지만 `aria-current`로는 표시되지 않습니다. 그 속성은 [NavItem](./nav-item.md)의 `to` 분기에 속하며, 이 띠는 그 분기를 쓰지 않습니다. 따라서 현재 라우트는 색과 굵기 변화일 뿐입니다.
- `disabled` 항목은 네이티브로 비활성화된 버튼을 렌더링하므로 Tab 순서에서 건너뛰고 비활성으로 알려집니다. ([NavItem](./nav-item.md)의 앵커 분기에서는 같은 플래그에도 행이 포커스 가능하게 남습니다.)
- 배지 필은 `aria-hidden`을 갖지 않고, 접근 가능한 이름("3 pending")은 필의 `aria-label`에서 오므로, 개수는 레이블의 일부가 아니라 레이블 뒤에 읽힙니다.
- Rust 형태는 `<nav>`와 그 행들만 기여합니다. 그 둘레에 호스트가 감싸는 랜드마크, 패널 자체의 스크롤과 포커스 동작은 호스트의 책임입니다.

## 관련 컴포넌트

- [NavItem](./nav-item.md) — 이 띠를 만드는 행 하나로, 아코디언 그룹과 앵커 형태를 갖습니다.
- [Sidebar](./sidebar.md) — Vue 띠가 마운트되는 패널과 아이콘 레일입니다.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — 패널을 아이콘 레일로 접는 원형 컨트롤입니다.
- [Breadcrumb](./breadcrumb.md) — 앱 내비게이션이 아니라 계층을 위한 페이지 위의 이동 경로입니다.
- [ModalBreadcrumb](./modal-breadcrumb.md) — 문제가 되는 내비게이션이 열린 오버레이의 스택일 때의 창 체인 띠입니다.
