---
title: 빈 캔버스
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas 빈 캔버스

`HkBlankCanvas`는 전체 bleed 마운트를 위한 기본 뷰입니다. 100% × 100% 호스트 상자, 크기 준비 게이트, 리사이즈와 정리 신호, 그리고 마운트 위에 그려지는 오버레이 레이어로 이루어집니다. 컴포넌트는 자체적으로 **아무것도** 그리지 않습니다. 배경도, 그리드도, 빈 상태도, 행동 유도도 없으며, 바로 그 점이 이것을 패널이 아니라 캔버스 기본으로 만듭니다.

- 뷰가 캔버스 그 자체이고 그 밖에는 아무것도 아닐 때 쓰십시오. 3D 쌍둥이는 표면 전체를 three.js 렌더러에 넘기고, 임베디드 편집기는 호스트가 임베드하는 무엇에든 넘깁니다. 그런 뷰의 형태는 이 라이브러리가 모델링할 레이아웃이 아닙니다.
- 크기 게이트는 한 가지 구체적 버그를 위해 존재합니다. 0 × 0 요소에 WebGL 컨텍스트(또는 편집기)를 초기화하는 것이 "첫 프레임이 잘못되고, 그다음에 자리를 잡는" 깜빡임의 원인입니다. 레이아웃을 위해 한 프레임 기다리는 것이 표면을 다시 만드는 것보다 쌉니다.
- 노드 콘텐츠 위의 카메라는 [NodeCanvas](./node-canvas.md)이고, 연결된 상자들의 그래프는 [Board](./board.md)입니다. 둘 다 풍부한 표면이며, 이것은 그들 밑의 빈 상자입니다.

