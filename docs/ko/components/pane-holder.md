---
title: PaneHolder 패널 유지자
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder 패널 유지자

`HkPaneHolder`는 **마운트 유지** 패널 슬롯입니다. 모든 패널이 트리에 남고, 유지자는 콘텐츠를 바꾸지 않고 도달 가능성만 토글합니다. 비활성 패널은 `display: none`(레이아웃 밖, inert, 보조 기술이 읽을 수 없음)이지만, 그 컴포넌트 인스턴스, 상태, 감시자(watcher)는 모두 살아 있습니다. 활성 패널은 한 번의 불투명도 드러내기와 함께 흐름으로 돌아옵니다.

- 키 기반 디졸브 기본 요소로는 감당할 수 없는 콘텐츠에 쓰십시오. 저장하지 않은 편집 상태가 컴포넌트 안에 사는 **초안 저장소**, 다시 만드는 비용이 너무 큰 캔버스나 WebGL 스테이지, 끊기면 안 되는 소켓 등입니다. [Crossfade](./crossfade.md)와 [TransitionContainer](./transition-container.md)는 키로 교체하므로, 나가는 세대는 교체가 끝나면 **언마운트**됩니다. 그 셋 중 어느 것에도 정확히 틀린 동작입니다.
- `active`는 키가 아니라 **불리언**입니다. 유지자 하나가 패널 하나입니다. 탭 표면은 이미 가진 평범한 패널 슬롯들 옆에, 영속 패널마다 유지자 하나를 렌더링합니다.
- 드러내기는 `--duration-normal`의 순수한 불투명도로, 디졸브 언어와 맞으며 움직임은 결코 없습니다. 그리고 **이탈 애니메이션도 없습니다**. 나가는 패널은 그냥 숨겨지는데, 보통 자신의 디졸브가 가시적 교체인 들어오는 평범한 패널에 가려지고 있기 때문입니다.

