---
title: 줌 툴바
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar 줌 툴바

`HkZoomToolbar`는 이미지나 장면 뷰어 위에 떠 있는 줌 묶음입니다. 축소 버튼, 백분율 리드아웃, 확대 버튼, 그리고 뷰가 안정 상태에서 벗어나 있을 때만 초기화 버튼이 나타납니다. props로 뷰어의 상태를 반영하고 이벤트로 의도를 전달하며, 스스로 줌을 수행하지 않습니다.

- 뷰어가 이미 줌 레벨을 소유하고 있고 사용자가 클릭할 크롬만 필요할 때 사용하십시오. 컴포넌트는 양쪽 모두 상태가 없으므로 카메라는 있어야 할 자리에 그대로 남습니다.
- Rust 미러인 `ZoomToolbar`는 이 컴포넌트의 일대일 미러이며(같은 클래스, 같은 세 의도, 같은 렌더 게이트), 자체 신호와 자체 `--hi-*` 토큰 계열, 다른 클래스 계열을 지닌 오래된 [ZoomControls](./zoom-controls.md)(양쪽 반쪽의 미러, `HkZoomControls` / `ZoomControls`)를 대체하도록 의도되었습니다.
- 자체 팬과 줌을 제공하는 전체 카메라 표면은 [NodeCanvas](./node-canvas.md)이고, 툴바는 그 위에 마운트하는 크롬입니다.

## 임포트

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

Vue에서 컴포넌트는 `Hk*` 이름으로만 내보내집니다. Rust에서 미러는 일반 함수 `ZoomToolbar(ZoomToolbarProps { … })`이고, `rsx!` 안에서는 요소 형태 `ZoomToolbar { … }`이며 모든 prop을 생략할 수 있습니다.

## 배율, 백분율, 렌더 게이트

`zoom`은 백분율이 아니라 **배율**입니다(`1`이 100%이고, 레이블은 `Math.round(zoom * 100)` 뒤에 `%`를 붙입니다). 뷰가 확대되지 않은 상태이면서 동시에 축소할 수도 없을 때 컴포넌트는 아무것도 렌더링하지 않습니다.

```text
if (!isZoomed && !canZoomOut) return null;
```

그 게이트가 툴바를 뷰어 위에 조건 없이 마운트할 수 있는 이유 전부입니다. 안정 상태, 즉 맞춤 상태이거나 끝까지 축소한 상태에서는 되돌릴 것이 없으므로 크롬이 사라지고 이미지가 표면 전체를 차지합니다.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

이 묶음은 시트에서 `position: absolute`(오른쪽 위, 표면의 간격 토큰만큼 인셋)이므로 위치 지정 조상이 필요합니다. `position: relative` 프레임이나 뷰어 자체의 캔버스 래퍼입니다. 페이지 body에 대해 마운트하면 대신 문서의 오른쪽 위 모서리에 고정됩니다.

## 세 버튼, 그 가드, 초기화 게이트

시트의 순서대로 버튼은 다음과 같습니다.

| 슬롯 | 글리프 | 클래스 | `disabled` 조건 |
| --- | --- | --- | --- |
| 축소 | 14px의 lucide `zoom-out` | `hk-zoom-btn` | `!canZoomOut` |
| 표시값 | — | `hk-zoom-label` | (컨트롤이 아님) |
| 확대 | 14px의 lucide `zoom-in` | `hk-zoom-btn` | `!canZoomIn` |
| 초기화 | 14px의 lucide `rotate-ccw` | `hk-zoom-btn hk-zoom-reset-btn` | 없음 — 렌더링되거나 아예 없음 |

`isZoomed`는 이중 역할을 합니다. 위의 컴포넌트 게이트의 한쪽이면서 **동시에** 초기화 버튼 자체의 렌더 게이트입니다. 두 단계 버튼은 묶음이 있는 한 항상 존재하며, 제거되는 대신 비활성화되므로 묶음이 폭을 유지하고 사용자는 버튼이 사라지는 대신 한계에 도달했음을 봅니다. 초기화 버튼은 인라인 시작 테두리로 단계 버튼과 분리되므로, 축소 → 레이블 → 확대 → 초기화 순서가 스타일 선호가 아니라 고정입니다.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

