---
title: 로고
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo 로고

`HkLogo`는 브랜드 마크입니다: 이미지(`src`)나 플레이스홀더 페이스 — `alt`의 첫 글자, 또는 `alt`가 비어 있을 때 크레이트의 레이어 글리프를 담은 톤 색 타일 — 를 보여 주는 정사각형 둥근 슬롯입니다. 크기는 이름 붙은 단계(`xs` … `xl`)가 전부이고 픽셀 숫자는 절대 쓰지 않으므로, 헤더, 스플래시 화면, 푸터가 세 가지 규모에서 이미지 자산 세 번을 두지 않고 하나의 마크를 공유할 수 있습니다.

- 툴바이나 메뉴의 다섯 번째 글리프는 [HkIcon](./icon.md)입니다. 로고는 제품 자신을 상징하는 유일한 마크입니다.
- 홈으로 이동하는 로고는 `href`를 쓰십시오: 루트가 `<a>`가 되고 같은 박스를 유지합니다.
- Rust 페이지에는 `Logo`라는 이름의 컴포넌트가 **두 개** 있습니다. 이 페이지는 Vue 마크의 미러이며 `theme::logo::Logo`로 도달할 수 있습니다 — 아래 샘플은 이름 있는 임포트로 그것을 명시합니다. 크레이트 루트의 `Logo`는 관계 없는 더 오래된 이미지 컴포넌트로, [Logo (Rust 버전)](./logo-rust.md)에 문서화되어 있습니다. 둘은 서로의 미러가 **아닙니다**.

## 임포트

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust 미러는 `theme::logo::Logo`이고 문서 래퍼에서 그것을 읽으려면 이름 있는 임포트 하나가 필요합니다. 이유는 래퍼가 크레이트 루트와 prelude를 모두 glob 임포트하는데 둘 다 `LogoProps`를 가지기 때문입니다 — 크레이트 루트의 것은 [Logo (Rust 버전)](./logo-rust.md)(`basic::image`) 속하고 prelude의 것은 미러 속하입니다. 따라서 그 glob들 위에서 맨 `Logo { … }`를 쓰면 `` error[E0659]: `LogoProps` is ambiguous ``가 보고됩니다. rsx 안에서 `theme::Logo { … }`를 쓰면 매크로가 맨 식별자만 받으므로 다른 방식으로 실패합니다.

해결책은 이름 있는 임포트입니다. 이는 모호성을 해소하고 매크로의 요구도 충족합니다(메크로는 태그 표기에서 `<Tag>Props`를 조합하므로 `Logo` → `LogoProps`가 되어 이름 있는 것을 찾습니다):

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

아래의 모든 Rust 예제는 그 줄로 시작합니다. glob 대신 이름으로 임포트하는 애플리케이션은 이 충돌을 마주하지 않습니다.

크레이트 루트를 glob 임포트하지 않는 애플리케이션에서는 다음과 같습니다:

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

Rust 형태는 평범한 함수 `Logo(LogoProps { … })`이고, `LogoSize`가 다섯 단계를 전달하며 prelude에는 없습니다.

## 크기

다섯 단계가 `sizeMap` 레코드에 매핑됩니다: `xs` = 1.25rem, `sm` = 1.625rem, `md` = 2rem(기본값), `lg` = 3.5rem, `xl` = 5rem. 단계는 내부 박스의 너비 *와* 높이를 설정합니다. 플레이스홀더도 같은 정사각형을 유지하므로, 이미지를 이니셜 페이스로 바꾸는 템플릿도 레이아웃이 변하지 않습니다.

Vue의 해석 단계는 `sizeMap[size] ?? sizeMap.md`이므로 알 수 없는 토큰(빈 문자열 포함)은 없는 길이가 아니라 `md`로 해석됩니다. Rust 미러는 같은 레코드를 `LOGO_SIZE_MAP`으로, 같은 `??` 가드를 `logo_size_from_str`에 가지며, 컴파일 시점 형태를 선호하는 호출자를 위해 타입화된 `LogoSize` 열거형(`Xs`, `Sm`, `Md`, `Lg`, `Xl`)을 더합니다.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## 이미지 또는 플레이스홀더

`src`가 있으면 마크는 `size`로 크기가 정해진 `<img class="hk-logo-img">`이고 `alt`가 그대로 쓰입니다. 없으면 — 빈 `src`도 Vue의 참/거짓 검사와 같은 것으로 취급되므로 — 마크는 팔레트의 기본 색으로 채워진 `<div class="hk-logo-placeholder">`가 되어 `alt`의 첫 문자를 대문자로 보여 주거나, `alt`가 없으면 레이어 글리프를 보여 줍니다.

Rust 미러는 그 분기를 바이트 수준으로 재현합니다(`has_src`는 `src`가 비어 있지 않은 것이므로 `None`과 `Some("")` 모두 플레이스홀더 페이스를 취합니다). `display:contents` 호스트에 `dangerous_inner_html`로 내보내는 인라인 JSX 글리프도 포함되어 SVG가 추가 박스를 얻지 않습니다.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

샘플은 외부 자산이 필요 없도록 인라인 `data:` 이미지를 씁니다. 마지막 두 개는 이름을 전달하는 분기를 보여 줍니다: 이니셜은 첫 문자의 대문자(`"celestia"` → `C`)이고, `alt`가 전혀 없으면 플레이스홀더는 현지화된 "로고"라는 단어를 접근 가능한 이름으로 사용합니다.

## 링크

