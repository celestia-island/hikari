---
title: 코드 하이라이트
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight

`CodeHighlight`는 코드 **카드**입니다. 언어 레이블과 복사 컨트롤이 있는 헤더, 선택적 줄 번호 거터, 그리고 외부 하이라이터가 꾸밀 수 있도록 `language-<lang>` 클래스를 가진 `pre > code` 안의 소스로 이루어집니다. 컴포넌트 페이지가 생기기 전 문서와 편집기 패밀리에서 태어난, Rust 쪽 코드 블록 렌더링입니다.

동시에 이것은 **유지되는 짝**이며 은퇴한 것이 아닙니다. 사용자의 결정(2026-12-13, 2026-12-14 재확인)은 두 렌더러가 하나의 계약을 유지한다는 것 — *两边要对等* — 입니다. Vue 쪽 절반 `HkCodeHighlight`가 착지하면 chest 등록 마법사의 코드 카드는 그쪽으로 옮겨 갑니다(evernight의 임베디드 UI가 뒤따릅니다). 이 Rust 쪽 절반은 Vue 쌍둥이가 착지했을 때 둘이 하나의 컴포넌트로 남기 위해 존재합니다. `lagrange` — 한때 모든 코드 카드를 이 컴포넌트로 렌더링하던 문서 사이트 생성기 — 는 lagrange #262에서 이 카드의 **자체 사본**을 가져 더 이상 이 크레이트에 의존하지 않습니다. 이 복귀는 그 이전에 의존하지 않습니다. **이 페이지는 Rust 쪽을 문서화합니다.** Vue 쌍둥이는 별도의 변경으로 출하되며, 그때 이 페이지에 TSX 펜스가 더해집니다. 아래 어디에도 아직 존재하지 않는 Vue 컴포넌트를 설명하지 않습니다.

- **diff**는 이 컴포넌트가 아닙니다. [DiffViewer](./diff-viewer.md)가 변경을 파싱하고 접습니다.
- **상호작용** 세션은 [Terminal](./terminal.md)입니다. 이 카드는 정적 텍스트입니다.
- **렌더링된 문서 내부**의 펜스 코드는 [MarkdownRenderer](./markdown-renderer.md)의 일입니다. 이 카드는 호스트가 직접 배치하는 독립 블록입니다.

## 임포트

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight`는 크레이트 루트의 평범한 함수 `CodeHighlight(CodeHighlightProps { … })`이고 `CodeHighlightProps`는 프렐류드에 있습니다. `CodePalette`는 프렐류드에 **없는** 크레이트 루트 이름이므로, 이름을 쓴다면 `hikari_components::*`에서 임포트하십시오. 이 페이지에 TSX 임포트가 없는 이유는 Vue 절반이 별도 변경이기 때문이며, 그것이 착지하면 그 펜스가 이 옆에 놓입니다.

## 헤더와 그 두 클러스터

헤더는 선택적입니다(`show_header`, 기본값 `true`). 렌더링되면 **왼쪽** 클러스터에 레이블과 호스트가 그 뒤에 도킹한 추가 표식이 들어가고, **오른쪽** 클러스터에 호스트의 `actions`가 먼저, 그다음 카드 자신의 복사 컨트롤이 들어갑니다. 패밀리의 헤더 액션 순서이며 카드 자신의 컨트롤이 모서리에 가장 가깝습니다.

레이블은 `label`이 있으면 그것이고, 없으면 원시 `language` 토큰입니다. `language`는 두 역할을 합니다. 가시 토큰이며 **동시에** `code` 요소의 `language-{lang}` 클래스로, 외부 하이라이터(Prism, highlight.js)와의 통합점입니다. 컴포넌트 자체는 토크나이저를 일절 출하하지 않습니다. `label_extra`는 레이블 뒤의 슬롯입니다(배지, `<kbd>` 힌트, 파일명 칩).

`show_header: false`는 헤더 **전체**를 닫습니다. `actions`도 복사 컨트롤도 헤더에 속하므로 함께 사라집니다. 따라서 끄는 호스트는 여전히 필요한 모든 액션을 직접 렌더링해야 합니다.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

이 단일 펜스 카드가 컴포넌트의 기본 형태 전부입니다. 렌더링된 카드는 `data-framed="true"`, `data-palette="tokyonight"`, `rust` 레이블과 `Copy` 버튼을 가진 `.hk-code-highlight-header`, 3줄 거터, 그리고 소스를 담는 `pre.hk-code-highlight-code > code.language-rust`를 지닙니다.

## 소스, 줄 번호, 프레임 모드

`code`는 소스 텍스트입니다. 거터는 1부터 `line_count`까지 매기고 줄마다 `div.hk-code-highlight-line-number` 하나를 둡니다. `line_numbers: false`면 거터를 완전히 건너뜁니다. `framed`(기본값 `true`)는 카드 자체의 테두리, 모서리 반경, 그림자를 유지합니다. 삽입된 페인은 `false`를 넘겨 바깥 카드가 유일한 액자를 소유합니다. `max_height`는 콘텐츠 상자에 `max-height`와 `overflow-y: auto`를 설정하여 긴 파일이 대화상자 안에 머물게 합니다.

`code_html`은 이미 하이라이팅한 호스트를 위한 탈출구입니다. 하이라이팅된 **소스 마크업**이 `code`를 이기고 HTML로 주입됩니다. 이것이 있는 이유는 서버 측 하이라이터(문서 렌더러의 syntect 파이프라인)가 자신의 span을 버리지 않고는 이 카드에 평문을 넘길 수 없기 때문입니다. 카드의 일은 크롬이고, 토큰 마크업은 그것을 만들 수 있는 사람의 것입니다. 신뢰된 마크업만: 이스케이프 없이 주입됩니다.

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

두 번째 카드는 모든 헤더 슬롯을 한 번에 보여 줍니다. 레이블은 파일명 `src/main.rs`(`rs` 토큰을 덮어씁니다)이고, "readonly" 표식은 `label_extra`에 타며, 호스트의 "Raw" 버튼은 오른쪽 클러스터에서 복사 컨트롤 **앞**에 앉고, 콘텐츠는 `12rem`으로 제한되어 자체 스크롤을 가지며, `palette: CodePalette::GithubLight`가 `data-palette` 속성을 `github-light`로 바꿉니다. `language`는 가시 레이블이 더는 보여 주지 않아도 `language-rs`로 `code` 요소에 도달합니다. 두 역할은 독립적입니다.

## 팔레트, 복사와 정직한 피드백

`palette`는 여섯 가지 자족적 토큰 세트 중 하나를 고릅니다. `TokyoNight`(기본값), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight`이고, 각각 `data-palette` 값, 따라서 명시적 CSS 변수 세트로 공개됩니다. **렌더링된** 카드 루트는 항상 기본 세트를 지닙니다(컴포넌트는 항상 `data-palette`를 내보내고, 토큰 규칙은 그것을 키로 삼습니다). 따라서 아무것도 고르지 않아도 읽을 수 있는 토큰이 그려집니다. 여섯 세트는 콘텐츠로 출하되므로 Rust 호스트는 테마 제공자가 필요 없습니다. **카드 시트의 모든 규칙은 `.hk-code-highlight` 아래로 한정됩니다**. Prism(`.token-*`)과 syntect(`.comment`, `.keyword` 등) 두 어휘의 토큰→변수 매핑도 마찬가지입니다. 이 시트는 `register_all()`로 호스트의 번들에 등록되므로, 맨 `.label` / `.tag` / `.number` 선택자는 호스트 자신의 문서를 다시 칠하게 됩니다. 카드를 한 번도 렌더링하지 않는 호스트는 규칙도 `:root` 사용자 정의 속성도 얻지 않습니다. (Vue 쪽의 무관한 펜스 코드 경로 [MarkdownRenderer](./markdown-renderer.md)는 호스트가 제공한 전역 `hljs`로 하이라이팅하며, 둘은 팔레트 어휘를 공유하지 않습니다.)

