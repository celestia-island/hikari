---
title: 메뉴 (Rust 버전)
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu (Rust) 메뉴 (Rust 버전)

`Menu`는 Rust 크레이트의 예전 메뉴 컨테이너입니다. `<ul role="menu">`이고, 클래스 목록은 팔레트에서 가져오며(`hk-menu`에 inline / mode / compact / popover 표식을 더함) 자식은 행입니다. `MenuItem`은 행 하나이고 `SubMenu`는 접을 수 있는 행 그룹입니다. 이 페이지가 문서화하는 것은 **Rust 크레이트 고유 컴포넌트(미러 이전의 원본)**입니다. 기존 Rust 페이지가 계속 빌드되도록 유지해 줄 뿐이고, 새 표면은 Vue 메뉴인 [HkMenu](./menu.md)를 써야 합니다.

`MenuItem`과 `SubMenu`는 따로 페이지가 없습니다. 둘을 맥락 지어 주는 컨테이너와 함께 여기서 문서화합니다.

- 이름을 공유하는 것이 함정입니다. [HkMenu](./menu.md)는 드롭다운 표면 위에 만든 Vue 전용 계단식 메뉴이고, 여기의 `Menu`는 자체 행 컴포넌트를 가진 인라인 Rust 리스트이며, **Vue 쪽에 이를 그대로 옮긴 것은 없습니다**.
- 이미 이 모양을 렌더링하는 Rust 페이지를 마이그레이션하는 동안 쓰십시오. 동작이나 링크로 된, 늘 보이는 정적 리스트입니다. 트리거에서 열리는 메뉴에는 Vue의 [HkMenu](./menu.md)를, 자체 행이 없는 메뉴 컨테이너에는 현재의 [MenuPanel](./menu-panel.md)을 쓰십시오.
- 살아 있는 메뉴에 필요한 하위 상태(어느 행이 활성인지, 어느 그룹이 열려 있는지)는 이 컴포넌트들 안에 닫혀 있어 호스트는 그중 무엇도 볼 수 없습니다. 선택에 의존하기 전에 세 번째 절을 읽으십시오.

## 임포트

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

각각은 props 구조체를 받는 평범한 함수입니다. `Menu(MenuProps { … })`, `MenuItem(MenuItemProps { … })`, `SubMenu(SubMenuProps { … })`입니다. 세 props 구조체는 prelude에 있지만 `MenuMode`와 `MenuItemHeight`는 없습니다. 모든 필드에 기본값이 있는 것은 아닙니다. `MenuItem::height`와 `SubMenu::height`는 `#[default]`를 선언하지 않았으므로, 행의 `rsx!` 블록은 높이(`MenuItemHeight::Default` 또는 두 밀도 변형 중 하나)를 반드시 지정해야 합니다.

`Menu`와 `SubMenu` 모두 `children` 요소를 받습니다. `Menu`와 `SubMenu`에는 **맨 형태**로 쓰십시오(`children: rsx! { … }`). 둘 중 어느 것이든 `Some(…)`로 감싸면 타입 오류입니다.

## 컨테이너, 모드, 밀도

`Menu`는 `<ul>`에 클래스 목록 하나를 만듭니다. `hk-menu`, `inline`이면 `hk-menu-inline`, 모드 클래스(기본은 `hk-menu-vertical`, `MenuMode::Horizontal`이면 `hk-menu-horizontal`), `compact`이면 `hk-menu-compact`, `in_popover`이면 `hk-menu-popover`, 마지막으로 `class`입니다. `<ul>`은 `role="menu"`를 달고 `children`을 그대로 렌더링합니다. 컨테이너는 자체 행도, 구분선도, 제목도 추가하지 않습니다.

`default_active`는 어떤 행도 읽지 않는 시그널을 초기화하고, `mode`와 `compact`는 프레젠테이션 스위치 둘이며, `glow` / `in_popover`는 `MenuItem`이 읽는 컨텍스트를 통해서만 전달됩니다(아래 참고). `on_select`는 선언만 되어 있고 결코 호출되지 않습니다. 어떤 행도 선택을 그것에 보고하지 않습니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

