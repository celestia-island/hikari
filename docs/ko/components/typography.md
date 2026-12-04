---
title: Typography 타이포그래피
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography 타이포그래피

`Typography`는 Rust 전용 텍스트 원자입니다: 자식들을 감싸는 하나의 클래스 쌍(`hk-typography`에 `hi-typography-{variant}` 단계)이며, 제목, 본문, 캡션, 인라인 코드, 흐린 텍스트, 오버라인을 아우르는 열한 가지 변형이 있습니다. 크레이트가 타입 스케일의 이름을 붙이는 유일한 곳이므로, Rust에서 글을 렌더링하는 호스트는 클래스 목록을 손으로 쓰는 대신 이것을 사용합니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Typography`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리를 잡은 컴포넌트 중 하나이며 디자인 시스템에는 그에 대응하는 Vue 쌍이 없습니다 — `packages/vue/src`는 `HkTypography`를 배포하지 않으므로 Vue 배럴에서 내보내는 것이 없고, 다른 페이지가 설명하는 공유 스타일시트 미러에도 여기서는 대응물이 없습니다. 이 컴포넌트를 문서화하는 이유는 Rust 호스트가 계속 이를 쓸 수 있게 하고, 장차의 대체물이 이주해야 할 명시적인 계약을 남기기 위해서입니다. 그 형태는 고정된 것으로, 새 글의 하우스 패턴이 아닌 것으로 취급하십시오.

- 가장 가까운 대체물은 호스트 자체 글에서의 평범한 조판입니다: 문서의 기본 서체를 한 번만 정하고, 모든 줄에 텍스트 껍데기를 뿌리는 대신 실제 마크업이 구조를 맡게 하십시오.
- 변형들 사이에서 다른 것은 클래스 목록과 엘리먼트 태그뿐입니다. 타입 스케일 자체는 `--hi-*` 변수 가족에서 옵니다(기저 `1rem`, `0.75rem`–`1.25rem` 단계에 디스플레이 크기용 `1.5rem`이 더해지고, 가장 큰 두 제목은 `1.5rem`–`1.875rem`). 그리고 여기의 어떤 것도 블록을 테마 프로바이더에 묶지 않습니다: `--color-*` 가족만 연결한 호스트에서는 텍스트가 크기는 유지하되 주변 테마에서 잉크를 받지 않습니다.
- 키캡은 텍스트 변형이 아닙니다: 그것은 [HkKbd](./kbd.md)입니다. 인용된 글 구절은 [HkQuote](./quote.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography`는 평범한 함수 `Typography(TypographyProps { … })`입니다. `rsx!` 안에서 엘리먼트 형태는 `Typography { … }`이고, `variant`, `class`, `style`은 생략할 수 있습니다. 기본 슬롯은 `children` 필드로, 자체 기본값이 없습니다 — 자식이 없는 블록은 빈 엘리먼트를 렌더링합니다.

## 타입 스케일

각 변형은 하나의 클래스이며, 클래스들은 크기, 굵기, 줄 높이에서만 다릅니다. `Body`는 기저 단계입니다. `H1`…`H6`은 스케일을 따라 내려가며 앞의 세 단계는 아래쪽 여백을 받습니다. `Muted`와 `Caption`은 조용한 단계입니다. `Overline`은 자간을 더하고 텍스트를 대문자로 만듭니다. `Code`는 고정폭 가족으로 바꾸고 조용한 인라인 칩을 칠합니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## 태그와 글의 형태

태그는 호출자가 아니라 변형을 따릅니다: `Code`는 `<code>` 엘리먼트를 렌더링하고 여섯 가지 제목 변형은 `<div>`를 렌더링하며, 나머지는 모두 `<span>`을 렌더링합니다. 즉 어떤 변형도 제목 엘리먼트를 만들어 내지 않습니다 — `H1`은 제목의 *크기*이지 그 역할이 아닙니다. 블록이 페이지 개요를 위해 실제 제목이 되어야 할 때는 호스트가 쓴 제목 엘리먼트 안에 `Typography` 블록을 넣으십시오. 그러면 개요와 타입 스케일이 별개의 결정으로 남습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## 변형과 탈출구

모든 변형은 `class`와 `style`에 짝지어집니다: `class`는 컴포넌트 자체의 두 클래스 뒤에 덧붙여지고 `style`은 같은 엘리먼트에 기록되므로, 호스트는 시트를 갈래로 나누지 않고도 한 블록을 조정할 수 있습니다. 이 쌍이 스케일에 없는 크기에 닿는 의도된 방법입니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Typography`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 이 블록은 자체 role도 이름도 추가하지 않습니다: 스크린 리더가 안내하는 것은 태그와 텍스트가 말하는 것뿐이며, 스케일은 시각적일 뿐입니다.
- `H1`…`H6`은 `<div>`를 렌더링하므로 포커스 가능한 대상도, 개요 항목도 추가하지 않습니다. 제목 의미는 호스트가 블록 주위에 쓰는 엘리먼트에서 옵니다. 이 변형들을 실제 제목 *대신* 쓴 페이지는 구별 없는 텍스트 한 덩어리로 읽힐 것입니다.
- `Code`는 `<code>` 엘리먼트이므로 보조 기술이 이미 코드로 안내합니다. 리터럴 텍스트를 자식으로 전달하고 칩은 시트가 그리게 하십시오 — 이 컴포넌트는 `aria-label`을 추가하지 않습니다.
- `caption`, `muted`, `overline`은 색과 크기에서만 `Body`와 다릅니다. 그 구별이 의미를 지닐 때(경고 줄, 필수 크기 단계)는 텍스트에서도 함께 말하십시오. 시트의 잉크는 의미적 단서가 아닙니다.
- `style`과 `class`가 유일한 조절 수단입니다: 스케일을 넘어 크기를 덮어쓰는 호스트는 결과의 대비도 확인해야 합니다. 잉크는 여전히 테마의 텍스트 슬롯에서 오기 때문입니다.

## 관련 컴포넌트

- [HkQuote](./quote.md) — 액센트 막대를 갖춘 인용 글 블록으로, 말할 내용이 있는 구절을 위한 것입니다.
- [HkKbd](./kbd.md) — 글 속에서 이름을 댄 단축키를 위한 키캡 원자입니다.
- [Comment](./comment.md) — 이 원자가 설정하는 글이 본문이 되는 댓글 블록입니다.
