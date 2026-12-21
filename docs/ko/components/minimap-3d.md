---
title: 3차원 미니맵
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D 3D 미니맵

`HkMinimap3D`는 [Board3D](./board-3d.md)의 입체형 코너 미니맵입니다: 메인 카메라의 글리프, 뷰 평면 테두리, 객체마다의 마커를 보여 주는 작은 두 번째 뷰이며, 줌 바, 슬라이더 팝, 접기 어포던스를 갖춥니다. board-3d 복합체에 속하며 보드가 기본적으로 마운트합니다.

이 카드에는 두 가지 모드가 있고, 그것들은 서로 다른 도구입니다. `mode="map"`은 위에서 설명한 렌더러입니다. `mode="gizmo"`는 **뷰 컨트롤러**입니다 — 메인 카메라의 자세만으로 SVG에 그린 내비게이션 볼과 시야각(FOV) 열로 구성되어 두 번째 GL 컨텍스트가 살아 있지 않고, 바의 토글이 언제든 둘 사이를 전환합니다.

### 사용 시점

- 직접 마운트하는 경우는 드뭅니다: [Board3D](./board-3d.md)가 `ready`이고 `failed`가 아닐 때 오른쪽 아래에 도킹하며, 자체 `minimap` prop으로 이를 제어합니다.
- 노드 그래프 위의 2D 미니맵은 부모 계열의 다른 컴포넌트입니다 — [Board](./board.md) 아래의 `Minimap`입니다.
- Rust 미러는 카드 크롬과 컨트롤러의 수학을 소유하며, 지도 카메라, 마커 메시, GL 표면은 호스트의 것입니다(세 번째 섹션 참조).

