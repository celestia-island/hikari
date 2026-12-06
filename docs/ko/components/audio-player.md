---
title: 오디오 플레이어 (레거시)
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer (legacy) 오디오 플레이어 (레거시)

`AudioPlayer`는 Rust 전용 미디어 카드입니다. 선택적 제목과 아티스트 옆의 선택적 커버 이미지, 그리고 브라우저 자체 컨트롤을 가진 네이티브 HTML5 audio 요소로 이루어집니다. Rust 페이지에 "여기에 트랙이 있다"를 보여 주는 가장 작은 물건입니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `AudioPlayer`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리를 잡았고 **Vue 쌍둥이가 없습니다**. `packages/vue/src`에는 `HkAudioPlayer`가 없으므로 Vue 배럴 어디에서도 하나를 내보내지 않고, 다른 페이지가 설명하는 공유 미러 시트도 여기에는 대응물이 없습니다. 이 컴포넌트를 문서화하는 것은 Rust 호스트가 계속 쓸 수 있게 하고 대체물이 마이그레이션해 올 명시적 계약을 두기 위해서입니다. 그 형태는 새 오디오 UI의 하우스 패턴이 아니라 동결된 것으로 취급하십시오.

- 플레이어 전체가 audio 요소 하나입니다. 재생 제어, 탐색, 볼륨, 경과 시간은 라이브러리가 아니라 브라우저의 것입니다. 페이지에 사용자 정의 재생 바(스크러버, 파형, 볼륨 사다리)가 필요하다면 그것은 맨 audio 요소 주위의 호스트 마크업이지 이 컴포넌트의 prop이 아닙니다.
- 목록의 항목으로 렌더링된 트랙 — 커버, 제목, 길이가 있는 행 — 은 목록 행이지 이 카드가 아닙니다. Vue 쪽 정지 이미지 패밀리는 [ImagePreview](./image-preview.md)(로드 및 오류 상태를 가진 타일)와 [ImageLightbox](./image-lightbox.md)(전체 창 보기)를 참고하십시오.
- 이 크레이트가 여전히 함께 지니는 맨 캔버스 요소는 [Canvas (legacy)](./canvas.md)입니다. 둘은 같은 "네이티브 요소를 감싼다"는 자세를 공유합니다.

## 임포트

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer`는 평범한 함수 `AudioPlayer(AudioPlayerProps { … })`입니다. `rsx!` 안에서는 요소 형태가 `AudioPlayer { … }`입니다. `AudioPlayerProps`가 props 구조체이므로, 빠뜨린 필수 필드는 런타임 놀람이 아니라 빌드 오류입니다. 단, `src`와 `size`를 제외한 모든 필드에는 기본값이 있습니다. `src`는 미디어 URL이고 `size`는 `AudioPlayerSize::Small` / `::Medium` / `::Large` 중 하나입니다.

## 커버, 제목과 아티스트

헤더 행은 언제나 렌더링되며, 그 두 절반은 각각 조건부입니다. `cover`는 이미지 URL이고 고정 정사각형 상자 안의 이미지 요소가 되며, alt 텍스트는 `title`에서 가져오고 없으면 리터럴 `"Audio cover"`로 대체됩니다. `title`과 `artist`는 정보 열의 텍스트 행 두 개이고 각각 있을 때만 렌더링되므로, 둘 다 없는 플레이어는 헤더가 아예 없는 대신 재생 제어 위에 빈 헤더 밴드를 보여 줍니다.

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

- **`loop_`이 속성에 깔끔하게 도달하지 않습니다.** 렌더는 `r#loop: props.loop_`를 씁니다. 즉 원시 식별자 `r#loop` 바로 뒤에 props 필드 `loop_`가 붙고, 시트는 어느 것도 다시 읽지 않습니다. 스냅샷이 그 속성을 보여 줄 때까지 `loop_: true`는 입증되지 않은 것으로 취급하십시오. 반복 재생이 꼭 필요한 호스트는 audio 요소를 직접 소유해야 합니다.
- **`size`는 클래스 목록만 바꾸고, 시트의 크기 규칙은 컨테이너 자체의 클래스에 범위가 정해져 있습니다.** `Sm` / `Md` / `Lg`는 `.hk-audio-player-sm` 등에 대한 하위 규칙을 통해 `max-width`와 헤더 지표를 바꾸므로, 컨테이너의 `class`를 덮어쓰는 호스트는 크기 클래스와 덮어쓰기를 함께 유지하지만, `style`만 바꾸는 호스트는 크기의 지표는 얻고 폭은 하나도 얻지 못합니다.
- **`style`은 컨테이너 속성일 뿐입니다.** 부분별 스타일 훅이 없고, 커버 상자와 두 텍스트 행의 크기는 시트만이 정합니다.

<!-- api:start -->
## API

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

- 재생 제어는 브라우저 자체의 `<audio controls>` 위젯입니다. 키보드로 조작되고, 브라우저가 낭독하고 현지화하며, 이 컴포넌트는 레이블을 더하지 않습니다. `controls: false`이면 요소는 아예 포커스 불가능합니다.
- 커버 이미지는 alt 텍스트를 `title`에서 가져오고, 없으면 일반 문자열 `"Audio cover"`로 대체됩니다. 따라서 장식용 커버는 트랙 이름으로 낭독됩니다. 이미지가 순수한 장식이면 `cover`를 넘기지 말거나, 이름이 중복되는 것을 받아들이십시오.
- `title`과 `artist`는 제목 요소가 아니라 평범한 `div`이므로 카드는 페이지에 아웃라인 항목을 더하지 않습니다.
- `autoplay`에 `muted: false`를 조합하면 모든 최신 브라우저의 자동 재생 정책이 차단합니다. 흔히 통하는 조합은 `autoplay`와 `muted`이고, 사용자가 네이티브 컨트롤로 음소거를 해제합니다.

## 관련 컴포넌트

- [Canvas (legacy)](./canvas.md) — 이 크레이트의, 단일 네이티브 요소를 감싸는 다른 레거시 래퍼입니다.
