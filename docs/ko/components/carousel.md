---
title: 캐러셀
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel`(Vue)와 `Carousel`(Rust)는 크레이트 경계를 가로지르는 같은 컴포넌트입니다: 이미지/콘텐츠 슬라이더로, 여러분이 넘긴 자식을 싣고 수평으로 이동하는 트랙, 동그란 화살표 버튼 한 쌍, 점 또는 선 인디케이터, 일시정지 스위치가 있는 자동 재생 타이머입니다. 크레이트의 유일한 슬라이드쇼 부품이며, 레거시 패리티 미러입니다: Rust 페이지와 Vue 페이지가 같은 띠를 그릴 수 있도록 존재하는 것이지, 새 서페이스가 이것을 골라야 해서 있는 것이 아닙니다.

- 슬라이드 모델은 "트랙의 자식, 자식 하나당 슬라이드 하나"입니다. 장수는 여러분이 넘긴 자식 수 그 자체이고, 컴포넌트는 슬라이드에 너비를 전혀 설정하지 않습니다 — 트랙을 채우지 않는 자식은 `translateX` 계산을 깨뜨립니다. 그래서 데이터 주동 갤러리의 토대로는 잘못된 선택입니다. 이미지 배열을 가진 호스트는 그 띠를 스스로 렌더링하는 편이 낫습니다.
- 느리거나 깨진 불러오기를 견뎌야 하는 정지 이미지 한 장은 [ImagePreview](./image-preview.md), 페이지 위에 전체 화면으로 열리는 한 장은 [ImageLightbox](./image-lightbox.md), 레인에 놓인 카드 띠는 [Kanban](./kanban.md)입니다.
- 같은 레거시 미디어 가족의 오디오와 비디오 반쪽은 [AudioPlayer (legacy)](./audio-player.md)와 [VideoPlayer (legacy)](./video-player.md)입니다.

## 임포트

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

양쪽 모두 같은 여덟 필드 표면을 받습니다. Rust 형태는 `Carousel(CarouselProps { … })`이고 — `rsx!` 안에서는 요소 형태 `Carousel { … }` — 자식이 슬라이드입니다. 기본 슬롯이므로 여러분이 넘긴 자식 수*가* 곧 장수입니다. Vue 형태는 같은 필드를 `autoplay`, `showArrows`, `indicatorPosition`, `indicatorType`, `showPause`, `infinite`, `initialPaused`로 쓰고, 슬라이드는 기본 슬롯에 넣습니다.

**[D]** 하나의 의도적인 미러 출발점: Rust 반쪽은 `VNode::Fragment`의 자식을 세므로, 프래그먼트가 아닌 단 하나의 자식(맨 요소나 텍스트 노드)은 0장으로 셉니다. Vue 반쪽은 기본 슬롯의 자식을 세는데 — 노드 종류와 무관하게 모든 자식이 한 슬라이드입니다. 양쪽에 요소 목록을 먹이면 일치합니다.

## 슬라이드와 트랙

뿌리는 `div.hk-carousel`(relative, `overflow: hidden`, 작은 모서리 반경, 컨테이너 배경)이고, 그 안의 `div.hk-carousel-track`은 flex 행으로, 인라인 스타일은 `-100% × currentIndex`의 `translateX`입니다. 따라서 트랙의 모든 자식은 **그 자식 자신이 트랙을 채울 때에만** 슬라이드 하나 너비입니다. 컴포넌트는 슬라이드에 너비를 설정하지 않으며, 소박한 `<div>` 나열을 카드 한 줄이 아니라 전체 폭 덩어리 더미로 만드는 함정이 바로 여기에 있습니다. 각 자식에 명시적 너비나 `flex: 0 0 100%`를 주세요.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay: 0`으로는 타이머가 무장하지 않고, 일시정지 버튼도 렌더링되지 않습니다(`show_pause && autoplay > 0 && total > 1`).

