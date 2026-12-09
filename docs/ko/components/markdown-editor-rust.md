---
title: 마크다운 편집기 (Rust 버전)
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor (Rust) 마크다운 편집기 (Rust 버전)

`MarkdownEditor`는 Rust 크레이트 고유 컴포넌트(미러 이전의 원본)입니다: Rust 크레이트의 더 오래된 마크다운 편집기로, 선택적 툴바와 모드 전환(편집 / 미리보기 / 분할), 단순화된 렌더러를 가진 테두리 컨테이너입니다. 기존 Rust 페이지를 계속 빌드되게 유지하며, 편집기 복합체에는 이름만 둘러붙입니다.

[MarkdownEditor](./markdown-editor.md)의 미러가 **아닙니다**. Vue의 `HkMarkdownEditor`는 구성이 다른 별도 컴포넌트입니다: 툴바 동작이 현재 선택을 순수 변환하는 두 판 편집기, [MarkdownRenderer](./markdown-renderer.md)를 통한 라이브 미리보기, 세 가지 뷰 제어, 이미지 드롭 보고 채널입니다. 이 파일의 어느 것도 그것과 공유되지 않습니다.

### 언제 쓰는가

- 이미 이런 모양을 렌더링하는 Rust 페이지를 마이그레이션하는 동안에 쓰십시오. 새 작업에는 Vue의 [MarkdownEditor](./markdown-editor.md)를 쓰십시오.
- Vue 쪽은 없습니다: `packages/vue/src/index.ts`는 `HkMarkdownEditor`만 내보내고 `MarkdownEditor`는 내보내지 않습니다.
- 비슷한 셸을 가진 Rust 전용 형제는 [RichTextEditor](./rich-text-editor.md)이고, 그쪽은 동작이 더욱 적습니다.

## 임포트

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

컴포넌트는 `hikari_components::production`에 있고 크레이트 루트에서 재노출되므로 평범한 두 줄이면 충분합니다 — 범위 문제가 없는 드물고 드물 테마 가족 페이지입니다. 각각은 prop을 직접 받는 평범한 함수입니다: `MarkdownEditor(MarkdownEditorProps { … })`. 모든 필드에 기본값이 있으므로 `rsx!` 안에서 모든 prop을 생략할 수 있습니다. `MarkdownEditorProps`를 직접 만드는 호스트는 크레이트 자체 테스트처럼 `hikari_components::production`에서 임포트해야 합니다.

`mode`와 `size`는 props 선언에 `#[default(...)]` 속성이 없으므로 `#[define_props]` 매크로가 열거형 자체의 `Default` — `Edit`, `Medium` — 에서 초기화합니다. 속성이 있는 필드와 동작이 같습니다. 따라서 구조체의 모든 필드에 기본값이 있고 `MarkdownEditorProps::default()`는 항상 유효합니다.

## 툴바와 단순화된 렌더러

`toolbar: true`(기본값)이면 아홈 개의 서식 버튼과 구분선, 세 개의 모드 버튼을 렌더링합니다. 서식 버튼은 굵게, 기울임, 제목, 코드 블록, 링크, 이미지, 목록, 번호 목록, 인용이고, 모드 버튼은 편집, 미리보기, 분할이며 활성인 것에 추가 클래스가 붙습니다.

`[D]` 모든 서식 버튼은 현재 선택이 아니라 **현재 값 전체**를 감싵니다: `abc`에서 굵게를 누르면 `**abc**`, 링크는 `[abc](url)`, 코드 블록은 전체 텍스트를 펜스 블록으로 감싵니다. Vue 편집기의 선택 의미는 여기서 적용되지 않으며, 이는 디자인 선택이 아니라 가족 표준에 위반하는 결함입니다 — 버튼은 선택 동작처럼 보이고 전체 문서 동작처럼 동작합니다.

