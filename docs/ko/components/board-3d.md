---
title: 3D 보드
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D 3D 보드

`HkBoard3D`는 패밀리의 3D 장면 표면입니다. 캔버스를 담은 컨테이너, 궤도 회전 / 줌 / 팬을 하는 월드 카메라, 월드에 고정된 HTML 레이블 칩, 선택적 입체 미니맵, 페이지 자체 크롬을 위한 오버레이 레이어로 이루어집니다. 장면 같은 모든 페이지가 이 위에 올라갑니다.

보드는 장면의 *감각* — 카메라 정책, 궤도 창, 맞춤과 비행 수학, 피킹, 테마 동기화 — 을 소유하고, 페이지는 콘텐츠를 소유합니다. [Board](./board.md)에 대해 3D 장면이 2D 노드 그래프에 대해 그러한 것과 같습니다. "표면이 카메라를 소유하고 페이지가 객체를 소유한다"는 같은 분담을 실제 Three.js 렌더러 위에서 구현합니다.

이것은 **복합물**입니다. 두 자식 각각에 페이지가 있습니다:

- [Minimap3D](./minimap-3d.md) — 보드가 오른쪽 아래에 도킹하는 모서리 입체 미니맵입니다.
- [StarSystem](./star-system.md) — 이 보드 위에 만든, 바로 쓸 수 있는 항성 / 행성 / 위성 장면입니다.

### 언제 쓰는가

- 콘텐츠가 월드 위치에 놓인 객체이고 움직일 수 있는 카메라를 통해 보일 때 쓰십시오. 3D 토폴로지, 운영 장면, 모델 뷰어입니다.
- 2D 노드 그래프는 [Board](./board.md)이고, 임의의 DOM 위의 카메라는 [NodeCanvas](./node-canvas.md)이며, 호스트가 소유한 렌더러를 위한 평범한 전체 bleed 캔버스는 [BlankCanvas](./blank-canvas.md)입니다.
- Rust 크레이트는 WASI 타깃입니다. 모든 산술과 표면(캔버스 슬롯, 레이블 레이어, 제어된 크롬)은 소유하지만, WebGL도, 장면도, 피킹도 없습니다. 두 번째 절이 그 분담입니다.

보드는 페이지 내 카드의 둥근 모서리를 스스로 갖습니다. 루트가 테마의 `--radius-lg`에서 반지름을 가져와 자기 레이어를 잘라내므로, 호스트가 둥근 프레임으로 감쌀 필요가 없습니다. 풀 블리드로 쓸 때는 보드(Vue)나 조상 요소에 `--hk-surface-radius: 0`을 설정합니다. Rust 형태에는 style prop이 없으므로 호스트 클래스나 래퍼를 통해 전달합니다.

## 임포트

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

Rust 컴포넌트는 크레이트 루트의 평범한 함수 `Board3D(Board3DProps { … })`이고 값 타입도 함께 있습니다. 기본값이 없고 `Option`이 아니어서 필수인 prop이 둘 있습니다. `minimap_slot`(`Element`로, 도크에 마운트됩니다)과 `children`(오버레이 레이어)입니다. 둘 중 하나라도 빠뜨리면 컴파일 오류라서, 미니맵이 없는 보드도 무언가를 넘깁니다. 빈 프래그먼트나 한 줄 플레이스홀더입니다.

Vue 쪽의 두 내보내기는 prop이 아니라 레이어 번호입니다. `BOARD3D_MAIN_LAYER`와 `BOARD3D_HELPERS_LAYER`는 보드 자체가 쓰는 렌더 레이어로, 호스트 자체의 헬퍼 객체가 같은 계층화에 참여할 수 있도록 내보냅니다.

## 표면, 카메라와 양쪽

Vue는 마운트 시 `THREE.WebGLRenderer`, `PerspectiveCamera`, `OrbitControls`를 만들고 프레임 루프를 돌리며, 등록된 객체에 대해 레이캐스트로 피킹하고, GPU 생명주기 전체를 소유합니다. `fov`, `initialPosition`, `initialTarget`, `minDistance`, `maxDistance`, `enablePan`, `transparentBackground`는 **마운트 후 정적**입니다. 카메라는 한 번 만들어지므로, 그중 무엇이든 바꾸려면 다시 마운트해야 합니다.

