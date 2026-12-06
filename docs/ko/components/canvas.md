---
title: 캔버스 (레거시)
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas (legacy) 캔버스 (레거시)

`Canvas`는 Rust 크레이트의 가장 얇은 래퍼입니다. `width`와 `height` 속성, 그리고 선택적 class와 style을 가진 canvas 요소 하나입니다. 아무것도 그리지 않고, 컨텍스트를 소유하지 않고, 루프를 돌리지 않습니다. 호스트가 `getContext("2d")`를 호출할 수 있는 상자입니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Canvas`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리를 잡았고 **Vue 쌍둥이가 없습니다**. `packages/vue/src`에는 `HkCanvas`가 없으므로 Vue 배럴 어디에서도 하나를 내보내지 않습니다. Rust 호스트가 계속 쓸 수 있도록 문서화합니다. 콘텐츠 위의 카메라가 필요한 새 표면은 [NodeCanvas](./node-canvas.md)를 써야 하며, 그 `canvas.hk-node-canvas-canvas` 레이어는 카메라, 엣지 레이어, 오버레이까지 이미 연결된 같은 아이디어입니다.

- 파일 이름이 주는 것보다 많은 것을 약속합니다. `basic/canvas.rs`는 "Canvas component with requestAnimationFrame integration"으로 시작하지만, props도 렌더도 `requestAnimationFrame`을 어디에서도 언급하지 않습니다. 프레임 콜백도, 모드 전환도, 리사이즈 옵저버도 없습니다. 요소만 있습니다.
- 그 파일이 실제로 정의하고 결코 쓰지 않는 것은 `CanvasMode` 열거형(`Once` / `Loop`, 기본값 `Once`)입니다. 어떤 prop도 이를 담지 않고 어떤 코드 경로도 읽지 않으므로, 렌더 트리에 아무 효과 없는 내보낸 타입입니다.
- 렌더러가 측정하고 호스트가 깔끔하게 정리할 수 있는 전체 bleed 마운트가 목적이라면 [BlankCanvas](./blank-canvas.md)이고, 콘텐츠 위의 카메라라면 [NodeCanvas](./node-canvas.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

`Canvas`는 이 크레이트의 컴포넌트 중 드물게, props 구조체가 아니라 **인라인**으로 매개변수를 선언합니다. 따라서 임포트할 `CanvasProps`가 없고, `#[props(default)]` 표식이 `class`와 `style`에 빈 문자열 기본값을 줍니다. `rsx!` 안에서는 다른 요소처럼 호출하며 — `Canvas { width: 320, height: 180 }` — `width`와 `height`는 필수, `class` / `style`은 선택 사항입니다.

## 요소와 두 개의 필수 크기

