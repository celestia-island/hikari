---
title: 마크다운 렌더러
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer 마크다운 렌더러

`HkMarkdownRenderer`는 마크다운 문자열을 칠해진 문단으로 바꿉니다: 제목, 문단, 목록, 인용문, 표, 펜스 코드, 링크를 DOM에 도달하기 전에 정제합니다. 마크다운 가족의 읽기 전용 절반이자 [MarkdownEditor](./markdown-editor.md)의 미리보기 판이자 그 복합체에 속합니다.

스트리밍 렌더러이기도 합니다: 한 청씩 도착하는 응답은 파싱을 합성하므로 토큰단으로 자라는 본문이 청마다 완전한 파싱을 치르지 않습니다. 채팅 대화 내용, 에이전트 트레이스, 조립 중인 보고서는 모두 같은 컴포넌트를 씁니다.

### 언제 쓰는가

- 호스트가 마크다운 텍스트를 가지고 렌더링됩니다 결과를 원할 때마다 쓰십시오 — 메시지 본문, 문서 뷰어, 댓글 스레드.
- 편집 절반은 [MarkdownEditor](./markdown-editor.md)이고 이 페이지는 렌더링 단독입니다.
- ` ```mermaid ` 펜스는 호스트가 엔진을 등록했을 때 [MermaidDiagram](./mermaid-diagram.md)를 통해 살아 있는 다이어그램이 되고, 없으면 평범한 코드 블록으로 렌더링됩니다.

## 임포트

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content`는 필수이고 출력을 지배하는 유일한 입력입니다. `[D]` 두 쪽은 파서를 **공유하지 않습니다**. Vue는 `marked`를 지연 로드하고(GFM 켜짐, `breaks: true`), 코드와 표 렌더러를 덮어쓰며, 결과를 DOMPurify와 위험한 `href` / `src` 값을 위한 사후 정리 스윅으로 정제합니다. Rust 크레이트는 의존성을 추가할 수 없으므로 미러는 자체적인 결정론적 GFM **하위 집합** 토큰이저와 렌더러를 배포합니다 — 어느 구조를 다루는지는 두 번째 섹션에서 정확히 보여 줍니다.

## Vue 렌더러가 처리하는 것

Vue는 전체 GFM을 렌더링됩니다: 제목, 문단, 중첩 목록, 표, 인용문, 펜스 코드, 인라인 강조를 `breaks: true`와 함께 처리하므로 줄바꿈 하나가 `<br>`이 됩니다. 펜스 코드는 소비자가 `highlight.js`를 글로벌로 설치하면 호스트의 구문 강조를 받고(메르리드 엔진과 같은 관습), 그렇지 않으면 이스케이프된 `<pre>` 블록을 받습니다.

`marked` 위에 두 가지 덮어쓰기가 올라갑니다. 대상이 위험한 스킴인 링크는 `href` 없는 무효한 `<span>`으로 렌더링하므로 가로채 될 것도, 열 것도 없습니다. 그리고 정제 후 두 번째 스윅이 최종 HTML의 모든 앵커 `href`와 이미지 `src`를 흘려보냅니다. 마크다운에 직접 쓴 raw HTML은 링크 토큰 덮어쓰기를 거치지 않기 때문입니다. 본문에서 렌더링됩니다 모든 것은 하나의 링크 코디네이터를 통해 활성화되고, webview 자체는 절대 탐색하지 않습니다.

`linkContext`는 모든 링크 활성화에 실리는 불투명한 표면별 태그로, 호스트 코디네이터가 결정 범위를 그것으로 지정합니다. hikari는 것을 절대 해석하지 않습니다.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext`는 링크 활성화마다 실리는 불투명한 표면 태그입니다. 호스트의 링크 코디네이터가 해석 범위를 정하는 데 쓰며 hikari는 이를 해석하지 않습니다.

### 이미지와 미디어 링크

본문의 이미지, 또는 대상이 확장자로 미디어 파일로 읽히는 링크(png/jpg/gif/webp/avif/svg/bmp, mp4/webm/mov/m4v/mkv, mp3/wav/ogg/m4a/aac/flac, pdf/docx/doc/pptx/ppt/xlsx/xls)은 호스트가 듣고 있을 때 `mediaActivate`를 `{ kind, src }`와 함께 발화합니다. 보고서 미디어 입구는 이를 받아 뷰어나 첨부 창 등 호스트가 정하는 곳에서 엽니다. 리스너가 없으면 아무것도 달라지지 않습니다. 단독 이미지에는 기본 동작이 없고, 링크 안의 이미지와 미디어 링크는 일반 링크 경로로 돌아가며, 일반 링크는 항상 코디네이터를 거칩니다. 종류는 확장자로만 판단하며 렌더러는 대상을 가져오지 않습니다.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## Rust 하위 집합과 빼진 것

미러가 지원하는 블록은 ATX 제목 `#`…`######`, 정보 문자열이 있는 펜스 코드(` ``` ` 또는 `~~~`), 헤더와 구분 행이 있는 GFM 표, `-` / `*` / `+`와 `1.` 목록, `>` 인용문, 세 가지 구분선 형태, 문단입니다. 인라인은 `**strong**`, `*em*`, `~~strike~~`, `` `code` ``, `[text](href)`, `![alt](src)`와 맨 줄바꿈을 `<br>`로 처리하는 것까지 지원합니다.

