---
title: FloatingLayer 플로팅 레이어
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer 플로팅 레이어

`HkFloatingLayer`는 창 스택보다 오래 살아남는 뷰포트 고정 크롬입니다. 화면의 한 모서리(빠른 동작 패드, 떨어져 나온 날짜 다이얼)로, 모달이나 서랍이 페이지 위로 열려도 닿을 수 있는 상태로 남습니다. 자체 상호작용을 소유하지 않으며, 위치가 잡힌 포인터 투과 띠일 뿐이고 그 안의 모든 것은 호스트의 슬롯입니다.

- **창이 아니라 페이지에 속하는 크롬**에 사용하십시오. 셸의 빠른 동작 패드, 모달의 떨어져 나온 다이얼, "누군가 대화 상자를 열었다"를 견뎌야 하는 모든 것 말입니다. 대화 상자 자신의 푸터 동작은 대화 상자에 속하고, 툴바의 아이콘 버튼은 [IconButton](./icon-button.md)입니다.
- 이것은 이 물결 스택의 바닥입니다. [Popover](./popover.md)와 [Tooltip](./tooltip.md)은 트리거가 필요한 고정 표면인 반면, 이 레이어는 모서리 말고는 아무것도 필요로 하지 않습니다. 둘 다 이 위에 만들어지지 않았습니다. 공유되는 어휘는 상속이 아니라 *띠*라는 발상입니다(아래 절 참고).
- Vue 쪽에서 [Fab](./fab.md)가 이것을 직접 소비합니다. `layer="top"`이 버튼을 `HkFloatingLayer`로 감싸고 모서리/오프셋 prop을 넘깁니다. Rust `Fab`에는 아직 그런 변형이 없습니다.

## 임포트

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

Rust 형태는 `FloatingLayer(FloatingLayerProps { … })`입니다. 콘텐츠는 `children: Element` 필드로, 기본 슬롯의 미러입니다. `rsx!` 안에서 모든 prop은 생략할 수 있습니다. `open`은 **`true`**가 기본이고(이 표면은 크롬이므로 호스트가 숨기지 않는 한 표시됩니다), `corner`는 오른쪽 아래, 두 오프셋과 `z_index`는 "기록하지 않음", `aria_label`은 `""`입니다.

## 기하: 모서리 계산은 시트가 소유합니다

모서리는 `div.hk-floating-layer`의 `data-corner` 속성 하나와, 선택 사항인 `--hk-float-offset-x` / `--hk-float-offset-y` 사용자 지정 속성입니다. 인셋 자체(`max(var(--space-14), env(safe-area-inset-*))`에 호스트 오프셋을 더한 값)는 스타일시트에 있습니다. 두 런타임이 **같은** 벤더드 `HkFloatingLayer.scss`를 컴파일하므로, 모서리는 동일하게 해석됩니다. Rust 도우미 `floating_layer_geometry(corner)`는 이를 다시 도출하지 않고 그 계약을 말합니다. 각 축이 어느 뷰포트 모서리에 고정되는지, 그 인셋이 어느 safe-area 변수와 max를 취하는지입니다.

레이어 자체는 제스처 투과입니다(시트에 `pointer-events: none`). 안의 위젯은 자기 포인터를 스스로 잡습니다. 시트의 `> .hk-fab { position: static }` 규칙은 떠 있는 fab가 뷰포트 고정을 이 레이어에 넘긴다는 뜻이고, `HkFab layer="top"`이 의존하는 것이 바로 이것입니다.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

두 카드 모두 같은 레이어를 선언하지만, 그것이 *어디에 떨어지는지*는 구성상 다릅니다. TSX 카드는 `<body>`로 텔레포트하고 라이브 뷰포트에 고정하므로 점선 무대를 완전히 벗어납니다. Rust 카드는 DOM 계약을 정확히 지킵니다. `div.hk-floating-layer[data-corner="bottom-right"]`에 `role="group"`과 `aria-label="Page tools"`, 인라인 `--hk-float-offset-x:12px;--hk-float-offset-y:12px`가 실립니다. 다만 **제자리에서** 렌더링하므로, 스냅숏에서 그것을 잘라내는 것은 점선 무대 자체의 상자입니다.

> **Rust 격차 — Teleport 없음.** Vue는 `document.body`로 텔레포트하므로 변형되었거나 `contain`된 어떤 조상도 고정 레이어를 다시 고정하거나 잘라낼 수 없습니다. Rust 형태에는 Teleport 이음새가 없습니다. 쓰인 자리에서 렌더링하고 시트의 `position: fixed`가 들어 올리게 둡니다. 변형된 조상 밖에 두십시오(`Modal`과 `Drawer` 미러가 문서화한 것과 같은 차이입니다).

## 띠: z, 양보, 그리고 네 모서리

Vue에서 레이어의 `z-index`는 라이브 팝업 관리자에서 옵니다. `"tooltip"` 종류로 등록되며, 비차단, 제목 없음, 스크롤 잠금 없음, 외부 해제 채널 없음입니다. 그래서 띠는 매직 상수가 아니라 레지스트리에서 도출되고, 같은 모서리의 두 레이어는 열린 순서로 쌓입니다. 그 띠 안에서 나중에 등록된 툴팁은 이 크롬 위에 그려집니다. 라이브러리는 이를 매직 z로 "고치지" 않으며, 코드도 그렇게 말합니다.

Rust 형태에는 관리자가 없습니다. 세 가지 결과가 있으며, 각각 의도된 차이입니다.