## 행: `MenuItem`과 `SubMenu`

`MenuItem`은 `li.hk-menu-item[role="menuitem"]`을 렌더링하며, `data-key`는 `item_key`이고, 비활성 플래그는 (비표준) 속성 `aria_disabled` = `"true"` / `"false"`로 실리며, 클릭 핸들러를 가집니다. 그 안에는 `div.hk-menu-item-inner`가 있고, 여기에 `icon`을 감싸는 선택적 `span.hk-menu-item-icon`과 `children`을 감싸는 `span.hk-menu-item-content`가 들어갑니다. `class`는 행 자체의 클래스에 덧붙고 `height`는 `hk-menu-height-default` / `-compact` / `-extra-compact` 중 하나를 더합니다.

행의 클릭은 비활성이 아닐 때만 실행됩니다. 마우스 이벤트와 함께 `onclick`을 호출한 다음, 행이 `request_close`가 있는 `Menu` 안에 있으면 그 닫기 콜백을 호출합니다. 행이 참여하는 메뉴 수준 동작은 이것 하나뿐이며, 팝오버 상황을 위해 존재합니다. 팝업 안에서 누른 행은 팝업을 닫습니다.

`SubMenu`는 `li.hk-menu-submenu[role="none"]`을 렌더링하며, `data-key`, 제목 띠, 중첩된 `<ul role="menu">`를 가집니다. 제목 띠는 (버튼이 아닌) `div`이고, 높이 클래스, 같은 `aria_disabled` 속성, 선택적 아이콘, `title`을 담은 `span`, 그리고 열려 있을 때 아래를, 닫혀 있을 때 오른쪽을 가리키는 `Arrow` 글리프를 가집니다. 제목을 누르면 그룹이 비활성이 아닌 한 `default_expanded`로 초기화된 시그널이 뒤집힙니다. 중첩 리스트의 표시 여부는 인라인으로 씁니다. `display: block` / `none`, `opacity` 1 / 0, `translateX(0)` / `translateX(-8px)`에 고정된 `padding-left: 1em`을 더하며, `aria-hidden`은 열림 상태를 따릅니다.

`item_key`와 `level`은 전달될 뿐 레이아웃을 위해 읽히지 않습니다. 중첩은 호스트의 `children`으로 결정되지 `level`로 결정되지 않습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded`의 기본값은 `false`이므로 위의 두 그룹은 모두 중첩 리스트를 닫은 채로 렌더링합니다. 행을 보려면 (다음 예제의 첫 번째 그룹처럼) `true`로 설정하십시오. 다시 닫는 것은 사용자의 누름이며, 스냅숏은 그것을 결코 수행하지 않습니다.

## 호스트가 닿을 수 없는 상태

세 가지 상태가 이 컴포넌트들 안에 살고 있으며 노출되지 않습니다.

- **열린 그룹.** `SubMenu`는 자체 시그널을 소유합니다. 누르면 그것이 뒤집히고 새 값을 보고하는 곳은 없습니다. 호스트는 그룹이 열려 있는지 읽을 수 없고, 밖에서 열 수 없으며, 선택을 영속화할 수 없습니다.
- **선택.** `Menu::default_active`는 어떤 행도 읽지 않는 시그널을 초기화하고, `MenuItem`에는 `active` prop도 활성 클래스도 없어 어떤 행도 선택된 것으로 보일 수 없습니다. `on_select`는 결코 호출되지 않으므로, 호스트는 "현재 행"에 대한 자체 개념을 소유하고 그것을 `class`나 행의 `children`에 그려야 합니다.
- **글로우.** `MenuItem::glow`와 `Menu::glow` / `Menu::in_popover`가 행을 `Glow` 크롬으로 감쌀지 결정합니다. `should_glow`는 행 자체의 플래그이거나 (메뉴가 팝오버 안에 있고 메뉴의 글로우가 켜져 있음)입니다. `SubMenu`의 제목은 항상 글로우 래퍼를 거치고, 그 래퍼는 `MenuItem`의 래퍼가 설정하는 `block` 플래그도 빠뜨리므로, 두 래퍼의 모양은 완전히 같지 않습니다.

`request_close`는 메뉴의 `Callback<()>`으로, 활성화된 모든 `MenuItem`이 자체 핸들러 뒤에 호출합니다. `SubMenu`는 그것을 읽지도 아래로 넘기지도 않으므로, 그룹 안의 행은 메뉴를 닫지 않습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```

