---
title: Comment 댓글
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment 댓글

`Comment`는 Rust 전용 댓글 블록입니다: 선택적인 아바타, 선택적인 작성자, 선택적인 시각을 담은 헤더, 텍스트 본문, 선택적인 동작 행, 선택적인 중첩 블록으로 이루어집니다. 스레드의 단일 메시지가 그려지는 카드입니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Comment`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리 잡은 컴포넌트 가운데 하나이며, 디자인 시스템에는 이에 대응하는 Vue 쌍둥이가 없습니다 — `packages/vue/src`에는 `HkComment`가 없으므로 Vue 배럴에서 내보내는 것도 없고, 다른 페이지들이 설명하는 공유 스타일시트 미러에도 여기에 대응하는 것이 없습니다. 이 컴포넌트를 문서화하는 이유는 Rust 호스트가 계속 사용할 수 있게 하고, 언젠가의 대체품이 마이그레이션해 갈 명시적인 계약을 남겨 두기 위해서입니다. 그 형태는 동결된 것으로 다루고, 새 댓글 UI에 쓰는 사내 표준 패턴으로 삼지 마세요.

- 이 블록은 정지 화면입니다: `content`는 텍스트이고 그 주변의 부분들(`actions`, `nested`)은 호스트가 만드는 엘리먼트이므로, 접기 컨트롤이나 “답글 불러오기” 트리거는 컴포넌트가 아니라 호스트의 마크업입니다. 그 스타일시트는 `--hi-*` 변수 계열로 작성되어 있고 여기서 무엇도 그것을 테마 제공자에 묶지 않으므로, `--color-*` 계열만 연결한 호스트에서는 카드가 레이아웃은 유지하되 주변 테마에서 잉크를 가져오지 않습니다.
- 댓글 작성자의 핸들은 보통 `actions` 안의 [HkCopyBadge](./copy-badge.md)이고, 본문에서 인용된 수치는 [HkPrice](./price.md)나 [HkShareBar](./share-bar.md)일 수 있습니다.
- 스레드 옆의 실시간 개수(예를 들어 계속 갱신되는 답글 총수)는 [HkRollingNumber](./rolling-number.md)입니다. 이 블록 자체는 숫자를 가지지 않습니다.

## 임포트

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment`는 평범한 함수이며, `Comment(CommentProps { … })` 형태로 씁니다. `rsx!` 안에서는 엘리먼트 형태인 `Comment { … }`로 쓰고 모든 프로퍼티를 생략할 수 있습니다. `content`는 기본값이 없는 유일한 필드이고 그 자체의 `Default`가 빈 문자열이므로, 본문을 생략하면 아무것도 아니라 빈 콘텐츠 행이 렌더링됩니다.

## 작성자, 아바타, 시각

`avatar`는 이미지 URL이며 고정된 대체 텍스트 “Avatar”가 붙은 `<img>`가 되고, 있을 때만 렌더링됩니다. `author`와 `datetime`은 메타 열에 세로로 쌓이는 두 개의 텍스트 스팬입니다 — 컴포넌트는 타임스탬프를 해석하지 않으므로 이미 형식화하고 이미 지역화한 값을 넘기세요. 아바타가 없으면 헤더는 메타 열만 보여 주고, 작성자도 시각도 없으면 헤더는 빈 행이 되므로 둘 중 최소 하나는 넘기세요.

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## 콘텐츠, 동작, 중첩

`content`는 자체 행에 텍스트로 렌더링되고, 단어 경계에서 줄바꿈되며, 줄 간격은 `1.6`을 유지합니다. `actions`는 본문 아래에 렌더링되는 엘리먼트 슬롯 — 버튼 행, 복사 배지, 링크 — 이고, `nested`는 그 아래 블록 안쪽에, 들여쓰기되고 인라인 시작 가장자리에 선이 그어진 채로 렌더링되는 엘리먼트 슬롯입니다: 한 단계 답글에는 자식 `Comment`를 하나 마운트하세요. 그보다 깊은 단계는 컴포넌트의 것이 아니라 호스트의 마크업입니다.

`class`는 컨테이너의 클래스 목록에 덧붙고 `style`은 컨테이너에 기록되므로, 호스트는 스타일시트를 분기하지 않고도 단일 인스턴스에 테마를 적용할 수 있습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Comment`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 구조에 제목이 없습니다: 작성자는 제목이 아니라 `<span>`이므로 댓글 스레드가 페이지 개요에 항목을 추가하지 않습니다. 메시지가 랜드마크가 되어야 한다면 호스트가 감싸세요.
- 아바타는 상수 대체 텍스트 “Avatar”가 붙은 `<img>`이며 아무것도 이름 짓지 않습니다. 작성자를 식별하는 유일한 것이 아바타라면 `author`에도 이름을 넣으세요.
- `actions`와 `nested`는 평범한 컨테이너이므로, 포커스 순서와 이름, role은 모두 호스트가 그 안에 넣는 엘리먼트에서 나옵니다.
- 시각은 정적 텍스트이며 컴포넌트는 절대 갱신을 알리지 않습니다. “새 답글” 알림이 필요하면 여기가 아니라 호스트에 라이브 영역을 두세요.
- 블록 안의 어떤 것도 그 자체로 상호작용하지 않으므로 Tab 순서에 정지점을 더하지 않습니다.

## 관련 컴포넌트

- [HkCopyBadge](./copy-badge.md) — 보통 `actions` 안의 작성자 핸들이 되는 상호작용 태그입니다.
- [HkShareBar](./share-bar.md) — 메시지가 내역을 인용할 때 쓰는 비율 행입니다.
- [HkPrice](./price.md) — 본문에서 인용되는 금액입니다.
- [HkRollingNumber](./rolling-number.md) — 스레드 옆의 실시간 수치입니다.
- [HkQrCode](./qr-code.md) — 메시지에서 공유되는 스캔 대상입니다.