## 임포트

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder`는 평범한 함수 `PaneHolder(PaneHolderProps { … })`이고, `rsx!` 안에서 모든 prop을 생략할 수 있습니다. `active`의 기본값이 `false`이므로 prop이 없는 유지자는 숨겨진 패널을 렌더링하며, 비활성 패널용 유지자라면 그것이 맞습니다. Vue의 `active`에는 기본값이 없습니다. 필수 Boolean이므로 그것 없이 쓴 `<HkPaneHolder>`는 숨겨진 패널이 아니라 타입 오류입니다. `PaneHolderTag`는 prelude가 아니라 `hikari_components`에 있습니다.

## 활성, 비활성, 그리고 살아 남는 것

컴포넌트는 슬롯 둘레에 `<Tag class="hk-pane-holder" data-active={active || undefined}>`를 렌더링합니다. 이 속성은 불리언 플래그가 아니라 **존재** 표식입니다. 활성일 때는 쓰고(미러에서는 `data-active` — `"true"`, Vue에서는 맨 속성), 비활성일 때는 아예 쓰지 않습니다. 시트의 규칙이 `[data-active]`에 걸려 있고, `data-active="false"`는 그 규칙에 걸려 패널을 보이게 할 것이기 때문입니다.

시트가 나머지를 합니다. `.hk-pane-holder`는 `display: none`이고, `[data-active]`가 그것을 `display: block`으로 바꾸고 일회성 `hk-pane-holder-in` 불투명도 애니메이션을 더합니다. 어느 분기에서도 언마운트되는 것은 없습니다. 미러는 **어떤** 상태도 소유하지 않는다고 명시합니다(지역 시그널도, 레지스트리도, DOM 쓰기도 없음). 유지 불변식은 전적으로 호스트의 트리와 시트의 두 규칙에 있습니다.

`tag`가 호스트 요소를 고릅니다. Vue의 타입은 `"div"`와 `"section"`을 허용하며(기본 `div`), 미러는 그것을 닫힌 열거형 `PaneHolderTag::Div` / `::Section`으로 만들어 임의의 요소 이름이 실수로 렌더링될 수 없게 합니다.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**스냅숏은 두 분기를 모두 보여 주며, 그것이 계약 전부입니다.** 첫 번째 유지자는 `data-active`를 지니고 보이는 것으로 읽힙니다. 두 번째는 `data-active`가 없어 `display: none`이지만, 그 마크업과 콘텐츠, 따라서 마운트된 인스턴스는 모두 그대로 있습니다. 불투명도 드러내기는 스냅숏이 담을 수 없는 유일한 부분입니다. 그것은 속성이 적용될 때 런타임이 구동하는 활성 유지자 위의 시트 애니메이션이며, 정지 프레임은 단지 그것이 안정된 상태입니다.

## 토글, 그리고 시트의 두 가지 예외

드러내기는 인라인 지속 시간이 아니라 **시트에 선언된 애니메이션**이므로, [TransitionContainer](./transition-container.md)의 모프와 달리 미디어 쿼리와 전역 스위치가 둘 다 닿을 수 있고 컴포넌트에 코드가 필요하지 않습니다.

- `html[data-css-animations="0"] .hk-pane-holder[data-active]`는 애니메이션을 완전히 제거합니다.
- `prefers-reduced-motion: reduce`는 그것을 `--duration-fast`(0.15초)로 줄입니다.

따라서 미러에는 reduced-motion prop이 전혀 없습니다. 시트가 두 형태에서 같은 파일이고, 호스트 문서에 같은 두 사실이 주어지면 동작도 동일합니다.

더 작은 비대칭이 둘 있고, 둘 다 Rust에서 추가입니다. `class`는 `.hk-pane-holder` 뒤에 덧붙는 명시적 prop이고(Vue는 속성 폴스루로 합치며 순서는 같게 나옴), 어느 형태에도 `style` prop은 없습니다. 태그 열거형이 Vue의 문자열 캐스팅을 대체하므로, `PaneHolderTag::from_name`은 `Option`을 반환하고, 설정에서 태그를 읽는 호스트는 문자열을 믿는 대신 `None`을 처리해야 합니다.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

`class`는 컴포넌트 자체 클래스 **뒤에** 붙으므로(`hk-pane-holder draft-pane`), 시트를 포크하지 않고 호스트 규칙으로 인스턴스 하나의 스타일을 다시 겨냥할 수 있습니다. Rust에서는 명시적 `class` prop이고, Vue에서는 루트로 폴스루되는 평범한 속성입니다.

## 이것이 아닌 것

- **지연 마운트가 아닙니다.** 두 분기 모두 두 언어에서 렌더링됩니다. 비활성 유지자도 슬롯의 요소 트리를 여전히 만듭니다. (배치뿐 아니라) *생성*이 비싼 패널은 호스트가 지연 마운트해 유지자에 한 번 넘겨야 합니다.
- **스크롤 컨테이너가 아닙니다.** 유지자는 스스로 스크롤하지도 스크롤 위치를 보존하지도 않습니다. `display: none`은 그 안의 모든 것의 스크롤 오프셋을 버리므로, 독자가 어디에 있었는지 기억해야 하는 패널은 직접 저장하고 복원해야 합니다.
- **디스클로저가 아닙니다.** 트리거도, 확장 상태도, 컨트롤과의 연결도 없습니다. 호스트의 탭 띠(예: `renderPanels`를 끈 [Tabs](./tabs.md), 또는 자체 버튼)가 선택을 소유하고 `active`를 설정합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**속성** — `PaneHolder`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 비활성 패널은 **접근성 트리 밖**에 있지만(`display: none`이 박스 트리에서, 따라서 a11y 트리에서 제거) 상태는 살아 있습니다. 이것이 디졸브 기본 요소가 줄 수 없는 정확한 조합입니다. 리더에게는 숨고, 앱에는 살아 있습니다.
- 패널이 활성화되어도 아무것도 알려지지 않습니다. 라이브 영역도, `aria-selected`도, 스크린 리더가 발성할 상태 속성도 없습니다. 전환한 탭 띠나 버튼이 그 일을 소유하며, 패널 자체 제목이 리더가 지금 무엇을 보고 있는지 말해야 합니다.
- 포커스는 옮겨지지도 가두어지지도 않습니다. 비활성이 된 패널 안의 포커스는 숨은 하위 트리와 함께 잃으므로, 패널 안에서 토글하는 호스트는 먼저 포커스를 밖으로 옮겨야 합니다. 같은 이유로 디졸브 계열이 요구하는 것과 같은 주의입니다.
- 호스트에서 넘긴 `class`나 다른 속성은 보이는 컨테이너에 적용됩니다. 나중에 활성화할 유지자에 `aria-hidden`을 두어서는 안 되는데, 시트의 `display: none`이 이미 제거하고 있고 명시적 `aria-hidden="false"`가 그것을 되돌리지도 않기 때문입니다.
- reduced motion과 전역 애니메이션 스위치는 전적으로 시트에서 처리하므로(드러내기는 인라인 지속 시간이 아닌 `@keyframes` 애니메이션), 어느 언어에서든 끄기로 한 리더에게는 유지자가 결코 애니메이션하지 않습니다.

## 관련 컴포넌트

- [Crossfade](./crossfade.md) — 무대를 떠날 때 *언마운트되어야 하는* 패널용 키 기반 디졸브입니다.
- [TransitionContainer](./transition-container.md) — 교체가 컨테이너의 박스를 바꿀 때의 측정 기반 모프입니다.
- [DirectionalSwap](./directional-swap.md) — 방향성 패널 이동으로, 역시 키 기반이라 언마운트합니다.
- [Tabs](./tabs.md) — 보통 어느 유지자가 활성인지 고르는 띠입니다.
- [ListTransition](./list-transition.md) — 소수의 영속 패널이 아니라 다수의 키 기반 행입니다.
