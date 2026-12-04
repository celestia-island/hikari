---
title: SidebarRailSwap 사이드바 레일 스왑
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap 사이드바 레일 스왑

`HkSidebarRailSwap`은 접을 수 있는 사이드바의 콘텐츠 인계입니다. 사이드바 본문의 두 밀도, 곧 아이콘 레일과 전체 폭 칼럼을 주면, 불투명도 디졸브를 거쳐 이들을 바꾸며 각 세대는 자기 폭에 고정됩니다. 이것은 손으로 만든 모든 레일이 지녔던 결함을 없앱니다. 패널의 `width`는 애니메이션되는데 밀도는 즉시 바뀌므로, 하나로 마운트된 본문이 애니메이션 중인 폭에서 다시 레이아웃됩니다. 펼칠 때는 전체 폭 행이 여전히 56px인 패널로 눌려 들어가고, 접을 때는 여전히 넓은 패널 밖으로 미끄러져 나갑니다.

- 이 스왑은 레일 기능의 콘텐츠 쪽 절반입니다. 이것을 구동하는 호버 토글은 [SidebarRailToggle](./sidebar-rail-toggle.md)이고, 스왑이 반드시 놓여야 하는 클리핑 컨테이너는 레일 호스트의 `.hk-sidebar-rail-clip`입니다(아래의 호스트 계약을 보십시오). [Sidebar](./sidebar.md)는 `collapsible`이 설정되면 둘 다 마운트하므로, 이것을 직접 조립하는 경우는 맞춤 호스트에서뿐입니다.
- 폭과 무관하게 제자리에서 그저 맞바꾸는 두 뷰에는 기반이 되는 디졸브인 `HkCrossfade`를 쓰십시오. 이 컴포넌트는 두 번째 페이드를 새로 만들지 않고 그것을 조합합니다.
- 한 칼럼 안에서 섹션이 헤더로 접히는 사이드바는 밀도 뒤집기가 아니라 아코디언입니다. 이 컴포넌트는 한 본문을 다른 본문으로 바꿀 뿐입니다.

