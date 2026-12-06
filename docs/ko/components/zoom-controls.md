---
title: 줌 컨트롤 (레거시)
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  rust: ZoomControls
---

# ZoomControls (legacy) 줌 컨트롤

`ZoomControls`는 Rust 크레이트의 오래된 줌 묶음입니다. 축소 버튼, 선택 사항인 백분율 리드아웃, 확대 버튼, 초기화 버튼이 한 인라인 행에 배치됩니다. 현재의 [ZoomToolbar](./zoom-toolbar.md)와 달리 줌 레벨을 **스스로** 보유하며, `zoom` prop으로 초기화된 신호에 담습니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `ZoomControls`는 컴포넌트 페이지들이 존재하기 전에 Rust 크레이트에 자리 잡았고 **Vue 쌍둥이가 없습니다**. `packages/vue/src`에 `HkZoomControls`가 없으므로 Vue 배럴도 이를 내보내지 않습니다. 이 컴포넌트를 문서화하는 것은 Rust 호스트가 계속 사용할 수 있게 하고 대체재가 의도적으로 보이게 하기 위함입니다. 새 표면은 표준 Vue 컴포넌트를 일대일로 미러링하고 현재의 토큰 계열과 클래스 이름을 쓰는 [ZoomToolbar](./zoom-toolbar.md)를 사용해야 합니다.

- 둘은 껍데기만 다른 같은 컴포넌트가 **아닙니다**. `ZoomToolbar`는 상태가 없습니다. 모든 의도가 이벤트이고 카메라는 호스트가 소유합니다. `ZoomControls`는 상태가 있습니다. 자체 `use_signal`을 변경하고 결과를 스스로 클램프하며 새 레벨을 `on_zoom_change`로 보고합니다. `ZoomControls`와 카메라를 함께 소유하는 뷰어를 마운트하면 진실의 출처가 둘이 되어 경쟁합니다.
- 토큰 계열도 다릅니다. 이 컴포넌트의 시트는 `--hi-*`(`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`)로 작성된 반면, 툴바는 Vue 시트의 `--color-*` / `--space-*` 계열을 미러링합니다. 한 계열만 테마하는 호스트는 둘 중 하나를 스타일 없이 얻게 됩니다.
- 자체 카메라를 제공하는 팬·줌 표면은 [ImagePreview](./image-preview.md)나 [NodeCanvas](./node-canvas.md)입니다.

## 임포트

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

`ZoomControls`는 일반 함수 `ZoomControls(ZoomControlsProps { … })`이고, `rsx!` 안에서는 요소 형태 `ZoomControls { … }`이며 모든 prop을 생략할 수 있습니다.

## 레벨, 단계, 클램프

`zoom`은 **정수 백분율**입니다(`100`이 안정 레벨이며 기본값입니다). `step`(`25`)은 확대 시 더하고 축소 시 빼며, 결과는 클램프됩니다. 확대는 `min(max_zoom)`을, 축소는 `saturating_sub(step)` 후 `max(min_zoom)`을 취하므로 양방향 모두 언더플로에 안전합니다. `min_zoom`의 기본값은 `25`, `max_zoom`은 `400`입니다.

버튼의 비활성 상태는 prop이 아니라 **현재 신호 값**에서 도출됩니다. `can_zoom_in`은 `zoom.get() < max_zoom`이고 `can_zoom_out`은 `zoom.get() > min_zoom`입니다. 초기화 버튼은 결코 비활성화되지 않습니다. 항상 렌더링되고 누르면 범위와 무관하게 `100`을 기록하므로, `min_zoom`을 `100`보다 높게 설정한 호스트는 자기 바닥 아래로 착지하는 초기화를 얻게 됩니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

첫 묶음은 100%에 있고 두 단계 버튼이 모두 살아 있습니다. 두 번째는 `max_zoom` 천장에 고정되어 확대 버튼이 비활성으로 렌더링됩니다. 세 번째는 바닥에 있어 축소를 비활성화합니다. 비활성 상태는 `disabled` 속성과 `hk-zoom-controls-button-disabled` 클래스 양쪽입니다.

## 리드아웃과 슬라이더 플래그

