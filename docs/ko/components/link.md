---
title: 링크
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link 링크

`Link`는 Rust 전용 앵커 단자입니다: `hk-link` 클래스, 호스트의 `href`, 선택적인 `target`, 그리고 자식을 텍스트로 가진 `<a>`이며, 배포되는 상태 문법은 호버 밑줄과 오프셋, 포커스 링, 눌린 상태, 방문한 잉크를 덧습니다. 이 크레이트가 링크를 이름붙이는 유일한 곳이므로, 기본 앵커를 원하는 Rust 호스트는 `<a>`를 손으로 쓰지 않고 이것을 쓰면 됩니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Link`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리를 잡은 컴포넌트 중 하나이며 디자인 시스템에는 그에 대응하는 Vue 쌍이 없습니다 — `packages/vue/src`는 `HkLink`를 배포하지 않으므로 Vue 배럴에서 내보내는 것이 없고, 다른 페이지가 설명하는 공유 스타일시트 미러에도 여기서는 대응물이 없습니다. 이 컴포넌트를 문서화하는 이유는 Rust 호스트가 계속 이를 쓸 수 있게 하고, 장차의 대체물이 이주해야 할 명시적인 계약을 남기기 위해서입니다. 그 형태는 고정된 것으로 취급하십시오. 새로운 링크의 모음 패턴은 아닙니다.

- 가장 가까운 대체물은 네이티브 `<a>` 엘리먼트입니다: `a { href: "https://example.com", class: "hk-link", "Read the handbook" }`는 표준 엘리먼트 의미와 함께 이 컴포넌트의 모양을 얻으며, 텍스트 옆의 `Icon`이 선행 마크 역할을 합니다.
- prop으로 설정되는 것은 `href`와 `target` 뿐입니다. 링크가 흔히 필요로 하는 나머지 — `rel`, `hreflang`, `download`, `aria-*` — 는 노출하지 않으므로 그러한 링크는 호스트 자신의 `<a>`입니다.
- 시트의 크기(`hk-link-xs`…`hk-link-lg`), 색(`hk-link-secondary`, `-danger`), `-underlined`, `-ghost`, `-external` 클래스에는 뒤받추는 prop이 없습니다: `class`를 통해 클래스 문자열을 전달해야만 도달할 수 있습니다.

## 임포트

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link`는 평범한 함수 `Link(LinkProps { … })`입니다. `rsx!` 안에서 엘리먼트 형태는 `Link { … }`이고 모든 prop을 생략할 수 있으며, `href`를 생략하면 `href="#"`, 즉 현재 페이지가 렌더링됩니다. prop DSL이 읽는 것은 괄호 형태 `#[default(expr)]`뿐이며, 등호 형태 `#[default = "#"]`는 이름/값 쌍으로 해석되어 조용히 버려집니다. 이 링크는 오랫동안 소스에는 `"#"`이라 적어 두고 `""`를 내보냈지만, 이제는 매크로가 읽는 형태로 기본값을 선언합니다. 의도한 `String`을 전달하고 자식도 전달하십시오 — 그것이 텍스트이며 시트는 플레이스홀더를 그리지 않습니다.

<!-- MUT:P1 — prop DSL이 `#[default = expr]`을 받아들이게 되면 이 문장이 선언하는 기본값도 함께 거짓이 됩니다—렌더링되는 `href`가 `""`로 돌아가고 `props_default_form_tests.rs::the_link_renders_its_documented_default_href`가 빨간불이 됩니다. MUT:P2 — 업스트림 매크로가 등호 형태를 오류로 만들면 MUT:P1의 전제가 만료되니, 앵커를 지우지 말고 이 문장을 고쳐 쓰십시오. -->

## Href와 target

`href`는 앵커에 그대로 쓰이며 컴포넌트는 것을 정규화하거나 검증하지 않습니다. 따라서 빈 문자열은 현재 페이지로 가는 링크입니다. `target`은 비어 있으면 생략됩니다 — 빈 `target`은 `target="_blank"`이 아니라 `target`이 없는 것과 같습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## 클래스 후크

`class`는 `hk-link` 뒤에 덧셔지고 `style`은 앵커에 쓰입니다. 시트는 컴포넌트가 스스로 설정하지 않는 수정자 클래스를 배포하므로, 밑줄이 있는 링크, 조용한 링크, 파괴적인 링크를 원하는 호스트는 prop이 아니라 클래스 이름을 전달합니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## 인라인 위치

`display: inline-flex`이므로 문단 안에서 인라인 박스처럼 동작합니다 — 그리고 인라인-flex 박스가 그러하듯 자신의 베이스라인과 정렬을 가지므로, 도입 문장이 위쪽에 엉띄 줄을 밀어낼 수 도 있습니다. 주변 레이아웃이 빽빽하다면 `Link`를 자신의 줄에 두거나 짧은 flex 행 안에 두십시오.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Link`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 이름은 자식에서 오고 `aria-label`은 없습니다. 텍스트가 "열기"인 링크가 한 행에 반복되면 모두 같은 링크로 읽히므로, 텍스트가 어디로 가는지 말하게 하십시오.
- `target="_blank"`은 `rel` 없이 적용됩니다: 새 탭은 `noopener`를 받지 못합니다. 컴포넌트는 `rel`을 노출하지 않으므로 그것이 필요한 외부 링크는 호스트 자신의 `<a>`입니다.
- 시트가 `focus-visible` 아웃라인(`2px`, 오프셋 `2px`)을 그리므로 앵커는 키보드로 도달 가능하고 보입니다. 눌린 상태는 앵커를 확대하기도 하는데, 시트의 줄인동작 블록이 그것을 끄니다.
- 방문한 상태에는 자체 잉크(`--hi-secondary`)가 있습니다 — 문단에서는 유용하지만 버튼 형태 링크에서는 오해를 줄 수 있습니다. 방문 상태를 스크린 리더에 알리는 것은 아무것도 없으며 색상이 유일한 단서입니다.
- 기본 링크는 호버 전까지 밑줄이 없기 에 `hk-link-underlined`가 있습니다. 글뭉치 안에서 핵심적인 링크는 색상만 믿고 기대지 말고 그 클래스를 전달해야 합니다.

## 관련 컴포넌트

- [Typography](./typography.md) — 링크가 들어가는 문단을 위한 텍스트 단자입니다.
- [Arrow](./arrow.md) — 링크 텍스트 뒤에 마크가 필요할 때 쓰는 방향 표시입니다.
- [HkQuote](./quote.md) — 링크가 적힌 메시지에서 빠져나가는 길이 될 때 쓰는 인용 문단 블록입니다.