## 화살표, 인디케이터, 일시정지 스위치

`show_arrows`(기본 `true`)는 절대 배치된 동그란 버튼 둘 — `‹`와 `›`, 40px 크기, 양쪽에서 16px 안쪽, 수직 중앙 — 을 렌더링합니다. 슬라이드가 많아야 하나면 둘 다 `disabled`입니다. `indicator_type`은 `Dots`(바닥에서 16px 위의, 가운데 정렬된 8px 버튼 열), `Line`(4px 전체 폭 막대 — 그 안에 점 열이 *여전히 들어갑니다*. 띠 컨테이너는 한 번만 만들어지고 양쪽 모두 점이 그 안에 펼쳐지기 때문입니다), `Hidden`을 고릅니다. `indicator_position`은 `Bottom` / `Top` / `Left` / `Right`를 지명하지만, 시트에 실제로 닿는 것은 bottom과 top뿐입니다. left와 right는 띠를 `hk-carousel-indicators-hidden`으로 접어버리는데, 인디케이터 클래스는 점 열이거나 바닥 선이고 위치 스위치에는 세로 배치의 CSS가 없기 때문입니다.

점들은 `aria-label="Slide {n}"`을 지닌 진짜 button 요소이고, 슬라이드가 많아야 하나면 `disabled`이며, 활성인 것은 `hk-carousel-dot-active`를 얻습니다. 각 점의 누름은 인덱스를 직접 씁니다. 지역화의 갈림길이 하나: Vue 반쪽은 띠의 문안을 카탈로그에서 읽고(`hikari::carousel.slideLabel`, `hikari::carousel.play`, `hikari::carousel.pause`), 이름은 페이지의 언어를 따릅니다. Rust 반쪽은 영어 리터럴을 씁니다. 화살표 글리프는 맨 `‹` / `›` 텍스트로, 양쪽 모두 접근 가능한 이름이 없습니다.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay`는 **밀리초 간격**입니다(기본 `5000`; `0`은 타이머를, 그와 함께 일시정지 버튼도 끕니다). 타이머는 양쪽 모두 **일회용**입니다. 각 무장은 `autoplay` 밀리초 뒤에 한 번 발화하고 **한 장** 전진한 뒤 스스로 다시 무장하지 않습니다 — 일시정지·해제 한 주기가 한 번 더 무장합니다. Rust에서 무장하는 effect가 자동 추적하는 것은 일시정지 플래그뿐입니다(간격과 장수는 그쪽에서는 붙잡힌 복사본). Vue 미러는 셋을 모두 지켜보므로 간격이나 장수가 바뀌어도 다시 무장합니다 — 양쪽 사이에 문서화된 차이입니다. 일시정지는 무장된 발화를 **취소하지 않습니다**. Rust effect에는 정리가 없고(타임아웃 핸들은 버려집니다), 일시정지 전에 무장된 발화는 그 뒤에도 착지해 한 장을 더 전진한 뒤 캐러셀은 조용해집니다. Vue 미러는 이 특성을 의도적으로 유지합니다. 그 밖의 재무장점(새 간격, 새 장수, 해제)은 먼저 남은 타이머를 버리므로, 발화 중인 것은 항상 많아야 하나입니다.

`infinite`는 발화가 끝에서 무엇을 하는지 정합니다. `infinite`가 있으면 다음 인덱스가 되감기고, 없으면 마지막 슬라이드에서 멈춥니다 — 그래도 무장된 발화는 일어나므로, 다시 무장을 반복해도 아무 일 없음이 쌓일 뿐입니다. 반복하지 않는 갤러리는 `autoplay: 0`을 쓰세요. 화살표 버튼은 양쪽 모두 `infinite`와 무관하게 양 끝에서 되감깁니다.

`initial_paused`는 일시정지 플래그의 씨앗을 심습니다. 일시정지 버튼(`show_pause && autoplay > 0 && total > 1`일 때만 나타남)은 그것을 토글하고 재생·일시정지 글리프 사이를 바꾸며, `aria-label`로 "Play" / "Pause"(Vue는 위의 카탈로그 키, Rust는 리터럴)를 지닙니다.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

스냅샷이 보여주는 것은 일시정지 상태입니다. 일시정지 버튼은 재생 글리프와 "Play" 라벨을 지닙니다. 스냅샷은 타이머를 돌리지 않으므로, 간격이 무엇이든 서 있는 슬라이드는 첫 번째입니다.

## 소스 노트: 이관이 물려받아서는 안 되는 것

- **슬라이드에 너비가 없다.** 트랙은 여러분 자식의 flex 행이고, 컴포넌트는 그중 누구에게도 슬라이드 너비를 부여하지 않습니다. 트랙을 채우지 않는 자식은 `translateX` 계산에서 어긋납니다. 갤러리를 감싸는 대신 직접 만드는 가장 큰 이유입니다.
- **`indicator_position`은 부분적으로 불활성.** `Top`과 `Bottom`은 같은 점 열 클래스 목록으로 사상되고, `Left` / `Right`는 띠를 `hk-carousel-indicators-hidden`으로 접습니다. 시트에 세로 인디케이터 규칙이 없기 때문입니다.
- **무장당 한 발.** 자동 재생 타이머는 무장마다 정확히 한 장 전진하고 일시정지 토글로만 다시 무장됩니다 — 구간 루프가 아닙니다 — 그리고 일시정지는 무장된 발화를 취소하지 않습니다. 일시정지 전에 무장된 발화는 한 장 늦게 착지합니다. 연속 자동 재생을 원하는 페이지는 진짜 타이머를 소유하고 인덱스를 몰아야 합니다(이 미러의 화살표와 점이 쓰기 경로입니다).
- **캐러셀에 `class`나 `style` prop이 없음**: 호스트는 조상 선택자 없이는 뿌리의 크기나 주제를 바꿀 수 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- 화살표는 글리프(`‹` / `›`)만 지니고 `aria-label`이 없습니다(양쪽 모두). 스크린 리더는 "버튼"을 두 번 읽습니다. 점에는 이름이 있습니다("Slide 1", "Slide 2" — Vue에서는 지역화, Rust에서는 영어 리터럴). 그것이 점 열이 더 쓸모 있는 이유입니다.
- `role="region"`도, `aria-roledescription="carousel"`도, 라이브 영역도 없습니다: 슬라이드가 바뀌어도 아무것도 알리지 않고, 띠를 보지 않던 사용자는 움직였다는 것을 모릅니다.
- 자동 재생은 움직임과 콘텐츠 변화의 원천이며 reduced-motion 설정을 존중하지 않고, 호버나 포커스에서의 자동 일시정지도 없습니다. 호스트가 자기 일시정지를 연결하기 전까지는 `initial_paused: true`(또는 `autoplay: 0`)가 유일하게 안전한 기본값입니다 — 그리고 무장당 한 발의 타이머에서는 연속된 움직임 자체가 호스트 주도 루프를 요구합니다.
- 각 슬라이드는 여러분이 렌더링한 그것입니다. 이미지라면 진짜 alt 텍스트를 주세요. 캐러셀은 아무것도 더하지 않습니다.
- 슬라이드 콘텐츠는 화면에 보이든 아니든 DOM 안에 있습니다(트랙은 평행이동이지 필터가 아닙니다). 스크린 리더는 모든 슬라이드를 읽고 탭 순서는 전부를 지납니다.

## 관련 컴포넌트

- [ImagePreview](./image-preview.md) — 불러오기·오류·재시도 상태를 지닌 단일 이미지 타일. 띠가 아니라 한 장용.
- [ImageLightbox](./image-lightbox.md) — 페이지 위에 열리는 한 장의 전체 화면 뷰어.