`show_percentage`(`true`)는 현재 값을 맨 정수와 `%`로 담은 `div.hk-zoom-controls-percentage`를 렌더링합니다. 표 형식 숫자이고 가운데 정렬되며 최소 폭 50px가 주어져 숫자가 바뀌어도 묶음이 흔들리지 않습니다.

`show_slider`는 **선언되어 있지만 렌더링되지 않습니다**. 시트에 `.hk-zoom-controls-slider` 규칙이 있고 `ZoomControlsProps`가 이 플래그를 노출하지만, 렌더 함수는 슬라이더 요소를 전혀 내보내지 않으므로 `true`로 설정해도 DOM에 아무 변화가 없습니다. 쓸모없는 것으로 취급하십시오. 슬라이더를 원하는 호스트는 묶음 옆에 직접 그립니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## 변경 보고와 `class`

`on_zoom_change`는 `Option<EventHandler<u32>>`이며 신호가 기록된 **뒤에** 클램프된 새 값과 함께 발생합니다. 세 핸들러 모두에서 호출되므로 호스트가 그 레벨을 자기 모델에 미러링할 수 있습니다. 컴포넌트는 여전히 자체 사본을 유지합니다. prop은 초기값이고 제어되는 값이 아닙니다. 그러므로 `zoom`에 다시 쓰는 호스트는 컴포넌트가 다시 마운트될 때까지 내부 신호가 이긴다고 예상해야 합니다.

`class`는 `hk-zoom-controls` 뒤에 컨테이너의 클래스 목록으로 덧붙습니다. `style` prop은 없습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## 소스 주석: 마이그레이션이 물려받지 말아야 할 것

- **되쓰기 경로가 없는 초기값 prop.** `zoom`은 `use_signal`을 한 번 초기화하며 prop이 바뀌어도 다시 동기화하는 것이 없습니다. 카메라를 소유한 호스트는 이 컴포넌트가 그것을 따르게 할 수 없으며, 그것이 대체재를 상태 없이 작성한 구조적 이유입니다.
- **초기화가 범위를 무시합니다.** `handle_reset`은 `min_zoom > 100`이나 `max_zoom < 100`일 때도 조건 없이 `100`을 기록하므로, 초기화가 두 단계 버튼이 강제하는 범위 밖에 착지할 수 있습니다.
- **`show_slider`는 아무 일도 하지 않습니다.** 위에서 설명한 대로입니다.

어느 것도 새 코드에서 우회할 버그가 아니며, 대신 [ZoomToolbar](./zoom-toolbar.md)를 선호할 이유입니다.

<!-- api:start -->
## API

### Rust

**속성** — `ZoomControls`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## 접근성

- 세 버튼은 네이티브 버튼 요소입니다. 축소와 확대 버튼에는 **접근 가능한 이름이 없습니다**. 아이콘만 담고 있고, 초기화 버튼의 유일한 텍스트는 브라우저가 대체 이름으로 쓰는 `title="Reset to 100%"`입니다. 스크린 리더 사용자는 "button, button, Reset to 100%"를 듣게 되므로, 묶음 래퍼에 `aria-label`을 두거나 각 버튼을 자체 레이블이 있는 컨트롤로 감싸십시오.
- 아이콘은 18px의 `Icon { icon: MdiIcon::Minus | MagnifyPlus | Magnify }`입니다. `aria-hidden`으로 표시되지 않았으므로 스크린 리더가 인라인 SVG에서 멈출 수 있고, 이 아이콘 집합은 자체 제목 텍스트를 더하지 않습니다.
- 리드아웃은 조용히 바뀝니다. `role="status"`도 라이브 영역도 없으므로 확대를 두 번 누른 키보드 사용자는 아무것도 듣지 못합니다. 새 레벨은 보이기만 합니다.
- `disabled`는 네이티브이므로 한계에 도달하면 버튼이 그 자리에서 회색이 되는 대신 Tab 순서에서 빠집니다.

## 관련 컴포넌트

- [ZoomToolbar](./zoom-toolbar.md) — 표준 Vue 묶음의 상태 없는 미러이며, 새 표면에서 이 컴포넌트를 대체하는 것입니다.