`copyable`(기본값 `true`)은 복사 컨트롤을 더하고, `copy_as_icon`(기본값 `false`)은 패밀리의 표준 `IconButton`으로 렌더링하며, `copy_icon_size`는 그 아이콘의 단을 고릅니다. 복사 컨트롤 자체의 레이블이 `components.hk.code.copy`를 읽고, 결과는 `components.hk.code.copyOk` / `components.hk.code.copyFailed`를 읽습니다(크레이트 컴포넌트 카탈로그의 철자이며, 호스트는 자체 번들로 번역을 공급합니다). 컨트롤의 **겉모습은 일정합니다**. 결코 "Copied"로 뒤집히지 않고 리셋 타이머도 없습니다. 실제 기록 결과는 크레이트 자체의 토스트 저장소에 `components.hk.code.copyOk` / `components.hk.code.copyFailed`로 밀려 들어가며, 패밀리의 `ToastComponent`를 렌더링하는 호스트는 "Copied"나 "Copy failed"를 보지만 그것이 없는 호스트는 아무것도 듣지 못합니다. 클릭은 조용하고 버튼은 결코 거짓말하지 않습니다.

<!-- api:start -->
## API

### Rust

**속성** — `CodeHighlight`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 접근성

- 복사 컨트롤은 같은 i18n 키(`components.hk.code.copy`)에서 온 `aria-label`과 `title`을 모두 가진 실제 `<button>`이라서 툴팁과 접근 가능한 이름이 일치하고, 보이는 단어 "Copy"는 버튼의 유일한 이름이 아니라 자식입니다. 아이콘 변형도 같은 두 속성을 유지하고 글리프만 숨깁니다.
- 헤더 레이블은 제목이 아니라 평범한 `<div>`이므로 코드 카드는 아웃라인 항목을 더하지 않습니다. 블록을 아웃라인에 넣어야 하는 페이지는 제목이 붙은 `SectionCard`로 감싸십시오.
- 줄 번호는 숫자를 텍스트로 가진 role 없는 `<div>`입니다. 스크린 리더는 거터를 코드와 뒤섞인 숫자로 읽으므로, 숫자가 잡음인 렌더링된 문서 안에서는 `line_numbers: false`를 설정할 가치가 있습니다.
- `code_html`은 신뢰된 HTML로 주입되고 **정제되지 않습니다**. 호스트가 넘기는 무엇이든 어떤 속성을 포함해 DOM의 일부가 됩니다. 여러분이 만든 마크업을 넘기고, 사용자 입력은 결코 넘기지 마십시오.
- 복사 결과는 토스트 저장소를 통해서만 낭독됩니다. `ToastComponent`가 없는 호스트는 성공하든 실패하든 스크린 리더 사용자에게 아무 피드백도 주지 못하고, 일정한 버튼 겉모습도 시각적 피드백을 주지 않습니다. 그것이 중요하면 자체 낭독을 밀어 넣으십시오.
- 키보드 트랩도 포커스 관리도 없습니다. 정지점은 렌더 순서대로 호스트의 `actions`와 복사 컨트롤뿐입니다.

## 관련 컴포넌트

- [Terminal](./terminal.md) — 살아 있는, 입력할 수 있는 표면. 코드 블록이 정적이기를 그칠 때의 자연스러운 목적지입니다.
- [MarkdownRenderer](./markdown-renderer.md) — 렌더링된 문서 내부의 펜스 코드 경로.
