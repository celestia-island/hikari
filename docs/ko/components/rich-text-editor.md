---
title: 리치 텍스트 에디터
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor 리치 텍스트 에디터

`RichTextEditor`는 리치 텍스트 에디터처럼 보이는 Rust 전용 스타일 컨테이너입니다: 세 개의 버튼(B / I / U)으로 이루어진 선택적 툴바와 현재 텍스트를 보여 주는 콘텐츠 영역을 가진 테두리 있는 프레임입니다. markdown-editor 복합체에 Rust 에디터의 형제로 속하며, 그 그룹에서 가장 얇은 컴포넌트입니다.

컴포넌트 자체의 헤더가 이를 분명히 말합니다: 툴바 UI를 갖춘 스타일 컨테이너를 제공하는 **기본 구현**이며, 실제 리치 텍스트 편집 — `contenteditable`, `execCommand`, 편집 모델 — 을 원하는 호스트는 대신 ProseMirror, Tiptap, Quill을 통합해야 합니다. 버튼에는 핸들러가 없습니다.

### 사용 시점

- Rust 페이지가 이미 이를 마운트하고 그 페이지에 시각적 셸만 있으면 될 때만 사용하십시오. 여기서 실제로 편집되는 것은 없습니다.
- 실제로 동작하는 에디터는 [MarkdownEditor](./markdown-editor.md)(Vue, 두 개의 창)와 그 Rust 크레이트 고유 동명 컴포넌트인 [MarkdownEditor (Rust)](./markdown-editor-rust.md)입니다.
- Vue 쪽은 없습니다: `packages/vue/src/index.ts`가 `RichTextEditor`를 내보내지 않으며, `HkRichTextEditor`도 존재하지 않습니다.

## 임포트

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })`는 `hikari_components::production`에 있으며 크레이트 루트에서 다시 내보냅니다. 모든 필드에 기본값이 있습니다 — `content`와 `placeholder`는 빈 문자열, `toolbar`는 켜짐, `height`, `class`, `style`은 빈 값 — 따라서 `RichTextEditorProps::default()`는 항상 유효한 컴포넌트를 렌더링합니다.

## 프레임과 툴바

루트는 `.hk-rich-text-editor` 컨테이너입니다: 테두리가 있고, 모서리가 둥글며, `:focus-within` 강조가 있습니다. 플렉스 열이 아니라 평범한 블록이므로, `height`를 주지 않으면 콘텐츠의 자연 높이가 상자를 결정합니다.

`toolbar`(기본 켜짐)는 `B`, `I`, `U` 레이블이 붙은 세 버튼의 행을 렌더링합니다. 이 버튼들은 무력합니다: `onclick`도, 상태도, 콘텐츠에 대한 효과도 없습니다. 셸이 에디터처럼 읽히도록 존재하며, 컴포넌트 헤더는 이것이 동작하는 에디터가 아니라 스타일 컨테이너임을 명시합니다.

`[D]` 툴바는 그게 전부입니다. Vue 에디터의 동작은 실제이고(선택 영역의 순수 변환), Rust 크레이트 고유 에디터의 동작도 실제이며(값 전체를 감싸기), 이 세 개는 장식입니다.

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## 콘텐츠, 높이, 스타일 탈출구

`content`는 마운트 시 내부 시그널로 복사되고 에디터 본문의 텍스트로 출력됩니다. 변경 채널도, 입력 엘리먼트도, 편집 표면도 없습니다: 본문은 텍스트가 곧 콘텐츠인 `div`이며, 다른 `content`로 다시 렌더링하는 호스트도 시그널이 한 번만 시드되었기 때문에 이를 옮기지 못합니다.

`height`는 루트의 인라인 스타일 앞에 `height: …;`로 붙고, `style`은 그 뒤에 그대로 덧붙여지므로 둘이 합성됩니다: 고정 상자에 자체 패딩을 더하려는 호스트는 둘 다 넘깁니다. `placeholder`는 props에 선언되어 있지만 **어떤 코드 경로도 이를 읽지 않습니다** — `attr(data-placeholder)`로 빈 상태 플레이스홀더를 보여 줄 CSS 규칙은 컴포넌트가 결코 쓰지 않는 속성을 필요로 하므로, 값을 설정해도 아무것도 바뀌지 않습니다.

`style`이 루트의 style 속성에 쓰이는 원시 문자열이기 때문에, 이 컴포넌트는 계열에서 호스트의 CSS 텍스트가 마크업으로 곧장 들어가는 유일한 곳입니다. 호스트 자신의 책임으로 다루십시오.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## 클래스, 스타일링, 빠진 것

`class`는 컨테이너 클래스 뒤에 덧붙여지므로 호스트가 프레임을 포크하지 않고 겨냥할 수 있습니다. 컴파일된 시트는 컨테이너, 툴바, 세 버튼(primary 색으로 물드는 호버 상태 포함), 본문의 문단 여백을 스타일링합니다.

에디터가 셸 너머로 필요로 하는 모든 것이 빠져 있습니다: 커서, 선택, 실행 취소, 붙여넣기 처리, 서식 상태, 이미지 처리, 읽기 전용 모드, 이벤트가 없습니다. 문단(`.hk-rich-text-editor-editor p`)과 빈 상태 플레이스홀더에 대한 CSS 규칙은 이 컴포넌트가 결코 만들어 내지 않는 DOM을 서술합니다 — 텍스트만 쓰고 문단 엘리먼트도, `data-placeholder` 속성도 결코 쓰지 않습니다 — 따라서 그 규칙들은 어떤 사용자에게도 켜지지 않고 남습니다.

`[D]` 편집이 진짜로 필요한 Rust 페이지에는 Rust 크레이트 고유 [MarkdownEditor (Rust)](./markdown-editor-rust.md)가 textarea와 변경 채널을 가진 컴포넌트입니다. 이 컴포넌트에는 둘 다 없습니다.

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `RichTextEditor`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 접근성

- 컨테이너는 **role도, 이름도, tabindex도 없는** 평범한 `div`입니다: 에디터, 텍스트 상자, 영역으로 안내되지 않고 키보드 사용자가 포커스할 수 없습니다. 보여 주는 텍스트는 문서 순서의 느슨한 텍스트로 읽힙니다.
- 세 툴바 버튼은 실제 `<button>` 엘리먼트이지만 이름으로 보이는 `B` / `I` / `U`만 가집니다 — `aria-label`도, `title`도, `aria-pressed`도 없습니다 — 따라서 스크린 리더 사용자는 “B”, “I”, “U”를 듣지만, 그것이 무언가를 한다면 굵게·기울임·밑줄을 뜻할 것이라는 표시는 조금도 없습니다.
- 활성화해도 아무 일도 없는데 Tab 순서에서도 닿을 수 있으며, 이것이 최악의 조합입니다: 동작을 약속하고 아무것도 주지 않는 포커스 정지점입니다.
- 편집이 없으므로 라이브 영역도, 편집 필드도, 변경 안내도 없습니다: 콘텐츠는 마운트된 뒤로 정적 텍스트입니다.
- 접근 가능한 편집 표면이 필요한 호스트는 이 컴포넌트를 쓰지 말아야 합니다. Rust 크레이트 고유 에디터에는 적어도 실제 `<textarea>`가 있고, Vue 에디터는 자체 textarea와 미리보기 영역에 이름을 붙입니다.

## 관련 컴포넌트

- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — Rust 페이지가 실제로 입력을 필요로 할 때, 실제 textarea와 변경 채널을 가진 Rust 에디터입니다.
