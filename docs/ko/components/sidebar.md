---
title: 사이드바
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar 사이드바

`HkSidebar`는 내비게이션 리스트가 들어가는 도킹된 패널입니다: `<aside>` 안의 `<nav>` 안에 `<header>` 띠, 스크롤되는 `<body>`, `<footer>` 띠가 있습니다. 이것은 손으로 만든 패널이 자꾸 틀리는 세 가지를 소유합니다 — 밀도가 바뀌어도 본문을 따라가는 오버레이 스크롤바, 접기 후에도 살아남는 스크롤 위치, 그리고 `collapsible`이 있으면 아이콘 레일 기능 전체(호버로 드러나는 토글, 호버 픽 서랍, 레일과 전체 밀도 사이의 폭 인계)입니다.

- `mobile`과 함께라면 같은 패널이 전체 화면 서랍이 됩니다. 호스트가 열고 닫으며, 오버레이 영역을 클릭하면 `close`가 발생합니다.
- 본문 안의 행은 [NavItem](./nav-item.md)이거나, [NavSidebar](./nav-sidebar.md)에서 통째로 가져온 띠입니다. 페이지 위의 경로 흔적은 [Breadcrumb](./breadcrumb.md)입니다.
- 이 페이지는 Vue 전용입니다. Rust 크레이트의 `Sidebar`는 Rust 크레이트 고유 컴포넌트(미러 이전의 원본)로 [Sidebar (Rust)](./sidebar-rust.md)에 문서화되어 있으므로, 이 패널의 미러는 존재하지 않습니다. 레일 스위치 자체는 [SidebarRailToggle](./sidebar-rail-toggle.md)을, 그 콘텐츠 인계는 [SidebarRailSwap](./sidebar-rail-swap.md)을 보십시오.

## 임포트

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## 띠, 폭, 슬롯

세 슬롯이 패널을 채웁니다. `header`(본문 위의 고정 띠), `default`(스크롤되는 본문), `footer`(그 아래의 고정 띠)입니다. 어느 것도 생략할 수 있으며, 본문은 항상 실제로 존재하는 띠 사이의 공간을 차지합니다.

`width`는 전체 폭일 때의 레이아웃 폭(기본값 `280px`)이고 `collapsedWidth`는 아이콘 레일 폭(기본값 `56px`)입니다. 패널이 도킹되어 있는 동안 호스트의 인라인 폭과 패널 자체의 폭이 모두 인라인으로 기록되므로, 패널은 호스트가 준 칼럼 안에서 스스로 크기를 정하고 접기는 레이아웃을 다시 마운트하는 대신 폭을 애니메이션합니다. 레일 폭은 스타일시트의 `--hk-sidebar-rail-w` 토큰에도 들어가며, 이 토큰이 본문의 인라인 패딩을 계산하므로 어떤 폭을 고르든 아이콘만 있는 행은 정확한 정사각형으로 유지됩니다.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## 접을 수 있는 레일

`collapsible`은 옵트인 레일 기능입니다. 이것이 없으면 패널은 평범한 정적 사이드바입니다. `collapsed`는 토글도, 픽도 없이 표현용 56px 레일 복장을 바꿀 뿐입니다. 이것이 있으면 네 가지가 일어납니다:

- [SidebarRailToggle](./sidebar-rail-toggle.md)이 패널 안에 마운트되어 콘텐츠를 향한 테두리에 걸치고, 영역을 호버하거나 포커스할 때까지 보이지 않습니다.
- 접혀 있는 동안 레일 위에 포인터를 `peekDelay` ms(기본값 400) 동안 두면 패널이 **픽**으로 열립니다. 레이아웃 박스는 레일 폭에 머문 채 콘텐츠 위로 미끄러져 나오는 오버레이이므로 콘텐츠 칼럼은 결코 밀리지 않습니다.
- 영역을 벗어나면 픽이 닫히기 전에 `peekGrace`(기본값 150)가 시작되고, 그 창 안에 다시 들어오면 취소되므로 대각선 포인터 이동에서 깜빡이지 않습니다. Escape는 열린 픽을 즉시 닫습니다.
- `collapsed`는 **v-model 채널**이 됩니다. 토글이 내부 상태를 뒤집고 `update:collapsed`를 발생시킵니다. 외부 변경이 들어오면 prop이 그 상태를 동기화하므로, 플래그를 저장해 두는 호스트는 계속 그것을 되돌려 넘길 수 있습니다.

본문 슬롯은 스코프를 받습니다: `{ collapsed, peeking, closePeek }`입니다. `collapsed`는 현재 세대를 소유하는 밀도이며(참이면 아이콘만 있는 행을, 거짓이면 전체 행을 렌더링합니다), `closePeek`는 셸 자신의 navigate 핸들러처럼 행 클릭으로 픽을 닫게 해 줍니다.

