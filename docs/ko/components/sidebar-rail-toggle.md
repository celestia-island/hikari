---
title: SidebarRailToggle 사이드바 레일 토글
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle 사이드바 레일 토글

`HkSidebarRailToggle`은 사이드바를 아이콘 레일로 접었다가 다시 밀어내는 작은 원형 버튼입니다. 패널의 콘텐츠를 향한 테두리에 걸쳐 있으므로(원의 중심이 테두리 선 위에 있어 절반이 콘텐츠 위로 매달립니다) 사이드바 영역을 호버하거나 포커스할 때까지 보이지 않고 클릭할 수도 없습니다. 지오메트리와 드러남, 페이드는 이 컴포넌트의 마크업이 아니라 레일 스타일시트에 있습니다.

- 이 컨트롤은 레일을 지원하는 패널의 것입니다. Vue에서는 [Sidebar](./sidebar.md)의 `collapsible` prop이 이것을 대신 마운트하고 클릭을 레일 상태 머신에 배선합니다. 이 페이지는 호스트가 직접 배치했을 때 얻게 되는 버튼을 문서화합니다.
- 레일 밀도와 전체 폭 밀도 사이의 콘텐츠 인계는 `SidebarRailSwap`입니다. 이 컴포넌트는 뒤집기만 요청할 뿐입니다. 패널과 상태 머신은 [Sidebar](./sidebar.md)입니다.
- 이것은 내비게이션 행이 아니라 외곽 컨트롤입니다. 패널 안의 행에는 [NavItem](./nav-item.md)이나 [NavSidebar](./nav-sidebar.md)을 쓰십시오.

