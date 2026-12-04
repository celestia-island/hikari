---
title: ContextMenuProvider 컨텍스트 메뉴 프로바이더
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider 컨텍스트 메뉴 프로바이더

`HkContextMenuProvider`는 애플리케이션 컨텍스트 메뉴의 한 번 마운트하는 호스트입니다. 앱을 이것으로 감싸면 아무도 가져가지 않은 모든 오른쪽 클릭(또는 길게 누르기)이 포인터 위치의 메뉴가 됩니다. 프로바이더는 앱 서브트리와 정확히 **하나**의 메뉴 표면을 렌더링하며, 그 밖의 것은 결코 렌더링하지 않습니다.

- 앱 루트 근처에 한 번 사용하십시오. 행별 메뉴는 이의 일이 아닙니다: 자기 메뉴가 있어야 하는 요소는 로컬에서 바인딩하며(Vue의 `useContextMenuTrigger()`), 프로바이더는 그 요청들이 모두 도착하는 단일 표면으로 남습니다.
- 이것은 **호스트이지 메뉴가 아닙니다**: 행, 레벨, 캐스케이딩 서브메뉴, 모바일 하단 시트는 호스트하는 메뉴의 것입니다. Vue 쪽에서 그 메뉴는 `HkMenu`(팝업 변형)이고, Rust 쪽에서는 `HkMenu`에 Rust 미러가 없으므로 메뉴 문법이 호스트의 콘텐츠 슬롯입니다. 프로바이더 자체의 기여는 세 가지입니다 — 상태, 포인터 형상, 두 개의 닫기 경로입니다.
- [Popover](./popover.md)(트리거에 매달린 패널)와 [SelectPanel](./select-panel.md)(select 필드의 드롭다운)와 비교해 보십시오: 이 표면은 **자체 트리거가 없습니다** — 포인터가 있던 곳에서 열리므로 그 바깥의 *모든 것*이 "바깥"입니다.

## 임포트

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

Rust 형태는 `ContextMenuProvider(ContextMenuProviderProps { … })`입니다. 앱 서브트리는 `children: Element`(기본 슬롯)이고 메뉴는 `menu: Option<Element>`입니다. `rsx!` 안에서 앱 서브트리는 컴포넌트의 자식으로 바로 쓸 수 있습니다. 닫혀 있거나, 열려 있으나 `menu`가 없으면 프로바이더는 앱 서브트리만 렌더링합니다.

## 사분면이 자라는 방향을 정합니다

메뉴는 **포인터의 가장 가까운 가장자리에서 멀어지는 쪽으로** 열립니다: 왼쪽 위 절반은 `bottom-start`, 오른쪽 위는 `bottom-end`, 왼쪽 아래는 `top-start`, 오른쪽 아래는 `top-end`입니다. 절반은 *팝업 뷰포트*를 나누며(창에서 호스트가 예약한 앱 크롬 밴드를 뺀 것, Vue의 `popupViewportRect()`입니다), 따라서 데스크톱 셸의 예약 스트립 위에서 연 메뉴는 그 아래가 아니라 사용 가능한 공간으로 자랍니다. 뷰포트가 전혀 없으면(Vue는 DOM 없음, Rust는 `viewport` prop 없음) 답은 `bottom-start`입니다.

패널 형상은 **포인터 위치의 크기 0 앵커**(Vue의 `pointAnchor`, Rust의 `width: 0, height: 0` 사각형)에 적용된 공유 select-panel 형상이며, Vue `HkMenu`의 기본 앵커 오프셋 6px가 붙습니다. 그래서 컨텍스트 메뉴가 엉뚱한 좌표가 아니라 다른 가족 팝업과 정확히 같은 자리에 놓입니다.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

두 카드는 **같은 그림이 아니며**, 그것이 정직한 비교입니다. TSX 카드가 진짜입니다: Vue 쪽의 프로바이더는 요청이 도착하기 전까지 아무 표면도 렌더링하지 않으므로 정적 상태는 맨 앱 서브트리이며 — 카드를 오른쪽 클릭하면 메뉴가 포인터에 나타납니다. Rust 카드에는 요청 채널이 없으므로(`provide`/`inject`도, `useContextMenu`도 없습니다) 그 상태가 곧 props입니다: `open` + `x`/`y` + `viewport` + `menu`가 열린 표면을 정적으로 그리며, 여기서는 (120, 96)의 포인터 6px 아래에 있는 `bottom-start` 메뉴로 — `left:120px;top:102px` — 호스트가 직접 쓴 행들(크레이트의 `Icon`을 통한 글리프, 그다음 레이블)을 지닙니다.