`peekDelay`와 `peekGrace`는 타이밍 노브 두 개이며, 상태 머신은 둘 다 0에서 클램프합니다. `peekDelay`가 0이면 포인터가 무장하는 즉시 머뭇거림 없이 픽이 열리고, `peekGrace`가 0이면 포인터가 떠나는 순간 재진입 창 없이 닫힙니다.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## 스크롤과 모바일 서랍

본문이 유일한 스크롤 영역입니다. 헤더와 푸터는 자연 높이를 유지하고, 본문은 그 띠에 붙는 오버레이 스크롤바를 얻으므로 외곽이 패널마다 다시 스타일링되지 않고 다른 모든 스크롤 컨테이너와 공유됩니다. 본문이 교체될 때 스크롤 위치가 저장되고 새로 들어오는 세대에서 복원되므로, 접기나 픽을 해도 긴 내비게이션이 더 이상 맨 위로 튀지 않습니다. 본문은 스크롤 꼬리(기본 24px, `--hk-sidebar-scroll-tail`)로 끝나므로 끝까지 스크롤한 리스트가 가장자리에 붙지 않고 그 위에서 눈에 띄게 끝납니다.

`mobile`은 패널을 자체 배경을 가진 고정된 전체 뷰포트 서랍으로 바꿉니다. 이때 컴포넌트는 인라인 폭을 전혀 쓰지 않으며, 배경 자체를 클릭하면(`event.target === event.currentTarget`) `close`가 발생합니다. 모바일 모양은 결코 접힌 상태로 레이아웃되지 않습니다. 서랍이 모바일 형태이고, 레일 기능은 반쯤 적용되는 대신 그곳에서 무시됩니다.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## 접근성

- 패널은 `<nav>`를 품은 `<aside>`이지만, 어느 쪽도 컴포넌트로부터 접근 가능한 이름을 받지 않으므로 내비게이션 랜드마크는 이름이 없습니다. 내비게이션이 둘 이상인 페이지에서는 호스트가 그 영역에 이름을 붙여야 합니다.
- 레일 토글은 "Collapse sidebar" / "Expand sidebar"로 이름 붙고 `aria-expanded`를 지닌 실제 버튼입니다. `:focus-within`으로 드러나므로 aside에 Tab으로 들어가면 그려지고 다음 Tab에서 도달합니다. 닫히는 픽에서 포커스를 옮길 때 프레임워크는 포커스가 `<body>`로 떨어지게 두지 않고 토글에 넘깁니다.
- Escape는 열린 픽을 닫고 패널은 이벤트를 멈추어 바깥 레이어들이 또한 그것을 보지 못하게 합니다. 이 바인딩은 `collapsible`이 켜져 있고 레이아웃이 모바일이 아닐 때만 존재합니다.
- 스크롤되는 본문은 기본적으로 포커스를 받을 수 없습니다. 키보드 사용자는 행을 통해 그 콘텐츠에 도달하지만, 본문은 그 안의 무언가에 포커스를 주어야만 스크롤됩니다. 패널은 자체 스크롤 정지점을 더하지 않습니다.
- 모바일 서랍은 포커스 트랩도, 뒤 페이지에 대한 `aria-hidden`도 없는 전체 뷰포트 오버레이이므로, 아래 페이지는 접근성 트리와 Tab 순서에 그대로 남습니다. 열릴 때 포커스를 서랍으로 옮기고 Escape로 닫는 것은 호스트의 몫이며, 컴포넌트는 배경 클릭을 `close`로 보고할 뿐입니다.
- `collapsible` 없이 쓰는 `collapsed`는 표현용입니다. 레일 상태를 알리는 것이 없고, 레이블은 호스트가 본문에 렌더링하는 것이 전부입니다.

## 관련 컴포넌트

- [NavItem](./nav-item.md) — 본문을 보통 채우는 행이며, 아이콘 밀도와 전체 밀도를 모두 가집니다.
- [NavSidebar](./nav-sidebar.md) — 이미 만들어진 행의 띠로, Vue에서 이 패널 안에 마운트됩니다.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — `collapsible`이 설정되면 이 패널이 마운트하는 원형 토글입니다.
- [SidebarRailSwap](./sidebar-rail-swap.md) — 패널이 내부적으로 조합하는 레일/전체 콘텐츠 인계입니다.
- [Breadcrumb](./breadcrumb.md) — 패널이 옆에 도킹하는 콘텐츠 칼럼 위의 경로 흔적입니다.