첫 묶음은 천장에 있습니다. 확대가 회색이고 초기화가 존재합니다. 두 번째는 바닥입니다. 확대되지 않았지만 여전히 축소할 수 있으므로 축소가 회색이고 **초기화 버튼이 전혀 없는** 묶음이 렌더링됩니다. 두 묶음 모두 같은 프레임에 절대 배치되므로 프리뷰에서는 겹칩니다. 이는 쌓임 버그가 아니라 시트의 배치입니다.

## 레이블 반올림과 비유한 값

Vue는 `Math.round(zoom * 100)`으로 반올림하며, 이는 +∞ 쪽으로 **올림**입니다. `1.005`는 `101%`, `0.995`는 `100%`, `-0.004`는 `0%`로 읽히며 JavaScript는 결코 `-0`을 출력하지 않습니다. Rust 미러는 `f64::round`(동점을 0에서 먼 쪽으로 보내 정확히 `x.5`에서 어긋납니다) 대신 자체 `js_round`로 이를 재현하고, Vue에 답이 없는 경우를 하나 더합니다. 비유한 `zoom`(카메라 계산이 실패해 생긴 `NaN`)은 미러에서 `0`으로 해석되는데, JavaScript라면 `NaN%`를 출력합니다. 그 밖의 모든 값은 바이트 단위로 동일하게 렌더링됩니다.

미러는 세 `aria-label`에 같은 i18n 키를 씁니다(`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`, 영어 리터럴을 대체값으로). Vue는 같은 대체값으로 `hikari::zoomToolbar.*`를 읽으므로 영어 DOM은 양쪽이 동일합니다.

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## 상호작용

두 형태 모두 상태가 없습니다. 누를 때마다 의도를 발생시키고 아무것도 되쓰지 않습니다. `update:zoom`은 없습니다. 이벤트를 무시하는 호스트는 카메라는 움직이는데 레이블은 그대로 있는 것을 보게 되므로, 의도를 배선하는 것은 선택이 아니라 필수입니다.

Vue 이벤트는 `zoomIn`, `zoomOut`, `reset`이고 모두 페이로드가 없습니다. 호스트는 자체 배율을 옮기고 그것으로 `canZoomIn` / `canZoomOut` / `isZoomed`를 다시 계산해 다시 내려 보내야 합니다. 가드가 props이므로, 다시 계산하는 것을 잊은 호스트는 아무 일도 하지 않는 살아 있는 버튼이나 작동해야 하는데 죽은 버튼을 남깁니다. 컴포넌트는 가드를 결코 스스로 도출하지 않습니다.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

이 예제에 Rust 펜스가 없는 것은 의도적입니다. 미러의 유일한 상태가 props이므로, 대화형 샘플의 스냅샷은 첫 절과 같은 정지 프레임이 되었을 것입니다. Rust 호스트는 의도를 직접 작성합니다. 이벤트에서 새 배율을 읽고, 세 가드를 다시 도출하고, `zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed`로 다시 넘깁니다.

터치 경로도 같은 세 버튼입니다. 툴바 자체에는 제스처가 없고, 더블 탭도 롱 프레스도 없습니다. 휠과 핀치는 아래 뷰어의 것이라서 툴바에는 제스처 핸들러가 전혀 없습니다.

## Rust: 제어되는 카메라, 그리고 미러가 빠뜨린 것

미러는 props의 순수 함수입니다. `zoom`의 기본값은 `1.0`이고(Vue는 이를 필수로 표시하지만 Rust prop은 `Default`로 생성 가능해야 합니다), 세 가드의 기본값은 `false`이며, 세 의도는 `Option<EventHandler<MouseEvent>>` 타입의 `on_zoom_in` / `on_zoom_out` / `on_reset`입니다. 버튼은 `variant: ghost, size: sm`의 미러링된 `Button`이며, 이는 Vue가 `HButton`을 렌더링하는 것과 정확히 같습니다. 시트의 `.hk-zoom-btn.hk-btn` 규칙은 두 클래스 계열이 한 요소에 모두 붙을 때만 일치하므로, 손으로 만든 버튼 요소는 24×24 크기를 잃습니다.

소스 헤더가 문서화한 델타는 다음과 같습니다.