## 임포트

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 일반 함수, `SidebarRailToggle(SidebarRailToggleProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고, 생략된 `expanded`는 `true`입니다. Vue와 같은 기본값입니다.

## 상태와 글리프 방향

`expanded`는 버튼이 아니라 *사이드바*를 설명합니다. `true`(기본값)는 패널이 전체 폭이고 누르면 접힌다는 뜻이며, `false`는 아이콘 레일이라 누르면 펼쳐진다는 뜻입니다. 누르면 페이로드 없이 `toggle`이 발생하고, 컴포넌트는 스스로 아무것도 뒤집지 않으므로 호스트가 상태를 소유하고 새 값을 다시 넘깁니다.

글리프는 그 방향을 따르며, 그것은 패널이 아니라 *동작*의 방향입니다. 전체 폭에서는 두 셰브론이 모이는 모양(›‹, "사이드바를 안으로 조이기")을, 레일에서는 두 셰브론이 벌어지는 모양(‹›, "다시 밀어내기")을 보여 줍니다. 이 쌍은 거울 대칭이라 오른쪽에서 왼쪽으로 쓰는 레이아웃에서 글리프를 뒤집을 필요가 없고, 셰브론은 자루 없이 그려져 목적지로 가는 화살표가 아니라 조이기로 읽힙니다.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

Vue 샘플은 실제로 동작합니다. 누르면 `toggle`이 발생하고 호스트가 자기 플래그를 뒤집어 글리프와 레이블이 바뀝니다. Rust 스냅샷은 핸들러를 실행하지 않는 정지 화면이므로 두 상태를 나란히 보여 줍니다. 실제로 동작하는 호스트는 같은 방식으로 `expanded`를 저장하고 `on_toggle`을 통해 뒤집기를 받습니다.

두 샘플 모두 실제 사이드바가 아니라 평범한 밝은 박스 위에 그려지므로 호버되는 것도 없고 그 영역에는 `hk-sidebar-rail-host` 클래스가 없습니다. 그래서 두 원은 `opacity: 0`에 놓여 있습니다. 실제로 살아 있는 컨트롤이지만 흐려져 있는 것이니, 박스 위로 포인터를 옮기거나(또는 Tab으로 들어가면) 나타납니다.

## 놓여야 하는 곳: 드러남과 히트 테스트

이 버튼은 조상 영역이 걸리기 전까지 `opacity: 0; pointer-events: none`입니다. 드러남 셀렉터는 `hk-sidebar-rail-host`를 가진 조상에 앵커됩니다:

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

따라서 그 클래스가 없는 호스트에서는 컨트롤이 보이지 않고 도달 불가능하게 렌더링됩니다. 마크업에는 있으나 보이지도, 클릭되지도 않습니다. [Sidebar](./sidebar.md)는 `collapsible`이 설정되면 그 클래스를 스스로 찍습니다. 맞춤 호스트는 그것을 더해야 합니다. 같은 클래스가 원의 위치가 읽는 지오메트리 토큰(`--hk-sidebar-rail-toggle-size: 24px`, `--hk-sidebar-rail-border-width: 1px`)을 선언하므로, 재조정은 호스트에(또는 호스트와 토글 사이에) 떨어져야 하고 결코 그 위의 조상에 두어서는 안 됩니다.

원이 레일 자체의 호버 표면에 놓이기 때문에, 버튼 위에 머무는 포인터는 그대로라면 패널의 호버 픽을 무장시켜 커서 아래에서 서랍이 열립니다. 호스트는 기하학적 포함 테스트를 상태 머신에 먹여 이를 막습니다. `isPointerOverRailToggle(host, x, y)`는 호스트 안에서 `.hk-sidebar-rail-toggle`를 찾아 그 지점이 박스의 2픽셀 이내인지를 보고합니다. `event.target`이 아니라 기하학을 쓰는 것은 의도적입니다. 드러나기 전에 버튼은 `pointer-events: none`이라서 포인터의 대상은 아래에 있는 엘리먼트이고, 대상에 대한 포함 테스트는 "토글 위가 아니다"라고 말할 것이기 때문입니다.

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

위의 호스트는 데모를 위해서만 자체 클래스 이름을 사용합니다(`hk-sidebar-rail-host`를 설정하지 않습니다). 그래서 버튼은 여기에서 문서 자체의 스타일로 보입니다. 읽을 만한 부분은 히트 테스트입니다. [Sidebar](./sidebar.md)가 매 포인터 이동과 진입마다 하는 것과 같은 호출입니다.

## 접근 가능한 이름과 상태

원은 24px 단계의 표준 아이콘 버튼(ghost 변형)이고 셰브론 쌍은 14px입니다. 둥근 모양은 내장이 아닙니다. `.hk-icon-button`은 모서리를 `--hi-icon-button-radius`에서 그리며 이것의 기본값은 8px 모서리입니다. 레일 스타일시트가 `.hk-sidebar-rail-toggle .hk-icon-button`에서 그 변수를 다시 가리키므로, 버튼은 `.hk-sidebar-rail-toggle` 래퍼 안에서만 원형이며, 이 컴포넌트는 항상 그 래퍼를 렌더링합니다.

접근 가능한 이름은 번역 테이블에서 나오며 상태를 따릅니다. 전체 폭에서는 `hikari::sidebar.collapse`("Collapse sidebar"), 레일에서는 `hikari::sidebar.expand`("Expand sidebar")이므로 버튼은 수행할 동작을 늘 설명합니다. `aria-expanded`는 항상 리터럴 `"true"` / `"false"`로 렌더링되는 반면 래퍼의 `data-expanded` 속성은 전체 폭일 때만 존재합니다. 상태 마크업은 스타일시트를 위한 것이고, ARIA 상태는 보조 기술을 위한 것입니다.

이름은 조회로 해석되므로 두 형태에서 문자열이 같습니다. Rust 미러는 자체 번들 키(`components.hk.sidebarRailToggle.*`)를 같은 영어를 폴백으로 읽으며, 로케일 항목을 배포하는 사람이 두 키 가족을 나란히 유지해야 합니다.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `toggle` | — |

### Rust

**속성** — `SidebarRailToggle`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## 접근성

- 컨트롤은 실제 `<button type="button">`이므로 Tab으로 도달하고 Enter나 Space로 누를 수 있으며 결코 폼을 제출하지 않습니다.
- 이름은 항상 현재 상태에 대한 동작을 말하므로("Collapse sidebar" / "Expand sidebar") 스크린 리더 사용자가 누르기 전에 필요한 정보를 줍니다. 셰브론 자체는 `aria-hidden`입니다.
- `aria-expanded`는 양쪽에서 상태를 비춥니다. 방향에 유의하십시오. 이는 *사이드바*가 펼쳐졌는지를 보고하므로, 전체 폭에서 "Collapse sidebar"를 알리는 버튼도 `aria-expanded="true"`입니다. 디스클로저 컨트롤과 일관되지만 이름과 상태가 반대 방향을 가리킵니다. 이 대치는 동작을 레이블하고 패널 상태를 게시함으로써 구성상 생기는 것이며 버그가 아닙니다.
- 버튼으로 가는 키보드 경로는 영역의 `:focus-within` 드러남을 지납니다. 사이드바에 Tab으로 들어가면 원이 보이고, 문서 순서대로 Tab이 그것에 도달합니다(패널의 마지막 자식이며 클립 뒤에 있습니다). 포커스를 받을 수 있는 영역 밖에 토글을 렌더링하는 맞춤 호스트는 그 편의를 잃습니다.
- 호버 픽 서랍이 열려 있을 때 Escape를 누르면 픽이 닫힙니다. 그 바인딩은 이 버튼이 아니라 [Sidebar](./sidebar.md)의 상태 머신에 속합니다.
- 원의 박스는 24px로 44px 터치 대상 지침보다 작습니다. 링은 스타일시트가 얇은 그림자로 그리고, 호버와 포커스 시의 잉크 변화는 아이콘 버튼 가족에서 오므로 그 크기에서도 읽힙니다. 다만 터치 전용 레이아웃에서는 호스트가 더 큰 히트 영역에 이것을 놓아야 합니다.

## 관련 컴포넌트

- [Sidebar](./sidebar.md) — 이 버튼을 마운트하고 드러내며 접힘 상태를 소유하는 레일 지원 패널입니다.
- [SidebarRailSwap](./sidebar-rail-swap.md) — 뒤집기가 구동하는 레일/전체 콘텐츠 인계입니다.
- [NavItem](./nav-item.md) — 패널 안의 행이며, 아이콘 밀도와 전체 밀도를 모두 가집니다.
- [NavSidebar](./nav-sidebar.md) — 그 행들의 이미 만들어진 띠입니다.
