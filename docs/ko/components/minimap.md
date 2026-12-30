---
title: 미니맵
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap 미니맵

- [ImageViewer](./image-viewer.md)에서는 세션 내내 캔버스 아래의 내비게이터이며, 사용자가 숨길 수 있도록 `collapsible` 입니다. 뷰어는 더 이상 맞춤 상태에서 툴바 전용 형태로 전환하지 않고(사용자 지시 2026-12-30), 툴바 전용 형태는 이제 호스트의 명시적 옵트인입니다.
- 같은 카메라 모델을 가진 어떤 표면 — 캔버스, 3D 장면, 보드 — 위에도 단독으로 마운트할 수 있으며, `zoom` / `panX` / `panY`를 공급하고 `zoomTo` / `reset` / `panDelta`를 처리합니다.
- `imageSrc`도, 박스도, `toolbarOnly`도 없으면 아무것도 렌더링하지 않습니다. 말할 것이 없는 지도는 그리지 않습니다.

## 임포트

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

Rust 형태는 평범한 함수 `Minimap(MinimapProps { … })`입니다. Vue에서 박스 타입은 `{ id, bounds: { x, y, w, h }, color }`이고, Rust에서는 같은 형태가 `MinimapBox { id, bounds: MinimapRect, … }`이며, 중심점은 `Option<MinimapPoint>`입니다. `content_bounds`와 줌 거버넌스 모두 기본값을 가지므로, 빈 컴포넌트 블록도 쓸 만한 툴바를 렌더링합니다.

## 지도, 박스, 뷰포트 사각형

