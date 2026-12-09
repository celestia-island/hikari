---
title: 로고 (Rust 버전)
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo (Rust) 로고 (Rust 버전)

`Logo`는 Rust 크레이트 고유 컴포넌트(미러 이전의 원본)입니다: Rust 크레이트의 첫 로고로, 고정 높이와 최대 폭, `object-fit: contain`을 가진 평범한 `<img class="hk-logo">`입니다. 이미지 URL을 유일한 필수 prop으로 받고 그 주위에 `contain` 박스를 두어 넓은 워드마크와 정사각형 아이콘이 모두 같은 슬롯에 들어가도록 합니다. 기존 Rust 페이지를 계속 빌드되게 유지하며, 새 코드는 Vue 마크의 미러인 `theme::logo::Logo`를 선호해야 합니다(이는 [Logo](./logo.md)에 문서화되어 있습니다).

- 같은 이름에도 불구하고 둘은 서로의 미러가 **아닙니다**. 이 컴포넌트는 크레이트 루트의 `Logo` 이름을 소유하고 `<img>` 하나를 렌더링합니다. 계기 가능한 로고는 `theme::logo::Logo`이고, 이쪽은 앵커나 div 안에 이미지 *또는* 플레이스홀더 페이스를 렌더링하며 이름 붙은 크기, 클릭 이벤트, 플레이스홀더 글리프를 가집니다. 같은 이름이 두 모듈에 있으면 두 개의 다른 컴포넌트이며, 이 크레이트에서는 드물게도 *오래된* 쪽이 짧은 이름을 가져갔습니다.
- 이미 이런 모양을 렌더링하는 Rust 페이지를 마이그레이션하는 동안에 쓰고, 그 페이지가 헤더/스플래시 마크를 필요로 하면 `theme::logo::Logo`로 전환하십시오: 이름 붙은 크기, 이니셜 또는 글리프 페이스, `href` 링크.
- Vue 페이스의 로고는 [HkLogo](./logo.md)입니다 — 이 컴포넌트에는 자체 Vue 형태가 없습니다.

## 임포트

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

Rust 형태는 평범한 함수 `Logo(LogoProps { … })`입니다. 그 임포트 블록에서 두 가지가 핵심이며 둘 다 펜스를 컴파일해서 확인한 것입니다:

- `use hikari_components::*;`는 이미 이 `Logo`를 가져옵니다. 그러나 펜스는 prelude도 glob 임포트하고 *테마* 미러의 `LogoProps`가 prelude의 테마 재노출로 들어오므로, 평범한 `Logo { … }` 블록은 `` error[E0659]: `LogoProps` is ambiguous ``를 보고합니다. 명시적인 `LogoProps as LegacyLogoProps` 임포트가 그것을 해소합니다.
- rsx 매크로는 props 이름을 컴포넌트 태그 표기에서 조합하고(`LegacyLogo` → `LegacyLogoProps`), 별칭을 원래 이름으로 되돌려 추적하지 않으므로 샘플은 **두** 이름을 함께 별칭하고 `LegacyLogo { … }`를 씁니다.

## 높이와 최대 폭

`height`는 픽셀 단위의 박스 높이(기본 40)이고 `max_width`는 그 상한(기본 160)입니다. 이미지는 `width: auto`와 `object-fit: contain`으로 설정되므로 넓은 워드마크는 너비로, 높은 마크는 높이로 제한됩니다. 둘 다 CSS 길이가 아니라 숫자이므로 2rem 박스가 필요한 호스트는 `32`를 요청합니다.

두 필드 모두 무조건 인라인 스타일에 쓰이므로, 그것들을 생략한 블록은 아무것도 칠하지 않는 40×0 박스(`max-width: 0`)를 얻지 원래 크기의 이미지를 얻지 못합니다. 아래 샘플에서 각 블록은 필요한 두 값을 지정합니다.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

샘플은 페이지에 외부 자산이 필요 없도록 인라인 `data:` 이미지를 쓰며, 펜스가 자기 설명적인 이유도 그것입니다: 같은 URL 리터럴이 각 블록에 등장합니다.