> **스냅샷 참고.** Rust 표면은 `div.hk-select-popout-host[data-side][data-align]`(HkSelectPanel의 캔버스로, `Select` 미러가 컴파일하며 이 컴포넌트는 스타일시트를 소유하지 않습니다)이 `div.hk-select-popout[aria-label]`을 감싸고, 그 안에 호스트의 `menu`가 오는 형태입니다. Vue는 `HkMenu` + `HkSelectPanel`로 같은 문법을 렌더링합니다. Rust 쪽에서는 아무것도 텔레포트되지 않으므로 표면은 쓰인 자리에 그려집니다.

## 제어된 요청, 그리고 두 개의 닫기 경로

Vue는 `open`, `request`, `menuEpoch`를 ref에 두고 `provide(CONTEXT_MENU_KEY)`를 통해 `open(request)` / `close()`를 노출합니다. 열 때마다 epoch가 올라가 `HkMenu` 인스턴스가 **재마운트**됩니다 — 교체된 메뉴는 닫았다 다시 열기 토글을 스케줄러와 경쟁시키지 않고도 깨끗한 캐스케이드 레벨, 깨끗한 뒤로 가기 가드, 호버된 서브메뉴 없음에서 시작합니다.

Rust 미러에는 인스턴스별 컴포넌트 상태도 provide/inject 채널도 없으므로 완전히 **제어형**입니다: 호스트가 `open`을 소유하고, 트리거가 `x`/`y`(그리고 선택적 `viewport`), `title`, `menu` 콘텐츠를 공급하며, `on_close`로 닫기 요청을 듣습니다. 저장되는 것은 없습니다. 두 닫기 채널은 패널의 Escape와 표면 바깥 클릭이며, 둘 다 같은 writer를 호출하고 열기마다 정확히 한 번 호출합니다.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

같은 720×420 뷰포트의 아래 절반이 나머지 두 사분면입니다. Rust 카드의 (400, 320) 포인터는 세로 중간점 아래에 있으므로 메뉴가 **위로** 자랍니다 — `data-side="top" data-align="start"` — 첫 예제가 보여 줄 수 없는 유일한 것입니다. TSX 카드는 다른 경로를 탑니다: `defaults`가 앱 전역 체계를 설치합니다(요소 수준 바인딩에 양보하고, 등록된 기여자를 조회하며 — 내장 클립보드 메뉴가 편집 가능한 대상을 차지합니다 — 나머지 모든 곳에서 플랫폼 메뉴를 억제하는 창 수준 `contextmenu` 리스너입니다).

> **Rust 공백 — 기본 체계 없음.** Rust 쪽에는 `defaults` prop도, `registerContextMenuDefault(...)`에 해당하는 것도 없습니다: 미러는 호스트가 건네준 것을 렌더링하고 창에서는 결코 듣지 않습니다. "오른쪽 클릭은 항상 우리 것"이어야 하는 Rust 앱은 자체 `contextmenu` 리스너를 연결하고 요청을 넘기십시오.

`[D]` **epoch도, 인스턴스 상태도 없습니다.** Vue의 `menuEpoch` 재마운트는 새 메뉴가 깨끗하게 시작하도록 존재합니다. Rust 미러는 메뉴 인스턴스 상태를 전혀 렌더링하지 않으므로(레벨/행은 호스트의 콘텐츠입니다) 초기화할 것이 없고, 두 번의 열기 사이에 호스트의 캐스케이딩 메뉴를 *초기화해 줄* 것도 없습니다. 캐스케이드를 구현하는 Rust 호스트는 다시 열 때 스스로 지워야 합니다.

`[D]` 콘텐츠가 **없는** 열기 요청은 Rust에서 아무것도 그리지 않습니다(`context_menu_surface_shown(open, has_menu)`가 게이트이며, 물어보려는 호스트를 위해 내보내집니다). Vue의 닫힌 `HkMenu`도 표면을 마운트하지 않지만, Vue의 *열린* 요청에 빈 `items` 배열이 있으면 여전히 빈 레벨의 박스를 그립니다. 퇴화된 요청에 양쪽이 똑같아 보여야 한다면, 호스트가 요청을 넘기기 전에 걸러 내십시오.

> **소스 결함 (Rust).** `title`은 패널의 `aria-label`이 되지만(`aria-label={title}`, 비어 있으면 생략됩니다) 패널은 **`role="menu"`를 지니지 않습니다** — 그 role과 그 안의 행들은 호스트의 `menu` 요소입니다. role을 잊은 Rust 호스트는 포커스 가능한 버튼들을 안에 담은, 이름 없는 팝아웃을 출시하게 됩니다. Vue 쪽은 `HkMenu`에서 role을 얻습니다. 위 예제의 `role="menu"` 줄은 선택적 장식이 아닙니다.

