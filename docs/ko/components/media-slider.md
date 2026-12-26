---
title: 미디어 슬라이더
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider 미디어 슬라이더

- 값이 시간축 위의 위치이거나 레벨이고, 시각적 문법이 플레이어와 일치해야 할 때 바로 사용하십시오: 서버 측 스트림 커서 위의 스크러버, 고정 비율로 표시하는 미리보기, 읽기 전용 채움 등입니다.
- 폼 레이블과 키보드 화살표를 갖춘 범용 숫자 슬라이더가 필요하면 라이브러리 자체 슬라이더를 쓰십시오. 이 트랙은 미디어용으로 조정되었습니다 — 레이블 행도, 눈금 표시도 없고, 12px 썸을 기준으로 한 레일 구조를 가집니다.
- 이 컴포넌트를 조합하는 바는 [MediaControlBar](./media-control-bar.md)이고, 오디오 플레이어 위에 놓이는 시각화는 [MediaVisualizer](./media-visualizer.md)입니다.

## 임포트

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue에서는 `ratio`가 필수이며, `ratioEnd`, `buffered`, `disabled`, `ariaLabel`, `size`는 선택 사항입니다. Rust 형태는 평범한 함수 `MediaSlider(MediaSliderProps { … })`이고, 여기서 `size`는 `MediaSliderSize::{Md, Sm}`(md가 기본값)이며 `ratio`는 모든 Rust prop이 인자 없이도 생성 가능해야 하므로 기본값이 `0.0`입니다.

## 레일과 두 개의 채움

그릴 수 있는 레일은 양 끝에서 썸 반경만큼 — 썸은 모든 크기에서 12px이므로 6px입니다 — 인라인 `--hk-media-slider-rail-inset` 변수를 통해 안쪽으로 들여 들어갑니다. 덕분에 0이나 1에 멈춘 썸이 레일 밖으로 걸치지 않고 레일의 끝단 **위에** 놓입니다. 채움과 버퍼도 양 끝이 레일의 둥근 끝단에 맞춰진 캡슐 모양입니다.

채움과 버퍼링 레인은 `calc(F% - Npx)`로, 썸은 `calc(F% ± Npx)`로 그립니다 — `inset + (100% - 2·inset)·f`를 선형으로 전개한 식으로, 레이아웃을 읽지 않고도 기하를 정확하게 유지합니다.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

위의 네 트랙은 양 끝과 내부 한 지점입니다: 버퍼링되면서 재생된 상태, 재생만 된 상태, 끝에 멈춘 상태, 시작에 멈춘 상태입니다. 렌더링 시점에는 아무것도 클램프하지 않습니다 — Vue는 `ratio * 100`%를 그대로 칠하고 클램프는 포인터 경로와 소유 플레이어에 맡기므로, `0..1`을 벗어난 ratio는 이 컴포넌트가 아니라 호출 지점에서 바로잡아야 합니다.

## 크기, 비활성화와 접근 가능한 값

`size`는 `"md"`(탐색 바의 높이) 또는 `"sm"`(볼륨 래더)이며, 루트에 `data-size`로 적용되고 나머지는 시트가 처리합니다. `disabled`는 `is-disabled`를 추가하고 모든 포인터 핸들러를 무력화합니다. `ariaLabel`은 트랙의 이름을 지정하며 — 바가 “Seek” 또는 “Volume”을 넘깁니다 — 값은 항상 백분율로 노출됩니다: `aria-valuenow`는 `aria-valuemin="0"`과 `aria-valuemax="100"` 사이에서 `Math.round(ratio * 100)`입니다.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` Rust 트랙에는 Vue에 없는 prop이 하나 더 있습니다: `instance_key`는 드래그를 모듈 수준 집합에 등록하여 한 페이지의 두 슬라이더가 절대 드래그를 공유하지 않게 합니다 — 탐색 드래그가 볼륨 바 위로 지나가면서 볼륨 ratio를 발생시켜서는 안 됩니다. Vue는 각 인스턴스가 클로저 안에 자체 플래그를 두므로 이것이 필요하지 않습니다.

## 드래그와 포인터가 갈 수 있는 곳

Vue는 누를 때 포인터를 캡처하고 `window`에서 `pointermove` / `pointerup` / `pointercancel`을 추적하므로, 트랙을 벗어난 드래그도 놓을 때까지 계속 값을 발생시킵니다. 미러는 해당 환경의 컴포넌트가 window 리스너를 소유할 수 없기 때문에 루트에 **마우스** 계열(`mousedown` / `mousemove` / `mouseup`)을 바인딩하며, 그 결과는 숨기지 않고 명시합니다: 트랙을 벗어난 드래그는 포인터가 돌아올 때까지 값을 발생시키지 않고, 트랙 밖에서의 놓기는 버튼 상태로 복구하며(`buttons == 0`이면 드래그 종료), 터치스크린은 `mousemove` 시퀀스를 만들지 않으므로 **터치 드래그는 불가능**합니다 — 탭은 여전히 탐색을 수행합니다.

결과 ratio는 엘리먼트 폭의 비율이 아니라 측정된 레일로부터 계산합니다: Vue의 `ratioFrom(clientX)`, Rust의 `media_slider_ratio_from_pointer`가 그렇고, 둘 다 `0..1`로 클램프하며, 측정할 수 없을 만큼 얇은 레일에서는 위치를 지어내지 않고 아무것도 돌려주지 않습니다.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio`는 누르는 순간과 그 뒤 드래그하는 동안 계속 발생하므로, 호스트가 실시간으로 스크럽할 수 있습니다. `ratio`는 두 형태 모두 제어식입니다: 슬라이더는 자기 채움을 절대 직접 움직이지 않고 ratio를 보고하며 호스트가 이를 다시 씁니다 — 위 Rust 페어의 `on_update_ratio`가 곧 상호작용 계약 전체인 이유이기도 합니다.