`[D]` Rust 미러에는 그런 것이 하나도 없습니다. 그 캔버스는 **슬롯**입니다. 호스트가 `canvas_id`로 요소를 얻고, 자체 컨텍스트를 열고, 장면과 콘텐츠와 레이캐스트를 유지합니다. 그 대신 미러는 모든 결정을 순수 함수로 내보냅니다. `board3d_resolved_pose`(두 클램프 모두 적용), `board3d_orbit_window`와 `board3d_orbit_elevation_window`(정규화된 창), 비행 포즈(`board3d_fly_pose`, `board3d_focus_pose`, `board3d_frame_pose`, `board3d_topdown_pose`), 피크 변환(`board3d_pointer_ndc`), 클리핑 공식(`board3d_clipping_planes`)입니다. 따라서 호스트가 Vue의 카메라를 바이트 단위로 재현합니다.

`ready`가 미니맵 도크를 게이트하고, `failed`는 표면을 대체 슬롯(또는 현지화된 안내)으로 바꾸며, `error`는 호스트가 잡은 메시지를 담습니다. Vue의 `ready(engine)` emit과 `error` emit에는 직접적인 대응물이 없습니다. 넘겨 줄 엔진 핸들이 없기 때문입니다.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 궤도 창, 레이블과 오버레이

카메라의 거리 창은 `minDistance` / `maxDistance`(기본값 2 … 600)이고, 뒤집힌 창은 정규화됩니다. 고도 창은 장면의 `+Y` 축에서 잰 도 단위의 `minPolarAngle` / `maxPolarAngle`이며, 기본값은 0…180°의 구 전체입니다. **같은 값을 주면 고도가 고정되어 방위각이 유일한 궤도 축으로 남습니다**. 지구본 선택기에 필요한 턴테이블이며, 뒤집힌 창도 같은 방식으로 정규화됩니다. 보드가 `interactive`가 아닌 동안에는 Rust 쪽에서 두 창이 전체 범위로 풀립니다. 외부에서 구동되는 카메라와 다투어서는 결코 안 되기 때문입니다.

레이블은 월드에 고정된 칩입니다. 호스트가 `label` 요소와 `labelOffset`으로 객체를 등록하고, 보드는 id마다 `CSS2DObject`를 유지하므로 다시 등록하면 칩이 쌓이는 대신 교체됩니다. Rust 쪽의 레이블은 데이터로 도착하고(`Board3dLabel { id, text, anchor, offset, class }`) 같은 수학으로 투영되며, 앵커가 절두체를 벗어난 칩은 제거되지 않고 `display:none`을 취합니다.

오버레이 레이어는 기본 슬롯입니다. 캔버스 위에 놓이는 페이지 자체의 크롬이고, 시트가 자식들이 포인터 이벤트에 다시 참여하게 합니다. `[D]` Rust 도크는 클래스 없는 평범한 컨테이너로, 호스트의 미니맵 내용을 마운트하고 아무것도 더하지 않습니다. Vue의 `HkMinimap3D` 루트가 이미 `hk-minimap hk-minimap3d` 클래스를 지니고 있어서, 같은 클래스를 쓴 래퍼는 Vue가 결코 만들지 않는 DOM을 만들 것이기 때문입니다.

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## 피킹, 호버와 미니맵 도크

Vue가 피킹을 소유합니다. `lastHover`를 유지하고, 호버와 클릭에서 레이캐스트하며, 4px 맨해튼 누름-놓기 여유를 적용해 붙잡기가 클릭이 되지 않게 하고, 등록된 id와 함께 `objectClick` / `objectHover`를 발생시킵니다. 붙잡기는 진행 중인 카메라 비행을 취소합니다.

