---
title: 이미지 뷰어
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer 이미지 뷰어

- 개요와 확대 크롬은 [Minimap](./minimap.md)이고, 이미지가 로드되자마자 캔버스 아래에 마운트되며 보기가 fit 상태에 있을 때는 개요 지도까지 표시되고, 줌 바에는 숨기기 버튼이 있으며 접힌 카드는 작은 지도 버튼으로 축소됩니다.
- 카메라 모델 자체(fit, 최소 확대, 팬 클램프, 커서)가 양쪽이 공유하는 계약이고, Rust 미러는 그것을 순수 함수로 내보냅니다.
- [HkImageLightbox](./image-lightbox.md)가 전체 화면 경우에 이 뷰어를 품고, [HkImagePreview](./image-preview.md)는 그것을 여는 타일입니다.

- 픽셀이 중요하고 컨테이너가 이미지보다 작을 때 쓰십시오: 스크린샷, 스캔, 도표, 살펴야 하는 사진.
- 레이아웃에 그냥 속하는 이미지는 `<img>`가 맞는 엘리먼트입니다. 뷰어는 확대와 팬으로 제 값을 합니다.
- 뷰어를 시작하는 데에는 측정, 제스처, 미니맵이 들어 갑니다. 썸네일 그리드가 셀마다 하나씩 마운트해서는 안 됩니다.

## 임포트

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue는 `src`가 필수이고 `alt`의 기본값은 `""`입니다. Rust 형태는 평범한 함수 `ImageViewer(ImageViewerProps { … })`이고, 대부분 미러와 달리 상태를 소유하지 않으므로 카메라 전체를 prop으로 받습니다.

## 카메라: fit, 확대, 팬

`fit = min(1, cw / iw, ch / ih)` — 절대 확대하지 않습니다 — 가 쉬는 확대도이자 확대 하한계이고 `MAX_ZOOM`(8)이 상한입니다. 팬은 뷰포트보다 커진 이미지가 바깥으로 벗어나지 않도록 클램프되고(`viewport - drawn`과 `0` 사이), 들어가는 이미지는 중앙 정렬됩니다. 쉬는 상태가 그 중앙 fit이고, 초기 fit/중앙 배치는 절대 애니메이션되지 않습니다: 변환 활주는 로드 발동 위치 잡기가 끝날 때까지 무효화되어 있습니다.