**스냅샷 한계.** Rust 펜스는 넘겨받은 ratio의 정지 화면을 그리고 아무것도 실행하지 않습니다. 위 페어의 `on_update_ratio` 클로저는 절대 호출되지 않으며, 스냅샷은 진행 중인 드래그를 보여 줄 수 없습니다.

## 범위 형태: 구간을 감싸는 두 손잡이

`ratioEnd` 를 넘기면 트랙이 범위가 됩니다. 연한 선택 띠가 채움을 대신하고 `ratio` 와 `ratioEnd` 위치에 포커스 가능한 손잡이(“시작” / “끝”) 두 개가 나타납니다. 손잡이를 드래그해도 반대쪽을 넘지 않습니다. 시작은 끝에서, 끝은 시작에서 멈춥니다. 트랙을 누르면 가까운 쪽 끝을 잡습니다. 방향키는 포커스된 끝을 5%(Shift 는 1%) 움직입니다. `ratioEnd` 를 넘기지 않으면 위의 단일 손잡이 계약은 그대로입니다.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

미디어 구간(주석이 붙은 `from–to`)이 이 형태에 올라탑니다. 두 끝이 읽는 시계는 [MediaPlayer](./media-player.md) 가 노출합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**속성** — `MediaSlider`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## 접근성

- 단일 트랙의 루트는 `role="slider"`에 `aria-valuemin="0"`, `aria-valuemax="100"`을 가지고, `aria-valuenow`는 ratio에서 도출하며, `ariaLabel`이 넘어오면 그 값으로 이름 붙고 그렇지 않으면 이름이 없습니다 — 항상 레이블을 넘기십시오. 범위 형태의 루트는 `role="group"`이고 값은 두 손잡이에 있습니다.
- 단일 트랙의 `tabindex`는 `-1`입니다: 트랙은 포인터 표면이며 Tab 정지점이 **아니고**, 화살표 키 스텝도 없습니다. 범위 형태에서는 두 손잡이가 Tab 정지점(`tabindex="0"`, `role="slider"`)이 되어 화살표 키를 받습니다. 단 `disabled`이면 둘 다 정지점이 아닙니다. 키보드 사용자는 그 외에는 소유 바의 버튼이나 호스트 자체 컨트롤로 같은 의도에 다다릅니다.
- `disabled`는 `is-disabled` 클래스와 무력화된 핸들러로 표현됩니다. `div`에는 네이티브 비활성 상태가 없고 컴포넌트가 `aria-disabled`도 설정하지 않으므로, 스크린 리더는 트랙을 활성 상태로 읽습니다 — 트랙을 비활성화하는 호스트는 그 옆에서 이유를 함께 설명해야 합니다.
- 버퍼링 레인은 장식입니다: 텍스트도, role도, 접근 가능한 이름도 없으므로 스크린 리더는 재생 위치만 듣습니다 — 그것이 바로 사용자가 제어하는 위치입니다.
- 단일 트랙의 썸은 시트가 그리는 장식입니다 — role도 이름도 값도 없으며 그것들은 트랙에 있습니다. 사용자가 듣는 값은 `aria-valuenow` 백분율이지 픽셀 기하가 아닙니다. 범위 형태에서는 두 손잡이가 각자의 이름과 값을 가진 실제 `role="slider"` 컨트롤입니다.

## 관련 컴포넌트

- [MediaControlBar](./media-control-bar.md) — 이 트랙을 탐색 바와 볼륨 래더로 두 번 마운트하는 트랜스포트입니다.