의도적으로 하지 않는 것은 다음과 같습니다: 밑줄 강조(절대 추정하지 않으므로 `snake_case`는 그대로 남습니다), 목록 항목 내부의 중첩 블록(들여쓴 마커는 형제 항목을 시작합니다), setext 제목, 참조 링크, 각주, 할 일 목록, HTML 통과(이스케이프되는 뿐 파싱하지 않습니다), highlight.js 색입(구문 엔진이 없습니다 — 호스트 CSS가 색을 입힐 수 있도록 `hljs` 클래스는 여전히 출력됩니다). 표 정렬 마커는 파싱되지만 출력되지 않습니다.

안전성은 의도가 아니라 기제가 다릅니다: 미러는 호출자 제어 마크업을 절대 출력하지 않으므로 정제기를 실행하지 않습니다 — 모든 호출자 문자열은 `md_escape`를 거치고, 펜스 언어는 Vue 자체의 `[a-zA-Z0-9+#._-]{1,32}` 규칙으로 화이트리스트되며, 모든 링크와 이미지 대상은 `markdown_sanitize_url`을 거쳐 공백과 대소문자를 정리한 뒤 활성 스킴(`javascript:`, `vbscript:`, `data:`, `file:`, `blob:`)을 거부합니다. 거부된 대상은 앵커가 아니라 문자 그대로  표시됩니다.

그 하위 집합 밖의 구조에 의존하는 Rust 스냅샷을 쓰면 두 미리보기가 일치하지 않습니다. 위 표가 대조해볼 목록입니다.

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## 스트리밍, 로딩, 플레인 모드

청단위로 도착하는 본문이 스트리밍 경우이고, 바로 거기서 Vue 컴포넌트가 단순한 `innerHTML`이 아니게 됩니다. 이전에는 청마다 전체 파이프라인 — 파싱, 정제, URL 스윅, innerHTML 교체, 전체 mermaid 재마운트 — 을 실행해 O(L)의 보이는 텍스트에 O(n·L) 작업을 치렀습니다. 50ms 윈도우 안에 들어온 청들은 이제 최신 prop에 대한 하나의 파싱으로 합성됩니다: 렌더러가 유휴한 상태이면 앞쪽 가장자리가 즉시 렌더링됩니다, 윈도우 내부의 변경은 그 끝으로 미루고, 끝쪽 가장자리가 마지막 청이 항상 렌더링됩니다도록 보장합니다. 더 새로운 파싱은 늦게 끝나는 이전 파싱보다 항상 우선합니다.

Mermaid 다이어그램은 재생성되지 않고 **재사용**되어 재파싱을 견디는데, 텍스트가 변하지 않은 펜스는 살아 있는 마운트된 다이어그램을 새 본문에 건네줍니다. 따라서 뒤에 문단을 추가하는 본문이 위쪽의 모든 다이어그램을 다시 레이아웃하지 않습니다.

`loading`은 본문 위에 스피너 베일을 덮어줍니다. `plain`은 마크다운을 완전히 건너뜁고 전체 소스를 하나의 `<pre>`로 이스케이프합니다 — 로그나 raw 페이로드에 맞는 모드입니다.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**속성** — `MarkdownRenderer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 출력은 블록 엘리먼트 안의 평범한 문단이므로(제목은 제목으로, 목록은 목록으로, 표는 표로) 스크린 리더 사용자는 렌더링된 본문을 위치가 아니라 제목과 표로 탐색합니다.
- 링크 코디네이터가 수정자 클릭을 포함해 모든 앵커 활성화를 가로채지만, 앵커는 `href`를 유지하므로 보조 기술은 여전히 이들을 링크로 알리고 "새 탭에서 열기"를 제공하며, 코디네이터가 실제 이동을 결정합니다.
- 위험한 대상은 앵커가 아니라 링크의 텍스트와 링크가 제거되었다는 `title`을 가진 span이므로 텍스트를 잃지 않고 안전하지 않은 동작을 제공하지도 않습니다.
- 코드 블록과 표 스크롤러는 Tab 순서를 가로채지 않는 기본 오버레이 스크롤바를 쓰므로 넓은 표는 페이지를 옆으로 밀지 않고 자기 프레임 안에서 스크롤됩니다.
- `loading`은 내용이 DOM에 남아 있는 동안 본문 위에 스피너 베일을 렌더링하므로 청 사이에 텍스트가 깨박이지 않습니다. `[D]` Rust 미러도 같은 베일을 렌더링되지만 그 내용은 한 번의 결정론적 패스이므로 스트리밍할 것이 없습니다.
- 등록된 엔진이 없는 mermaid 펜스와 Rust 미러의 모든 펜스는 평범한 `<pre><code>`이고 코드로 알려지며, 빈 프레임 대신 정직한 폴백입니다.

## 관련 컴포넌트

- [MarkdownEditor](./markdown-editor.md) — 미리보기 판이 이 렌더러를 마운트하는 두 판 편집기입니다.