Vue 자체 제스처는 다음과 같습니다: 휠은 커서 위치를 중심으로 확대하고, 더블클릭은 fit과 `min(MAX_ZOOM, fit * 3)` 사이를 오가고, 드래그는 팬하며, 두 손가락 핑치는 중간지점 중심으로 확대합니다. 모두 같은 세 개의 카메라 숫자를 씁니다.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` 미러는 상태를 소유하지 않으므로 카메라를 prop으로 받습니다: `scale`은 `Option<f64>`이고 `None`(기본값)은 "Vue의 쉬는 카메라" — fit 확대도 — 를 의미하며, `Some(zoom)`은 명시적 요청으로 렌더 시에 `[fit, 8]`로 클램프됩니다. `loading`은 Vue의 `loaded`의 **반대**입니다. Rust prop은 첫 렌더에 대해 거짓말하지 않고 기본값을 `true`로 두지 못하기 때문입니다: `loading: true`(기본값)가 Vue의 초기 상태입니다. 뷰포트와 콘텐츠 박스도 prop이데, Vue는 `clientWidth`와 `naturalWidth`를 측정하지만 컴포넌트는 그 호스트에서 그렇게 할 수 없습니다. 양쪽 중 하나가 0이면 "알 수 없음"이고 `fit = 1`과 클램프하지 않은 팬으로 되돌아갑니다.

## 로딩, 커서, 회전

`<img>`는 즉시 마운트되고 자기 `load`가 발생하기 전까지 `.is-loading`을 가지며, 그 동안 스피너가 그 위를 덮습니다. 이미지 영역의 인라인 커서는 자동 계산되는 것이지 손으로 스타일하지 않습니다: fit에서 `zoom-in`, 확대된 상태에서 `grab`, 드래그 중에 `grabbing`입니다. `alt` 텍스트는 그대로 전달되므로 갤러리에 올린 뷰어는 그림마다 자기 설명을 얻습니다.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

Rust 쌍은 `setZoom` + `clampPan`과 같은 방식으로 카메라를 계산하므로, 프레임은 임의의 오프셋이 아니라 클램프된 모서리에 고정된 2배 보기를 보여 줍니다. `rotation_turns`는 Rust 쪽 확장입니다: `0`(기본값)은 Vue의 변환 문자열을 바이트 단위로 생성하고, 0이 아닌 사분의 자리 회전은 그려진 이미지**와** fit/팬 박스를 함께 회전시키는데, EXIF 태그가 붙은 사진이나 방향 전환에 필요한 것이 바로 그것입니다. Vue에는 회전 prop이 없습니다.

## 호스트 컨트롤과 미니맵

Vue에서는 이미지가 로드되면 캔버스 아래에 [Minimap](./minimap.md)을 렌더링하고 카메라와 콘텐츠 경계를 전달합니다. 카드는 세션 전체에 걸쳐 온전한 채로 유지됩니다 — fit에서도 개요 지도가 포함되며, 그 fit에서는 파선의 뷰포트 사각형이 단순히 썸네일 전체를 덮을 뿐입니다(사용자 지시 2026-12-30, 이전의 fit 시 툴바 전용 형태를 대체하는 것: 사용자는 내비게이터가 상주하기를 원했고 기본 접힘을 원하지 않았습니다) — 그리고 `collapsible` 이므로, 줌 바의 인라인 끝 좌석이 이를 숨기고, 접힌 상태는 이를 되돌리는 작은 지도 버튼입니다. 뷰어는 미니맵에 `overpan={0}`을 넘깁니다. 이미지 내비게이터는 이미지 밖의 공간을 결코 필요로 하지 않습니다—— 팬이 이미지에 묶여 있어 뷰포트 사각형이 이미지를 벗어날 수 없기 때문입니다—— 그리고 과거의 콘텐츠 절반 만큼의 오버팬이 없으면 썸네일은 200×110 카드의 4분의 1이 아니라 카드 전체를 채웁니다.

Rust 미러는 미니맵을 스스로 조합하지 않습니다 — 그 연결은 Vue 쪽이고, 상태 없는 컴포넌트가 추적할 수 없는 실시간 측정으로 컨테이너를 읽기 때문입니다 — 대신 `controls` 슬롯을 노출하므로 호스트가 원하는 네비게이터를 같은 자리에 마운트합니다. 호스트에 필요한 카메라 수학은 내보내집니다 — `image_viewer_wheel_scale`, `image_viewer_anchor_pan`, `image_viewer_double_click_target`, `image_viewer_transform` — 그래서 호스트가 제스처를 구현하고 숫자를 되돌려 줍니다.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

Rust 쌍은 **[Minimap](./minimap.md)** 미러를 `controls` 슬롯에 마운트하는데, Rust 쌍이 있는 유일한 네비게이터이며 Vue의 조합을 재현하려는 호스트가 할 일과 똑같습니다. `[D]` 포인터 처리는 알 필요가 있는 한 곳에서 다릅니다: 미러는 실제 `pointerdown` / `pointermove` / `pointerup` / `pointercancel` 체인을 바인딩하고 타입화된 이벤트를 전달하지만, 캔버스 **밖**에서의 놓음은 거기에 `pointerup`이 없어(컴포넌트 쪽 캐프처가 없음) `buttons == 0`을 보고하는 첫 `pointermove`에서 복구되며, 이는 호스트가 `dragging: true`를 유지할 때만 가능합니다 — 그 복구를 가능하게 하는 계약입니다.

**스냅샷 한계.** Rust 펜스는 받은 정적 카메라를 렌더링됩니다: `<img>`가 변환과 커서와 함께 존재하고, `loading: false`이면 스피너가 없으며, 스냅샷에서 제스처 핸들러는 절대 실행되지 않습니다.

## 오버레이: 이미지 공간에 그리기

`overlay` 슬롯은 호스트가**이미지 자체의 픽셀 좌표로** 그리는 곳입니다—— 선택 핸들, 획, 표시—— 카메라를 다시 구현할 필요가 없습니다. 래퍼는 `<img>` 와 **똑같은** 변환을 탑니다(하나의 계산된 문자열: 같은 팬, 같은 줌, 같은 무장된 글라이드). 슬롯이 그리는 모든 것은 모든 제스처를 거치며 주석 대상 픽셀을 따라갑니다. 슬롯은 `{ width, height, zoom }` 을 받습니다: 자연 크기가 좌표계이고 `zoom` 은 카메라 배율입니다—— 크롬을 `1 / zoom` 으로 크기 정하면 핸들과 획은 화면에서 일정하게 유지됩니다.

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

포인터 계약: 래퍼는 **포인터에 투명**합니다. 그려지지 않은 영역의 포인터는 이미지에 닿아 그대로 팬합니다. 슬롯 콘텐츠는 `pointer-events: auto` 로 옵트인하며, 옵트인한 콘텐츠에 내려온 포인터는**뷰어를 팬하지 않고 뷰어에 캡처되지도 않습니다**(콘텐츠가 영역을 되돌려주는 경우는 제외—— 아래 참고)—— 그 제스처는 소비자의 것입니다—— 휠 줌, 더블클릭 줌, 두 손가락 핀치는 어디서든 계속 동작합니다(획을 그리던 중인 소비자는 두 번째 `pointerdown` 을 보고 자기 획을 취소할 수 있습니다). 오버레이는 이미지가 로드된 뒤에만 마운트되고(치수 없는 좌표계는 존재하지 않습니다) `src` 가 바뀌면 새 이미지가 해결될 때까지 내려갑니다.

 래퍼는 옵트인된 포인터를 **캡처 단계** 에서 추적하므로 소비자는 자기 콘텐츠에서 전파를 멈출 수 있습니다—— 삼켜진 `pointerup` 이 고스트 핑거를 남기지 않습니다—— 그리고 소비자가 직접 잡아 놓아준 캡처는 그것 자신의 것입니다: 뷰어는 자기가 캡처하지 않은 포인터를 retire 하지 않습니다. 슬롯은 카메라가 렌더링될 때마다 다시 호출됩니다(팬 / 줌의 매 프레임마다 새 props 가 전달됨). 그러므로 그리기 상태는 슬롯 클로저가 아니라 자식 컴포넌트나 슬롯 밖에 두세요. 또한 획을 취소하는 소비자가 기다리는 두 번째 `pointerdown` 은 뷰어 컨테이너 이상에서 보이고, 손가락이 소비자 자신의 요소에 내려오면 그 요소에서도 보입니다. 이벤트 경로에 있지 않은 요소(손가락이 빗나간 슬롯 콘텐츠)에서는 보이지 않습니다.

옵트인한 콘텐츠는 영역을 **뷰어에게 되돌려줄** 수 있습니다: `data-hk-viewer-pan`을 가진 요소(또는 래퍼까지의 조상)입니다. 거기에 내려온 포인터는 이미지에 내려온 것과 똑같이 팬하고 캡처됩니다—— 손이 그것을 잡습니다—— 한편 소비자는 버블링하는 누름을 여전히 봅니다(그것으로 선택을 해제할 수 있습니다). 래퍼는 이미지 자신의 커서를 입고 있으므로(fit에서는 `zoom-in`, 줌 상태에서는 `grab`, 팬 중에는 `grabbing`) 커서를 상속받게 두는 슬롯 콘텐츠는 같은 표면으로 읽힙니다. [ImageAnnotator](./image-annotator.md)의 `select` 도구가 이런 방식으로 자기 빈 공간을 표시합니다.

`[D]` 오버레이는 Vue 전용입니다: Rust 미러에는 아직 대응하는 슬롯이 없으며, 미러의 `controls` 면은 미니맵의 자리이지 드로잉 레이어가 아닙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**속성** — `ImageViewer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## 접근성

