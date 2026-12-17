---
title: 오디오 플레이어
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer 오디오 플레이어

Vue의 `HkAudioPlayer`와 Rust의 `AudioPlayer`는 크레이트 경계의 양쪽에 있는 같은 컴포넌트입니다. 선택적 커버 이미지가 선택적 제목과 아티스트 옆에 놓이고, 그 아래에 브라우저 자체 컨트롤을 가진 네이티브 HTML5 오디오 요소가 깔리는 미디어 카드로, 페이지에 "여기에 트랙이 있다"고 보여 주는 가장 작은 것입니다. prop 표면은 양쪽 절반에서 같은 11개 필드(`src`, `title`, `artist`, `cover`, `autoplay`, `controls`, `loop_`, `muted`, `size`, `class`, `style`)이며, 어느 쪽도 트랜스포트를 소유하지 않습니다. 재생, 시크, 볼륨, 경과 시간은 라이브러리가 아닌 브라우저의 것입니다.

- 플레이어 전체가 audio 요소 하나입니다. 재생 제어, 탐색, 볼륨, 경과 시간은 라이브러리가 아니라 브라우저의 것입니다. 페이지에 사용자 정의 재생 바(스크러버, 파형, 볼륨 사다리)가 필요하다면 그것은 맨 audio 요소 주위의 호스트 마크업이지 이 컴포넌트의 prop이 아닙니다.
- 목록의 항목으로 렌더링된 트랙 — 커버, 제목, 길이가 있는 행 — 은 목록 행이지 이 카드가 아닙니다. Vue 쪽 정지 이미지 패밀리는 [ImagePreview](./image-preview.md)(로드 및 오류 상태를 가진 타일)와 [ImageLightbox](./image-lightbox.md)(전체 창 보기)를 참고하십시오.
- 양쪽 반쪽에 모두 있는 맨 캔버스 요소는 [Canvas](./canvas.md)입니다. 둘은 같은 "네이티브 요소를 감싼다"는 자세를 공유합니다.

## 임포트

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer`는 평범한 함수 `AudioPlayer(AudioPlayerProps { … })`입니다. `rsx!` 안에서는 요소 형태가 `AudioPlayer { … }`입니다. `#[define_props]`는 모든 필드에 기본값을 부여합니다(`src`는 빈 문자열, `size`는 `AudioPlayerSize::Medium`. 아래 API 표와 같음). 엄밀히는 필수 필드가 없습니다. 실제로는 호스트가 `src`를 항상 명시적으로 전달하고(빈 문자열로는 아무것도 재생되지 않음) 대개 `size`도 전달합니다. `src`는 미디어 URL이고 `size`는 `AudioPlayerSize::Small` / `::Medium` / `::Large` 중 하나입니다.

Rust 형태는 일반 함수 `AudioPlayer(AudioPlayerProps { … })`이고 `#[define_props]` 덕분에 모든 필드에 기본값이 있습니다(`src`는 빈 문자열, `size`는 `AudioPlayerSize::Medium`). 엄밀한 의미의 필수 필드는 없으며, 호스트는 대개 `src`와 `size`를 명시적으로 전달합니다. Vue 형태는 같은 필드를 Vue 철자로 받습니다. `title`, `artist`, `cover`는 Rust가 `Option<String>`을 읽는 자리의 평문 문자열이고(빈 문자열이 양쪽의 "부재"입니다), `size`는 소문자 단계 이름(`"small"` / `"medium"` / `"large"`. Rust 열거형은 `AudioPlayerSize::Small` / `::Medium` / `::Large`), 그리고 `loop_`는 양쪽에서 뒤따르는 밑줄을 유지합니다. `loop`는 Rust 키워드이고, Vue가 같은 철자를 쓰므로 두 prop 이름이 하나로 남습니다.

## 커버, 제목과 아티스트

헤더 행은 언제나 렌더링되며, 그 두 절반은 각각 조건부입니다. `cover`는 이미지 URL이고 고정 정사각형 상자 안의 이미지 요소가 되며, alt 텍스트는 `title`에서 가져오고 없으면 리터럴 `"Audio cover"`로 대체됩니다. `title`과 `artist`는 정보 열의 텍스트 행 두 개이고 각각 있을 때만 렌더링되므로, 둘 다 없는 플레이어는 헤더가 아예 없는 대신 재생 제어 위에 빈 헤더 밴드를 보여 줍니다.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

```hikari rust
rsx! {
    AudioPlayer {
        src: "https://example.com/audio/field-recording-01.mp3".to_string(),
        title: Some("Field recording 01".to_string()),
        artist: Some("Ada".to_string()),
        cover: Some("https://example.com/covers/field-01.png".to_string()),
        size: AudioPlayerSize::Medium,
    }
}
```

