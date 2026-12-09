---
title: 캔버스
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas`(Vue)와 `Canvas`(Rust)는 크레이트 경계를 가로지르는 같은 컴포넌트입니다: 크레이트에서 가장 얇은 서페이스로, `width`와 `height` 속성과 선택적 class와 style을 지닌 하나의 canvas 요소입니다. 아무것도 그리지 않고, 컨텍스트를 소유하지 않고, 루프를 돌지 않습니다 — 호스트가 `getContext("2d")`를 호출해도 되는 상자입니다. 이것은 레거시 패리티 미러입니다: Rust 페이지와 Vue 페이지가 같은 빈 상자를 그릴 수 있도록 존재하는 것이지, 새 서페이스가 이것을 골라야 해서 있는 것이 아닙니다.

- 콘텐츠 위에 카메라가 필요한 새 서페이스는 [NodeCanvas](./node-canvas.md)를 찾아야 합니다. 그 `canvas.hk-node-canvas-canvas` 레이어가 카메라, 가장자리 레이어, 오버레이까지 이미 배선된 같은 아이디어입니다.
- 파일 이름은 실제로 전달하는 것보다 많은 것을 약속합니다: `basic/canvas.rs`의 머리글은 "Canvas component with requestAnimationFrame integration"이지만, 어떤 prop이나 렌더링도 `requestAnimationFrame`을 언급하지 않습니다 — 양쪽 모두입니다. 프레임 콜백도, 모드 스위치도, resize 옵저버도 없이, 요소만 있을 뿐입니다.
- Rust 파일이 *확실히* 정의해 두고 한 번도 쓰지 않는 것이 `CanvasMode` 열거형(`Once` / `Loop`, 기본 `Once`)입니다. 이것을 운반하는 prop도, 이것을 읽는 코드 경로도 없으므로, 렌더 트리에 아무 영향도 없는 내보낸 타입입니다. Vue 쪽은 이 죽은 열거형을 아예 운반하지 않습니다.
- 렌더러가 측정하고 호스트가 깨끗하게 폐기할 수 있는 전체 폭 마운트 지점이 목표라면 [BlankCanvas](./blank-canvas.md)이고, 콘텐츠 위의 카메라라면 [NodeCanvas](./node-canvas.md)입니다.

## 임포트

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

양쪽 모두 같은 네 필드를 받습니다. Rust 형태는 크레이트의 컴포넌트 중에서도 특이하게 props 구조체 대신 매개변수를 **인라인으로** 선언하므로, 임포트할 `CanvasProps`가 없고 `#[props(default)]` 마커가 `class`와 `style`에 빈 문자열 기본값을 부여합니다. Vue 형태는 같은 필드를 `width`, `height`, `class`, `style`로 쓰며, `width`와 `height`는 그쪽에서도 필수입니다.

## 요소와 두 개의 필수 크기

`width`와 `height`는 canvas의 `width` / `height` **속성**으로 기록됩니다 — CSS 박스가 아니라 디바이스 픽셀 단위의 드로잉 버퍼 크기입니다. CSS 크기의 prop은 없으므로, 640px 폭 컨테이너 안에서 320×180 속성으로 렌더링된 canvas는 속성 크기로 표시됩니다(시트가 설정하는 것은 `display: block`, 작은 모서리 반경, 투명 배경뿐입니다). 두 크기를 다르게 하고 싶은 호스트는 CSS 크기를 `style`에 쓰고, 속성은 실제로 그리게 될 버퍼 해상도로 설정합니다.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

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

## `class`, `style`, 그리고 클래스 병합 규칙

`class`는 단순히 덧붙여지지 않습니다: 비어 있으면 요소는 리터럴 `hk-canvas`를 받고, 그렇지 않으면 둘이 공백으로 이어집니다(`hk-canvas host-canvas`). 이것은 CSS 순서에 중요합니다 — 여러분의 클래스는 항상 라이브러리의 클래스 **뒤**에 오므로, 같은 특이도에서는 여러분의 규칙이 이기고 `!important`는 전혀 필요 없습니다. 양쪽 모두 같은 규칙을 적용합니다(Vue에서는 `props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"`, Rust에서는 같은 `format!`).

