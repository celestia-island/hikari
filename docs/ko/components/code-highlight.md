---
title: 코드 하이라이트
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight 코드 하이라이트

`CodeHighlight`는 코드 **카드**입니다. 언어 레이블과 복사 컨트롤이 있는 헤더, 선택적 줄 번호 거터, 그리고 외부 하이라이터가 꾸밀 수 있도록 `language-<lang>` 클래스를 가진 `pre > code` 안의 소스로 이루어집니다. 컴포넌트 페이지가 생기기 전 문서와 편집기 패밀리에서 태어난, Rust 쪽 코드 블록 렌더링입니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `packages/vue/src`에는 `HkCodeHighlight`가 없고 Vue 쌍둥이도 전혀 없습니다. 코드에 대한 Vue 렌더러는 `HkMarkdownRenderer`의 펜스 블록(지연 `useHighlight` 인프라로 하이라이팅)과 `HkToolBlock`이고, 어느 것도 이 카드의 크롬을 미러링하지 않습니다. Rust 컴포넌트를 문서화하는 것은 Rust 호스트가 계속 쓸 수 있게 하고 언젠가의 대체물이 마이그레이션해 올 명시적 계약을 두기 위해서입니다. **그 형태는 새 코드 UI의 하우스 패턴이 아니라 동결된 것으로 취급하십시오.**

- 탭 바 대체물이 왔을 때 방향은 반대쪽이었습니다. [Terminal](./terminal.md)과 마크다운 렌더러가 *살아 있는* 표면을 소유하며, 오늘 코드 카드가 필요한 호스트는 이 컴포넌트를 새 자리로 보내는 대신 `SectionCard` + `MarkdownRenderer`로 만듭니다.
- **diff**는 이 컴포넌트가 아닙니다. [DiffViewer](./diff-viewer.md)가 변경을 파싱하고 접습니다.
- **상호작용** 세션은 [Terminal](./terminal.md)입니다. 이 카드는 정적 텍스트입니다.

## 임포트

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight`는 크레이트 루트의 평범한 함수 `CodeHighlight(CodeHighlightProps { … })`이고, `CodeHighlightProps`는 prelude에 있습니다. `CodePalette`는 prelude에 **없는** 크레이트 루트 이름으로, 이름 붙이려면 `hikari_components::*`에서 임포트하십시오. Vue 쪽에는 임포트할 것이 없어서 이 페이지에는 TSX 임포트가 없습니다.

## 헤더와 그 두 클러스터

헤더는 선택 사항입니다(`show_header`, 기본값 `true`). 렌더링되면 **왼쪽** 클러스터가 레이블과 호스트가 그 뒤에 도킹한 추가 마크를 담고, **오른쪽** 클러스터가 호스트의 `actions`를 먼저, 그다음 카드 자체의 복사 컨트롤을 담습니다. 패밀리의 헤더 액션 순서이며, 카드 자체의 컨트롤이 모서리에 가장 가깝습니다.

레이블은 설정되어 있으면 `label`, 아니면 원시 `language` 토큰입니다. `language`는 이중 역할을 합니다. 보이는 토큰이자 `code` 요소의 `language-{lang}` 클래스이며, 외부 하이라이터(Prism, highlight.js)와의 통합 지점입니다. 컴포넌트 자체는 토커나이저를 배포하지 않습니다. `label_extra`는 레이블 뒤의 슬롯입니다(배지, `<kbd>` 힌트, 파일명 칩).

`show_header: false`는 헤더 **전체**를 닫습니다. `actions`와 복사 컨트롤은 헤더 범위이고 함께 사라지므로, 끄는 호스트는 여전히 필요한 모든 액션을 직접 렌더링해야 합니다.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

이 단일 펜스 카드가 컴포넌트의 기본 형태 전부이며, 일부러 단일 펜스입니다. **짝지을 Vue 대응물이 없고**, 가짜 TSX 쌍둥이를 쓰는 것이야말로 레거시 페이지가 해서는 안 되는 유일한 일입니다. 렌더링된 카드는 `data-framed="true"`, `data-palette="tokyonight"`, `rust` 레이블과 `Copy` 버튼을 담은 `.hk-code-highlight-header`, 세 줄 거터, 소스를 담은 `pre.hk-code-highlight-code > code.language-rust`를 지닙니다.

## 소스, 줄 번호와 프레임 모드

`code`는 소스 텍스트이고, 거터가 1부터 `line_count`까지 번호를 매기며 줄마다 `div.hk-code-highlight-line-number` 하나이고, `line_numbers: false`이면 거터가 완전히 생략됩니다. `framed`(기본값 `true`)는 카드 자체의 테두리, 반경, 그림자를 유지하고, 임베디드 패널은 `false`를 넘겨 바깥 카드가 유일한 프레임을 소유하게 합니다. `max_height`는 내용 상자에 `max-height`와 `overflow-y: auto`를 설정하며, 긴 파일이 대화 상자 안에 머무는 방식입니다.

`code_html`은 이미 하이라이팅한 호스트를 위한 탈출구입니다. 이미 하이라이팅된 **소스 마크업**이 `code`를 이기고 HTML로 주입됩니다. 서버 측 하이라이터(문서 렌더러의 syntect 파이프라인)가 스팬을 버리지 않고는 이 카드에 일반 텍스트를 넘길 수 없기 때문이며, 카드의 일은 크롬이고 토큰 마크업은 그것을 만들 수 있는 쪽의 것입니다. 신뢰된 마크업 전용입니다. 이스케이프 없이 주입됩니다.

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

두 번째 카드는 모든 헤더 슬롯을 한꺼번에 보여 줍니다. 레이블은 파일명 `src/main.rs`(`rs` 토큰을 덮어씁니다), "readonly" 노트는 `label_extra`에, 호스트의 "Raw" 버튼은 오른쪽 클러스터에서 복사 컨트롤 **앞에** 앉고, 내용은 자체 스크롤과 함께 `12rem`으로 제한되며, `palette: CodePalette::GithubLight`가 `data-palette` 속성을 `github-light`로 바꿉니다. 보이는 레이블이 더는 보여 주지 않아도 `language`는 여전히 `language-rs`로 `code` 요소에 도달합니다. 두 역할은 독립적입니다.

## 팔레트, 복사와 정직한 피드백

`palette`는 여섯 가지 자족적 토큰 세트 중 하나를 고릅니다. `TokyoNight`(기본값), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight`이고, 각각 `data-palette` 값, 따라서 명시적 CSS 변수 세트로 공개됩니다. 아무것도 고르지 않으면 `data-palette`가 기본값에 머물고 카드는 팔레트 CSS를 지어내지 않습니다. 이는 의도된 것입니다. Vue 쪽 `HkToolBlock`(호스트 테마의 `--code-*` 패밀리를 읽습니다)과 달리, 이 카드는 팔레트를 콘텐츠로 배포하여 Rust 호스트가 테마 제공자 없이도 읽을 수 있는 코드 블록을 얻습니다.