- `<img>`는 `alt`를 그대로 가지므로 뷰어의 접근 가능한 내용은 호스트가 쓴 설명과 정확히 같습니다 — 빈 `alt`는 장식으로 만드는데, 이미지를 다른 곳에서 이름붙인 라이트박스 안에서는 그것이 맞는 선택입니다.
- 캔버스는 포커스를 받지 않고 제스처는 포인터 구동이므로 키보드 사용자는 팬이나 확대를 할 수 없습니다. 미니맵의 버튼([Minimap](./minimap.md))이 키보드로 도달 가능한 확대 경로이고, 키보드 팬이 필요한 호스트는 자체 컨트롤을 덧해야 합니다.
- 로딩 스피너에는 텍스트 레이블이 없습니다. 아직 픽셀이 없는 이미지를 알린다는 것이 정직한 상태이고, 오류도 별도 표면으로 렌더링되지 않습니다 — `error` 핸들러가 실패를 보고하고 무엇을 보여줄지는 호스트가 결정합니다.
- 계산된 커서는 시각적 어포던스일 뿐이므로 어느 것의 접근 가능한 이름이 되지 않습니다 — 스크린 리더가 읽는 것을 제스처가 바꾸지는 않습니다.
- 확대는 시각적으로 표현되고 미니맵의 백분율로도 표시되지만 캔버스 자체에는 `aria-valuenow`가 없으므로 스크린 리더 사용자는 이미지가 아니라 네비게이터의 레이블에서 확대 수준을 알게 됩니다.

## 관련 컴포넌트

- [Minimap](./minimap.md) — 이 뷰어가 캔버스 아래에 마운트하는 개요 및 확대 크롬이자, Rust 호스트가 스스로 슬롯에 넣을 수 있는 유일한 네비게이터입니다.