`style`은 비어 있지 않으면 그대로 요소에 기록되고, 비어 있으면 생략됩니다. 호스트가 배경, 테두리, 명시적 CSS 크기를 추가하는 방법이 이것입니다. 시트 자신의 규칙 — 양쪽 모두 같은 vendored `HkCanvas.scss` 미러에서 컴파일됩니다 — 는 `display: block`, `border-radius: var(--radius-sm, 4px)`, `background-color: transparent`만을 기여합니다.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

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

## 크기 지정 컨테이너 안에서, 그리고 인쇄에서

요소는 자기 박스를 `style`에서만 가져옵니다. 그래서 호스트가 가장 자주 원하는 두 가지 — 카드를 채우는 canvas과, 고정된 드로잉 표면인 canvas — 는 서로 다른 두 스타일입니다. 첫째는 `width:100%`와 `height`를 설정합니다(드로잉 버퍼는 CSS 박스를 따르지 않으므로 버퍼는 속성 크기에 머물고 브라우저가 확대/축소합니다). 둘째는 둘 다 설정하고, 속성을 버퍼 해상도로 둡니다.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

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

첫 번째 canvas은 컨테이너에 늘어나고 버퍼는 320×160에 머물므로, 320×160으로 그리는 호스트는 선명한 다시 그리기가 아니라 약간 흐릿한 확대를 받습니다. 두 번째는 평범한 64×64 색견본입니다. 어느 경우에도 컴포넌트 내부의 코드는 하나도 실행되지 않습니다 — 양쪽 모두입니다. resize 리스너가 없으므로, 크기 변경 시 다시 그리기는 호스트의 소유입니다.

## 여기에 아직 있는 이유와 대신 쓸 것

- **컨텍스트 없음, 라이프사이클 없음.** 어느 쪽도 `getContext`를 호출하지 않고, `devicePixelRatio`를 다루지 않고, resize에 반응하지 않습니다. 거기에 그리는 호스트가 그 모든 것을 소유합니다 — 요소의 CSS 크기가 바뀔 때 버퍼를 지우는 것까지도, 드로잉 버퍼는 CSS 박스를 따르지 않기 때문입니다.
- **접근성 설비 없음.** 맨 canvas은 이름도 없고 대체 콘텐츠도 없는 이미지로 발표됩니다. `aria-label` prop도 없고, 대체 텍스트를 넣을 children도 없습니다.
- **`CanvasMode`는 죽어 있습니다.** `Once` / `Loop` 구분은 이 컴포넌트가 가지고 있지 않은 프레임 루프를 암시합니다. 그 위에 세워서는 안 됩니다.

"빈 canvas 요소"를 넘어서는 것에는 [NodeCanvas](./node-canvas.md)(카메라, 가장자리, 오버레이, 미니맵, 문서화된 LOD 모델, canvas 레이어는 이미 자리함)나 [BlankCanvas](./blank-canvas.md)(렌더러가 0 × 0 상자에 대해 초기화하지 않도록, ready 게이트가 있는 측정된 마운트)를 선택하세요.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- 요소는 맨 canvas입니다: role도, 접근 가능한 이름도, 대체 콘텐츠도 없어서, 스크린 리더 사용자는 canvas이 있다는 것 이상을 듣지 못합니다. 이름을 붙일 방법을 컴포넌트가 제공하지 않으므로, 호스트가 감싸고 라벨을 붙여야 합니다.
- 안에 포커스 가능한 것은 없고 키보드 경로도 없습니다. 애초에 상호작용 모델이 없기 때문입니다.
- 버퍼에 그려진 정보성 그래픽은 보조 기술에 보이지 않습니다: 텍스트 대체는 호스트가 책임지고, 안이나 옆에 둡니다.
- 비트맵 canvas은 해상도에 의존합니다: 속성이 고유 크기를 정의하므로, 컨테이너가 늘리면 호스트가 스스로 버퍼를 디바이스 픽셀 크기로 렌더링하지 않는 한 고 DPI 디스플레이에서 흐릿한 이미지가 됩니다.

## 관련 컴포넌트

- [NodeCanvas](./node-canvas.md) — canvas 레이어를 지닌, 콘텐츠 위의 카메라식 서페이스. 빈 요소를 넘서는 모든 것에.
- [BlankCanvas](./blank-canvas.md) — ready 게이트가 있는, 측정된 전체 폭 마운트.