`href`는 바깥 엘리먼트를 `<div class="hk-logo">` 대신 `<a class="hk-logo">`로 만듭니다. 박스, 마크, 클릭 이벤트는 둘 다 동일하므로 홈으로 이동하는 헤더 로고를 한 줄의 변경으로 만들 수 있습니다. `href`는 라이브러리 나머지와 같은 계약 허용 목록(`safeHref`)을 거친다: `http(s)`, `mailto`, `tel`, 루트 상대 경로, 프래그먼트, `./` / `../`는 그대로 통과하고, 나머지 — 특히 `javascript:` — 는 `#`으로 중화되므로 앵커는 클릭 가능한 채로 동작하지 않습니다. Rust 미러는 같은 목록의 검증된 포트(`layout::nav_item::safe_href`)를 규칙의 두 번째 사본 대신 재사용합니다.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## 상호작용

마크는 링크여부와 관계없이 박스 어디든 누르면 `click`을 발생시킵니다. `href`가 있으면 누름이 앵커 이동도 수반하므로, 을 가로채는 호스트는 발생시키는 이벤트에서 `preventDefault`를 호출해야 합니다. Rust 미러는 같은 누름을 `onclick`으로 전달하고 자체 상태를 유지하지 않습니다.

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

샘플은 이동을 차단해 카운터가 페이지에 남습니다: 마크를 누르면 문서를 떠나는 대신 카운터가 증가합니다. 이 섹션에 Rust 펜스가 없는 것은 의도적입니다 — 카운터는 상호작용이고 정적 스냅샷은 그것을 실행할 수 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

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

**두 형태의 차이.** 위의 Rust 표를 믿기 전에 이를 읽으십시오. `Logo`는 이 크레이트에서 공유되는 단 하나의 이름이며, `component_api`는 페이지의 `component.rust: Logo`를 `basic/image.rs`의 크레이트 루트 컴포넌트 — 더 오래된 [Logo (Rust 버전)](./logo-rust.md) — 로 해석합니다. 그래서 표는 미러가 아니라 그 컴포넌트의 필드(`src: String`, `alt`, `height`, `max_width`, `class`)를 나열합니다.

이 페이지가 문서화하는 `theme::logo` 미러는 다른 구조체를 받습니다:

| prop | 타입 | 기본값 |
| --- | --- | --- |
| `src` | `Option<String>` | `None` — `None` 이거나 빈 문자열이면 플레이스홀더 페이스를 그립니다 |
| `alt` | `String` | `""` — 이미지 `alt`, 플레이스홀더 레이블, 이니셜 소스 |
| `size` | `LogoSize` | `LogoSize::Md` — `Xs`, `Sm`, `Md`, `Lg`, `Xl` |
| `href` | `Option<String>` | `None` — `safeHref`를 거칩니다 |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` — 호스트의 누름을 다시 발생시킵니다 |

그 다섯 필드는 미러 자체의 헤더가 문서화하고 단위 테스트가 구성하는 필드입니다. 이 페이지의 펜스는 그것들을 사용할 수 없으므로([임포트](#import) 참조) 표는 생성되지 않고 `packages/components/src/theme/logo.rs`에서 인용됨니다. 위의 생성된 필드 목록을 소유하는 페이지는 [Logo (Rust 버전)](./logo-rust.md)입니다.

## 접근성

- 이미지가 있을 때 마크의 이름은 `alt`입니다. 짧게 유지하십시오 — 문장이 아니라 제품이나 사이트 이름이어야 하는데, 주위의 앵커가 그 텍스트를 링크 이름으로 상속하기 때문입니다.
- 이미지가 없으면 플레이스홀더가 `role="img"`와 `aria-label`을 가지며, `alt`가 주어지면 그 값이, 그렇지 않으면 현지화된 "로고" 폴백입니다. 따라서 빈 `alt`도 여전히 마크를 이름붙이며 장식으로 만들지는 않습니다. 템플릿 마크를 접근성 트리에서 숨기려면 로고를 전혀 렌더링하지 마십시오.
- 이니셜 페이스는 대문자 한 글자를 보여 주지만 이름은 전체 `alt`로 남습니다 — 스크린 리더는 "C"가 아니라 "Celestia"를 읽습니다.
- 링크 형태는 `<a>`이므로 탭 순서에 들어가고 시트가 두 고리 `:focus-visible` 아웃라인을 준다. `<div>` 형태는 포커스를 받지 않습니다. 링크가 아닌 로고는 클릭할 수 있는 가구가 되어서는 안 되므로 버튼인 것처럼 `click` 핸들러를 붙이지 마십시오. 마크가 반드시 버튼이어야 한다면 실제 `<button>`으로 감싸고 그 버튼에 레이블을 지정하십시오.
- `href` 값이 실패하면 `#`으로 닫히므로 악의적이거나 잘못 입력된 scheme은 마크를 아무 곳으로도 이동하지 않는 무효 앵커로 만듭니다. 이는 컴포넌트가 신뢰할 수 없는 값에 대한 의도된 실패입니다.

## 관련 컴포넌트

- [Logo (Rust 버전)](./logo-rust.md) — 크레이트 루트의 `Logo`입니다: 이 페이지의 Rust 이름을 공유하는 더 오래된 이미지 컴포넌트이며 미러가 아닙니다.
- [HkIcon](./icon.md) — 브랜드가 아닌 모든 마크를 위한 글리프 원자입니다.
- [HkAvatar](./avatar.md) — 같은 플레이스홀더 발상을 가지고 사람에 맞게 크기가 정해진 신원 이미지입니다.
- [EmptyState](./empty-state.md) — 마크가 보통 초대 문구 위에 놓이는 곳입니다.