`width`와 `height`는 `u32`이고 canvas의 `width` / `height` **속성**으로 기록됩니다. CSS 상자가 아니라 장치 픽셀 단위의 드로잉 버퍼 크기입니다. CSS 크기를 위한 prop이 없으므로, 640px 폭 컨테이너 안에서 320×180 속성으로 렌더링한 canvas는 그 속성 크기로 표시됩니다(시트는 `display: block`, 작은 테두리 반경, 투명 배경만 설정합니다). 두 크기를 다르게 하고 싶은 호스트는 `style`에 그렇게 쓰고, 속성은 실제로 그릴 버퍼 해상도로 설정합니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`, `style`과 클래스 병합 규칙

`class`는 단순히 덧붙는 것이 아닙니다. 비어 있으면 요소가 리터럴 `hk-canvas`를 얻고, 비어 있지 않으면 둘이 공백으로 이어집니다(`hk-canvas host-canvas`). CSS 순서에 중요합니다. 여러분의 클래스는 언제나 라이브러리 것 **뒤에** 오므로, 같은 명시성에서 `!important` 없이 여러분의 규칙이 이깁니다.

`style`은 비어 있지 않으면 그대로 요소에 기록되고 비어 있으면 생략되며, 호스트가 배경, 테두리, 명시적 CSS 크기를 더하는 방식입니다. 시트 자체의 규칙은 `display: block`, `border-radius: var(--radius-sm, 4px)`, `background-color: transparent`만 보탭니다.

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## 크기가 정해진 컨테이너 안에서, 그리고 인쇄에서

요소는 `style`에서만 상자를 얻으므로, 호스트가 가장 자주 원하는 두 가지 — 카드를 채우는 canvas와 고정된 드로잉 표면인 canvas — 는 서로 다른 두 스타일입니다. 첫 번째는 `width:100%`와 `height`를 설정합니다(드로잉 버퍼는 CSS 상자를 따르지 않으므로 버퍼는 속성 크기에 머물고 브라우저가 확대합니다). 두 번째는 둘 다 설정하고 속성은 버퍼 해상도로 남겨 둡니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

첫 번째 canvas는 컨테이너까지 늘어나고 버퍼는 320×160에 머물므로, 320×160으로 그리는 호스트는 선명한 다시 그리기 대신 약간 흐린 확대를 얻습니다. 두 번째는 평범한 64×64 견본입니다. 어느 경우도 컴포넌트 안의 코드를 실행하지 않습니다. 리사이즈 리스너가 없으므로 크기 변화 시 다시 렌더링하는 것은 호스트의 몫입니다.

## 왜 아직 있는가, 그리고 대신 무엇을 쓸 것인가

- **컨텍스트도, 생명주기도 없습니다.** 컴포넌트는 `getContext`를 결코 호출하지 않고, `devicePixelRatio`를 처리하지 않으며, 리사이즈에 반응하지 않습니다. 여기에 그리는 호스트가 그 전부를 소유합니다. 요소의 CSS 크기가 바뀔 때 버퍼를 비우는 것도 포함되며, 드로잉 버퍼는 CSS 상자를 따르지 않습니다.
- **접근성 편의가 없습니다.** 맨 canvas는 이름도 대체 콘텐츠도 없는 이미지로 낭독됩니다. `aria-label` prop도 없고, 대체 텍스트를 넣을 자식도 없습니다.
- **`CanvasMode`는 죽은 것입니다.** `Once` / `Loop` 구별은 이 컴포넌트에 없는 프레임 루프를 암시합니다. 그것에 기대지 마십시오.

"빈 canvas 요소"를 넘어서는 무엇이든 [NodeCanvas](./node-canvas.md)(카메라, 엣지, 오버레이, 미니맵, 문서화된 LOD 모델을 갖추고 캔버스 레이어가 이미 배치되어 있습니다)나 [BlankCanvas](./blank-canvas.md)(렌더러가 0 × 0 상자에 결코 초기화되지 않도록 준비 게이트를 가진 측정된 마운트)를 선호하십시오.

<!-- api:start -->
## API

### Rust

**속성** — `Canvas`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 요소는 맨 canvas입니다. role도, 접근 가능한 이름도, 대체 콘텐츠도 없으므로 스크린 리더 사용자는 canvas가 있다는 말만 듣습니다. 컴포넌트는 이름을 더할 방법을 제공하지 않습니다. 호스트가 이것을 감싸고 래퍼에 이름을 붙여야 합니다.
- 안에서 포커스 가능한 것은 없고 키보드 경로도 없습니다. 상호작용 모델이 아예 없기 때문입니다.
- 버퍼에 그린 정보성 그래픽은 보조 기술에 보이지 않습니다. 대체 텍스트는 래퍼 안이나 옆에서 호스트의 책임입니다.
- 비트맵 canvas는 해상도 의존적입니다. 속성이 고유 크기를 정의하므로, 그것을 늘리는 컨테이너는 고DPI 디스플레이에서 흐린 이미지를 만들어 냅니다. 호스트가 버퍼를 장치 픽셀 크기로 직접 렌더링하지 않는 한 그렇습니다.

## 관련 컴포넌트

- [NodeCanvas](./node-canvas.md) — 캔버스 레이어를 가진 콘텐츠 위의 카메라 표면으로, 빈 요소를 넘어서는 모든 것에 씁니다.