## 임포트

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 일반 함수, `SidebarRailSwap(SidebarRailSwapProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있습니다. 생략된 `rail`은 `false`이고 폭은 `56px` / `280px`로 기본값이 잡히는데, 정확히 Vue의 기본값입니다. Rust 형태의 스왑은 자가 구동이 아니라 **제어형**입니다. 디졸브를 원하는 호스트는 `phase` / `previous` / `previous_key`를 자체 상태 머신에 넘깁니다(마지막 절을 보십시오).

## 두 세대, 하나의 디졸브

`rail`은 어느 세대가 무대에 오는지 고릅니다. `true`는 아이콘 레일(접힌 밀도)이고 `false`는 전체 사이드바이며, 픽도 포함됩니다. 세대는 `data-crossfade-key`가 `"rail"` 또는 `"full"`인 키 붙은 항목 안에 렌더링되고, 레일 세대만(그리고 오직 레일 세대만) `data-rail="true"`를 가집니다. 밀도 복장은 그 래퍼에 한정하시고 스왑 루트에는 결코 걸지 마십시오. 호스트 수준 속성은 상태를 따라 뒤집히며, 디졸브 도중에 얼어붙은 이탈 복사본을 다시 스타일링하게 됩니다.

폭은 세대에 인라인으로 고정되는 불투명한 CSS 문자열입니다. 설정하지 않으면 `56px` / `280px`가 쓰이고, `var()` 참조는 그대로 통과하므로 토큰으로 패널 폭을 다시 맞추는 호스트는 같은 토큰을 넘기기만 하면 됩니다. 스왑에는 패널이 실제로 머무는 폭을 주십시오. 시트는 가장 넓은 세대에 맞게 스왑을 줄이며, "원래 콘텐츠 폭" 보장을 프레임별 계산이 아니라 구조적인 것으로 만드는 것이 바로 이것입니다.

아래 TSX 샘플은 교체를 지켜볼 수 있도록 체크박스로 `rail`을 구동합니다. Rust 샘플은 두 개의 정착된 상태를 나란히 보여 주는데, 스냅샷은 이벤트 핸들러를 결코 실행하지 않기 때문입니다.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## 호스트 계약

스왑은 자체 시트가 아니라 레일 가족의 공유 시트에 속하는 두 클래스를 발생시킵니다. `hk-sidebar-rail-swap`은 디졸브 루트에 오르고 `hk-sidebar-rail-generation`은 본문을 감쌉니다. 둘 다 여기에서 선언되지 않습니다. Vue 컴포넌트는 지오메트리를 위해 `HkSidebarRail.scss`를 임포트하며 자체 시트를 배포하지 않고, Rust 미러의 `styles()`도 같은 이유로 비어 있습니다. 여기서 두 가지 규칙이 나오며, 호스트는 둘 다 지켜야 합니다:

- 스왑은 `.hk-sidebar-rail-clip`의 **직계 자식**이어야 합니다. 시트의 크기 규칙이 자식 결합자이므로, 한 단계 더 깊게 중첩된 스왑은 flex 트랙을 얻지 못하고 클리핑 칼럼 안에서 콘텐츠 폭으로 줄어듭니다.
- 클립에는 조상 `.hk-sidebar-rail-host`가 필요하며, 패널 폭과 레일의 토큰을 나르는 것이 그것입니다.

아래는 그 구조를 축소한 것입니다. 클립에는 120px 창이 주어지고, 안쪽의 각 세대는 자기 폭(레일은 `56px`, 전체는 `200px`)에 고정되므로 클립이 잘라낼 것이 생깁니다. Rust 샘플은 두 세대를 그 하나의 클립 안에 나란히 렌더링합니다. `rsx!`는 엘리먼트 안에서 호스트 변수를 분기할 수 없고 `let`도 그 안에 살 수 없으므로, 두 본문은 `rsx!` 앞에서 만들어집니다.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## 뒤집기의 비용, 두 형태가 다른 점

뒤집을 때마다 **들어오는 세대를 새로 마운트**합니다. 탭 패널 스왑과 같은 방식입니다. 스크롤된 본문은 들어오는 복사본을 맨 위에서 시작하고, 슬롯 안의 비제어 상태는 넘어오지 않습니다. 뒤집기를 넘어 상태가 살아남아야 하는 호스트는 그것을 슬롯 안의 인스턴스 ref에 두지 말고 스왑 위로 올립니다(provide/inject 저장소). 메뉴 자체의 접힘 상태는 문서화된 예외이며 이 컴포넌트가 하는 일이 아닙니다. 레일 셸이 그것을 스왑 위에 유지합니다.

포커스도 또 다른 비용입니다. 디졸브가 끝나면 떠나는 세대가 `inert`와 `aria-hidden`이 붙은 채 언마운트되므로 포커스가 있던 하위 요소는 블러됩니다. 레일 키트 자체의 닫기 경로는 포커스를 토글에 넘기지만, 자체 닫기 경로를 구동하는 맞춤 호스트는 그 인계를 스스로 책임져야 합니다. 디졸브가 도는 동안 두 세대가 모두 화면에 있고, 떠나는 쪽은 포인터 이벤트를 내려놓습니다.

아이콘 비행 레이어(아이콘이 펼쳐진 위치에서 레일 칼럼으로 미끄러지는 것)는 `useRailIconFlight`를 통한 Vue 쪽 전용입니다. 스왑 자체의 prop이 아니며, 참여하는 아이콘은 `data-flip-icon="<row key>"`(메뉴가 찍어 둡니다)를 가져야 합니다. **[D]** Rust 미러는 비행 어휘와 그 타이밍 계산(`RAIL_FLIP_ICON_ATTR`, `rail_flight_window_ms`, `rail_flight_sweep_ms` 등)을 선언하지만 비행은 배포하지 않습니다. 배포된 아티팩트에는 측정하거나 복제할 DOM이 없으므로 그곳에서는 디졸브가 인계입니다.

**[D]** 디졸브 자체는 Rust에서 소유되지 않고 **제어형**입니다. 미러된 `Crossfade`에는 전환 훅이 없으므로 스왑은 `phase` / `previous` / `previous_key`를 전달하고, `Idle` 기본값에서는 세대가 정확히 하나가 마운트됩니다. **[D]** 기본 슬롯의 `{ rail }` 매개변수에는 tairitsu 대응물이 없습니다. `children`은 주어진 그대로 렌더링되므로 호스트가 같은 `rail` 값으로 직접 분기합니다. **[D]** Rust에서 빈 폭은 인라인 폭을 전혀 렌더링하지 않습니다(Vue라면 빈 `style=""`을 내보냈을 것입니다).

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**속성** — `SidebarRailSwap`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## 접근성

- 스왑은 자체 역할도, 이름도, 랜드마크도 더하지 않습니다. 세대 래퍼는 평범한 `<div>`이므로 사이드바 자체의 의미(`<nav>`, `aria-label`, 링크 목록)는 그 안에 렌더링하는 본문과 함께 이동합니다.
- 떠나는 세대는 디졸브가 지속되는 동안 `inert`와 `aria-hidden`을 가지므로, 스크린 리더 사용자는 사이드바 하나만 듣게 되고 낡은 중복본은 결코 듣지 않으며, Tab 키도 얼어붙은 복사본에 도달할 수 없습니다.
- 그 얼림이 떠나는 복사본 안에서 포커스된 것을 블러시키므로, 접을 때는 포커스를 의도적으로 옮기십시오. 포커스된 노드가 바뀐 창 안에 있었다면 레일 키트는 그것을 토글에 넘기는데, 토글은 사용자가 다음으로 필요한 컨트롤입니다.
- 모션 감소에서는 짧은 불투명도 교환은 유지하고 폭 슬라이드는 제거하므로, 인계가 짧은 디핑으로 약화됩니다. 그래도 결코 콘텐츠를 눌러 찌그러뜨리지 않으며, 각 세대를 자기 폭에 고정하는 요점이 바로 그것입니다.

## 관련 컴포넌트

- [SidebarRailToggle](./sidebar-rail-toggle.md) — 레일 호스트에서 `rail`을 뒤집는 원형 호버 토글입니다.
- [Sidebar](./sidebar.md) — 접을 수 있을 때 토글과 이 스왑을 마운트하는 패널입니다.
- [DockBar](./dock-bar.md) — 가장자리를 위한 플로팅 외곽입니다. 스왑은 그 대신 흐름 안의 패널 콘텐츠입니다.
- [ScrollContainer](./scroll-container.md) — 긴 사이드바 본문을 보통 그 안에 넣는 스크롤 영역입니다.
- `HkCrossfade` — 이 컴포넌트가 기반으로 하는 같은 위치 디졸브 원시 요소입니다.
