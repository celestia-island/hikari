---
title: MenuSection 메뉴 섹션
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection 메뉴 섹션

`HkMenuSection`은 제목이 붙은 메뉴 행 묶음입니다. 행 위에 작은 캡션이 있고, `label`로 이름이 붙은 `role="group"` 상자로 감쌉니다. 캡션은 라이브러리의 통합 메뉴 항목 문법의 한 띠이며(아래쪽이 무거운 리듬이라, 캡션이 행 중 하나가 아니라 아래 행들의 머리로 읽힘), 이 컴포넌트가 그 캡션을 위한 단일 마크업입니다. 예전에는 호출 지점마다 인셋도 제각각으로 캡션을 손으로 만들었습니다.

- 안의 행은 호스트가 쓰는 그대로입니다. [MenuActionItem](./menu-action-item.md) 행, 내비게이션 행, 손으로 만든 버튼 등입니다. 이 섹션은 그것들을 묶고 제목만 붙입니다.
- 캡션은 그룹의 접근 가능한 이름이므로 표준 그룹화 규칙을 따릅니다. 그룹이 이름을 알리고 보이는 띠는 보조 기술에서 숨기므로, 그룹마다 알림이 두 번이 아니라 한 번입니다.
- 사용자 메뉴 위의 신원 행은 [MenuIdentityItem](./menu-identity-item.md)이고, 상호작용하는 내비게이션 행은 [NavItem](./nav-item.md)입니다.

## 임포트

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `MenuSection(MenuSectionProps { … })`이고 `MenuSectionProps`는 prelude에 있습니다. Vue의 `label`도 거기서는 `label`이고, `#label` 슬롯은 `caption: Option<Element>`(`Some(rsx! { … })`)이며, 기본 슬롯은 `children`입니다.

`label`은 Vue에서 필수입니다. Rust 구조체는 `Default`로 생성할 수 있으므로, 그 요구는 강제되지 않고 필드에 문서화되어 있습니다. `label`을 생략하면 빈 캡션과 빈 `aria-label`이 렌더링되며, 그것이 바로 이 컴포넌트가 막고자 존재하는 이름 없는 그룹입니다.

래퍼는 자체 크롬을 갖지 않습니다. 띠는 캡션이 소유합니다. 이 컴포넌트는 자체 스타일시트도 배포하지 않습니다. `HkMenuSection.tsx`는 scss를 임포트하지 않으며, 두 클래스 이름(`.hk-menu-section`, `.hk-menu-section-label`)은 라이브러리의 전역 admin 토큰 규칙에 의해 메뉴 항목 문법에 묶여 있습니다. 그래서 같은 클래스를 손으로 렌더링하는 호스트와 이 컴포넌트가 하나의 선언을 공유합니다. Rust 미러도 같은 규칙을 따르며 자체 시트를 등록하지 않습니다(두 번째 사본은 규칙을 두 번 내보낼 것입니다).

## 캡션, 그리고 그것을 덮어쓰는 슬롯

`label`은 두 가지 일을 동시에 합니다. `role="group"` 래퍼의 `aria-label`인 그룹의 접근 가능한 이름이고, 기본 가시 캡션 텍스트입니다. `#label` 슬롯(Rust에서는 `caption`)은 **가시** 텍스트만 대체합니다. 개수, 배지, 더 풍부한 마크업 등이며, `aria-label`은 prop의 평문 문자열을 그대로 유지합니다.

슬롯은 무언가 가시적인 것을 담을 때만 존중됩니다. 공백 텍스트, 공백 문자만 있는 문자열, 빈 프래그먼트, 주석만으로 된 프래그먼트는 모두 prop 텍스트로 폴백하므로, 조건부 캡션이 패딩이 잡힌 빈 `aria-hidden` 띠를 남기는 일은 없습니다. Vue는 그 판단을 렌더 함수 안의 `hasVisibleContent`로 합니다(부모 재렌더 시 vnode가 낡는 캐시된 computed가 아님). Rust는 같은 순회를 `menu_section_caption_visible`로 옮겼으며, 주석 노드 경우만 뺐습니다. Rust vdom에는 주석 노드가 없어 그 분기가 생길 수 없습니다.

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

