---
title: 미디어 플레이어
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer 미디어 플레이어

- 전송 컨트롤은 [MediaControlBar](./media-control-bar.md)입니다 — 재생, 탐색, 시간, 음소거, 속도, 그리고 (비디오만) 전체 화면;
- 그 아래의 트랙은 탐색 슬롯과 볼륨 슬롯 모두 [MediaSlider](./media-slider.md)입니다;
- 오디오 시각화는 [MediaVisualizer](./media-visualizer.md)이며, `type="audio"`일 때 요소 위에 마운트되고 비디오에서는 어디에도 없습니다.

- 페이지가 미디어를 재생해야 하고 브라우저 자체 컨트롤 대신 패밀리의 전송 컨트롤을 원할 때 사용하십시오.
- 표면이 "무언가 재생"이 아니라 "트랙 보여 주기"라면 그것은 평범한 카드이고 이 컴포넌트가 아닙니다; 표면이 이미지라면 [HkImageViewer](./image-viewer.md)의 일입니다.
- 플레이어는 의도적으로 작습니다: 상호작용하는 모든 것이 바와 슬라이더에 있으므로, 한 조각을 바꾼다고 셸을 다시 쓸 필요가 없습니다.

## 임포트

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue는 `src`와 `type`을 요구하며 `poster`는 선택 사항입니다. `type`은 `"video" | "audio"`이고, `MEDIA_RATES`는 속도 버튼이 순환하는 내보낸 `[0.5, 1, 1.25, 1.5, 2]` 프리셋 목록입니다. Rust 형태는 평범한 함수로 `MediaPlayer(MediaPlayerProps { … })`이며, 여기서 `type`은 `kind: MediaPlayerKind::{Audio, Video}`입니다.

## 두 셸과 요소

`type`이 셸을 결정합니다. `"video"`는 `poster`가 있는 `<video>`를 렌더링하고(클릭하면 재생이 토글됩니다) 바에 전체 화면 동사를 보여 줍니다; `"audio"`는 맨 `<audio>` 위에 시각화를 렌더링하고 전체 화면 버튼을 숨깁니다. 전체 화면은 비디오의 동사이기 때문입니다. 루트는 `hk-media-player`와 `--audio` / `--video` 수정자를 지니고, 요소가 전체 화면인 동안은 `is-fullscreen`을 지닙니다.

셸은 요소 자체의 `timeupdate`, `durationchange`, `loadedmetadata`, `volumechange`, `play`, `pause`, `ended` 이벤트를 구독하고 언마운트 시 전부 해제하므로, 반응형 상태(`playing`, `current`, `duration`, `buffered`, `volume`, `muted`)는 항상 추측이 아니라 요소의 진실입니다.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` Rust는 셸만 렌더링합니다 — 호스트 스택에는 미디어 요소가 없으므로 그곳에서 만들거나 구동할 수 있는 것이 없습니다. 요소와 재생은 호스트가 소유하고 상태를 공급합니다; `src`와 `poster`는 그 호스트 요소를 위해 실려 있을 뿐 **렌더링되지 않습니다**. `kind: Video`일 때 호스트는 `stage` 슬롯을 통해 자체 플레이어 표면을 마운트하며, 이는 Vue의 `<video>`가 차지하는 같은 `div.hk-media-player-video` 자리에 놓입니다. 전체 화면도 마찬가지로 호스트 측입니다: `is_fullscreen`은 prop이고 `on_toggle_fullscreen`은 호스트에게 이를 수행해 달라고 요청합니다.

## 재생 상태와 도출된 숫자

바는 원시 상태를 받지 않습니다; 셸이 계산한 두 개의 도출된 백분율을 받습니다: `progress = current / duration * 100`과 `bufferedPct = buffered / duration * 100`이며, 길이가 0이거나 알 수 없으면 둘 다 0입니다. Rust 미러는 이 계산된 값들을 `media_player_progress_pct`와 `media_player_buffered_pct`로 내보내며, 의도적인 차이가 하나 있습니다: 이들은 `0..=100`으로 클램프합니다. 제어된 `current`는 호스트가 아직 다시 읽지 않은 길이를 넘어서 도착할 수 있지만, 요소 자체의 `timeupdate`는 그럴 수 없기 때문입니다.

`volume`은 쓸 때 `0..1`로 클램프되고, 볼륨이 0이면 **음소거입니다**: `setVolume`이 `muted`를 `val === 0`으로 고정합니다. `rate`는 `MEDIA_RATES`에서 오고, `rateIdx`는 1에서 시작하므로 초기 속도는 `1x`입니다; 속도 버튼은 목록 길이로 나눈 나머지로 순환합니다.

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

위의 오디오 카드는 반쯤 재생되고 음소거된 1.25× 트랙입니다 — 실제 `volumechange` + `timeupdate` 쌍이 넘겨줄 상태입니다. `MEDIA_PLAYER_RATES`는 같은 프리셋 목록의 Rust 표기입니다.

## 의도를 되돌려 배선하기

셸은 자신의 의도를 로컬에서 수행합니다: 요소를 재생하고 일시 정지하며, `currentTime`을 써서 탐색하고, 볼륨과 속도를 요소에 적용하고, 루트에서 전체 화면을 토글합니다. 바의 여섯 이벤트는 그 로컬 핸들러들에 곧바로 연결되며, 플레이어 자체는 emit을 선언하지 않습니다 — 재생에 반응해야 하는 호스트는 이 컴포넌트가 아니라 자체 ref로 닿을 수 있는 요소를 관찰하십시오.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```