- **맞춤 컨트롤이 없습니다.** 표준 소스에는 의도가 정확히 셋(축소 / 확대 / 초기화)뿐입니다. "맞춤" 버튼도 사다리도 없습니다. 줌 레벨은 `zoom`을 공급하는 뷰어의 것이고, 컴포넌트 안의 유일한 레벨 연산은 백분율 레이블입니다. ±5% / ±15% 사다리는 미니맵 패밀리의 것이며 여기 것이 아닙니다.
- **글리프는 신뢰된 정적 마크업입니다.** 미러는 lucide의 경로 데이터를 자체 `display:contents` 호스트에 `dangerous_inner_html`로 마운트합니다(`rsx!`의 `svg {}` 자식은 HTML 네임스페이스로 생성되어 결코 칠해지지 않습니다). 각 래퍼는 lucide 자체의 `class="lucide lucide-{name}-icon lucide-{name}"`과 `aria-hidden="true"`를 지니므로, 버튼의 `aria-label`이 두 형태 모두에서 접근 가능한 이름으로 남습니다.
- **레이블은 i18n 키에서 옵니다.** Vue가 렌더 함수에 영어 리터럴을 하드코딩하는 자리에서 미러는 `components.hk.zoomToolbar.*`를 읽습니다. 대체값이 같은 단어이므로 영어 DOM은 동일하고 지역화된 빌드만 다릅니다.
- **`zoom`에 기본값이 있습니다.** Vue의 `required` 표시는 `Default`로 생성 가능한 props 구조체에서 Rust 등가물이 없으므로, 생략된 `zoom`은 빌드를 실패시키는 대신 `100%`를 렌더링합니다.

마지막 항목의 결과가 스냅샷 자체에 나타납니다. `zoom`은 **생략되었을 때** 픽셀을 바꾸는 면에서 호출 지점에서 두 형태가 유일하게 다른 prop이고, 버튼을 게이트하는 것은 가드입니다. 그러므로 네 가지를 모두 명시적으로 넘기면 두 프리뷰가 일치합니다.

스냅샷은 이벤트 핸들러를 결코 실행하지 않으므로, 위의 모든 예제에서 Rust 쪽은 정지 프레임입니다. 버튼은 `disabled` 속성을 지니거나 초기화 버튼이 없고, 누를 수 있는 것은 아무것도 없습니다.

*Rust 스냅샷 주석:* 카드는 미러가 내보내는 정적 HTML, 즉 상호작용 이전에 Vue가 렌더링하는 것을 속성 하나하나까지 보여 주며, 살아 있는 위젯이 아닙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**속성** — `ZoomToolbar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## 접근성

- 각 버튼의 접근 가능한 이름은 `aria-label`이며("Zoom out", "Zoom in", "Reset zoom"), 글리프는 `aria-hidden` 장식입니다. 글리프에서 낭독되는 것은 없으므로 레이블이 계약의 전부입니다.
- 백분율 리드아웃은 `user-select: none`인 평범한 span입니다. `role="status"`도 아니고 스스로 알리지도 않으므로, 새 레벨을 소리로 내야 하는 호스트는 직접 알려야 합니다. 조용히 바뀌는 리드아웃은 스크린 리더에게 보이지 않기 때문입니다.
- `disabled`는 한계에 있는 동안만 단계 버튼을 Tab 순서에서 제외합니다. 네이티브 비활성 버튼이므로 포커스 상실은 브라우저가 처리합니다. 초기화 버튼은 비활성화되지 않고 아예 없으며, 이는 "초기화할 것이 없다"에 맞는 올바른 형태입니다.
- 묶음은 `position: absolute`이고 자체 역할이 없으므로 툴바 랜드마크가 아니며 랜드마크 목록에 나타나지 않습니다. 뷰어를 그룹으로 탐색해야 한다면 뷰어 자체의 레이블링 안에 이것을 넣으십시오.
- 대비: 리드아웃은 85% 불투명도의 배경 흐림 표면 위에 흐린 잉크 토큰을 씁니다. 복잡한 사진 위에서는 흐림이 가독성을 유지해 줍니다. 배경 필터를 제거하는 호스트(미지원 브라우저)는 반투명 패널 위의 평범한 흐린 잉크를 얻게 됩니다.

## 관련 컴포넌트

- [ZoomControls](./zoom-controls.md) — 자체 신호와 토큰 계열을 지닌 오래된 줌 묶음이며, 양쪽 반쪽의 미러(`HkZoomControls` / `ZoomControls`)입니다. 새 표면에는 이 컴포넌트를 선호하십시오.