`copyable`(기본값 `true`)은 복사 컨트롤을 더하고, `copy_as_icon`(기본값 `false`)은 텍스트 버튼 대신 패밀리의 표준 `IconButton`으로 렌더링합니다. 둘 다 같은 `hikari.code.copy` 키를 읽습니다. 컨트롤의 **겉모습은 일정합니다**. 결코 "Copied"로 뒤집히지 않고 리셋 타이머도 없습니다. 실제 기록 결과는 크레이트 자체의 토스트 저장소로 밀려 들어갑니다. 패밀리의 `ToastComponent`를 렌더링하는 호스트는 "Copied"나 "Copy failed"를 보지만, 그것이 없는 호스트는 아무것도 듣지 못합니다. 클릭은 조용하고 버튼은 결코 거짓말하지 않습니다.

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

- 복사 컨트롤은 같은 i18n 키(`hikari.code.copy`)에서 온 `aria-label`과 `title`을 모두 가진 실제 `<button>`이라서 툴팁과 접근 가능한 이름이 일치하고, 보이는 단어 "Copy"는 버튼의 유일한 이름이 아니라 자식입니다. 아이콘 변형도 같은 두 속성을 유지하고 글리프만 숨깁니다.
- 헤더 레이블은 제목이 아니라 평범한 `<div>`이므로 코드 카드는 아웃라인 항목을 더하지 않습니다. 블록을 아웃라인에 넣어야 하는 페이지는 제목이 붙은 `SectionCard`로 감싸십시오.
- 줄 번호는 숫자를 텍스트로 가진 role 없는 `<div>`입니다. 스크린 리더는 거터를 코드와 뒤섞인 숫자로 읽으므로, 숫자가 잡음인 렌더링된 문서 안에서는 `line_numbers: false`를 설정할 가치가 있습니다.
- `code_html`은 신뢰된 HTML로 주입되고 **정제되지 않습니다**. 호스트가 넘기는 무엇이든 어떤 속성을 포함해 DOM의 일부가 됩니다. 여러분이 만든 마크업을 넘기고, 사용자 입력은 결코 넘기지 마십시오.
- 복사 결과는 토스트 저장소를 통해서만 낭독됩니다. `ToastComponent`가 없는 호스트는 성공하든 실패하든 스크린 리더 사용자에게 아무 피드백도 주지 못하고, 일정한 버튼 겉모습도 시각적 피드백을 주지 않습니다. 그것이 중요하면 자체 낭독을 밀어 넣으십시오.
- 키보드 트랩도 포커스 관리도 없습니다. 정지점은 렌더 순서대로 호스트의 `actions`와 복사 컨트롤뿐입니다.

## 관련 컴포넌트

- [Terminal](./terminal.md) — 살아 있고 입력을 받는 표면으로, 정적이기를 그만두는 코드 블록이 갈 자연스러운 목적지입니다.
