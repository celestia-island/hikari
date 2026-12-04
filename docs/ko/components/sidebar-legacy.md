---
title: Sidebar (legacy) 사이드바 (레거시)
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar (legacy) 사이드바 (레거시)

`Sidebar`는 레거시 마이그레이션 표면입니다. Rust 크레이트의 다단계 내비게이션 트리로, `<nav aria-label="Sidebar navigation">`의 자식이 `SidebarSection`, `SidebarItem`, `SidebarLeaf`이며 각 단계가 자기 자식을 접습니다. 기존 Rust 페이지가 계속 빌드되게 유지하며, 새 코드는 Vue 패널인 [HkSidebar](./sidebar.md)를 선호해야 합니다.

세 행 컴포넌트에는 자체 페이지가 없으므로, 이 페이지는 이들을 선택 컨텍스트를 제공하는 컨테이너와 함께 문서화합니다.

- 이름을 공유함에도 둘은 서로의 미러가 **아닙니다**. `HkSidebar`는 Vue 전용 패널입니다: `header` / `footer` 슬롯을 가진 `<aside>`, 호버 픽이 있는 접을 수 있는 아이콘 레일이며, 행을 전혀 렌더링하지 않습니다. 호스트가 그 안에 메뉴를 넣습니다. 이 `Sidebar`는 자체 섹션/항목/리프 트리를 제공하는 Rust `<nav>`입니다. 두 언어에서 같은 이름은 서로 다른 두 컴포넌트를 뜻합니다.
- 이미 이 모양을 렌더링하는 Rust 페이지를 옮기는 동안에는 이것을 쓰고, 새 표면에서는 [HkSidebar](./sidebar.md)를 쓰십시오. 프레임을 소유하고 내비게이션은 감싼 메뉴에 맡깁니다.
- 트리가 아니라 경로 흔적은 [Breadcrumb (legacy)](./breadcrumb-legacy.md)이고, 같은 문서 위의 페이지 내 레일은 `Anchor`입니다.

## 임포트

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

각각은 props 구조체를 받는 평범한 함수입니다: `Sidebar(SidebarProps { … })`, `SidebarSection(SidebarSectionProps { … })`, 나머지 둘도 같은 방식입니다. 네 props 구조체는 모두 프렐류드에 있고, 네 구조체의 모든 필드에 기본값이 있습니다. `id`도 제목도 없는 행도 적법하며 빈 상태로 렌더링됩니다. 의도적으로 적어야 하는 한 가지는 중첩 슬롯입니다. `SidebarSection`과 `SidebarLeaf`에서 `children` 필드는 그대로 쓰고(`children: rsx! { … }`), `SidebarItem`에서는 `items: Option<Element>` 슬롯이라 `Some(rsx! { … })`로 쓰며, `SidebarItem`의 `content` 슬롯도 마찬가지로 `Some(…)`입니다.

## 컨테이너와 선택 컨텍스트

`Sidebar`는 `role="navigation"`과 하드코딩된 `aria-label="Sidebar navigation"`을 가진 `<nav class="hk-sidebar">`를 렌더링하고 `class`를 덧붙이며, 행이 동작하게 만드는 부분으로서 아래의 모든 것에 `SidebarContext`를 제공합니다. 현재 `active_id`와 `on_select` 콜백입니다. `SidebarLeaf`는 그 컨텍스트를 읽어 자기 `id`를 `active_id`와 비교하고, 일치하면 자신을 `data-active="true"`로 표시하며, 클릭 시 자기 `id`와 함께 `on_select`를 호출합니다.

따라서 모양은 `Sidebar { active_id, on_select, … rows … }`이고 상태는 호스트가 소유합니다. 리프를 누르면 id가 보고되고 호스트는 새 `active_id`를 다시 넘깁니다. 컨텍스트 항목이 아니므로 `SidebarItem`은 결코 누름을 보고하지 않습니다.

시트는 패널에 `width: 100%`와 `height: 100%`를 주므로 호스트가 준 박스를 채웁니다. 크기가 정해진 부모가 없으면 문서 흐름에서 콘텐츠 크기로 줄어듭니다.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## 섹션, 항목, 리프

`SidebarSection`은 최상위 그룹입니다. 클릭 가능한 헤더(`div.hk-sidebar-section-header`, 제목과 선택적인 `secondary_title`, 셰브론을 담습니다)가 자식 컨테이너의 `data-expanded` 속성을 토글하며, 그 자식 컨테이너의 `aria-hidden`도 같은 상태를 따릅니다. `default_expanded`는 초기값이자 스냅샷이 보여 주는 값입니다. `class`는 섹션 자체 클래스 뒤에 덧붙으며 섹션의 유일한 스타일링 훅입니다.