> **소스 결함 (Vue).** `close(announce)`는 "열기마다 정확히 한 번" `onClose`를 발생시키는 것으로 문서화되어 있고, `justSelected` 원샷 플래그는 선택 뒤따르는 `update:open(false)`가 그것을 두 번째로 발생시키는 것을 막기 위해 존재합니다. 그 플래그는 **프로바이더 전체가 공유하는 단일 불리언**이며, `onSelect`가 `request`를 null로 만들면서 동시에 이것을 설정합니다: 그사이 선택 핸들러가 여는 메뉴는 낡은 플래그를 물려받고, 그 메뉴의 닫기는 훅 하나 없이 삼켜집니다. Rust 미러는 닫기 writer가 정확히 하나뿐이므로(Escape와 바깥 클릭 모두 `on_close`를 호출합니다) 이중 호출도 누락도 재현할 수 없습니다 — 그렇기 때문에 `onSelect`나 `onClose`에서 메뉴를 여는 Vue 앱은 이 훅을 "선택 없이 닫힘" 신호로 신뢰해서는 안 됩니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**속성** — `ContextMenuProvider`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 표면은 `title`(`aria-label`)로 이름이 붙고, **메뉴 role은 호스트의 것입니다**: 레벨에는 `role="menu"`, 행에는 `role="menuitem"`을 두십시오. Rust 쪽에서 그 role을 프로바이더가 전달해 주는 것은 없으며, Vue 쪽에서는 `HkMenu`에서 옵니다.
- Escape는 **패널에서** 메뉴를 닫으므로, 키가 닿으려면 패널이 포커스를 지녀야 합니다. Vue의 `HkSelectPanel`은 열 때 포커스합니다. Rust 미러는 그러지 않습니다 — 호스트가 메뉴가 열릴 때 포커스를 옮기고, 열어 준 요소로 되돌려야 합니다.
- 양쪽 모두 바깥 `click`에서 닫힙니다(Vue의 `HkMenu`는 캡처 단계 `document` `click` 리스너를 설치하고, Rust 방패는 페이지의 클릭을 듣습니다). 따라서 메뉴 안에서 시작해 바깥에서 놓은 누름은 양쪽 모두에서 메뉴를 닫지 **않습니다**.
- 오른쪽 클릭을 모든 사용자가 쓸 수 있지는 않습니다. 컨텍스트 메뉴가 제공하는 것은 무엇이든 보이는 편의 기능(행의 끝 메뉴 버튼, 툴바)으로도 도달할 수 있어야 합니다. 컨텍스트 메뉴는 가속기일 뿐, 유일한 경로여서는 안 됩니다.
- 키보드 사용자는 Shift+F10 / 컨텍스트 메뉴 키로 컨텍스트 메뉴에 도달하며, 이는 포커스된 요소에 `contextmenu`를 발생시킵니다 — Vue의 기본 체계(`defaults`)가 이미 그것을 라우팅합니다. Rust 호스트는 키를 직접 처리해야 합니다.
- `[D]` Vue의 `HkMenu`는 768px 아래에서 뒤로 가기 가드가 있는 전체 폭 하단 시트를 엽니다. Rust 프로바이더에는 **시트가 없습니다**: 팝아웃이 모든 너비에서 렌더링됩니다. 시트 문법을 원하는 호스트는 직접 마운트하십시오.
- `[D]` Rust 미러에는 자동 뒤집기, 캐스케이드, 키보드 행 탐색이 없습니다 — 그것들은 `HkSelectPanel` / `HkMenu` 런타임 계약(측정된 박스, 레벨별 패널, 문서 리스너)입니다. 사분면은 양쪽 모두에서 *선호* 입니다: Vue에서는 선택한 쪽이 팝업을 담을 수 없으면 패널이 이후에 뒤집히지만, Rust에서는 그렇게 하는 것이 없습니다.

## 관련 컴포넌트

- [Popover](./popover.md) — 트리거에 매달리는 콘텐츠를 위한 앵커드 표면입니다.
- [SelectPanel](./select-panel.md) — 이 표면이 빌려 쓰는(`hk-select-popout*`) 드롭다운 캔버스이자, 포인터에 고정하는 패널 형상입니다.
- [PopupSelect](./popup-select.md) — "메뉴"가 동사를 실행하는 것이 아니라 값을 고를 때의 필드 모양 선택기입니다.
- [FloatingLayer](./floating-layer.md) — 창보다 오래 살아야 하는 크롬으로, 이 페이지의 어느 것도 모달 위에 뜨지 않습니다.
