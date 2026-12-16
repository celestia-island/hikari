---
title: 툴팁
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip 툴팁

`HkTooltip`은 가벼운 힌트입니다. 트리거에 앵커된 말풍선으로, 호버나 포커스에서 짧은 지연 뒤에 나타나고 포인터나 포커스가 떠나면 사라집니다. Vue 쪽에서는 같은 컴포넌트가 두 번째 모드인 `trigger="click"`도 지원하며, 이 모드는 말풍선을 자체 동작을 가진 작은 확인 표면으로 바꿉니다.

- 컨트롤을 *설명하는* 주석에 쓰십시오. 글리프의 의미, 잘린 값, 키보드 단축키 같은 것입니다. 그것은 텍스트이며 클릭 모드에서는 결정이지 선택지의 메뉴가 결코 아닙니다. 리스트에는 [PopupSelect](./popup-select.md)를, 콘텐츠가 있는 패널에는 [Popover](./popover.md)를 쓰십시오.
- 말풍선은 호버 모드에서 사용자가 클릭해야 하는 것을 담을 수 없고 결코 포인터를 막지도 않습니다. 시트가 `pointer-events: none`을 무장하므로 힌트가 자기를 불러낸 클릭을 결코 삼킬 수 없습니다. 클릭 모드는 말풍선이 보이는 동안에만 포인터 이벤트를 되살립니다.
- 이것은 [Popover](./popover.md) 위가 아니라 그 옆에 있습니다. 둘 다 팝업 관리자 표면(툴팁 띠)이고, 어느 쪽도 [FloatingLayer](./floating-layer.md)로 만들어지지 않습니다. [SelectPanel](./select-panel.md)과 [PopupSelect](./popup-select.md)는 이것을 렌더링하지 않으므로, 셀렉트 행의 툴팁은 호스트 자신의 결정입니다.

## 임포트

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

Rust 형태는 `Tooltip(TooltipProps { … })`입니다. 트리거는 `children: Element` 필드이며 `rsx!` 안에서 컴포넌트의 자식으로 직접 쓸 수 있습니다. 모든 prop을 생략할 수 있습니다. `text`는 `""`로 기본값이 잡히고(Vue도 선택 사항이며 `String`에 `default: ""`입니다), `placement`는 top, `delay`는 300ms입니다.

## 호버, 포커스, 지연, 네 방향

툴팁은 `mouseenter`와 `focusin`에서 걸립니다(포커스 이벤트는 버블링되므로 래퍼가 `focus`/`blur`가 아니라 `in`/`out` 쌍을 씁니다). `delay` 후에 말풍선이 나타나고, 떠나면 숨기며 대기 중인 표시를 취소합니다. Vue 런타임에서 포커스 경로 표시는 플랫폼의 `:focus-visible` 휴리스틱을 따릅니다. 스크립트가 **포인터** 동작 뒤에 옮긴 캐럿——마우스로 창을 열었을 때 첫 컨트롤에 포커스를 두는 경우, 호스트 스크립트가 포커스를 옮기는 경우——은 키보드 표시로 보지 않아 말풍선이 뜨지 않습니다. 다만 **키보드 입력을 받는 컨트롤(`input`, `textarea`)은 예외**입니다. 플랫폼이 항상 이들을 focus-visible로 보므로, 마우스로 연 창에서도 title이 붙은 텍스트 필드는 말풍선을 띄웁니다. **키보드**로 연 창은 포커스한 컨트롤의 말풍선을 유지합니다(키보드 사용자에게는 그것이 단서입니다). 의사 클래스가 없는 엔진은 예전처럼 모든 포커스에서 띄웁니다. 포커스로 뜬 말풍선은 트리거 바깥에서 다음 **`pointerover`**가 일어날 때 사라집니다(힌트를 거두는 것은 외부 요소에 '들어가는' 순간이지, 그 안에서의 움직임이 아닙니다). Rust 미러에는 두 규칙이 모두 없습니다——「접근성」의 `[D]` 주석 참조. 빈 `text`는 아무것도 보여 주지 않습니다. 빈 말풍선은 말풍선이 없는 것보다 나쁘고, 두 런타임 모두 이것을 가드합니다.

