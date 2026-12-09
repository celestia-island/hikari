---
title: 마크다운 편집기
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor 마크다운 편집기

`HkMarkdownEditor`는 가족의 표준 두 판 마크다운 편집기입니다. 왼쪽은 textarea이고, 그 위의 툴바는 모든 동작이 현재 선택 위의 순수 문자열 변환이며, 오른쪽은 그 소스를 [MarkdownRenderer](./markdown-renderer.md)로 실시간 렌더링됩니다. 툴바 오른쪽 끝의 분할형 컨트롤이 어느 판을 보일지 고릅니다 — 소스만, 둘 다, 렌더링만.

편집기는 의도적으로 문서 모델도, 지속성도, 업로드 경로도 소유하지 않습니다. 이미지 드롭과 붙여넣기는 *보고* 될 뿐이고(파일마다 `imageDrop` 이벤트 하나) 임베드되거나 업로드되지 않습니다: 업로드는 호스트 소유이고 마커도 호스트가 삽입합니다.

이것은 **복합체**입니다. 네 자식은 각각 자기 페이지가 있습니다:

- [MarkdownRenderer](./markdown-renderer.md) — 미리보기 판을 칠하는 렌더러입니다.
- [MermaidDiagram](./mermaid-diagram.md) — 호스트가 엔진을 등록했을 때 ` ```mermaid ` 펜스가 되는 다이어그램 표면입니다.
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — 같은 이름을 가지고 공유 코드가 없는 더 오래된 Rust 전용 편집기입니다.
- [RichTextEditor](./rich-text-editor.md) — Rust 전용 툴바 셸으로, Vue 쪽이 없는 다른 컴포넌트입니다.

### 언제 쓰는가

- 사용자가 마크다운을 쓰면서 필드를 떠나지 않고 결과를 보고 싶을 때 쓰십시오: 템플릿 편집기, 메시지 작성기, 보고서 본문.
- 읽기 전용 렌더링은 [MarkdownRenderer](./markdown-renderer.md) 하나이고 이 컴포넌트는 편집 절반입니다.
- 세 판 동작은 데이터 모델에서 사용자가 고르는 모드가 아닙니다: `view`는 prop이고 컨트롤이 `update:view`를 발생시키므로 그 선택을 기억할지는 호스트가 결정합니다.

## 임포트

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

두 쪽 모두 평범한 prop을 전달합니다. `[D]` 두 이름은 하나의 두 표기가 아니라 **다른 컴포넌트**입니다: Vue 내보냄은 `HkMarkdownEditor`(이것이 복합체 메인 페이지입니다)이고, 크레이트 루트의 `MarkdownEditor`는 [MarkdownEditor (Rust)](./markdown-editor-rust.md)로 문서화된 더 오래된 Rust 크레이트 고유 편집기(미러 이전의 원본)입니다. `HkMarkdownEditor`의 Rust 미러는 없으며, 이 페이지 예제의 Rust 버스는 그 원본이고 모든 차이는 아래에 표시되어 있습니다.

이 모듈이 내보내는 두 순수 헬퍼 — `applyWrap`, `applyLinePrefix` — 는 자기 툴바에서 같은 선택 의미를 원하는 호스트가 단독으로도 쓸 수 있습니다.

## 두 판과 세 가지 뷰

`view`는 `"text"`, `"both"`(기본값), `"preview"` 중 하나입니다. 소스 판은 **마운트된 채로** 남고 미리보기 뷰에서 거부 숨겨지는데, textarea를 언마운트하면 왕복 마다 실행 취소 이력, 캐릿, 스크롤 위치가 사라지기 때문입니다. 미리보기 판은 상태가 없으며 보일 때만 마운트됩니다.

기하학이 여기서는 계약입니다: 루트는 `overflow: hidden`이고 모든 판 래퍼는 `min-height: 0` flex 항목입니다. 루트의 경계를 정하는 호스트(`flex: 1` + `min-height: 0` 체인, 또는 명시적 높이)는 자기 안에서 스크롤되는 두 판을 얻어 긴 렌더링이 편집기를 호스트 밖으로 키우지 않습니다. 루트를 콘텐츠 크기로 두는 호스트는 12rem 하한을 얻고 편집기가 렌더링과 함께 자랄 수 있습니다.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## 툴바와 순수 선택 변환

모든 서식 동작은 `(source, selectionStart, selectionEnd)`의 순수 함수로, 다시 쓴 소스와 복원할 선택을 반환합니다: 굵게 `**`, 기울임 `*`, 취소선 `~~`, 인라인 코드에는 `applyWrap`, 글리스트·번호 목록·제목·인용 줄에는 `applyLinePrefix`입니다. 번호 목록은 1부터 올라가며 번호를 매깁니다. **링크** 동작은 캐릿을 감싼 텍스트 밖으로 내보내는 유일한 wrap입니다: 선택이 링크 텍스트가 되고 캐릿은 항상 빈 URL 슬롯에 놓입니다.

소스 판이 숨겨진 동안은 동작이 비활성화되는데, 보이는 선택이 없는 서식 동작은 아무 일도 하지 않는 것처럼 읽힐 터이기 때문입니다. 동작 후에는 한 패치 뒤에 textarea가 포커스와 복원된 선택을 받아서 다음 키 입력이 사용자가 기대하는 곳에 떨어집니다.

`[D]` Rust 쪽 툴바(미러 이전의 원본)는 다른 물건입니다: 동작은 선택 대신 **현재 값 전체**를 감싵니다 — `abc`에서 굵게를 누르면 강조된 구간 양쪽에 마커를 둘러쓰는 대신 `**abc**`가 될 뿐이고, 링크/URL 캐릿 규칙도 없습니다. Vue 툴바의 선택 의미가 가족 표준이고 원본 쪽은 그대로 보존됩니다.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## 뷰 제어, 이미지, 비활성화 상태

뷰 제어는 가족의 단일 선택 필 스트립입니다: 선택기가 세 필 중 하나를 보여 주고 누르면 선택을 바꾸며 `update:view`를 발생시킵니다. 끝난 바인딩(`view="split"`) 을 제출하면 조용히 활성 필 없이 렌더링됩니다 대신 개발 모드에서 prop 검증에서 실패합니다.

`imageDrop`(기본 켜짐)은 드래그 떨어놓기와 붙여넣기된 이미지 파일을 파일마다 `imageDrop` 이벤트 하나로 보고합니다. 컴포넌트는 임베드도 업로드도 하지 않습니다: 이미지 페이로드만 소유하고 나머지는 브라우저 기본 동작으로 넘겨며, 드래그가 위에 있는 동안 소스 판을 표시합니다. 호스트가 듣고, 업로드하고, 자기 마커를 삽입합니다.

`disabled`는 textarea, 서식 동작, 뷰 필에 함께 전파되므로 편집기 전체가 살아 있는 툴바를 가진 필드가 아니라 무효한 물건처럼 읽힙니다. `placeholder`는 textarea로 가고, textarea는 플레이스홀더에 의존하지 않고 자기 접근 가능한 이름을 가집니다.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- textarea는 명시적인 접근 가능한 이름("메시지 본문")을 가지고, `<label>` 없이도 스크린 리더에게 작동하는 이름이며 `placeholder`는 권고성입니다.
- 미리보기 판은 "미리보기"로 이름 붙은 `role="region"`이므로 스크린 리더 사용자가 결과로 건너뛰어 들어갈 수 있습니다.
- 서식 동작은 접근 가능한 이름("굵게", "기울임", "취소선", "인라인 코드", "링크", "제목", "글리스트 목록", "번호 목록", "인용")을 가진 아이콘 버튼이고, 아이콘은 `aria-hidden`이므로 이름이 유일한 알림입니다.
- 뷰 필은 `aria-pressed`를 가진 `role="group"` 필이고 활성 필만 눌린 상태이므로 현재 뷰가 위치로 추정되지 않고 밝혀집니다.
- 비활성화는 집단적입니다: textarea는 네이티브로 `disabled`이고 버튼과 필은 disabled 속성을 가지므로, 필드가 무효한 동안 툴바에서 도달 가능한 것은 아무것도 없습니다.
- 드롭 강조는 색상만의 단서가 아니라 속성이고, 떨어놓은 이미지는 편집기 자체 DOM을 바꾸지 않는 호스트 수준 이벤트를 만들므로 눈으로 보는 사용자는 보고 스크린 리더 사용자는 놓케 되는 조용한 상태 변화가 없습니다.
- `[D]` Rust 크레이트 고유 편집기는 `title`이 유일한 이름("굵게", "기울임", …)인 레이블 없는 `<button>`을 렌더링하고, 모드 버튼("편집", "미리보기", "분할")에는 `aria-pressed`가 없습니다. textarea에는 플레이스홀더가 있지만 접근 가능한 이름이 없습니다. Rust 전용 호스트는 이름을 직접 제공해야 합니다.

## 관련 컴포넌트

- [MarkdownRenderer](./markdown-renderer.md) — 이 편집기가 마운트하는 미리보기 렌더러이자, 내용이 읽기 전용일 때 쓰는 컴포넌트입니다.
