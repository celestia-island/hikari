---
title: 비디오 플레이어
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer 비디오 플레이어

Vue의 `HkVideoPlayer`와 Rust의 `VideoPlayer`는 크레이트 경계의 양쪽에 있는 같은 컴포넌트입니다. 네이티브 HTML5 video 요소를 감싼 테두리와 그림자가 있는 카드로, 비디오는 검은 배판 위에 전체 폭으로 놓이고 그 아래에 브라우저 자체 컨트롤이 붙습니다. 트랜스포트의 어떤 것도 라이브러리의 것이 아닙니다. prop 표면은 양쪽 절반에서 같은 8개 필드(`src`, `poster`, `autoplay`, `controls`, `loop_`, `muted`, `class`, `style`)입니다.

- 파일 자체의 헤더도 페이지와 같은 말을 합니다. 이것은 네이티브 요소를 평평하고 최소한으로 감싸며, 사용자 지정 컨트롤은 호스트나 서드파티 플레이어에 속합니다. 페이지에 챕터 표시가 있는 스크러버, PIP 토글, 화질 사다리가 필요하면 그것은 벌거벗은 video 요소 주변의 호스트 작업입니다.
- 로딩과 오류 상태가 내장된 정지 이미지는 [ImagePreview](./image-preview.md)이고, 페이지 위에 전체 화면으로 여는 정지 이미지는 [ImageLightbox](./image-lightbox.md)입니다. 둘 다 미디어를 재생하지 않습니다.
- 같은 레거시 짝의 오디오 쪽은 [오디오 플레이어](./audio-player.md)입니다.

## 임포트

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer`는 일반 함수 `VideoPlayer(VideoPlayerProps { … })`이고, `rsx!` 안에서는 요소 형태 `VideoPlayer { … }`입니다. `#[define_props]`는 모든 필드에 기본값을 부여합니다(`src`는 빈 문자열. 아래 API 표와 같음). 요소 형태에서는 어떤 필드든 생략할 수 있지만, `src`가 없으면 재생할 미디어가 없으므로 호스트는 항상 명시적으로 전달합니다.

Rust 형태는 일반 함수 `VideoPlayer(VideoPlayerProps { … })`이고 `#[define_props]` 덕분에 모든 필드에 기본값이 있고(`src`는 빈 문자열), 요소 형태에서는 필드를 생략할 수 있습니다. 호스트는 `src`를 항상 명시적으로 전달합니다. Vue 형태는 같은 필드를 Vue 철자로 받습니다. `poster`는 양쪽에서 평문 문자열입니다(Rust 필드는 옵션이 아니라 `String`이고, 기본 빈 문자열도 속성을 쓰며 대부분의 브라우저는 이를 "포스터 없음"으로 읽습니다). 그리고 `loop_`는 양쪽에서 뒤따르는 밑줄을 유지합니다. `loop`는 Rust 키워드이고, Vue가 같은 철자를 쓰므로 두 prop 이름이 하나로 남습니다.

## 프레임과 비디오

루트는 `div.hk-video-player` 하나이고 비디오가 유일한 자식입니다. 시트는 루트에 컨테이너 배경, 1px 테두리, 8px 반경, `overflow: hidden`(비디오 모서리가 프레임에 맞춰 잘리도록), 부드러운 드롭 섀도를 주고, 비디오는 `width: 100%`, `display: block`으로 `#000` 위에 칠해집니다. 그래서 옆에 레터박스가 있는 클립이 하나의 어두운 띠 안에 필름 스트립이 들어간 모양으로 읽힙니다. 화면비 prop은 없습니다. 요소가 파일 자체의 비율을 취하므로 같은 열의 16:9 클립과 4:3 클립이 다른 높이를 만듭니다.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## 재생 플래그

네 플래그는 네이티브 속성에 그대로 내려갑니다. `autoplay`(`false`), `controls`(`true`), `muted`(`false`), `loop_`(`false`이며 뒤의 밑줄이 Rust 키워드를 식별자에서 빼 줍니다. 이것이 먹이는 속성은 `loop`입니다). `controls: false`이면 표면은 포스터나 첫 프레임만 보여 주고 그 밖에는 아무것도 없습니다. 컴포넌트가 자체 재생 어포던스를 칠하지 않으므로, 포스터가 없는 파일에 컨트롤까지 끄면 정지 이미지처럼 보입니다.