배치는 네 방향 중 하나입니다. `top`(기본값), `bottom`, `left`, `right`이며 간격은 8px입니다(Rust 쪽은 `TOOLTIP_GAP_PX`, Vue의 `runtime/tooltipPosition.ts`도 같은 `TOOLTIP_GAP_PX`입니다). 지오메트리는 양쪽 모두 **순수 함수**입니다. `tooltip_position_declarations(rect, placement, max_width)`가 Vue의 순서대로 다섯 개의 선언(`width: max-content`, 선택적인 `max-width`, `top`, `left`, `transform`)을 반환하고, `tooltip_position_style`이 이를 하나의 인라인 문자열로 잇습니다.

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

두 카드는 같은 DOM 계약을 렌더링합니다. `span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger`(버튼)와 `div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content`입니다. 차이는 말풍선이 *어떻게* 보이게 되는가이고, 이 페이지의 카드에서는 두 말풍선 모두 보이지 않는다는 것입니다. 정적 미리보기는 트리거를 호버할 수 없습니다(아래 노트를 보십시오).

> **스냅샷은 숨은 상태를 보여 줍니다 (Rust, 의도적).** Vue는 첫 걸림에서 팝업을 지연 마운트하고 `.hk-tooltip-visible`을 토글합니다. Rust 미러는 첫 페인트부터 팝업을 렌더링하고 시트 자체의 `opacity: 0`이 그것을 보이지 않게 유지하며, `HkTooltip.scss` 규칙의 문서 주석도 그렇게 말합니다. 두 예제 어느 것도 말풍선을 열지 않고, 정적 미리보기는 트리거를 호버할 수 없습니다. 따라서 보이는 말풍선은 이 페이지의 예제에 **포함되지 않습니다**. TSX 카드에서는 같은 두 버튼이 지연 뒤에 호버나 포커스로 그것을 실제로 보여 줍니다.

`[D]` **가시성 운반체는 의도적으로 다릅니다.** Vue는 클래스를 토글하고, Rust 미러는 팝업의 인라인 `opacity`(0 ↔ 1)를 씁니다. `.hk-tooltip-visible` 규칙이 나르는 바로 그 선언이며, tairitsu 0.5.22에서 컴포넌트 본문 훅은 렌더 범위이기 때문에 한 렌더 동안만 사는 `visible` 플래그는 부모 재렌더에 언제든 리셋되기 때문입니다. 그 클래스는 Vue 형태와 직접 설정하는 호스트를 위해 시트에 남습니다.

`[D]` **가시 링은 배치 후에 켜집니다(2026-12-16).** Vue의 `hk-tooltip-visible` 클래스는 `visible && placed`에 걸려 있습니다. 새로 마운트된 말풍선은 배치 패스가 좌표를 쓰기 전까지 `hk-tooltip-unplaced`(스타일시트의 `visibility: hidden`)를 띠므로, 고정 위치 말풍선이 자신의 정적 위치——`body` 끝——에 그려진 뒤 트리거로 이동하는 일은 없습니다. Rust 미러는 영향을 받지 않습니다. 텔레포트가 없고(팝업이 앵커 위치에 그대로 그려짐) 첫 프레임은 이미 앵커 위에 있으며 `reveal()`은 여전히 `opacity`를 직접 씁니다.

`[D]` **지연 마운트는 재현되지 않습니다.** Vue의 팝업은 첫 걸림 이후에만 존재합니다(한 번도 호버되지 않은 툴팁 수천 개의 밀집한 태그 리스트는 텔레포트된 노드도, 띠 등록도, 포인터 배선도 비용을 치르지 않습니다). Rust 미러는 첫 페인트부터 팝업을 렌더링하고 팝업 관리자에 결코 등록하지 않습니다.

## Rust 미러가 하지 않는 것