## 크기

`size`는 카드의 `max-width`와 헤더 지표를 바꾸는 클래스 목록의 세 번째를 고릅니다. `Small`은 280px 폭에 48px 커버와 12px 헤더 인셋, `Medium`은 360px에 64px 커버와 16px, `Large`는 480px에 80px 커버와 20px입니다. 제목과 아티스트의 타입 단계도 함께 올라갑니다. 폭은 컨테이너의 `max-width`이므로 좁은 열 안에서도 카드는 줄어듭니다.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        AudioPlayer {
            src: "https://example.com/audio/a.mp3".to_string(),
            title: Some("Small".to_string()),
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/b.mp3".to_string(),
            title: Some("Medium".to_string()),
            size: AudioPlayerSize::Medium,
        }
        AudioPlayer {
            src: "https://example.com/audio/c.mp3".to_string(),
            title: Some("Large".to_string()),
            size: AudioPlayerSize::Large,
        }
    }
}
```

## 재생 플래그, `loop_`, 클래스/스타일 탈출구

네 가지 재생 플래그는 네이티브 속성에 대응합니다. `autoplay`(`false`), `controls`(`true`), `muted`(`false`), `loop_`(`false`, `loop`가 Rust 키워드라 끝에 밑줄을 붙인 표기이며 쓰는 속성은 `loop`입니다). `controls`를 끄면 **사용자가 닿을 수 있는 재생 제어가 전혀 없는** 플레이어가 남습니다. 컴포넌트 안에서는 재생 버튼을 그리는 것이 없으므로, 요소를 외부에서 구동하는 호스트만 시작할 수 있습니다.

`class`는 크기 클래스 뒤에 덧붙고 `style`은 컨테이너에 기록되므로, 호스트는 시트를 포크하지 않고도 한 인스턴스의 테마나 크기를 바꿀 수 있습니다. 시트는 `--hi-*` 변수 패밀리를 읽으며, 카드에는 `--hi-color-bg-container` / `--hi-surface`, 두 텍스트 행에는 `--hi-text-primary` / `--hi-text-secondary`를 씁니다.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:380px",
        AudioPlayer {
            src: "https://example.com/audio/loop.mp3".to_string(),
            title: Some("Looping bed".to_string()),
            artist: Some("Ambience".to_string()),
            autoplay: true,
            loop_: true,
            muted: true,
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/silent.mp3".to_string(),
            title: Some("Controls off".to_string()),
            controls: false,
            class: "host-audio".to_string(),
            style: "max-width:320px".to_string(),
            size: AudioPlayerSize::Small,
        }
    }
}
```

## 알아 둘 소스 결함

여기에는 컴포넌트 자체에서 잘못된 세 가지가 있습니다. 마이그레이션이 이를 못 박을 수 있도록 적어 두는 것이며, 따라야 할 동작이 아닙니다:

- **[RESOLVED 2026-12-17] Rust의 `loop_`는 속성에 깔끔하게 도달하지 않습니다.** Rust 렌더는 `r#loop: props.loop_`를 씁니다. 즉 날 식별자 `r#loop` 바로 뒤에 prop 필드 `loop_`가 이어지고, 시트는 둘 다 읽어 돌려보지 않습니다. 스냅샷이 속성을 보여 줄 때까지 Rust 쪽에서는 `loop_: true`를 미검증으로 취급하세요. 거기서 반복이 필요한 호스트는 오디오 요소 자체를 소유해야 합니다. Vue 쪽은 같은 플래그를 호스트와 같은 방식으로 바인딩하므로, loop 속성이 입증되는 쪽은 그쪽뿐입니다. **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**속성** — `AudioPlayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `title` | `Option<String>` | `None` | — |
| `artist` | `Option<String>` | `None` | — |
| `cover` | `Option<String>` | `None` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `size` | `AudioPlayerSize` | `AudioPlayerSize::Medium` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## 접근성

- 커버 이미지의 alt 텍스트는 `title`에서 가져오며, 없으면 범용 커버 문구로 떨어집니다(Vue 쪽은 `hikari::audioPlayer.coverAlt`, Rust 쪽은 영어 리터럴). 따라서 장식용 커버가 트랙 이름으로 읽힙니다. 이미지가 순수한 장식이라면 `cover`를 넘기지 않거나, 이름 중복을 받아들이세요.

## 관련 컴포넌트

- [비디오 플레이어](./video-player.md) — 같은 미디어 쌍의 비디오 절반으로, 같은 방식으로 만들어졌습니다.

- [Canvas](./canvas.md) — 단일 네이티브 요소를 감싸는 다른 래퍼이며, 양쪽 반쪽의 미러(`HkCanvas` / `Canvas`)입니다.