## 임포트

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D`는 필수 `engine` — [Board3D](./board-3d.md)가 `ready`에서 발생시키는 `Board3DEngine` — 을 받고 그 밖의 필수 항목은 없습니다. 이 요구는 실제입니다: setup이 `engine.camera`, `engine.controls`, `engine.objects()`를 즉시 읽으므로, 자리표시자 객체를 넘기면 마운트 시 예외가 발생합니다. 카드를 원하는 호스트는 보드를 마운트하고 발생된 engine을 넘겨 내려야 하며, Vue 컴포넌트에 엔진 없는 형태는 없습니다. Rust 미러는 엔진을 전혀 받지 않습니다: 렌더러, 씬 그래프, 컨트롤, GL 표면은 호스트 상태이므로 지도 카메라가 제어 prop으로 들어옵니다.

`collapsible`은 줌 바의 최소화 버튼을 추가하고, `defaultCollapsed`는 접힌 지도 아이콘 상태로 바로 마운트하며, 이 경우 렌더러는 처음 펼칠 때 지연 초기화됩니다 — 마운트 시점에 접힌 지도는 GL 표면을 아예 만들지 않습니다. `defaultMode`는 시작 모드를 고릅니다. `zoomControls`(기본 `true`)는 바에 − / 퍼센트 / + 세 개를 남긴다. 주 뷰가 원근 3D 카메라인 소비자는 이를 끈다——퍼센트는 맵 카메라 자체의 자동 맞춤 반경이며 주 카메라의 줌을 따라가지 않는다. 리셋, 모드 전환, 접기 버튼은 두 모드 모두에서 남는다.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## 지도 모드: 줌 래더, 슬라이더, 초기화

줌 래더는 50%에서 250%까지 15% 단계로 이어지며, 100%는 “전부 맞춤”, 더 높은 값은 더 가까이를 뜻합니다. `zoomPercent`는 그 범위로 클램프되고, 유한하지 않은 값은 100으로 읽힙니다. 바는 세 좌석으로 나뉩니다. 인라인 시작 쪽에 리셋과 모드 버튼, 가운데에 퍼센트 레이블을 사이에 둔 축소/확대 쌍이 하나의 묶음으로, 인라인 끝 쪽에 접기 버튼이 놓입니다. 퍼센트 레이블을 누르면 슬라이더 팝이 열리며, 그 끝에는 래더 경계가 레이블로 붙고 슬라이더는 계열의 나머지가 쓰는 것과 같은 sm 슬라이더입니다. `zoomControls={false}`이면 퍼센트 레이블과 축소·확대 쌍이 바에서 빠진다. 리셋·모드 전환·접기 버튼은 남는다.

리셋 버튼은 줌 3종 세트가 아니라 컨트롤입니다. 두 모드와 `zoomControls={false}`에서 바에 남아 있습니다. 지평선을 수평으로 되돌리고(롤 0°), 보드가 마운트 시점에 가진 렌즈를 복원하며(컨트롤러의 10°–120° 래더 밖이라도 클램프는 호스트의 `applyCameraConfig`가 담당합니다), 슬라이더 팝을 닫고 줌 래더를 100%로 되돌린 뒤 지도 시선을 다시 시드하고, 호스트의 `onReset`을 호출합니다. 마운트 시점 렌즈가 (0°, 180°) 밖이면 의미 있게 복원할 수 없으므로 기본 45°로 폴백합니다. 읽기 전용 보드(`controls.enabled === false`)는 결코 쓰이지 않지만 호스트 콜백은 실행됩니다. SCADA 3D는 픽업 시 그곳에서 카메라 fit을 연결합니다.

지도 카메라는 메인 카메라 주위의 구면에서 공전하며, 첫 프레임부터 쓸 만한 각도가 보이도록 시드됩니다. 드래그가 이를 훑고, 리핏은 300ms로 제한되므로 움직이는 장면이 매 프레임 다시 맞추는 일은 없습니다. 메인 카메라의 글리프와 뷰 평면 테두리는 헬퍼 레이어에 타므로, 마커는 장면을 기준으로 해석되면서 글리프는 위에서 읽힐 수 있게 유지됩니다.

`[D]` Rust 쪽에서는 이벤트가 타입화되어 있고 실제 `deltaY`를 실어 오는데도 **휠이 래더를 단계 이동시키지 않습니다**: 바인딩은 페이지 스크롤을 막고 제스처가 보드로 새지 않게 하려고만 존재합니다. 호스트는 `zoom_percent`와 `on_zoom_to`를 통해 줌을 구동하고, 버튼과 슬라이더는 여전히 줌을 단계 이동시킵니다. `[D]` 초기화 버튼은 Vue의 세 가지 사실을 세 번의 호출로 보고합니다: `on_reset`, `on_zoom_to(100)`, `on_slider_open_change(false)`입니다.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## 기즈모 모드: 내비게이션 볼과 FOV 열

컨트롤러는 링, 외곽선, 세 축, 여섯 개의 핸들 — 축 끝마다 하나씩, 뒤에서 앞으로 그려짐 — 과 롤 점으로 이루어진 볼입니다. 핸들은 `aria-disabled`와 접근 가능한 이름을 가진 `role="button"`이고, 링은 수평선 롤을 위한 드래그 표면입니다. 보드가 실제로 날아갈 수 없는 축 끝 — 극각 창이 그 뷰에 닿지 않는 경우, 회전식 지구본에 극 뷰가 없는 것처럼 — 은 `data-reachable="false"`를 달고 흐려지며 탭 순서에서 빠지고 비활성으로 알려집니다. 살아 있는 것처럼 보이는데 아무것도 하지 않는 컨트롤은 고장으로 읽히기 때문에, 카드는 그 장면에 어떤 뷰가 있는지 분명히 밝힙니다. 200×110 의 같은 그리기 표면에서 볼을 사이에 두고 두 개의 호가 서로를 비춥니다: 시야각 호는 인라인 끝 쪽(그 열은 렌즈를 도로 읽습니다), 롤 호는 인라인 시작 쪽(그 열은 수평선 롤을 읽습니다)입니다. 둘 다 `role="slider"` 레일로 값 열과 키보드 계약과 절대 드래그를 가집니다. 바의 모양은 이제 두 모드에서 같습니다: 컨트롤러의 예전 롤 세 개는 사라졌고, 모드 버튼은 “Show minimap”이 됩니다.

롤 호는 −180° 에서 +180° 까지의 절대 사다리로 각도를 그대로 이름 붙입니다. 누르거나 드래그하면 일어난 바로 그 프레임에서 롤을 직접 설정합니다(컨트롤러는 `applyCameraConfig`를 통해 호스트 자체 컨트롤의 업데이트를 구동하므로, 요구 시 렌더링하는 호스트도 다음의 무관한 변경을 기다리지 않고 즉시 다시 그립니다). 키보드는 1° / 4° 단위로 움직이고 양 끝은 Home / End 이며, ±180° 이음매의 읽기는 사용자가 걸어간 부호를 유지합니다. 같은 자세이기 때문입니다. `steerable`은 볼이 반영하는 대상입니다 — 보드가 조향을 받아들이지 않으면 컨트롤러는 읽기 전용으로 퇴화합니다: 제스처 없음, 링 잡기 영역 없음, 두 호 모두 비활성화입니다.

`[D]` 조향은 **보고될 뿐 실행되지 않습니다**: Vue는 보드 자체의 `OrbitControls`, `camera.up`, 엔진 비행을 제자리에서 변경하는 반면, 미러는 컨트롤 호출이 받았을 이미 해석된 숫자를 발생시킵니다(`rotateLeft` / `rotateUp`에는 `on_steer`, 휠에는 `on_dolly`, `applyCameraConfig`에는 `on_fov`, 축 끝 탭에는 `on_axis_view`, 링과 단에는 `on_roll` / `on_roll_to`). 극각 창은 호스트가 유지하고, 축 뷰에 도달할 수 있는지는 호스트가 판단합니다. 미러에는 읽을 극각 창이 없어 그 질문을 할 수 없습니다. 조작 가능한 보드에서 **`on_axis_view 핸들러가 연결되어 있으면** 그리는 모든 축 끝이 `data-reachable="true"`이고, 그렇지 않으면 여섯 개 모두 `false`입니다 — 탭은 `on_axis_view`로 보고하고 결정은 호스트가 합니다. 같은 불리언이 `tabindex` / `aria-disabled`도 구동합니다. 스냅을 직접 소유하는 Vue 호스트는 `engine.axisView(axis, sign)`를 정의합니다. 이 훅이 있으면 여섯 축 끝 전부를 넘겨받습니다. 컨트롤러는 지평선을 수평으로 맞추고, 스냅 비행은 내보내지 않은 채 누름을 넘기며(모든 누름이 수행하는 비행 취소 `flyTo(..., 0)`은 그대로 실행됩니다), 모든 축 끝을 도달 가능으로 표시합니다. 질문을 호스트가 떠맡았기 때문입니다(비행을 위해 자체 극각 창을 넓히는 런타임은 창만으로는 도달 불가라 말하는 뷰로 스냅할 수 있습니다).

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## 접기, 크롬 계약, 호스트가 소유한 표면