두 그룹은 `default_expanded`만 다릅니다. 첫 번째는 중첩 리스트를 `display: block`으로, 두 번째는 `display: none`과 `aria-hidden="true"`로 렌더링합니다. 그 플래그가 차이의 전부입니다. 애니메이션도 측정도 없습니다.

<!-- api:start -->
## API

### Rust

**속성** — `Menu`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**속성** — `MenuItem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**속성** — `SubMenu`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 컨테이너는 실제 `ul[role="menu"]`이고, 각 `MenuItem`은 `li[role="menuitem"]`이며, `SubMenu`는 제목 띠와 중첩 `ul[role="menu"]`를 감싸는 `li[role="none"]`입니다. 역할은 갖춰져 있지만 그 역할이 약속하는 동작을 구현한 것은 없습니다. 방향키 탐색도, 로빙 `tabindex`도, `aria-activedescendant`도, 포커스 관리도, Menu 키 처리를 없습니다. 키보드 사용자는 호스트가 행을 포커스 가능하게 만들 때만 행에 도달합니다.
- `SubMenu` 제목은 버튼이 아니라 `div`입니다. 역할도 `tabindex`도 키보드 활성화도 없으므로 그룹은 포인터로만 열 수 있습니다. 열림 상태도 알려지지 않습니다. 중첩 리스트는 `aria-hidden`을 갖지만, 제목은 `aria-expanded`를 갖지 않고 `aria-controls` 대상도 제어하지 않습니다.
- 비활성 플래그는 속성 **`aria_disabled`**로 DOM에 도달합니다. 렌더가 그렇게 쓰기 때문에 밑줄이 들어가고, 그래서 보조 기술은 `aria-disabled`를 전혀 보지 못합니다. 행의 클릭 핸들러는 플래그를 확인하지만 요소는 여전히 포커스 가능하고 DOM에서 그 상태를 스크린 리더에 말하는 것은 없으므로, 비활성 행은 흐리게 보일 뿐 그 밖에는 조용합니다.
- `SubMenu` 제목 안의 화살표 글리프는 `aria-hidden`이 없는 인라인 SVG이므로, 스크린 리더가 그 위에 멈춰 아무것도 알리지 않을 수 있습니다.
- 행이 글로우될 때 글로우 래퍼는 `li`와 그 콘텐츠 사이에 `div`를 끼워 넣습니다. 표현용일 뿐이지만, 호스트가 `:first-child`류 선택자로 행을 스타일링할 때 고려해야 할 요소가 하나 더 늘어납니다.

## 관련 컴포넌트

- [HkMenu](./menu.md) — 현재의 메뉴, Vue 쪽입니다. 계단식 팝업 또는 인라인 사이드바 변형이며 이 컴포넌트의 미러가 아닙니다.
- [MenuPanel](./menu-panel.md) — 리스트가 평범하고 늘 열린 행 패널일 때, 두 언어 모두에서 오늘날의 메뉴 컨테이너입니다.
- [MenuActionItem](./menu-action-item.md) — 메뉴 동작을 위한 현재의 행 문법으로, 아이콘 셀과 이 표면에 없는 상태들을 갖춥니다.
- [NavItem](./nav-item.md) — 리스트가 동작이 아니라 경로라면, 행이 무엇인지에 따라 요소를 고르는 내비게이션 행입니다.