`muted`는 오디오 때보다 여기서 더 중요합니다. `autoplay` 비디오는 음소거 상태(또는 사용자가 재생을 허용한 상태)일 때만 브라우저가 재생을 허용하므로, 실용적인 자동재생 조합은 `autoplay`와 `muted`이고 사용자는 네이티브 컨트롤로 음소거를 해제합니다.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## 컨테이너 탈출구와 시트의 범위

`class`는 `hk-video-player` 뒤에 덧붙고 `style`은 컨테이너에 기록되므로, 호스트가 시트를 포크하지 않고도 폭을 제한하거나, 래퍼를 통해 프레임에 고정 화면비를 주거나, 자체 마진을 더할 수 있습니다. 시트에는 네이티브 컨트롤 패널(`::-webkit-media-controls-panel`)과 두 시간 표시의 색을 바꾸는 WebKit 전용 규칙 두 개도 있으며, `--hi-color-bg-elevated`와 `--hi-color-text-primary`를 씁니다. Firefox와 이 의사 요소가 노출되기 전의 Safari에서는 컨트롤이 브라우저 자체 색을 유지하고 이 색 조정은 그저 아무 효과가 없습니다.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```

## 알아 두어야 할 소스 결함

- **"비디오 미지원" 안내가 텍스트가 아닙니다.** 렌더링은 video 요소 안에 `// Your browser does not support the video tag.` 주석을 담고 있고, 이는 아무것도 렌더링하지 않습니다. 아주 오래된 브라우저에서 독자가 보게 될 대체 문구가 마크업이 아니라 소스 주석인 것입니다. 그 대체 문구가 중요하다면 호스트가 작성해야 합니다.
- **`title`은 prop이 아니고 접근 가능한 이름도 없습니다.** 컴포넌트는 레이블 채널을 전혀 노출하지 않으므로 비디오의 접근 가능한 이름은 호스트 래퍼의 `aria-label`에서 옵니다. 요소 자체는 브라우저가 이름 없는 "video"로 낭독합니다.
- **`poster`는 `Option<String>`이 아니라 `String`입니다.** 기본값인 빈 문자열이면 속성이 여전히 기록되므로(`poster=""`) 대부분의 브라우저는 "포스터 없음"으로 취급하지만, 렌더링된 마크업을 읽는 호스트는 속성의 부재가 아니라 빈 속성을 봅니다. 양쪽 절반은 같게 동작합니다. 그 대체 텍스트가 중요하다면 호스트가 씁니다. Vue 쪽은 같은 이유로 이 필드를 평문 문자열로 반영합니다.

이것들은 기능이 아니라 결함입니다. 대체재로 옮기지 마십시오.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**속성** — `VideoPlayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## 접근성

- 재생 조작은 브라우저의 것입니다. `controls`는 키보드로 조작 가능하고 낭독되며 지역화된 위젯을 주고, 컴포넌트는 레이블도, 캡션 트랙도, 스크립트도 더하지 않습니다. 캡션은 `<track>` 자식으로 작성해야 하는데 이 컴포넌트는 자식을 받지 않습니다.
- `controls: false`이면 비디오는 포커스 가능하지 않고 키보드로 시작할 방법도 없습니다. 그 조합은 장식용 `autoplay` + `muted` 루프에만 적합합니다.
- `autoplay` + `muted` 루프는 "놀라운 소리 없음"이라는 기대를 충족합니다. 소리가 있는 `autoplay`는 브라우저가 차단하고, 차단되지 않는 곳에서는 기대를 위반합니다. 반복 애니메이션은 계속 움직이는 동작이기도 하므로, 컴포넌트에 그 스위치가 없음에도 호스트 수준에서 사용자의 동작 줄이기 설정을 존중하십시오.
- 프레임은 역할 없는 평범한 div이므로 랜드마크를 더하지 않습니다. 따라서 클립 갤러리는 호스트가 그룹을 제공하지 않는 한 묶음이 없습니다.

## 관련 컴포넌트

- [오디오 플레이어](./audio-player.md) — 같은 레거시 미디어 쌍의 오디오 절반으로, 같은 방식으로 만들어졌습니다.