`[D]` Rust 미러는 레이캐스트할 수 없으므로 대신 **탐침**을 발생시킵니다. `on_pick`은 `Board3dPointerPick { client_x, client_y, ndc }`를 담고, `ndc`는 호스트가 `canvas_rect`를 공급했을 때만 있습니다(Vue는 바운딩 사각형을 실시간으로 읽습니다). `on_pointer_move`와 `on_pointer_leave`는 같은 종류의 사실을 담고, `on_label_click`은 칩 활성화를 보고합니다. 호스트의 id에 대한 자식→루트 해석은 `board3d_pick_resolve`입니다. 이 모든 것은 **마우스 패밀리**(`mousedown` / `mouseup` / `mousemove`, 상수 포인터 id)에 묶여 있어서, 터치 스크린은 `mousemove` 시퀀스를 만들지 못하고 터치 궤도 회전은 쓸 수 없습니다. 캔버스 밖으로 드래그한 누름은 놓기를 잃는데, 루트 자체의 `mouseup`이 그것을 취소합니다.

미니맵은 오른쪽 아래에 도킹되고 보드가 준비되면 [Minimap3D](./minimap-3d.md)를 마운트합니다. `minimapCollapsible`은 접기 편의를 주고, `minimapDefaultCollapsed`는 접힌 채로 마운트하며(그러면 렌더러가 처음 펼칠 때 지연 초기화되므로, 마운트 시 접혀 있는 지도는 GL 표면을 결코 만들지 않습니다), `minimapDefaultMode`는 입체 지도나 내비게이션 볼을 고릅니다. `[D]` Rust 쪽에서 그 셋은 호스트가 자체 미니맵 내용으로 전달하는 구성이며, `minimap_collapsible`, `minimap_default_collapsed`, `minimap_default_mode`는 어떤 DOM 속성에도 도달하지 않습니다.

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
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
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**속성** — `Board3D`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## 접근성

- 보드는 양쪽 모두 **role도, 접근 가능한 이름도, tabindex도 없는** 시각적 표면입니다. 즉 `<canvas>`를 담은 `div`입니다. 스크린 리더 사용자는 레이블 칩에 텍스트로 닿지만 3D 장면이 있다는 낭독은 받지 못하고, 키보드 사용자는 여기에 포커스할 수 없습니다.
- 레이블 칩이 접근 가능한 내용입니다. Vue는 호스트 자체의 요소를 붙이므로(따라서 호스트가 의미론을 정합니다) Rust 미러는 `text`를 호스트의 `class`를 담은 `div`로 투영합니다. 등록된 요소에 진짜 텍스트를 주고, 편의 요소라면 진짜 role을 주십시오. 보드는 `hk-board3d-label`만 더합니다.
- 모든 카메라 상호작용(궤도, 줌, 팬, 피킹)은 양쪽 모두 포인터 전용이고, Rust 쪽은 게다가 마우스 패밀리 전용이라 터치나 키보드 사용자는 카메라에 갈 길이 없습니다. 그런 길이 필요한 호스트는 오버레이 슬롯에 자체 컨트롤을 렌더링해야 합니다.
- 대체 안내("3D is unavailable on this device")는 `div` 안의 일반 텍스트이고 라이브 영역이 아니므로, 마운트 후 `failed`를 뒤집는 호스트는 그 변화를 스스로 낭독해야 합니다.
- 미니맵도 포인터 도구입니다. 버튼에는 접근 가능한 이름이 있지만, 개요를 팬하고 내비게이션 볼을 드래그하는 것은 드래그 제스처입니다. [Minimap3D](./minimap-3d.md)를 참고하십시오.
- Vue의 테마 동기화는 문서 요소의 `MutationObserver`로 일어나므로 호스트가 아무것도 하지 않아도 장면이 라이트/다크 전환을 따라갑니다. Rust 쪽은 해석된 색을 호스트에서 받으며, 호스트 자체의 테마 리스너가 마땅히 있을 자리도 거기입니다.

## 관련 컴포넌트

- [Minimap3D](./minimap-3d.md) — 이 보드가 도킹하는 모서리 미니맵으로, 줌 바, 슬라이더 팝, 내비게이션 볼을 갖습니다.