Rust 지오메트리는 Vue의 배치 단계의 **최소** 변형입니다. 앵커 계산은 Vue의 것이지만 세 가지가 빠져 있으며, 사고가 아니라 의도적으로 빠져 있습니다:

- `ancestorZoom(document.body)` 나눗셈(`runtime/cssZoom.ts`)입니다. CSS 줌을 나르지 않는 모든 루트에서 이 계수는 1.0입니다.
- `applyTooltipPosition`의 측정 후 클램프 단계(뒤집기, 상한, 축소, 뷰포트 거터 클램프)입니다. 거터를 넘칠 말풍선은 **뒤집히거나 줄어들지 않고** 앵커 배치를 유지합니다.
- `afterLeave` 가장자리와 이탈 전환 구동 장치로, 보고할 "이탈 완료" 이벤트가 없습니다.

`max_width`는 여전히 시트 자체의 280px 상한을 덮어쓰며, Vue가 쓰는 것과 같은 위치에(`width` 먼저, 그다음 `max-width`) 기록됩니다.

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```

상한이 이 두 카드의 요점입니다. 같은 긴 텍스트가 시트의 280px가 아니라 `max-width: 120px`로 줄바꿈됩니다. Rust 쪽에서는 첫 페인트부터 팝업의 인라인 스타일이 `width:max-content;max-width:120px`이고, TSX 쪽에서는 말풍선이 걸릴 때 기록됩니다. 어느 카드도 줄바꿈된 박스를 정적으로 보여 줄 수 없습니다. TSX 트리거를 호버하거나 Rust 예제를 wasm 빌드에서 실행하십시오.

이를 미러해야 하는 호스트를 위한 키보드 모델입니다. `ArrowDown` / `ArrowUp`과 `Enter`는 정상 사용에서 트리거에 속하고, 툴팁 자체는 키를 소유하지 않으며, 호버 모드에서 Escape는 아무것도 하지 않습니다. 클릭 모드에서 Vue 형태는 Escape와 트리거 및 말풍선 바깥의 포인터 누름에서 닫히고, 포커스를 트리거로 되돌립니다.

> **Rust 미러가 실행할 수 없는 것: 터치.** Vue는 터치나 펜 누름을 `runtime/touchHint.ts`에 넘깁니다(`armTouchHint(wrapper, text, { pointerId, origin })`). 길게 누르면 위쪽에 도킹된 힌트 바가 나타나고, 짧게 탭하면 아무것도 나타나지 않으며, 누름의 합성 마우스 이벤트는 600ms 동안 억제됩니다(`TOOLTIP_TOUCH_SUPPRESS_MS`). 미러는 그 인식기를 실행할 수 없습니다. 문서 수준 캡처 리스너가 필요한데 `tairitsu_vdom::DomOps`는 엘리먼트 범위이기 때문입니다. 대신 누름이 `on_touch_hint`로 `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }`가 되어 나가고, **호스트**가 자체 길게 누르기를 무장하고 `TouchHintBar`를 마운트합니다. 아무것도 배선하지 않은 호스트는 터치 힌트를 얻지 못합니다. 탭이 앵커된 말풍선으로 폴백하지 않는데, 이것이 정확히 Vue의 "짧은 탭은 아무것도 보여 주지 않는다"입니다.

> **소스 결함 (Rust).** 팝업 id는 Vue처럼 인스턴스마다 한 번이 아니라 **렌더마다** 할당됩니다(컴포넌트 본문 안의 `next_tooltip_id()`, Vue는 setup의 `popupSeq`). 문서 주석도 이를 인정하고("한 번이 아니라 렌더마다 재할당된다") 핸들러가 낡은 엘리먼트를 가리키지 않도록 측정 훅(`data-hk-tooltip-anchor`)을 동기화해 두지만, Rust 툴팁이 다시 렌더링될 때마다 래퍼와 `aria-describedby`, 팝업의 id가 모두 다시 쓰입니다. id를 캡처한 컴포넌트 바깥의 모든 것(테스트, 호스트 자체의 `describedby` 배선)은 다음 부모 재렌더에서 낡습니다.

> **소스 결함 (Rust).** `aria-describedby`가 래퍼에 **정적으로** 렌더링되므로, 페이지의 모든 툴팁(한 번도 나타나지 않는 밀집 리스트의 수천 개 포함)이 영구적인 설명 링크입니다. Vue는 지연 마운트된 팝업이 존재하는(`visible`) 동안에만 그것을 연결하므로, Vue의 스크린 리더는 힌트가 실제로 떠 있을 때만 그것을 알립니다. Rust 쪽에서는 설명이 항상 붙어 있습니다. 팝업 노드가 항상 존재하므로 연결이 항상 유효하다는 의도적인 맞바꿈이지만, 포커스 시 보조 기술이 읽는 내용이 달라집니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**속성** — `Tooltip`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

## 접근성

- 말풍선은 `role="tooltip"`이고, 래퍼는 그것을 설명하는 앵커입니다. Vue에서는 래퍼가 **말풍선이 보이는 동안** `aria-describedby`를 나르고, Rust 미러는 영구히 나릅니다. 설명이 언제 알려지는지에 기대기 전에 위의 소스 결함을 보십시오.
- 힌트는 보충이며 결코 유일한 이름이 아닙니다. 진짜 의미는 트리거 자체의 텍스트나 `aria-label`에 두십시오. 툴팁이 블러에서 사라진다면, 결코 호버하지 않는 키보드 사용자는 아무것도 얻지 못합니다.
- 호버 모드는 포인터 이벤트를 받지 않으므로 말풍선은 결코 자기 트리거를 덮을 수 없고 그 자체로 호버될 수도 없습니다. 호버 툴팁에 링크를 넣지 마십시오. 설계상 도달할 수 없습니다.
- `trigger="click"`(Vue)은 다른 계약입니다. 말풍선이 `role="dialog"`에 `aria-haspopup="dialog"`와 래퍼의 살아 있는 `aria-expanded`를 갖춘 것이 되고, 열릴 때 포커스를 받으며(`tabindex="-1"`), Escape(포커스를 트리거로 되돌립니다)와 바깥 포인터 누름에서 닫히고, 닫힌 팝업을 `inert`로 표시해 그 동작들이 Tab 정지점도, 알림 대상도 되지 않게 합니다. "확실합니까?" 모양에 쓰고, 질문은 `text`로 넘기십시오. 그것이 대화 상자의 `aria-labelledby` 제목이 됩니다.
- 터치에서는 손가락 아래의 앵커된 말풍선이 검사 대상 엘리먼트 바로 그것을 가리므로, 양쪽 모두에서 그 볼을 위쪽에 도킹된 힌트 바로 넘깁니다. 짧은 탭에서는 아무것도 보이지 않습니다.
- `[D]` Rust 미러에는 클릭 모드도, `inert`도, 닫기 배선도, 포커스 반환도 없습니다. Rust 쪽의 확인 표면은 자체 `on_open_change`를 가진 [Popover](./popover.md)이지 `Tooltip`이 아닙니다.
- `[D]` Rust 미러에는 포커스 모달리티 게이트도 포인터 양보도 없습니다. (스크립트가 옮긴 것을 포함해) 모든 `focusin`에 뜨고, focusout이나 mouseleave에서만 사라집니다. 따라서 스크립트가 캐럿을 옮기는 창에서는 Rust 쪽 툴팁이 여전히 뜹니다.

## 관련 컴포넌트

- [Popover](./popover.md) — 상호작용하는 형제로, 같은 앵커링에 실제 패널, 닫기, 포커스를 갖습니다.
- [IconButton](./icon-button.md) — 글리프 힌트의 보통 트리거입니다.
- [PopupSelect](./popup-select.md) — 컨트롤 옆의 것이 설명이 아니라 선택일 때 씁니다.
- [FloatingLayer](./floating-layer.md) — 같은 띠의 다른 쪽으로, 창보다 오래 살아야 하는 외곽입니다.