## Alt 텍스트와 호스트 클래스

`alt`는 이미지에 그대로 쓰입니다. 그 `#[props(default = "Logo")]`는 호출 지점에 전혀 도달하지 않습니다: `#[component]` 매크로가 `String` 파라미터를 `Option<String>` 필드로 다시 씁니다. 따라서 `alt`를 생략하면 `alt=""`가 렌더링되고 마크는 아무 이름도 없는 것으로 알려집니다 — alt가 빈 이미지는 장식입니다. 마크가 의미를 가질 때는 항상 이름을 명시적으로 전달하십시오. `class`는 컴포넌트 자체 클래스 뒤에 덧셔지며, 일회성 마진이나 호스트 후크를 위한 확장 수단입니다. 스타일이 인라인이므로 호스트는 자체 클래스로 박스 색을 바꿀 수 없습니다.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Logo`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**두 `Logo` 이름의 차이.** 이 표는 크레이트 루트 컴포넌트로, 페이지의 `component.rust: Logo`가 해석되는 쪽입니다. 테마 미러는 다른 필드 집합 — `src: Option<String>`, `alt`, `size: LogoSize`, `href`, `onclick` — 을 가지며 [Logo](./logo.md)에 나열되어 있습니다.

## 주의

- `height`와 `max_width`는 `Option`이 아니라 `u32` 픽셀이므로 "원래 크기"라고 말할 방법이 없습니다: 유용한 최소 값은 문맥의 행 높이에 맞는 값입니다. `0`을 전달하는 것은 합법이고 박스를 접어버립니다.
- `src`는 필수이고 scheme 검사를 하지 않습니다 — `href`를 라이브러리의 허용 목록에 거치는 테마 미러와 다릅니다. 서버 페이로드에서 온 `src` 값은 호스트가 검증해야 합니다.
- 박스는 인라인 스타일(`height`, `max-width`, `width:auto`, `object-fit:contain`)이므로 다른 맞춤 모드를 원하는 호스트 스타일시트는 규칙 대신 인라인 스타일을 덮어썼야 합니다.
- Vue 마크 [HkLogo](./logo.md)는 새 표면에 선호되는 표기입니다: 픽셀 대신 이름 붙은 크기, 이미지가 없을 때 플레이스홀더 페이스, 허용 목록을 거친 `href` 링크, `click` 이벤트.
- 테마 미러는 [`theme::logo::Logo`](./logo.md)로 도달할 수 있습니다. 마크가 Vue 라이브러리처럼 보여야 할 때 고를 컴포넌트입니다.

## 접근성

- 마크는 이름이 `alt`인 단일 `<img>`입니다. 선언된 기본값 `"Logo"`는 컴포넌트 매크로를 거치지 못하므로(위 `alt` 주의 참조) `alt`를 생략하면 빈 값이 렌더링되고 마크는 접근성 트리에서 버려나갑니다. 로고가 사용자가 보는 것을 이름붙이는 유일한 것일 때는 항상 제품 이름을 전달하십시오.
- URL을 로드하지 못한 이미지는 박스 크기로 브라우저의 깨진 이미지 표시를 보여 줍니다. 여기서는 폴백 페이스를 제공하지 않으며, 이것이 테마 미러가 존재하는 이유 중 하나입니다.
- 엘리먼트는 포커스를 받지 않고 이미지 자체의 역할 외에는 역할이 없습니다. 장식적인 브랜드 마크에서는 이것이 올바르지만, 클릭할 수 있는 로고는 호스트가 실제 링크나 버튼으로 감싸야 합니다.

## 관련 컴포넌트

- [Logo](./logo.md) — Vue 마크의 미러로, 새 페이지에 선호되는 로고이며 `theme::logo::Logo`로 도달할 수 있습니다.
- [HkIcon](./icon.md) — 브랜드가 아닌 마크를 위해 이름으로 지정하는 단일 글리프입니다.
- [HkAvatar](./avatar.md) — 플레이스홀더 페이스를 실제로 가진 이미지 슬롯으로, 사람에 맞게 크기가 정해진 것입니다.
