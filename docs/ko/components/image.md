---
title: Image 이미지
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image 이미지

`Image`는 Rust 전용 이미지 단자입니다: `fit`과 폭/높이 쌍으로 확장되는 `<img>`이며, 이미지 자체의 로드 이벤트가 들어올 때까지 로딩 플레이스홀더를 담는 상대 배치 박스로 감싸입니다. 뷰어가 아니라 순수한 이미지입니다: 확대도, 라이트박스도, 카메라도 없습니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Image`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리를 잡은 컴포넌트 중 하나이며 디자인 시스템에는 그에 대응하는 Vue 쌍이 없습니다 — `packages/vue/src`는 `HkImage`를 배포하지 않으므로 Vue 배럴에서 내보내는 것이 없고, 다른 페이지가 설명하는 공유 스타일시트 미러에도 여기서는 대응물이 없습니다. 이 컴포넌트를 문서화하는 이유는 Rust 호스트가 계속 이를 쓸 수 있게 하고, 장차의 대체물이 이주해야 할 명시적인 계약을 남기기 위해서입니다. 그 형태는 고정된 것으로 취급하십시오. 새로운 이미지의 모음 패턴은 아닙니다.

- 가장 가까운 대체물은 네이티브 `<img>` 엘리먼트입니다: `img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }`가 크기가 주어졌을 때 이 컴포넌트가 그리는 전부입니다.
- 플레이스홀더는 그 엘리먼트가 주지 않는 유일한 것입니다: 소라거리는 박스와 아이콘 블록은 이 컴포넌트 자체의 것이며, 이미지가 로드를 보고하지 않을 때마다 마운트됩니다 — 스냅샷은 `load`를 발생시키지 않으므로, 서버에서 렌더링된 `Image`는 브라우저가 하이드레이션하기 전까지 바로 이모습입니다.
- 라이트박스, 실패 재시도, 캡션이 필요한 이미지는 다른 일이며, 이 단자는 그 중 어느 것도 제공하지 않습니다.

## 임포트

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image`는 평범한 함수 `Image(ImageProps { … })`이며, `rsx!` 안에서 엘리먼트 형태는 `Image { … }`입니다. **`src`와 `alt` 모두 필수입니다**: 둘 다 기본값이 없으며, `alt` 위의 `#[props(default = …)]`은 이 커널에서 효력이 없으므로 생성된 props 구조체는 둘 다를 `Option<String>`으로 보관하고 컴포넌트가 각각을 언랩합니다. `src: Some("…".to_string())`과 `alt: "…".to_string()` — 바로 이 두 형태로 전달하십시오. 그렇지 않으면 첫 렌더링에서 "`src` is required but was not provided"로 패닉합니다. 맨문자열 리터럴(`src: "x"`)은 런타임 기본값이 아니라 컴파일 오류입니다.

## 맞춤과 크기

`fit`의 기본값은 `Cover`이고 그대로 `object-fit`에 쓰이므로, 이 열거형의 다섯 변형이 공통 CSS 키워드(`contain`, `cover`, `fill`, `none`, `scale-down`)가 됩니다. `width`, `height`, `max_width`는 픽셀 숫자로 인라인 스타일로 변환되고, 박스는 `width`/`height`를 그대로 따라가므로 플레이스홀더가 이미지와 같은 영역을 덮습니다. `responsive`는 `width: 100%`와 `height: auto`로 그것들을 덮어씁니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## 로딩 플레이스홀더

`placeholder`는 로드되지 않은 동안 이미지 위에 그릴 것을 고릅니다: `Skeleton`(기본값, 소라거리는 박스), `Icon`(48px 이미지 글리프를 가진 표면 블록), `None` 중 하나입니다. `show_loading`은 그려지는 두 종류 모두를 제어합니다 — `show_loading: false`이면 `placeholder`가 뭐라고 해도 플레이스홀더가 전혀 없습니다. 플레이스홀더는 로드 *오류* 후에도 계속 마운트되므로, 깨진 URL은 깨진 이미지 글리프 대신 소라거림을 보여 줍니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## 반응형과 확장 수단

`responsive`는 박스와 이미지 모두에 `width: 100%; height: auto`를 설정하며, 이는 이미지를 자신의 열에 채우는 방법입니다. `max_width`는 여전히 적용되므로 둘을 함께 쓰면 상한이 있는 유동형 이미지가 됩니다. `class`는 `hk-image` 뒤에 덧셔지고 다른 효과는 없습니다 — 박스 클래스는 고정입니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Image`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- `alt`가 필수라는 점은 계약의 좋은 쪽입니다. 그러나 그것이 *무엇으로 설정되는가*는 호출자의 결정입니다. 빈 `alt`는 이미지를 장식으로 표시하며, 이 컴포넌트는 그 쏀성이 아무 의미도 전달하지 않는다는 사실을 작성자에게 알려 줄 방법이 없습니다.
- 플레이스홀더는 보조 기술에서 숨겨지지 않습니다: 아이콘 블록은 레이블 없는 글리프를 그리고 소라거림은 빈 박스이므로, 이미지가 로딩중일 때 스크린 리더는 그것들을 알 수 없는 내용으로 마주합니다. 그것이 문제가 되는 곳에서는 `show_loading: false`를 전달하십시오.
- 소스가 없거나 깨졌을 때도 오류를 알리지 않고 플레이스홀더를 유지합니다: 이미지가 영원히 도착하지 않을 것이라는 사실을 알려 주는 것은 아무것도 없습니다.
- 블록 내부의 어느 것도 상호작용하거나 포커스를 받지 않으므로 Tab 순서에 정지점을 더하지 않습니다. 클릭이 가능한 이미지는 호스트가 감싸는 것입니다.
- 이미지는 `width`와 `height`가 말하는 값으로만 렌더링되고 `loading` 쏀성이 없습니다: 이미지가 많은 긴 페이지는 그것들을 한꾸번에 가져오고, 도착 전에도 블록이 자신의 박스를 예약해 두므로 레이아웃이 튀지 않습니다.

## 관련 컴포넌트

- [Typography](./typography.md) — 이미지 옆에 필요한 캡션을 위한 텍스트 단자입니다.
- [Link](./link.md) — 호스트가 이미지를 감싸서 링크의 대상으로 만들 때 쓰는 앵커 단자입니다.
- [HkQuote](./quote.md) — 이미지가 로드되지 않을 때 호스트가 그 이유를 설명하는 인용 문단 블록입니다.