미리보기는 문자열 치환 패스인 `render_markdown_simple`이지 마크다운 파서가 아닙니다: `<`, `>`, `&`를 이스케이프하고, `\n# `를 제목으로 바꾸며, `**` / `*` / `` ` `` 를 무조건 치환으로 `<strong>` / `<em>` / `<code>` 로 바꿉니다. 마지막으로 모든 줄바꿈을 `<br>` 로 바꿉니다. 이스케이프가 먼저 실행되고 치환이 뒤따라 실행되므로 출력된 태그는 살아남지만, 현실적인 문서에는 균형이 맞지 않는 마크업이 되어 `**` 하나가 짝 없는 `<strong>` 를 만듭니다. 미리보기는 예시 용도로만 취급하십시오.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## 모드, 크기, 높이 덮어쓰기

`mode`는 초기 모드이지 실시간 바인딩이 아닙니다: 컴포넌트는 마운트 시 그것을 내부 상태로 복사하고 툴바의 모드 버튼이 그 내부 상태를 바꿉니다. 다른 `mode`로 재렌더링하는 호스트는 편집기를 움직이지 못합니다 — 연결하기 전에 알아야 할 Rust 쪽의 controlled/uncontrolled 불일치입니다.

`size`는 최소 높이가 붙은 세 개의 클래스 중 하나를 쓰고(`150px`, `250px`, `400px`), `height`는 루트의 인라인 스타일 앞에 `height: …;` 선언을 삽입하므로 최소 높이보다 우선합니다. `class`는 컨테이너 클래스 뒤에 덧셔지며자기 크기를 원하는 호스트의 확장 수단입니다.

컨테이너는 flex 열이고 툴바는 자연 높이를 유지하며 내용 영역이 `flex: 1`을 가지므로 루트는 호스트가 경계를 정해야 합니다. 경계가 없으면 내용의 높이까지 자란다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## 내용, 변경 보고, 대응물이 없는 것

`value`는 내용 신호를 시드하고, `on_change`는 입력마다 **필드 값 전체**와 함께 발생하는데, 키스트로크가 삽입한 조각이 아닙니다 — 따라서 diff가 필요한 호스트는 이전 값을 직접 유지해야 합니다. 편집은 평범한 textarea에서 이루어지므로 브라우저의 실행 취소 스택, 캐릿, 스크롤 동작이 그대로 쓰이는데, 툴바 기반 선택 복원을 하는 Vue 편집기와는 다릅니다.

`placeholder`는 textarea로 갑니다. `disabled`도, 읽기 전용 모드도, 이미지 드롭 채널도, 모드 버튼과 별도의 뷰 제어도, 가족의 나머지가 쓰는 렌더러로의 링크도 없습니다. `line_numbers`는 props에 선언되어 있지만 **어느 코드 경로도 읽지 않습니다** — 설정해도 아무것도 바뀌지 않습니다.

`[D]` 표면 전체가 단방향입니다: Rust 크레이트는 마크업을 렌더링하고 `on_change`로 보고하는데, 마운트 이후에 호스트가 편집기의 내부 모드나 내용을 움직이는 메커니즘이 재마운트 외에는 없습니다.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `MarkdownEditor`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 접근성

- 모드 버튼은 보이는 텍스트("편집", "미리보기", "분할")가 있는 평범한 `<button>`이므로 레이블로 이름붙어집니다. 활성 모드는 클래스로만 전달되고 **`aria-pressed`가 없어** 스크린 리더 사용자는 어느 모드가 현재인지 알 수 없습니다.
- 아홈 개의 서식 버튼은 유일한 이름이 네이티브 `title`("굵게", "기울임", "제목", "코드 블록", "링크", "이미지", "목록", "번호 목록", "인용")인 레이블 없는 `<button>`입니다. 그 중 세 개는 텍스트 글리프(`H`, `Link`, `"`)를, 여섯 개는 아이콘을 보여 줍니다. `title`이 실제의 접근 가능한 이름이자 브라우저의 툴팁입니다.
- textarea에는 `placeholder`가 있지만 **접근 가능한 이름이 없습니다** — 레이블도, `aria-label`도 없습니다 — 따라서 필요한 호스트는 컴포넌트를 감싸거나 자체 텍스트를 제공해야 합니다.
- 미리보기 영역은 `dangerous_inner_html` 을 쓰는 평범한 `div`입니다: 제목과 강조가 마크업으로 접근성 트리에 도달하지만 영역 역할이도, 이름도, 내용 변경 시 라이브 알림도 없습니다.
- 포커스는 관리되지 않습니다: 모드 전환과 툴바 누름은 포커스를 움직이지 않고 하위 트리를 다시 렌더링하므로 키보드 사용자는 textarea로 이동하지 않고 브라우저가 둔 자리에 남습니다.

## 관련 컴포넌트

- [MarkdownEditor](./markdown-editor.md) — 이 컴포넌트와 이름을 공유하는 Vue 두 판 편집기로, 새 작업에는 이쪽을 선호하십시오.
