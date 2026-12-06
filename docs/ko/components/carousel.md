---
title: 캐러셀 (레거시)
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel (legacy) 캐러셀 (레거시)

`Carousel`은 Rust 크레이트의 이미지/콘텐츠 슬라이더입니다. 넘긴 자식들을 가로로 스크롤하는 트랙, 화살표 버튼 한 쌍, 점 또는 선 인디케이터, 그리고 일시 정지 토글이 붙은 선택적 자동 재생 타이머로 이루어집니다. 이 크레이트의 유일한 슬라이드 쇼 컴포넌트입니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Carousel`은 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리를 잡았고 **Vue 쌍둥이가 없습니다**. `packages/vue/src`에는 `HkCarousel`이 없으므로 Vue 배럴 어디에서도 하나를 내보내지 않습니다. 이 컴포넌트를 문서화하는 것은 Rust 호스트가 계속 쓸 수 있게 하고 대체물이 마이그레이션해 올 명시적 계약을 두기 위해서입니다. 그 형태는 새 슬라이드 쇼의 하우스 패턴이 아니라 동결된 것으로 취급하십시오.

- 슬라이드 모델은 "트랙의 자식 하나가 슬라이드 하나"입니다. `total`은 프래그먼트의 자식 수이고, 요소가 아닌 자식(텍스트 노드, 중첩된 프래그먼트)은 개수를 셉니다. 그래서 데이터 주도 갤러리의 기반으로는 틀렸습니다. 이미지 배열을 가진 호스트는 스트립을 직접 렌더링하는 편이 낫습니다.
- 느리거나 깨진 로드를 견뎌야 하는 단일 정지 이미지는 [ImagePreview](./image-preview.md)이고, 페이지 위에 전체 화면으로 여는 단일 정지는 [ImageLightbox](./image-lightbox.md)입니다. 레인으로 배치된 카드 스트립은 [Kanban](./kanban.md)입니다.
- 같은 레거시 미디어 패밀리의 오디오와 비디오 쪽은 [AudioPlayer (legacy)](./audio-player.md)와 [VideoPlayer (legacy)](./video-player.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel`은 평범한 함수 `Carousel(CarouselProps { … })`이고, `rsx!` 안에서는 요소 형태가 `Carousel { … }`입니다. 자식이 곧 슬라이드(기본 슬롯)이므로, 넘긴 자식 수가 바로 슬라이드 수입니다.

## 슬라이드와 트랙

루트는 `div.hk-carousel`(relative, `overflow: hidden`, 작은 반경, 컨테이너 배경)이고, 그 안의 `div.hk-carousel-track`은 인라인 스타일이 `-100% × currentIndex`의 `translateX`인 플렉스 행입니다. 따라서 트랙의 모든 자식은 — **자식 자체가 트랙을 채우면** — 슬라이드 하나 폭입니다. 컴포넌트는 슬라이드에 폭을 설정하지 않으며, 그 함정 때문에 순진한 `<div>` 목록이 카드 행이 아니라 전체 폭 블록의 더미가 됩니다. 각 자식에 명시적 폭이나 `flex: 0 0 100%`를 주십시오.

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

`autoplay: 0`이면 타이머가 결코 걸리지 않아서 일시 정지 버튼도 렌더링되지 않습니다(`show_pause && autoplay > 0 && total > 1`).

## 화살표, 인디케이터와 일시 정지 토글

`show_arrows`(기본값 `true`)는 절대 배치된 둥근 버튼 둘, `‹`와 `›`를 렌더링합니다. 폭 40px이고 양쪽에서 16px 들어와 세로로 가운데 정렬됩니다. 슬라이드가 하나 이하면 둘 다 `disabled`입니다. `indicator_type`은 `Dots`(아래에서 16px 올라온, 가운데 정렬된 8px 점의 행), `Line`(4px 전체 폭 막대), `Hidden` 중에서 고릅니다. `indicator_position`은 `Bottom` / `Top` / `Left` / `Right`를 지명하지만, 실제로 시트에 도달하는 것은 아래와 위뿐입니다. 왼쪽과 오른쪽은 인디케이터를 숨김으로 무너뜨리는데, 인디케이터 클래스가 점 행 또는 아래 선이고 위치 스위치에 세로 경우를 위한 CSS가 없기 때문입니다.

점은 `aria-label="Slide {n}"`을 지닌 실제 버튼 요소이고, 슬라이드가 하나 이하면 `disabled`이며, 활성 점은 `hk-carousel-dot-active`를 얻습니다. 점을 누르면 인덱스가 직접 기록됩니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## 자동 재생, `infinite`, `initial_paused`