그려지는 지도는 고정된 200×110 viewBox입니다. 지도가 보여 주는 세계 사각형은 콘텐츠를 축마다 `max(content * 0.5, viewport * 0.3)`만큼의 오버팬으로 부풀린 영역이며, `min(sx, sy)`로 맞추고 짧은 축에 중심을 둡니다 — 이 오버팬 덕분에 뷰포트 사각형이 지도 밖으로 나가지 않고 콘텐츠 가장자리를 넘어갈 수 있습니다. `overpan`은 이 부풀림을 콘텐츠 범위에 대한 비율로 나타낸 것입니다. 기본값은 `0.5`이고, `0`은 콘텐츠만 보여 주는데, 이것이 바로 이미지 내비게이터가 원하는 것입니다(뷰포트 사각형이 이미지를 벗어날 수 없으므로, 이미지는 카드의 4분의 1이 아니라 카드 전체를 채웁니다); 뷰포트 쪽 하한은 이 비율에 따라 늘고 줄어듭니다—— 뷰포트의 60%에 `overpan`을 곱한 값이며 기본값에서는 30%입니다. 각 박스는 자기 색의 28% 불투명도 둥근 사각형이고, 중심점은 드롭 섀도가 있는 작은 채워진 원이며, 뷰포트는 85% 불투명도의 점선이고 채우지 않은 사각형으로, 카메라에서 도출합니다(`left = -panX / zoom` 후 투영).

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` Rust 지도는 `display: contents` 호스트 위에서 `dangerous_inner_html`로 렌더링되는 하나의 신뢰된 마크업 문자열입니다. 호스트 스택은 HTML 네임스페이스에서 엘리먼트를 생성하므로 `rsx!`의 `svg { … }` 자식은 절대 그려지지 않기 때문입니다. 그 마크업에 들어가는 모든 사용자 문자열(`color`, `imageSrc`)은 속성 이스케이프되며, 숫자는 퍼센트 레이블에서 Rust의 `100.0`이 아니라 `100`을 유지하는 것과 같은 헬퍼로 포맷합니다.

## 이미지 배경과 툴바 전용 형태

`imageSrc`는 지도를 이미지 내비게이터로 바꿉니다: 그림이 `imageBounds`(없으면 `contentBounds`)를 채우고 박스가 그 위에 그려집니다. 뷰어가 쓰는 형태가 바로 이것이며, `imageSrc`가 설정되면 박스가 없어도 지도가 렌더링되는 이유이기도 합니다: 이미지 자체가 콘텐츠이기 때문입니다.

`toolbarOnly`는 지도를 버리고 줌 바를 유지합니다. 한 가지 상황을 위해 존재합니다: 뷰포트 사각형이 정지 상태에서 정보를 주지 못하지만 사용자에게 줌 컨트롤을 여전히 빚지고 있는 호스트입니다. 뷰어는 예전에는 맞춤 줌에서 이 형태를 택했지만, 2026-12-30부터는 대신 카드 전체를 상주시키고 `collapsible` 로 두므로, 이 형태는 이제 호스트의 명시적 선택입니다.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

위의 거버넌스는 30%–800% 카메라로, `MAX_ZOOM`이 8이고 맞춤 배율이 작은 뷰어가 필요로 하는 바로 그 범위입니다: 기본 범위는 5% 단계의 50%–200% 카메라이며, 더 넓은 네이티브 범위를 가진 호스트는 세 값을 모두 오버라이드합니다.

## 줌 바와 그 슬라이더

바는 세 좌석으로 나뉩니다. 인라인 시작 쪽에 리셋 버튼(prop이 허용할 때), 가운데에 퍼센트 레이블을 사이에 둔 ± 줌 쌍이 하나의 묶음으로, 인라인 끝 쪽에 접기 버튼(prop이 허용할 때)이 놓입니다. `zoomStepPercent`가 버튼의 단을 정하며 `[minZoomPercent, maxZoomPercent]`로 클램프되고, 버튼은 범위 끝에서 `canZoomIn` / `canZoomOut`을 통해 스스로 비활성화되는데, 호스트가 카메라 하한을 동적으로 계산할 때 이를 넘깁니다.

레이블은 바에서 위로 슬라이더 팝을 여는 버튼입니다. `zoomTo`는 `source`를 싣습니다: ± 버튼에 대해서는 `"step"`으로, 사용자가 방향성 있게 적용할 수 있는 **상대적** 한 단 요청이며, 팝에 대해서는 `"slider"`로, 사용자가 반드시 도달하고 절대 넘어서 밀어내지 않아야 하는 **절대** 목표입니다. 슬라이더 자체는 min/max로만 제한됩니다 — 버튼을 제어하는 끝점은 의도적으로 슬라이더를 제어하지 않으므로, 동적 하한을 가진 호스트는 자체 `zoomTo` 핸들러 안에서 클램프합니다.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue는 `zoomTo(percent, source)`를 발생시키고, 미러는 둘을 `MinimapZoomRequest { percent, source }` 하나로 합치며, source는 `MinimapZoomSource::{Step, Slider}`입니다. 슬라이더 팝은 Rust에서 **제어식**입니다(`slider_open` + `on_slider_open_change`). 크레이트에는 문서 수준 리스너 연결점이 없기 때문입니다: Vue는 팝이 열려 있는 동안 `document`에 캡처 단계 `pointerdown` / `keydown` 리스너를 설치하고, 레이블이 이를 토글하며, 실제 지도 드래그가 이를 닫습니다 — 미러는 토글과 드래그 닫기는 유지하지만 Escape와 바깥 클릭은 호스트에 맡깁니다.

접기는 Rust 쪽에서도 제어식입니다: Vue의 `collapsed`는 비제어 형태에서 `undefined`이며(컴포넌트가 플래그를 소유), 미러는 `collapsed`를 prop으로 받고 의도를 `on_collapsed_change`로 보고합니다. 접기는 Vue와 마찬가지로 팝도 닫습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

위의 두 번째 지도는 접힌 상태의 어포던스입니다: 카드가 있던 자리에 놓이는 작고 반투명한 지도 아이콘 버튼이며, 누르면 `on_collapsed_change`에 `false`를 보고하므로 호스트가 다시 펼칠 수 있습니다.

**스냅샷 한계.** Rust 펜스는 넘겨받은 상태의 정지 크롬 — 지도, 바, `slider_open`이 설정된 경우의 팝 — 을 렌더링하고 핸들러는 하나도 실행하지 않으므로, 스냅샷은 진행 중인 드래그나 호스트가 누름에 반응해 연 팝을 절대 보여 주지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**속성** — `Minimap`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## 접근성

- 줌 바는 네이티브 `<button>` 엘리먼트의 행이며, 각 버튼은 현지화된 `aria-label`로 명명됩니다(“Zoom out”, “Zoom in”, “Reset view”, “Hide minimap”). 글리프는 `aria-hidden` 장식입니다.
- 퍼센트 레이블은 `aria-haspopup="dialog"`와 `aria-expanded`를 가진 버튼이므로, 스크린 리더는 그것이 무언가를 열며 그 무언가가 열려 있는지 압니다. 팝의 슬라이더는 줌 레벨을 값으로 하는 일반 슬라이더입니다.
- 단 버튼은 범위 끝에서 스스로 비활성화됩니다 — 네이티브 `disabled`이므로 그 상태가 유지되는 동안 Tab 순서에서 빠집니다. 초기화 버튼은 제공되지 않을 때 비활성화되는 대신 아예 존재하지 않으며, 이것이 “초기화할 것이 없음”에 대한 정직한 형태입니다.
- 지도 자체는 장식입니다: `svg`에는 role도, 제목도, 텍스트 대체물도 없고, 그 안의 도형은 접근할 수 없습니다. 카메라의 실제 상태는 레이블의 퍼센트이며, 스크린 리더 사용자가 듣는 유일한 숫자는 그것입니다.
- 접힌 상태의 어포던스는 “Show minimap”으로 명명된 단일 버튼이며, 보이는 내용은 `aria-hidden`인 지도 글리프입니다 — 따라서 레이블이 이름 전체이고 글리프는 텍스트로 읽히지 않습니다.
- Rust 미러에서는 두 포인터 경로 모두 마우스 전용입니다: 카드가 `mousedown` / `mousemove` / `mouseup`을 바인딩하므로 터치는 드래그를 만들지 못하고, 카드를 벗어난 드래그는 포인터가 돌아올 때까지 값을 발생시키지 않습니다(카드 자체의 `mouseup`과 `buttons == 0` 가드가 여전히 종료시키기는 합니다). 줌 버튼이 양쪽 모두에서 키보드로 닿을 수 있는 경로이고, 팬은 호스트의 표면에 남습니다.

## 관련 컴포넌트

- [ImageViewer](./image-viewer.md) — 이 지도가 내비게이션하는 뷰어이며, 둘 다 전제하는 카메라 모델의 출처입니다.