Rust 크레이트에는 [MenuActionItem](./menu-action-item.md)의 미러가 없으므로, Rust 예제는 문법 클래스를 손으로 단 행을 씁니다. 그것이 바로 이 문법이 겨냥한 경우입니다. 이 클래스들을 직접 렌더링하는 호스트와 컴포넌트가 하나의 선언을 공유합니다. 같은 이유로 컴포넌트 자체 스타일시트는 의도적으로 비어 있습니다. 같은 규칙의 두 번째 사본은 규칙을 중복시킬 것입니다.

## 텍스트 이상의 캡션

슬롯의 목적 전체는 prop으로 표현할 수 없는 캡션("Spaces"에 개수, 또는 이름에 배지)입니다. 여기에는 규칙 두 가지가 따릅니다. 내용은 상호작용 요소가 아니어야 하고(`aria-hidden` 띠 안에 렌더링되므로, 그 안의 포커스 가능한 노드는 `aria-hidden`-포커스 위반입니다), 가시 텍스트는 prop과 모순되지 않아야 합니다. 보조 기술이 알리는 것은 여전히 prop이기 때문입니다.

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```

## 리듬의 출처

래퍼는 부모 메뉴의 행 리듬을 그대로 반영하는 간격을 가진 flex 열입니다. 기본 2px이고, 메뉴 자체가 쓰는 패널 클래스는 4px을 게시합니다. 쌓인 두 섹션은 6px 스택 여백을 받아 두 개의 제목 붙은 묶음이 하나의 긴 리스트가 아니라 두 그룹으로 읽히게 합니다. 여기에는 가로 패딩이 없습니다. 행이 받는 인셋은 표면 자체의 인셋 하나뿐이고, 캡션의 인라인 인셋은 행의 것보다 의도적으로 아주 조금 작아, 행의 아이콘 열 바로 왼쪽에 걸립니다.

리스트가 간격 대신 여백으로 행을 나눈다면, 섹션의 간격 토큰을 `0`으로 설정하고 여백을 유지하십시오. 여백은 래퍼 안에서도 여전히 적용됩니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**속성** — `MenuSection`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 래퍼는 `role="group"`과 `label`과 같은 `aria-label`을 가진 `div`이므로, 보조 기술이 행보다 먼저 그룹 이름을 알리고, 상자가 캡션만 그리고도 그룹화가 유지됩니다.
- 가시 캡션 띠는 `aria-hidden="true"`입니다. 의도된 것으로, 그룹이 이미 이름을 알리므로 띠를 접근성 트리에 남기면 캡션이 두 번 읽힙니다. 그래서 `#label` 슬롯에 포커스 가능한 것을 담아서는 안 됩니다. `aria-hidden` 하위 트리 안의 포커스 가능한 노드는 `aria-hidden`-포커스 위반입니다.
- 캡션에는 `text-transform`이 없습니다. 대소문자는 번역자가 소유하며, prop이 "Spaces"라고 하는데 슬롯이 "spaces"를 렌더링하면 보이는 것과 알려지는 것이 어긋납니다.
- 섹션은 리스트가 아닙니다. 그 안에 있다는 이유로 행이 `role="option"`이나 `role="menuitem"`이 되는 것도 아니고 `aria-activedescendant`를 쓰지도 않습니다. 행의 의미는 행 자체에서 오고, 메뉴 수준 키보드 처리는 메뉴 컨테이너에서 옵니다.
- Rust에서는 같은 구조가 나오지만 경우가 하나 적습니다. vdom에 주석 노드가 없으므로, Vue에서 주석 vnode로 컴파일되는 캡션(빈 `v-if` 루트)은 만들어질 수 없습니다. 나머지 가시성 규칙(공백 텍스트, 빈 프래그먼트나 중첩 프래그먼트, 임의 요소)은 그대로 옮겨집니다.

## 관련 컴포넌트

- [MenuActionItem](./menu-action-item.md) — 이 섹션이 제목을 붙이는 행입니다.
- [MenuIdentityItem](./menu-identity-item.md) — 보통 첫 번째 섹션 위에 놓이는 신원 블록입니다.
- [NavItem](./nav-item.md) — 행 묶음이 팝업 메뉴가 아니라 사이드바에 속할 때의 내비게이션 행입니다.
- [NavSidebar](./nav-sidebar.md) — 그룹화가 메뉴 섹션이 아니라 앱 자체의 내비게이션일 때의 내비게이션 띠 전체입니다.
