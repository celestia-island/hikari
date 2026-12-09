---
title: 미디어 컨트롤 바
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar 미디어 컨트롤 바

- 호스트가 미디어 엘리먼트를 이미 소유하고 서펼의 크롬을 원할 때 마운트하십시오. 호스트가 아무것도 소유하기 싫을 때는 [MediaPlayer](./media-player.md)를 마운트하십시오.
- 서크와 볼륨 트랙은 둘 다 [MediaSlider](./media-slider.md)입니다 — 이 바는 라이브러리가 직접 그들을 조합하는 유일한 곳입니다.
- 아래에 플레이어가 없는 바도 쓸모가 있습니다: 서버 쪽 스트리밍 커서 위의 스크러버, "기본적으로 음소거됨" 정책의 뷰, 읽기 전용 진행 표시.

## 임포트

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `MediaControlBar(MediaControlBarProps { … })`이고, Vue 헬퍼 `formatMediaTime`은 `format_media_time`으로 내보내집니다 — 둘 다 분은 패딩 없이, 초는 항상 두 자리로 `mm:ss`를 포맷하고, 유한하지 않거나 음수인 입력은 `0:00`으로 포맷합니다.

## 전송 행

행은 하나의 flex 줄입니다: 재생 버튼(`playing`에 따라 "재생" 또는 "일시정지"로 이름 붙음), 비율이 `progress / 100`이고 보조 채움이 `bufferedPct / 100`인 서크 트랙, `current / duration` 표시, 볼륨 그룹(음소거 버튼과 `muted ? 0 : volume`의 작은 트랙), 보이는 텍스트가 `{rate}x`인 속도 버튼, 그리고 `showFullscreen`일 때만 전체 화면 토글입니다. 모든 컨트롤은 현지화된 `aria-label`을 가진 네이티브 `<button>`이고 글리프는 장식입니다.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```

`[D]` 두 형태는 같은 `.hk-btn*` / `.hk-media-*` 마크업을 그리지만 글리프 데이터 교환 이후에는 같은 lucide 지오메트리를 그립니다: Vue는 `lucide-vue-next` 노드를 쓰고 미러는 크레이트의 타입화된 `MdiIcon` 집합(패킹된 본체는 lucide 지오메트리를 운반)을 벌거벗은 `span.hk-icon` 안에 쓰며 그 `<svg>`는 명시적인 `width`/`height`를 운반합니다. 버튼 순서와 클래스, 글리프 형태, 크기가 모두 일치합니다. Rust의 `format_media_time`은 `0:00` 하한계까지 포함해 `formatMediaTime`을 정확히 재현합니다.

## 비활성화, 음소거, 서크 하한계

서크 트랙은 `disabled`이 설정되었거나 길이가 `<= 0`일 때 스스로 비활성화됩니다 — 로드되지 않은 스트림은 서크할 수 없고, 길이가 알려지지 않은 라이브 스트림은 그렇게 할 수 있는 척해서는 안 됩니다. 볼륨 트랙은 절대 비활성화되지 않지만 `muted`일 때 0을 보여 주므로, 음소거는 기억된 볼륨을 파괴하지 않고 보이는 레벨만 고정합니다. 스피커 글리프는 `muted || volume === 0`을 따릅니다.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```

두 번째 바는 Vue의 "볼륨 0은 음소거" 규칙이 반대 쪽에서 들어오는 것입니다: 플레이어는 볼륨이 0이 되면 `muted`를 고정하므로 `volume: 0`과 `muted: true`가 함께 다니고 사용자에게는 줄을 그은 스피커가 보입니다.

## 의도 연결하기

모든 컨트롤은 이벤트를 발생시키기만 하고 다른 일은 하지 않습니다. `togglePlay`, `seek(ratio)`, `setVolume(v)`, `toggleMute`, `cycleRate`, `toggleFullscreen`은 단방향 의도입니다 — 호스트가 그것을 자기 엘리먼트에 적용하고 다음 렌더링에 새 상태를 prop으로 되돌려 줍니다. 그것이 이 바를 듣지 못한 컨트롤러 위에서도 이 바를 쓸 수 있게 해 줍니다.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```

각 Rust 핸들러는 자기만의 `move` 클로저이고 `Some(event_handler(…))`로 넘겨집니다. 바 내부에서 같은 `Callback`은 저장되기 전에 리스너마다 복제되므로, 미러 플레이어가 하나의 의도를 바와 자기 엘리먼트 상태 모두에 전달하면서도 첫 사용자가 그것을 소비해 버리지 않습니다.

**스냅샷 한계.** Rust 펜스는 주어진 prop으로 정적 프레임 하나를 렌더링하고 어느 핸들러도 실행되지 않으므로 위의 `seek` 콜백은 스냅샷에서 절대 발생하지 않습니다. `duration: 0`으로 렌더링된 바는 비활성화된 서크 트랙을 보여 주는데, 이는 미리보기의 버그가 아니라 정직 상태의 정직한 표현입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**속성** — `MediaControlBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## 접근성

- 각 버튼은 접근 가능한 이름이 현지화된 `aria-label`인 네이티브 `<button type="button">`이고 — "재생" / "일시정지", "음소거" / "음소거 해제", "재생 속도", "전체 화면" / "전체 화면 나가기" — 내부 글리프는 `aria-hidden`입니다.
- 두 트랙 모두 `aria-valuemin="0"`, `aria-valuemax="100"`과 비율로 계산된 `aria-valuenow`를 가진 `role="slider"`이고 이름은 "서크"와 "볼륨"입니다. `tabindex="-1"`을 가지므로 포인터로는 도달할 수 있지만 Tab으로는 **도달할 수 없습니다**. 키보드 사용자는 버튼은 누를 수 있지만 서크할 수는 없습니다.
- 속도 버튼의 보이는 텍스트(`1.25x`)는 접근 가능한 이름이 아닙니다: 레이블은 현지화된 "재생 속도"이므로 값 대신 동작이 알려집니다. 스크린 리더 사용자는 다음 렌더링의 표시에서 값을 알게 됩니다.
- 경과/전체 텍스트는 라이브 영역이 아니라 평범한 span입니다 — 재생 중에 매초 바뀌며 매 틱을 알리면 스크린 리더로 바를 쓸 수 없게 됩니다.
- `disabled`는 컨트롤마다 적용됩니다: 서크 트랙은 알 수 없는 길이에서 스스로 비활성화되므로 위쪽의 버튼 행은 계속 활성입니다 — 로드되지 않은 스트림에도 재생 버튼은 있습니다.
- 전체 화면 버튼은 `showFullscreen`이 설정될 때만 나타나며, 플레이어는 영상에서만 그것을 설정합니다. 따라서 오디오 바에는 키보드 탐색을 헷갈리게 하는 전체 화면 어포던스가 없습니다.

## 관련 컴포넌트

- [MediaPlayer](./media-player.md) — 엘리먼트를 소유하고 두 모드 모두에서 이 바를 렌더링하는 셸입니다.
