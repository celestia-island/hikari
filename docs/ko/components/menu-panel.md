---
title: MenuPanel 메뉴 패널
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel 메뉴 패널

`HkMenuPanel`은 분리 가능한 메뉴 컨테이너입니다. 행을 열로 배치하는 `div` 하나이며, 메뉴 리스트가 자꾸 틀리는 레이아웃 제약 하나를 스스로 소유합니다. 관리자 서랍은 패딩 세 겹(서랍 본문, 사이드바 패널, 내비게이션 행)을 중첩하므로, 손으로 만든 바닥 메뉴는 왼쪽 가장자리를 위의 내비게이션 항목과 맞추려면 앱마다 CSS가 필요했습니다. 이제 패널이 그것을 소유합니다. 패널은 내비게이션 행과 같은 인라인 인셋으로 패딩을 주고 그 행들은 내비게이션 행 자체의 패딩을 가지므로, 메뉴 행은 패널이 어디에 놓이든 내비게이션 텍스트 가장자리에 맞춰집니다.

- Vue 형태는 순수한 껍데기입니다. 서랍이나 팝오버 의존도 없고, 상태도, 발생시키는 이벤트도 없습니다. 서랍 바닥, 팝업 본문, 드롭다운, 그 밖의 어느 호스트에든 세로 행 리스트로 넣으십시오.
- 행은 다른 컴포넌트입니다. 동작에는 [MenuActionItem](./menu-action-item.md), 사람이나 워크스페이스 헤더에는 [MenuIdentityItem](./menu-identity-item.md), 제목이 붙은 묶음에는 [MenuSection](./menu-section.md)를 씁니다.
- 트리거에서 열려 계단식으로 펼쳐지는 메뉴에는 [HkMenu](./menu.md)를 쓰십시오. 그쪽은 자체 행을 그리고 이 패널을 쓰지 않습니다. Rust 크레이트의 예전 인라인 메뉴는 [Menu (legacy)](./menu-legacy.md)입니다.

## 임포트

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `MenuPanel(MenuPanelProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있습니다. `label`의 기본값은 `None`(Vue의 `undefined`와 맞춰, `aria-label` 속성 자체를 쓰지 않음)이고 `children`의 기본값은 빈 vnode입니다. 두 형태 모두 같은 스타일시트를 배포하므로 클래스 이름은 문자 그대로 동일합니다. 양쪽 모두 `.hk-menu-list`입니다.

## 껍데기, 그리고 스타일시트가 소유하는 것

두 형태 모두 같은 세 가지를 렌더링하며 그 밖에는 아무것도 하지 않습니다. 클래스 `hk-menu-list`, `role="menu"`, 그리고 (`label`이 nullish가 아닐 때만 쓰는) `aria-label`을 가진 `div`가 호스트가 넘긴 행들을 감쌉니다.

보이는 모든 것은 스타일시트에서 나옵니다.

- 패널은 4px 간격의 flex 열이므로, 호스트가 여백을 더하지 않아도 행이 촘촘히 쌓입니다.
- 패널의 인라인 패딩은 `--hk-menu-panel-inset`(기본 12px, 세로는 8px)이며, 이는 내비게이션 사이드바 본문 자체의 인셋입니다. 패널을 다른 컨테이너에 맞춰 다시 기준을 잡으려면 이 토큰을 덮어쓰십시오.
- 패널은 자체 4px 행 리듬으로 `--hk-menu-section-gap`을 다시 게시하므로, 패널 안으로 옮긴 [MenuSection](./menu-section.md)이 섹션 문법의 더 작은 기본값을 쓰는 대신 주변 행과 맞춰집니다.

빈 `label`은 버려지지 않고 **유지됩니다**. Vue는 `""`에 `aria-label=""`를 쓰고 Rust 형태는 `Some("")`에 똑같이 하며, 속성을 생략하는 것은 `None`뿐입니다.

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## 행: 미러를 제공하는 쪽과 그렇지 않은 쪽

패널 자체의 표면은 양쪽이 동일하지만 행은 그렇지 않습니다.

- `MenuIdentityItem`과 `MenuSection`은 이 크레이트에 Rust 미러가 있어 같은 시트를 공유합니다. 그래서 위의 Rust 예제는 둘을 직접 쓰고, 두 미리보기는 같은 헤더 행과 같은 제목 띠를 그립니다.
- `MenuActionItem`에는 Rust 미러가 **없습니다**. Rust 패널에서 동작 행은 호스트 마크업입니다. 동작 행의 클래스를 단 `button`이며, 위 펜스가 쓰는 것이 바로 그것입니다. 이것은 패널이 메울 수 있는 격차가 아닙니다. 패널은 행을 배치할 뿐 결코 그리지 않습니다.
- Vue 행은 자체 `click`을 발생시키고 자체 `disabled`를 처리합니다. Rust 행은 호스트가 거기 둔 요소 그대로이므로, 그쪽의 비활성 동작 행은 호스트 자신의 버튼에 단 `disabled` 속성(또는 생략한 핸들러)을 뜻합니다.

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

`active` / `danger` / `disabled` 면은 공유 메뉴 항목 문법의 `[data-active]` / `[data-danger]` / 네이티브 `disabled` 속성입니다. Rust에서는 호스트가 찍어야 하는 것이며, 그것이 펜스가 그것들을 손으로 쓰는 이유입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**속성** — `MenuPanel`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## 접근성

- 패널은 메뉴 표면입니다. `role="menu"`이고, 주어지면 `label`로 이름이 붙습니다. 이름 없는 패널은 이름 없는 메뉴입니다. 한 페이지의 여러 리스트를 스크린 리더가 구별할 수 있도록 레이블("Account menu", "Row actions")을 넘기십시오.
- 이 역할에는 키보드 계약이 따르지만 껍데기는 그것을 구현하지 않습니다. 방향키 탐색도, `tabindex` 관리도, `aria-activedescendant`도 없습니다. 존재하는 키보드 동작은 호스트의 행이 제공하며, 그래서 동작 행은 `div`가 아니라 실제 `button`이어야 합니다.
- 빈 `label`도 `aria-label=""`를 쓰므로, 메뉴가 이름이 없는 것이 아니라 빈 문자열로 이름이 붙습니다. 할 말이 없을 때는 `""`를 넘기지 말고 prop을 생략하십시오.
- Rust 쪽에서 껍데기는 정확히 같은 속성을 렌더링하므로 같은 세 가지가 적용됩니다. 그쪽의 행은 호스트 마크업이며 자체 역할을 가집니다.

## 관련 컴포넌트

- [MenuActionItem](./menu-action-item.md) — 패널을 보통 채우는 동작 행입니다.
- [MenuIdentityItem](./menu-identity-item.md) — Rust에 미러가 있는 신원 헤더 행입니다.
- [MenuSection](./menu-section.md) — 제목이 붙은 행 묶음으로, 패널의 `--hk-menu-section-gap`을 받아 갑니다.
- [HkMenu](./menu.md) — 계단식의 트리거 기반 메뉴로, 이 패널 위에 만들지 않습니다.
