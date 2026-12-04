---
title: TouchHintBar 터치 힌트 바
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar 터치 힌트 바

`TouchHintBar`는 이 라이브러리의 터치 툴팁 이야기의 Rust 전용 절반입니다. 손가락에서 떨어진, 뷰포트 위쪽 가운데에 도킹된 힌트 바이며, 엘리먼트를 길게 누르는 것이 무엇을 뜻하는지 보여 줍니다. 손가락은 호버할 수 없으므로 마우스가 앵커된 말풍선을 얻는 곳에서 터치 사용자는 이 바를 대신 얻습니다. 이것은 설명하는 엘리먼트를 결코 덮지 않고, 떨리는 접촉점을 따라다니지도 않습니다.

**이쪽에는 Vue 컴포넌트가 없습니다.** Vue 라이브러리는 같은 바를 컴포넌트가 아니라 **런타임 API**로 가집니다. `installHkTouchHintBridge()`가 `[title]` 엘리먼트 위에 문서 수준의 터치/펜 길게 누르기 인식기를 설치하고, `showHkTouchHintBar(text)`가 바를 명령형으로 표시하며, `armTouchHint(el, text, opts)`가 알려진 엘리먼트 하나에 대해 인식기를 무장합니다(`HkTooltip`이 하는 인계입니다). 셋 모두 바의 DOM을 스스로 만들어 내고, 배포되는 `.hk-touch-hint-bar` 마크업과 시트는 `runtime/touchHint.ts` / `runtime/touchHint.scss` 안에 있습니다. 그래서 이 페이지가 Rust 컴포넌트만 문서화하는 것입니다. 임포트할 `HkTouchHintBar`가 없으며, 위의 Vue 행은 지어낸 이름이 될 것입니다.

- 어느 누름이 길게 누르기였고 힌트가 무엇을 말하는지 이미 아는 호스트에서는 Rust 컴포넌트를 쓰십시오. 이것은 인식기가 아니라 **제어형 표시기**(`visible` + `text`)입니다.
- 인식기의 타이밍은 값과 순수 술어 하나로 내보내지므로, 제스처를 소유한 호스트가 Vue의 느낌을 정확히 재현할 수 있습니다. `TOUCH_HINT_HOLD_MS`(450), `TOUCH_HINT_SLOP_PX`(10.0), `TOUCH_HINT_LINGER_MS`(2200), `touch_hint_move_cancels(origin, point, slop)`입니다.
- 앵커된 호버 말풍선은 다른 컴포넌트([Tooltip](./tooltip.md))입니다. 이 페이지는 손가락 경로입니다.

## 임포트

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

Rust 형태는 `TouchHintBar(TouchHintBarProps { … })`입니다. `rsx!` 안에서는 모든 prop(`text`, `visible`, `class`)을 생략할 수 있고, 생략된 `text`는 빈 바를 렌더링합니다.

## 보이는 상태와 숨은 상태

바는 `role="status"`와 `aria-live="polite"`를 가진 `div` 하나이며, 힌트 텍스트를 텍스트 노드로만 담습니다(힌트는 결코 마크업이 아닙니다). `visible`은 표시 상태입니다. `is-on`을 더하는데, 시트가 애니메이션하고 Vue 표시기가 토글하는 클래스입니다. 숨은 바도 여전히 문서에 있습니다. 시트의 `opacity: 0`이 시각적으로 숨기고, 텍스트는 호스트가 비울 때까지 비어 보이는 라이브 영역 안에 남습니다.

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## 호스트가 바에게 빚진 제스처

이 컴포넌트에는 **인식기도 없고 페이지 수준 리스너도 없습니다.** Vue의 `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` 문서 캡처 리스너는 배포된 wasm 아티팩트에서 도달할 수 없으므로, 어느 누름이 길게 누르기인지 호스트가 정하고 텍스트를 넘깁니다. 상수 셋과 술어 하나가 그 호스트를 정직하게 유지합니다:

