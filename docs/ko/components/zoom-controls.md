---
title: 줌 컨트롤
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls`(Vue)와 `ZoomControls`(Rust)는 크레이트 경계를 가로지르는 같은 컴포넌트입니다: 구세대의 줌 묶음으로, 축소 버튼, 선택적 백분율 판독, 확대 버튼, 재설정 버튼을 하나의 인라인 행에 나열한 것입니다. 현재의 [ZoomToolbar](./zoom-toolbar.md)와 달리 줌 수준을 **스스로** 가지며, `zoom` prop에서 한 번 씨앗을 심습니다. 이것은 레거시 패리티 미러입니다: Rust 페이지와 Vue 페이지가 같은 묶음을 그릴 수 있도록 존재하는 것이지, 새 서페이스가 이것을 골라야 해서 있는 것이 아닙니다.

- 둘은 **다른 껍데기를 입은 같은 컴포넌트가 아닙니다**. `ZoomToolbar`는 상태 없음입니다: 모든 의도가 이벤트이고 카메라는 호스트의 소유입니다. `ZoomControls`는 상태 있음입니다: 자기 시그널을 바꾸고, 결과를 스스로 클램프하고, 새 수준을 `on_zoom_change` / `onZoomChange`로 보고합니다. `ZoomControls`와 카메라도 소유한 뷰어를 동시에 마운트하면 경쟁하는 두 진리의 원천을 얻습니다.
- 토큰 가족도 다릅니다. 이 묶음의 시트는 `--hi-*`(`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`)로 쓰였고, 툴바는 Vue 시트의 `--color-*` / `--space-*` 가족을 본뜹니다. 한 가족만 테마화하는 호스트는 다른 하나를 스타일 없이 받습니다.
- 자기 카메라를 싣고 나는 팬·줌 서페이스는 [ImagePreview](./image-preview.md)나 [NodeCanvas](./node-canvas.md)입니다.

## 임포트

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

양쪽 모두 같은 여덟 필드 표면을 받습니다. Vue 형태는 `zoom`, `minZoom`, `maxZoom`, `step`, `showPercentage`, `showSlider`, `class`, `onZoomChange`로 쓰고, 모든 prop에 기본값이 있어서 호스트는 전부 생략해도 됩니다.

## 수준, 단계, 클램프

`zoom`은 **정수 백분율**입니다(`100`이 resting 수준이자 기본). `step`(`25`)은 확대에서 더해지고 축소에서 빼지며, 결과는 클램프됩니다. 확대는 `max_zoom` 천장을 취하고 축소는 `min_zoom` 바닥을 깔므로, 어느 방향도 띠 안에 머뭅니다. `min_zoom` 기본은 `25`, `max_zoom` 기본은 `400`입니다.

버튼들의 disabled 상태는 **prop이 아니라 현재 시그널 값**에서 파생됩니다. 수준이 `max_zoom` 미만인 동안 확대가 활성이고 `min_zoom` 초과인 동안 축소가 활성입니다 — 그래서 자기 띠 밖에서 씨앗 심어진 묶음도 올바른 disabled 절반을 렌더링합니다. 재설정 버튼은 결코 disabled되지 않습니다 — 항상 렌더링되고, 누르면 띠와 무관하게 `100`을 씁니다. `min_zoom`을 `100` 이상으로 설정한 호스트는 자기 바닥 아래에 착지하는 재설정을 받습니다.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

첫 묶음은 100%에 앉아 두 단계 버튼이 모두 삽니다. 둘째는 `max_zoom` 천장에 못 박혀 확대 버튼이 disabled로 렌더링됩니다. 셋째는 바닥에 있어 축소를 끕니다. disabled 상태는 `disabled` 속성이자 `hk-zoom-controls-button-disabled` 클래스이기도 합니다.

## 판독과 슬라이더 플래그

`show_percentage`(`true`)는 `div.hk-zoom-controls-percentage`를 렌더링하며, 내용은 현재 값의 맨 정수 하나와 `%`입니다. 표 형식 숫자이고, 가운데 정렬이며, 자릿수가 바뀌어도 묶음이 흔들리지 않도록 50px 최소 너비를 받습니다.

`show_slider`는 양쪽 모두 **선언만 되고 렌더링되지 않습니다**. 시트는 `.hk-zoom-controls-slider` 규칙을 운반하고 prop 표면은 플래그를 노출하지만, 렌더 함수는 슬라이더 요소를 전혀 내보내지 않아서, `true`로 설정해도 DOM의 아무것도 바뀌지 않습니다. 죽은 무게로 취급하세요. 슬라이더를 원하는 호스트는 묶음 옆에 스스로 그립니다.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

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

`on_zoom_change`는 Rust에서 `Option<EventHandler<u32>>`, Vue에서 `onZoomChange`이며, 내부 값이 쓰인 **뒤에** 발화하고 클램프된 새 값을 전달합니다. 세 핸들러 모두에서 호출되며, 그 덕분에 호스트는 수준을 자기 모델로 볼 수 있습니다. 컴포넌트는 그래도 자기 사본을 유지합니다 — prop은 씨앗이지 제어 값이 아닙니다 — 그래서 `zoom`에 되쓰기하는 호스트는 컴포넌트가 다시 마운트될 때까지 내부 시그널이 이길 것을 각오해야 합니다.

지역화의 갈림길이 하나: 재설정 버튼의 툴팁은 Vue에서는 카탈로그 키 `hikari::zoomControls.reset`을 읽어 페이지의 언어를 따르고, Rust는 리터럴 `title="Reset to 100%"`을 씁니다. `class`는 컨테이너의 클래스 목록에 `hk-zoom-controls` 뒤에 붙습니다(Vue 반쪽은 빈 문자열을 붙이는 대신 버리고, Rust 반쪽은 뒤따르는 공백까지 붙이지만, 어느 차이도 보이지 않습니다). `style` prop은 없습니다.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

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

## 소스 노트: 이관이 물려받아서는 안 되는 것

- **되쓰기 경로가 없는 씨앗 prop.** `zoom`은 내부 시그널을 한 번 씨앗 심을 뿐, prop이 바뀌어도 다시 동기화하는 것은 없습니다. 카메라를 소유한 호스트는 이 컴포넌트를 따라오게 만들 수 없습니다 — 그것이 대체품이 상태 없이 쓰인 구조적 이유입니다.
- **재설정은 띠를 무시합니다.** 재설정 핸들러는 조건 없이 `100`을 씁니다. `min_zoom > 100`이거나 `max_zoom < 100`이어도 그렇기에, 재설정은 두 단계 버튼이 집행하는 범위 밖에 착지할 수 있습니다.
- **`show_slider`는 아무것도 하지 않습니다**, 위에서 말한 대로.

이것들은 새 코드에서 피해야 할 버그가 아니라 [ZoomToolbar](./zoom-toolbar.md)를 선호해야 할 이유입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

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

- 세 버튼은 네이티브 button 요소입니다. 축소와 확대 버튼에는 **접근 가능한 이름이 없습니다** — 안에 아이콘만 있고, 재설정 버튼에 텍스트로 있는 것은 `title="Reset to 100%"`(Vue는 카탈로그 키, Rust는 리터럴) 하나이며, 브라우저는 그것을 대체 이름으로 씁니다. 스크린 리더 사용자는 "버튼, 버튼, Reset to 100%"을 듣습니다. 그러니 묶음의 포장기에 `aria-label`을 두거나, 각자의 라벨 달린 컨트롤로 각 버튼을 감싸세요.
- 아이콘은 18px 기호입니다 — 마이너스, 확대 플러스, 돋보기. Rust는 크레이트의 MDI 세트를, Vue는 lucide를 싣습니다. `aria-hidden`이 붙지 않아서, 스크린 리더는 인라인 SVG 위에서 멈출 수 있습니다. 아이콘 세트도 자기 제목 텍스트를 더하지 않습니다.
- 판독은 조용히 바뀝니다. `role="status"`도 라이브 영역도 없어서, 확대를 두 번 누른 키보드 사용자는 아무것도 듣지 못합니다 — 새 수준은 보일 뿐입니다.
- `disabled`는 네이티브라서, 한계는 탭 순서에서 버튼을 빼납니다. 그 자리에서 회색으로 만드는 것이 아니라.

## 관련 컴포넌트

- [ZoomToolbar](./zoom-toolbar.md) — 정전 Vue 묶음의 상태 없는 미러. 새 서페이스에서 이 컴포넌트를 대신하는 선택.