접으면 카드 자리에 작은 지도 아이콘 버튼을 렌더링하고, 누르면 펼쳐집니다. 바는 드래그가 진행 중인 동안 스스로를 숨기고, 줌 크롬은 자체 제스처를 표시하므로 바를 누르는 것이 궤도 회전을 무장시키는 일은 없습니다.

`[D]` 모든 3D API는 하나하나 호스트 소유입니다: 두 번째 `PerspectiveCamera`(fov 48, near 0.1, far 10000), 헬퍼 레이어 글리프, 뷰 평면 테두리, 객체별 마커 메시와 그 색, `addPostRender` / `removePostRender`, 그리고 언마운트 시의 `dispose()` + `forceContextLoss()`입니다. 미러는 호스트가 캔버스를 주입하지 않을 때 Vue의 빈 `canvas.hk-minimap3d-canvas` 셸을 같은 `width`/`height` 속성으로 렌더링하므로, 클래스로 엘리먼트를 찾는 호스트도 여전히 그것을 찾을 수 있습니다.

`[D]` 레이블은 출처가 다를 뿐 문구는 같습니다: Vue는 `zoomToolbar.*` 리터럴을 하드코딩하는 반면, 미러는 `t()`를 통해 `components.hk.minimap3d.*`와 `components.hk.zoomToolbar.resetView`를 읽으며 같은 단어를 폴백으로 쓰므로 영문 DOM은 동일합니다. `[D]` Rust 쪽에는 문서 수준 팝 닫기와 포인터 캡처가 없습니다: 슬라이더 팝의 Escape와 바깥 클릭은 호스트의 몫이며, 카드를 벗어난 드래그는 포인터가 돌아올 때까지 멈춥니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**속성** — `Minimap3D`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## 접근성

- 모든 바 버튼은 접근 가능한 이름과 대응하는 `title`을 가지며, 모드 버튼은 클릭이 가져오는 것에 따라 “Show view controller” 또는 “Show minimap”으로 읽힙니다. 리셋 버튼은 “Reset view”를 유지하고, 지도 전용 줌 컨트롤은 “Zoom out” / “Zoom in” / “Zoom level”로 남으며, 컨트롤러의 두 호는 각자의 슬라이더 이름(“Roll”, “Field of view”)을 가집니다.
- 퍼센트 레이블은 `aria-haspopup="dialog"`와 슬라이더 팝을 추적하는 `aria-expanded`를 가진 버튼이므로, 팝이 갑자기 나타나는 것이 아니라 펼침 요소로 안내됩니다.
- 슬라이더 팝 양 끝의 눈금 레이블은 `aria-hidden`입니다. 값과 범위는 슬라이더 자체가 담기 때문입니다. 이 레이블들은 시각적 맥락일 뿐입니다.
- 접힌 상태는 “Show minimap”으로 명명된 단일 버튼입니다 — 그 상태에는 컨트롤이 정확히 하나뿐이며, 그것은 한 가지 일을 합니다.
- 내비게이션 볼은 핸들마다 `role="button"`, `tabindex`, `aria-disabled`를 내보내므로 축 끝이 보조 기술에 노출됩니다. `[D]` Rust 쪽에서는 **키보드로 작동할 수 없습니다**: 볼은 하나의 신뢰된 마크업 문자열로 들어오므로 노드별 키 리스너를 붙일 수 없습니다. 핸들의 슬롭 안에서 누르고 놓으면 `on_axis_view`가 발생하며, 키보드 동등성을 원하는 호스트는 자신이 재발행하는 SVG의 키 처리를 소유합니다.
- 개요 팬, 볼 드래그, 링 드래그는 양쪽 모두 키보드 대응이 없는 드래그 제스처입니다. 바의 버튼이 키보드로 닿을 수 있는 부분집합이며, 그래서 그것들이 이름을 가집니다.
- 이 카드는 더 큰 포인터 도구 안의 포인터 도구입니다: 보드 자체가 포커스 불가능하므로, 호스트가 보드의 오버레이에 자체 컨트롤을 제공하지 않으면 여기의 어떤 것도 포인터 없이 닿을 수 없습니다.

## 관련 컴포넌트

- [Board3D](./board-3d.md) — 이 미니맵이 속한 장면 표면이며, 기본적으로 이를 도킹하는 컴포넌트입니다.