`autoplay`는 **밀리초 간격**입니다(기본값 `5000`, `0`이면 끕니다). 타이머는 `use_effect`를 통해 다시 걸리는 일회성 `set_timeout`입니다. 매 틱은 `autoplay` 밀리초 뒤에 발생하고, effect는 간격이나 일시 정지 플래그나 슬라이드 수가 바뀔 때만 다시 실행됩니다. 인덱스가 바뀔 때는 **다시 실행되지 않으므로**, 타이머는 한 번 걸리고 그것이 넘길 슬라이드는 그 순간의 인덱스가 무엇이든 그것입니다.

`infinite`는 끝에서 무슨 일이 일어나는지 정합니다. `infinite`이면 다음 인덱스가 감기고, 아니면 마지막 슬라이드에서 이동이 멈춥니다. 하지만 타이머는 계속 다시 걸리므로, 자동 재생하고 무한이 아닌 캐러셀은 끝에 닿은 뒤로 영원히 시계를 차지합니다. 루프가 아닌 갤러리에는 `autoplay: 0`을 설정하십시오.

`initial_paused`는 일시 정지 플래그를 심습니다. 일시 정지 버튼(`show_pause && autoplay > 0 && total > 1`에서만 보입니다)은 그것을 토글하고, `aria-label` "Play" / "Pause"로 재생과 일시 정지 글리프를 교환합니다.

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

스냅샷은 일시 정지 상태를 보여 줍니다. 일시 정지 버튼이 재생 글리프와 "Play" 레이블을 지닙니다. 스냅샷은 타이머를 실행하지 않으므로, 간격이 무엇을 말하든 주차된 슬라이드는 첫 번째입니다.

## 소스 메모: 마이그레이션이 물려받아서는 안 되는 것

- **슬라이드에 폭이 없습니다.** 트랙은 여러분의 자식들로 된 플렉스 행이고, 컴포넌트는 어느 자식에도 슬라이드 폭을 주지 않으므로, 트랙을 채우지 않는 자식은 `translateX` 수학과 어긋나 흘러갑니다. 갤러리를 감싸는 대신 새로 만들어야 하는 가장 큰 이유 하나입니다.
- **`indicator_position`은 일부만 무효입니다.** `Top`과 `Bottom`은 모두 같은 점 행 클래스 목록으로 매핑되고, `Left` / `Right`는 인디케이터를 `hk-carousel-indicators-hidden`으로 무너뜨립니다. 시트에 세로 인디케이터 규칙이 없기 때문입니다.
- **`show_slider` 스타일의 부가 기능은 여기에 없습니다** — 하지만 그에 상응하는 빈틈은 있습니다. 캐러셀에 `class`나 `style` prop이 없어서, 호스트가 조상 선택자 없이는 루트의 크기나 테마를 바꿀 수 없습니다.
- **타이머는 끝과 무관하게 다시 걸립니다.** `infinite`가 없으면 인덱스는 마지막 슬라이드에서 나아가기를 멈추지만 타임아웃은 계속 예약됩니다.

<!-- api:start -->
## API

### Rust

**속성** — `Carousel`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## 접근성

- 화살표는 글리프(`‹` / `›`)만 지니고 `aria-label`이 없어서, 스크린 리더는 둘 다 "button"으로 낭독합니다. 점에는 이름("Slide 1", "Slide 2")이 있고, 그래서 점 행이 더 쓸 만한 컨트롤이 됩니다.
- `role="region"`도, `aria-roledescription="carousel"`도, 라이브 영역도 없습니다. 슬라이드를 바꿔도 아무것도 낭독되지 않고, 스트립을 보고 있지 않던 사용자는 그것이 움직였다는 것을 알 수 없습니다.
- 자동 재생은 움직임과 콘텐츠 변화의 근원이면서 reduced-motion 설정을 존중하지 않고 호버나 포커스에서 자동으로 멈추지도 않습니다. 호스트가 자체 일시 정지를 연결할 때까지 `initial_paused: true`(또는 `autoplay: 0`)를 넘기는 것이 유일한 안전한 기본값입니다.
- 각 슬라이드는 여러분이 렌더링한 그대로입니다. 이미지라면 진짜 alt 텍스트를 주십시오. 캐러셀은 아무것도 더하지 않습니다.
- 슬라이드 콘텐츠는 화면에 있든 없든 DOM에 있습니다(트랙은 걸러지지 않고 이동할 뿐입니다). 따라서 스크린 리더는 모든 슬라이드를 읽고 탭 순서는 그 모든 것을 지나갑니다.

## 관련 컴포넌트

- [ImagePreview](./image-preview.md) — 로드, 오류, 재시도 상태를 가진 단일 이미지 타일로, 스트립이 아니라 사진 하나에 씁니다.