Rust 쌍은 제어된 계약을 보여 줍니다: Vue가 로컬에서 수행하는 모든 의도가 여기서는 콜백입니다(`on_toggle_play`, `on_seek`, `on_set_volume`, `on_toggle_mute`, `on_cycle_rate`, `on_toggle_fullscreen`), 그리고 일은 호스트가 합니다. `duration`보다 낮은 제어된 `current`와 채워진 `buffered`가 있어야 탐색 바가 재생된 채움과 버퍼 레인을 동시에 보여 줍니다; 스냅샷은 주어진 핸들러를 어느 것도 실행하지 않습니다.

**스냅샷 한계.** Rust 펜스는 정지된 한 프레임을 렌더링합니다: 전송 컨트롤은 prop이 지닌 숫자를 보여 주고(`0:42 / 3:00`), `duration`이 0이면 탐색 바가 비활성화되며, 그 뒤에 미디어 요소는 존재하지 않습니다. 그것이 의도된 계약입니다 — 미러는 prop의 순수 함수입니다 — 망가진 미리보기가 아닙니다.

## 노출되는 시계·시크·프레임 캡처

인스턴스는 구간 / 프레임 주석의 기반이 되는 면을 노출합니다.

- `currentTime` 과 `duration`——라이브 시계(초)；
- `seekTo(time)`——절대 시크. 길이로 클램프됩니다；
- `captureFrame()`——동영상만: 현재 프레임을 요소의 고유 크기로 canvas 에 그려 PNG blob 을 반환합니다(프레임 주석이 그려지는 “원본”). 오디오는 그릴 것이 없어 `null` 을 반환합니다. CORS 없는 교차 출처 동영상은 canvas 를 오염시켜 promise 가 브라우저의 SecurityError 로 **거부**됩니다——잡아 주세요.
- `media` 와 `playing` —— 원본 미디어 요소(패밀리가 감싸지 않는 부분용)와 실시간 재생 상태.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

프레임 주석에 원본 `<video>` 는 필요 없습니다. 플레이어가 이미지를 건네고 구간은 [MediaSlider](./media-slider.md) 의 범위 형태에 올라탑니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**속성** — `MediaPlayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## 접근성

- 모든 전송 컨트롤은 네이티브 `<button>`입니다: 재생/일시 정지와 음소거 버튼은 상태에 따라 바뀌는 현지화된 `aria-label`("Play" / "Pause", "Mute" / "Unmute")을 지니고, 글리프는 장식입니다 — 레이블이 곧 이름 전부입니다.
- 두 트랙 모두 `role="slider"`에 `aria-valuemin="0"`, `aria-valuemax="100"`, 비율에서 설정된 `aria-valuenow`, `aria-label`("Seek", "Volume")을 지닙니다. 이들은 `tabindex="-1"`로 렌더링되므로 Tab 순서에 **없습니다**: 드래그는 포인터나 터치 제스처이고, 키보드 사용자는 화살표 키로 스크러빙할 수 없습니다. 키보드 탐색이 필요한 호스트는 자체 컨트롤에서 요소를 구동해야 합니다.
- 탐색 트랙은 길이가 0이거나 바가 `disabled`일 때 스스로 비활성화되므로, 로드되지 않은 스트림은 스크러빙할 수 없습니다; 음소거 버튼이 반영하는 것은 네이티브 요소 자체의 볼륨과 음소거 상태입니다.
- 경과 시간 표시는 라이브 영역이 아닌 평문("0:42 / 3:00")입니다: 초가 흐를 때마다 스크린 리더가 퍼붓지 않도록 했고, 슬라이더의 `aria-valuenow`가 위치의 프로그래밍적 출처입니다.
- 오디오 시각화는 텍스트 대체물도 역할도 없는 `canvas`입니다; 사용자에게 필요한 정보를 담지 않으므로 접근성 트리에 없는 것이 옳습니다.
- 전체 화면 버튼은 `type="video"`에만 존재합니다 — 오디오 플레이어에는 알릴 전체 화면 동사가 없습니다.

## 관련 컴포넌트

- [MediaControlBar](./media-control-bar.md) — 이 셸이 두 셸 모두의 하단에 렌더링하는 전송 컨트롤입니다.