- 누름은 `TOUCH_HINT_HOLD_MS` 후에 힌트가 됩니다. `TOUCH_HINT_SLOP_PX`를 넘는 움직임은 그것을 취소합니다. 비교는 엄격하므로 정확히 slop만큼 움직여도 여전히 길게 누르기로 칩니다. `touch_hint_move_cancels`가 그 산술이며, 유클리드 방식으로 계산하고 축별로 하지 않습니다.
- 손가락이 떨어진 뒤 바는 `TOUCH_HINT_LINGER_MS` 동안 머뭅니다. 새 누름, 스크롤, Escape, 창 포커스 상실은 즉시 숨깁니다. 호스트가 바인딩해야 할 리스너들입니다.
- Vue는 또 앵커의 인라인 `user-select` / `-webkit-touch-callout`을 길게 누르는 동안 보호하고, Android의 길게 누르기 `contextmenu`를 정확히 한 번 삼킵니다. 여기서는 둘 다 호스트 쪽 의무이며, 컴포넌트는 누구의 앵커에도 인라인 스타일을 쓰지 않습니다.

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class`는 기본 클래스와 `is-on` 뒤에 덧붙으므로 렌더 결과는 `hk-touch-hint-bar is-on page-hint`이고, 호스트 자신의 훅이 마지막에 옵니다. Vue의 폴스루 속성 병합과 정확히 같습니다.

## Vue 런타임과의 차이

> **소스에 선언된 차이.** Vue는 첫 표시에서 바를 만듭니다. 미러는 첫 페인트부터 렌더링하는데, Rust 컴포넌트는 명령형 옆 경로로 엘리먼트를 마운트할 수 없기 때문입니다. 호스트가 텍스트를 공급하기 전에는 아무것도 알려지지 않으며, `text`가 `""`로 기본값이 잡히고 빈 라이브 영역에는 읽을 것이 없습니다. Vue는 바를 팝업 관리자에 등록하고 띠의 z를 인라인으로 씁니다. 크레이트에는 팝업 관리자가 없으므로 시트의 `--hk-overlay-z-tooltip` 폴백이 스태킹의 전부입니다. 그리고 호스트 클래스는 Vue 폴스루 속성이 아니라 `class` prop으로 옵니다.

`touch_hint_bar_classes(visible, host_class)`는 클래스 문자열을 직접 만드는 호스트를 위해 내보내집니다. 컴포넌트가 내보내는 것과 같은 세 부분 순서를 반환합니다.

<!-- api:start -->
## API

### Rust

**속성** — `TouchHintBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## 접근성

- 바는 `role="status"` + `aria-live="polite"`입니다. 한 번, 방해하지 않고 자신을 알리며, 터치 사용자에게 읽을 수 없는 네이티브 툴팁을 대체합니다.
- 손가락에 앵커되지도 않고 팝업도 아닙니다. 앵커와 `aria-describedby` 관계를 만들지 않으므로, 그 알림은 스크린 리더 사용자가 자기가 누른 엘리먼트에 직접 연결해야 하는 문장 하나일 뿐입니다. 힌트를 자기완결적으로 유지하십시오("This action…"이 아니라 "Hold to archive").
- 숨은 바는 텍스트를 DOM에 유지합니다. Vue 표시기 자체도 그렇게 합니다. 라이브 영역의 낡은 문장이 혼란을 줄 것 같으면 힌트가 퇴장할 때 `text`를 비우십시오.
- 바는 포커스를 받지 않고 키 입력도 받지 않습니다. Escape는 컴포넌트가 아니라 호스트 자체 리스너가 처리합니다.
- 텍스트만입니다. 마크업이 아니라 문장을 넘기고, 해석에 색이나 아이콘도 필요한 정보로 실제 힌트를 채우지 마십시오.

## 관련 컴포넌트

- [Tooltip](./tooltip.md) — 호버할 수 있는 포인터를 위한 앵커된 호버 말풍선입니다.
- [Toast](./toast.md) — 제스처가 아니라 앱이 올리는 메시지를 위한 모서리 스택입니다.
- [PortalProvider](./portal-provider.md) — 바가 페이지가 아니라 포털 루트 안에 있어야 할 때 쓰는 Rust 오버레이 레이어 호스트입니다.
