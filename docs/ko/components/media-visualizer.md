---
title: 미디어 시각화
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer 미디어 시각화

- 미디어 엘리먼트 ref를 넘기면 스스로 배선됩니다: WebAudio 소스는 엘리먼트당 한 번씩 지연 생성되고, 드로 루프는 별도 `requestAnimationFrame` 대신 hikari의 공유 프레임 버스에 올라탑니다.
- 플레이어가 의도된 호스트입니다. 호스트가 `<audio>` 엘리먼트를 소유하면서 트랜스포트 없이 시각만 원한다면 단독으로 마운트하십시오 — [MediaControlBar](./media-control-bar.md)는 그 경우를 위한 별도의 크롬입니다.
- 고정된 파형 이미지는 이 컴포넌트가 아닙니다: 이것은 실시간 분석기이며, 재생 중인 것이 없을 때는 할 말이 없습니다.

## 임포트

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue에서는 prop이 하나 필요합니다: `mediaRef` — 엘리먼트가 아니라 `Ref<HTMLMediaElement | null>`입니다. Rust 형태는 평범한 함수 `MediaVisualizer(MediaVisualizerProps { … })`이며, 유일한 데이터 prop은 주파수 빈마다 1바이트인 `levels: Vec<u8>`입니다.

## 캔버스와 분석기

Vue에서 컴포넌트는 `<canvas class="hk-media-visualizer">` 하나를 렌더링합니다. 엘리먼트의 `play` 이벤트에서 `AudioContext`, `fftSize = 128`인 `AnalyserNode`, 주어진 엘리먼트로부터의 `MediaElementAudioSourceNode`를 생성(또는 재사용)하고, 일시 중단된 컨텍스트를 재개하며, 백킹 스토어를 `clientWidth * 2`로 잡고 `fillRect`로 칠합니다: 빈마다 막대 하나, 높이는 `v * h * 0.85`, 색상(hue)은 `200`에서 `280`까지 스윕하며, 막대 사이에는 1 디바이스 픽셀의 간격을 둡니다. `pause`와 `ended`에서는 루프를 멈추고, 언마운트 시에는 소스와 분석기를 분리하고 컨텍스트를 닫습니다.

그 체인의 어떤 실패든 — `AudioContext`가 없음, 재개를 거부하는 컨텍스트, 분석기 생성이 예외를 던짐 — 삼켜지고 컴포넌트는 그저 아무것도 그리지 않습니다. 시각화가 재생을 깨뜨리는 일은 결코 허용되지 않습니다.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` Rust 미러는 캔버스를 재현할 수 없습니다: 호스트 스택에는 `AudioContext`도, 분석기도, 2D 컨텍스트도 없고, 그쪽 컴포넌트는 프레임 구독을 소유할 수 없습니다. 따라서 분석기와 루프는 호스트 측에 남고, 미러는 **바이트 프레임**을 제어 prop으로 받습니다 — `getByteFrequencyData`가 드로 루프에 넘겼을 바로 그 값입니다. 각 빈은 `fillRect`가 쓰던 것과 같은 기하를 지닌 절대 위치 `div[data-el="bar"]`가 되며, 시트의 둥근 모서리가 여전히 막대를 클립하도록 박스에는 인라인으로 `position: relative; overflow: hidden`이 적용됩니다.

## 프레임, 빈, 정지 상태

`levels`는 `frequencyBinCount` 바이트입니다 — 기본 `fftSize` 128에 대해 64이며, `media_visualizer_bin_count(128)`이 그 값을 반환하고 `MEDIA_VISUALIZER_FFT_SIZE`가 이를 명명합니다. 레벨 255는 박스 높이의 85%에 달하는 막대이고, 0은 기준선의 평평한 막대이며, 색상(hue)은 빈의 인덱스에만 의존하므로 스윕은 모든 프레임에서 같은 모양을 가집니다.

비어 있는 `levels`는 정지 상태입니다: 박스가 막대 없이 렌더링되며, Vue에서 지운 캔버스가 보여 주는 것과 같습니다.

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

첫 번째 박스는 실제 스펙트럼 같은 모양 — 상승, 평평한 상단, 하강 — 의 프레임이고, 두 번째는 그 옆의 정지 상태입니다. 둘 다 아무것도 실행하지 않습니다. 숫자가 입력의 전부입니다.

## 크기와 프레임 루프

Vue는 캔버스 자체의 기하를 소유합니다: 시작할 때마다 `clientWidth`를 측정해 백킹 스토어에 두 배로 잡으며, 덕분에 HiDPI 화면에서도 막대가 선명하게 유지됩니다. 또한 애니메이션 버스의 생명주기를 함께 타므로, 버스가 유휴 상태로 들어가면 이 드로 루프도 같이 멈춥니다 — 일시 정지되었거나 스크롤로 벗어난 플레이어는 비용을 들이지 않습니다. Rust 박스에는 백킹 스토어도 루프도 없으며, `fft_size`는 공개 상수와 빈 개수 헬퍼로만 남습니다.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
        }
    }
}
```

Vue에서는 각자 자기 엘리먼트에 바인딩된 두 개의 시각화, Rust에서는 각자 자기 프레임을 공급받는 두 개의 시각화입니다: 소스 노드는 **엘리먼트마다** 한 번만 생성되므로 한 페이지가 한 엘리먼트의 오디오를 두 번째 분석기로 재부모화하는 일은 없습니다. 시끄러운 프레임이 조용한 프레임 위에 놓이는 것은 호스트의 자체 샘플링이며, 미러는 프레임의 순수 함수입니다 — 호스트는 값만큼이나 샘플링 레이트도 소유합니다. **스냅샷 한계.** Rust 펜스는 프레임 하나의 정지 화면을 그립니다. 애니메이션도, 뒤에 있는 분석기도 없고, 스냅샷 안에서 핸들러를 실행하는 것도 없습니다 — 이는 빠진 기능이 아니라 계약입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**속성** — `MediaVisualizer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## 접근성

- 시각화는 두 형태 모두 장식입니다: Vue의 `<canvas>`는 텍스트 대체물도, role도, `aria-label`도 없고, 미러의 막대 박스는 빈 자식만 가진 평범한 `div`입니다. 스펙트럼에 관해 안내되는 것은 아무것도 없습니다. 스펙트럼의 어떤 것도 사용자가 할 수 있는 일을 바꾸지 않기 때문입니다.
- 상호작용 요소가 없습니다: 포커스도, Tab 정지점도, 포인터 대상도 없습니다. 막대를 볼 수 없는 사용자가 잃는 것은 스타일링일 뿐 정보가 아닙니다 — 경과 시간과 재생 상태는 [MediaControlBar](./media-control-bar.md)에 있습니다.
- 막대 간격은 시각적 여백만이 아니라 `calc(… - 1px)` 간격자로 두므로, 색상 스윕이 빈마다 한 가지 색으로 눌리는 강제 색상 설정이나 높은 배율에서도 차트가 읽힙니다.
- 감소된 모션 선호는 그려지는 내용에만 반영됩니다: 재생 중인 것이 없으면 박스는 비어 있고, 정지 프레임을 샘플링하는 호스트는 프레임 레이트로 다시 렌더링하는 것을 피해야 합니다. 끊임없이 다시 칠하는 장식 차트는 모션에 민감한 사용자에게 소음이기 때문입니다.

## 관련 컴포넌트

- [MediaPlayer](./media-player.md) — 오디오 재생을 위해 이 시각화를 자체 미디어 엘리먼트에 바인딩하는 셸입니다.