## 임포트

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize`는 정수 CSS 픽셀의 `{ width, height }`이고 양쪽에서 내보내집니다. Rust에서 미러는 평범한 함수 `BlankCanvas(BlankCanvasProps { … })`입니다.

## 세 레이어

렌더는 정확히 세 요소입니다:

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

마운트는 `position: relative` 루트 안의 `position: absolute; inset: 0`이므로, 호스트 렌더러는 컴포넌트가 자체 레이아웃을 보태지 않아도 요소의 상자에서 자기 크기를 정할 수 있습니다. 오버레이는 `inset: 0`이고 레이어에는 `pointer-events: none`, 각 직접 자식에는 `pointer-events: auto`가 다시 켜집니다. 디바이스 카드, 지시선, HUD 패널이 캔버스 위에 앉으면서도 그들 사이에서 캔버스는 계속 제스처를 받습니다.

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

`children`의 형태는 이 컴포넌트의 rsx 슬롯 규칙입니다. `BlankCanvasProps::children`은 기본값이 없는 유일한 필드라서 전선에서 `Option<Element>`이고 맨 `rsx!` 블록을 받습니다. `overlay`는 `Option<Element>`로 선언되어 있으므로 `Some(…)`를 받습니다. 두 카드는 같은 도해가 **아닙니다**. Vue 카드는 마운트 안에 슬롯으로 렌더링된 플레이스홀더와 오버레이 배지를 보여 주고, Rust 미러는 다음 절에 다시 나타나는데, 슬롯 내용이 컴포넌트 기능이 아니라 호스트 마크업이기 때문입니다.

## 준비 게이트와 크기 장부

Vue는 `ready` ref를 유지하며 첫 0이 아닌 측정에서 뒤집습니다. 그 `publish()` 결정 표는 짧고 미러가 이를 순수 함수로 내보내므로, 자체 옵저버를 돌리는 호스트가 바이트 단위로 같은 결정에 도달합니다:

| 상황 | 일어나는 일 |
| --- | --- |
| 준비 안 됨, 두 축 중 하나가 0으로 측정됨 | 아무것도; 다음 측정에서 다시 시도 |
| 준비 안 됨, 0이 아닌 값으로 측정됨 | `ready`를 설정하고 `onMount(el, size)`를 **한 번** 호출 |
| 준비됨, 크기 변화 없음 | 아무것도 |
| 준비됨, 크기 변경 | 저장하고 `onResize(size)` 호출 |

`blank_canvas_measure(width, height)`는 `Math.round` 의미론(+∞ 쪽으로 반올림)으로 반올림하므로 10.5px 상자는 양쪽에서 11로 읽히고, Rust 기본값인 0에서 멀어지는 반올림의 10이 되지 않습니다. `blank_canvas_publish(ready, previous, next)`는 부작용 없는 위의 표이고, `blank_canvas_size_after`는 "바뀐 상자만 저장"하는 절반이며, `blank_canvas_has_size`는 0이 아닌지 검사입니다.

게이트는 `data-ready`로 공개됩니다. Vue는 준비되면 `data-ready=""`를 쓰고 그 전에는 속성을 생략하며, 미러도 `blank_canvas_data_ready`를 통해 똑같이 합니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

두 상자는 `data-ready` 외에는 동일하고, 호스트 CSS는 바로 그것을 키로 삼아 표면이 진짜 크기를 가질 때까지 숨깁니다. Vue는 `ready`를 설정하게 해 주지 않습니다. 유도되기 때문입니다. 미러는 자체 옵저버가 없어서 정확히 그 이유로 이것을 prop으로 노출합니다.

## 무엇이 미러링되고 무엇이 호스트의 것인가

Vue 컴포넌트는 생명주기를 소유합니다. `onMounted`가 `requestAnimationFrame`과 `ResizeObserver`를 예약하고, `publish()`가 `onMount` / `onResize` 콜백을 발생시키며, `onBeforeUnmount`가 옵저버를 해제하고 — 게이트가 열렸을 **때만** — `onUnmount`를 발생시킵니다(한 번도 초기화되지 않은 표면에는 정리할 것이 없습니다).

미러는 그 상태를 지닐 수도, 옵저버에 닿을 수도 없으므로 분담은 이렇습니다:

- **`onMount` / `onResize` / `onUnmount` prop이 없습니다.** 그것을 발생시킬 옵저버는 호스트가 소유합니다. 결코 발생할 수 없는 prop은 죽은 채널일 뿐입니다. 미러가 *실제로* 배포하는 것은 위의 결정 표이며, 그래서 호스트의 옵저버와 Vue의 옵저버가 일치합니다.
- **`expose({ size, ready, measure })`에는 Rust 대응물이 없습니다.** Vue에서는 템플릿 ref로 상자를 읽지만, Rust에서는 자체 측정이 만들어 낸 `BlankCanvasSize`를 쥐고 거기서 `ready`를 넘깁니다.
- **props는 `aria_label` / `children` / `overlay` / `ready`** 입니다. Vue의 `ariaLabel`, 기본 슬롯, `overlay` 슬롯, 내부 `ready` ref입니다.

Vue의 `BlankCanvasSize` 값은 콜백에 도달하기 전에 반올림되므로, 원시 `getBoundingClientRect()` 폭을 저장하는 호스트는 한쪽에서는 소수, 다른 쪽에서는 정수를 받습니다. 먼저 반올림하십시오. 그것을 하는 함수가 `blank_canvas_measure`입니다.

두 호스트가 내보낸 표를 통해 같은 판정에 도달합니다. 아직 준비되지 않은 표면에서 640×360 상자를 측정하면 `blank_canvas_publish(false, size(0,0), size(640,360))` → 마운트 이벤트이고, 나중의 640×361 측정은 리사이즈 이벤트입니다. 어느 축이든 0이면 아무것도 나오지 않습니다. 따라서 자체 옵저버를 돌리는 호스트는 클로저를 복사하지 않고 Vue의 동작을 재현합니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**속성** — `BlankCanvas`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## 접근성

- 루트는 평범한 div입니다. `ariaLabel`은 그 `aria-label`이 되지만, role이 없는 div는 이름 붙은 영역이 **아닙니다**. 보조 기술은 대부분 그 레이블을 무시합니다. 표면이 랜드마크여야 한다면 `<main>` / `<section>` 랜드마크로 감싸거나 래퍼에 role을 주십시오. 레이블만으로는 그것이 되지 않습니다.
- 컴포넌트는 포커스 가능한 요소도 Tab 정지점도 보태지 않습니다. 키보드 편의는 무엇이든 호스트의 것입니다.
- 오버레이 레이어는 `pointer-events: none`에 자식별 재활성화이며, 이것은 히트 테스트 규칙이지 접근성 규칙이 아닙니다. 오버레이의 자식은 탭 순서에 남으므로, 여기에 만든 HUD는 자체 포커스를 관리해야 하고 캔버스의 키보드 제스처를 삼켜서는 안 됩니다.
- 마운트에는 `role="application"`이 없으므로 스크린 리더는 그 위에서 탐색 모드로 머뭅니다. 자체 키보드 모델을 구현하는 렌더러는 이 상자가 아니라 호스트가 그렇게 알려야 합니다.
- 준비 전환을 낭독하는 것은 없습니다. `onMount`에 반응해 로드를 시작하는 호스트는 결과를 스스로 낭독해야 합니다. `data-ready`는 스타일링 훅이지 라이브 영역이 아닙니다.

## 관련 컴포넌트

- [NodeCanvas](./node-canvas.md) — 콘텐츠 위의 카메라 표면으로, 빈 마운트에서 한 단계 위입니다.