`SidebarItem`은 중간 단계입니다. 항상 보이는 헤더, 선택적인 `content` 엘리먼트(레이블 대신 행이 보여 줄 호스트의 `a`, 배지 등 무엇이든), 그리고 선택적인 `items` 엘리먼트(중첩된 행)입니다. `items`가 있는 항목만 셰브론을 가지며, 그때만 헤더가 토글합니다. 자식이 없는 항목은 클릭 가능하지만 아무 일도 하지 않습니다.

`SidebarLeaf`는 끝단 행입니다. `role="button"`, `tabindex="0"`, `data-id`, `data-active`를 가진 `div`와 그 자식(선택적인 `secondary_label` 포함)입니다. 선택을 보고하는 행입니다.

중첩은 임의입니다. 추가되는 `.hk-sidebar-item-children` 단계마다 헤더 패딩에 0.5rem의 들여쓰기가 더해지며, 네 번째 단계의 규칙까지입니다.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## 행 안의 호스트 콘텐츠와 호스트 클래스

`SidebarItem`의 `content` 슬롯은 레이블 마크업을 통째로 대체합니다. 시트는 하위 노드의 `a`를 행의 패딩을 기준으로 위치시켜 헤더 행 전체를 채우게 하므로, 호스트 링크가 전체 폭 히트 영역을 얻습니다. `SidebarLeaf`에는 콘텐츠 슬롯이 없습니다. 자식이 행의 본문이므로, 그곳의 링크는 자식 안에 있는 호스트 자신의 `<a>`이고 포인터가 떨어지는 대상은 `div`가 아니라 그 앵커입니다.

네 컴포넌트 모두 `class`를 받습니다. 행에서는 행 자체의 클래스 뒤에 덧붙으며, 이것이 이 가족의 유일한 스타일링 훅입니다. 어디에도 `style` prop은 없습니다.

`on_select`는 `Callback<String>`입니다. 샘플은 id를 호스트 시그널에 쓰는 콜백을 주며, 실제 페이지가 쓰는 배선이 이것입니다. 스냅샷은 이를 결코 실행하지 않으므로, 샘플의 표시는 `active_id`만에서 나옵니다.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Sidebar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**속성** — `SidebarSection`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**속성** — `SidebarItem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**속성** — `SidebarLeaf`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## 접근성

- 컨테이너는 `aria-label`을 가진 실제 `<nav>`이고, 영역이 알리는 요약은 하드코딩된 "Sidebar navigation"입니다. 페이지의 모든 인스턴스가 같은 이름을 가지며 호스트가 이름을 바꿀 수 없습니다.
- 리프만 Tab 순서에 있습니다(`role="button"`, `tabindex="0"`). 섹션과 항목은 `onclick`이 붙은 평범한 `div`라서 접기는 포인터 전용입니다. 리프에도 키 처리가 없습니다. Enter와 Space는 아무것도 하지 않는데, 키 누름을 클릭으로 바꿔 주는 것이 없기 때문입니다.
- 리프는 행의 텍스트를 이름으로 삼은 버튼으로 자신을 알리지만, 어느 행이 현재인지는 아무것도 말하지 않습니다. `data-active`는 시트가 색조를 읽는 속성이며 `aria-current`나 `aria-pressed`는 기록되지 않습니다.
- 접힌 섹션의 자식은 `display: none`에 `aria-hidden="true"`이므로 읽기 순서와 Tab 순서에서 함께 빠집니다. 일관성은 있지만, 헤더 자체는 여전히 스크린 리더에 펼침 상태를 노출하지 않습니다(`aria-expanded`는 헤더 `div`에 설정되는데, 그 div에는 그것을 담을 버튼 역할이 없습니다).
- 셰브론은 아이콘 세트의 장식용 SVG로 `aria-hidden`도 없습니다. 어느 행에도 이름을 더하지 않습니다.
- Vue 패널인 [HkSidebar](./sidebar.md)는 프레임(header와 footer 슬롯을 가진 `<aside>`, 레일, 모바일 서랍)을 해결합니다. 그 내비게이션 행은 호스트가 그 안에 마운트한 메뉴에서 옵니다.

## 관련 컴포넌트

- [HkSidebar](./sidebar.md) — 같은 이름의 Vue 패널입니다. 새 표면을 위한 프레임이며 이 컴포넌트의 미러가 아닙니다.
- [Breadcrumb (legacy)](./breadcrumb-legacy.md) — 위치가 트리가 아니라 경로일 때 쓰는 Rust 경로 흔적입니다.
- `Anchor` — 한 문서 위의 페이지 내 레일입니다.
- [Layout](./layout.md) — `Aside`가 이 패널을 보통 떨어뜨리는 칼럼인 레거시 페이지 프레임입니다.