- `z_index`는 띠 재정의입니다. 설정하지 않으면 시트 폴백 `var(--hk-overlay-z-popup, 200)`을 유지하고, 설정하면 `--hk-float-z`로 기록됩니다.
- `yield_to_windows`는 **호스트 소유** 플래그를 읽습니다. Vue는 관리자에게 `hasLiveWindow`를 묻고, 미러는 `windows_open`을 호스트에서 받아 순수 함수 `floating_layer_visible(open, yield_to_windows, windows_open)` — `open && !(yield && windows_open)` — 을 통해 게이트합니다.
- 숨겨졌거나 양보한 레이어는 **아무것도 렌더링하지 않습니다**(`empty_vnode()`). Vue의 `return null`과 정확히 같습니다.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

두 카드는 같은 두 모서리입니다. Rust 카드는 `z_index: Some(1200)`을 넘깁니다. 팝업 관리자가 없는 호스트가 띠를 결정하는 쪽이기 때문입니다. TSX 카드는 그것을 레지스트리에 맡깁니다. 창이 열려 있는지는 Vue 런타임만 알기 때문에 `yieldToWindows`는 두 정적 카드 어디에도 보여 줄 수 없습니다. TSX 카드는 보이는 상태로 시작해 모달이 열리는 순간 양보하고, Rust 카드는 *아무것도* 그리지 않으려면 `yield_to_windows: true, windows_open: true`를 넘겨야 하는데, 스냅숏이 의미 있게 만들 수 없는 상태라서 예제에 넣지 않았습니다.

`[D]` Vue는 레이어를 팝업 관리자에 **종류 `"tooltip"`** 으로 등록합니다. 즉 호버 버블과 같은 띠를 차지합니다. 또한 레이어를 `readHkRuntime("popupManager")`에도 넣습니다. Rust 미러는 어디에도 등록하지 않습니다. 호스트가 띠(`z_index`)를 소유하며, 디버깅 목록은 스스로 이 레이어를 열거해야 합니다.

> **소스 노트 (Rust).** `FloatingLayerProps::children`은 기본값이 없는 필수 필드이므로 모든 Rust 호출 지점이 `children:`을 써야 합니다(위의 두 예제가 그렇게 합니다). 그것으로 숨겨지는 것은 없습니다. `Popover`와 `Tooltip`도 같은 방식으로 선언합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**속성** — `FloatingLayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## 접근성

- `ariaLabel`은 레이어의 접근 가능한 정체성 전부입니다. 비어 있지 않은 값은 감싸는 div에 `role="group"` **과** `aria-label`을 출력하고, 빈 값(기본값)은 둘 다 출력하지 않습니다. 컨트롤이 둘 이상인 레이어에는 항상 이름을 붙이고, 순수하게 장식적인 레이어는 이름 없이 두십시오.
- 래퍼는 `pointer-events: none`이라서 뒤쪽 페이지를 겨냥한 클릭을 결코 가로채지 않습니다. 그 말은 안의 위젯은 자기 적중 영역으로만 닿을 수 있다는 뜻이기도 합니다. 그 주변의 차선에 의존하지 마십시오.
- **모달이 열려 있는 동안 이 크롬은 포인터로는 닿지만 키보드로는 닿지 않습니다**(Vue). 모달의 포커스 트랩이 Tab을 소유하기 때문입니다. 이것이 부유 크롬의 상시 트레이드오프이며, 포커스 릴레이는 Vue 소스에서 명시적으로 범위 밖입니다. 모달 아래에서 다이얼이 조작 가능해야 한다면, 레이어가 아니라 모달이 그것을 노출해야 합니다. Rust 레이어에는 포커스 관리가 전혀 없으므로 어느 쪽이든 호스트가 탭 순서를 소유합니다.
- `yieldToWindows`가 켜져 있으면, 창이 열린 동안 사라지는 레이어는 그 컨트롤들을 함께 탭 순서 밖으로 데려갑니다. 그렇게 닿을 수 없게 되는 동작이 있다면 반드시 창 안에서도 닿을 수 있어야 하며, 레이어가 아니라 창 자신의 UI에서 그렇게 밝히십시오.
- `[D]` Vue는 레이어를 *툴팁 띠* 항목으로 팝업 관리자에 등록하고, 그것이 또한 `readHkRuntime("popupManager")`에 들어가게 합니다. Rust 미러는 어디에도 등록하지 않습니다. 디버깅을 위해 열린 표면을 나열하는 호스트는 이것도 스스로 나열해야 합니다.
- `[D]` Vue 레이어는 양보한 동안 **띠 슬롯을 유지**하고 `open: false`에서만 놓아줍니다. `hasLiveWindow`는 렌더링 시 조회됩니다. Rust 미러에는 유지할 슬롯이 없습니다. `floating_layer_visible(open, yield_to_windows, windows_open)`은 호스트가 컴포넌트 바깥 어디에서든 같은 질문을 하도록 호출할 수 있는 순수 술어입니다.

## 관련 컴포넌트

- [Fab](./fab.md) — Vue 쪽에서 `layer="top"`을 통해 이 레이어를 소비하는 버튼입니다.
- [Modal](./modal.md) — 이 레이어가 더 오래 살아남도록 설계된 창입니다.
- [Drawer](./drawer.md) — 옆 모서리의 같은 문제이며, 스택 위로 뜨지는 않습니다.
- [Popover](./popover.md) — 페이지가 아니라 트리거에 속한 콘텐츠를 위한 고정 표면입니다.
