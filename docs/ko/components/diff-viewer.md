---
title: 차이 보기
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer 차이 보기

`HkDiffViewer`는 통합 diff를 **그룹화된, 접을 수 있는 헝크**로 렌더링합니다. diff를 헝크로 파싱하고, 각 헝크를 접을 수 있는 카드로 그리며, 헝크 사이의 변경되지 않은 구간을 확장 행으로 접어 넣습니다 — 덕분에 변경은 항상 주변 맥락 속에서 보이고, 색이 입혀진 행들이 늘어선 평평한 `<pre>`로 보이지 않습니다.

변경되지 않은 내용은 diff의 일부가 아니므로, Vue 쪽에서 확장은 비동기입니다: `loadContext(start, count)`(1부터 시작하는 새 쪽 번호)를 넘기면 컴포넌트가 호스트가 쓰는 전송 방식 위에서 숨은 행을 필요할 때 가져옵니다. 넘기지 않으면 확장 행은 정적인 구분선으로 렌더링됩니다. 실패는 인라인으로 렌더링되고 다음 클릭에서 다시 시도합니다.

- 코드 예제는 [MarkdownRenderer](./markdown-renderer.md)입니다. diff는 변경이고, 이를 파싱하는 컴포넌트는 이것 하나뿐입니다.
- 나란히 보기는 Vue 기능이 아닙니다: 미러는 각 삭제 구간을 이를 대체하는 추가 구간과 짝지어 주는 Rust 측 확장 `diff_split_rows`를 제공합니다.
- 두 형태는 같은 파서 의미를 공유합니다(`parse_unified_diff` / `compute_gaps`는 `diffParse.ts`의 그대로의 포팅입니다). 따라서 한쪽에서 파싱되는 diff는 다른 쪽에서도 파싱됩니다.

## 임포트

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer`는 해당 모듈에 대한 배럴의 기본 내보내기입니다. `DiffViewer`는 크레이트 루트의 평범한 함수로 `DiffViewer(DiffViewerProps { … })`처럼 호출합니다. `DiffViewerProps`는 프렐류드에 있고, 행/줄 형식(`DiffLineKind`, `DiffContextLine`)은 크레이트 루트 이름입니다.

## 헝크, 갭, 원문 폴백

diff 텍스트는 `parseUnifiedDiff`를 거칩니다: 파일 헤더는 건너뛰고, 헝크 헤더(`@@ -a,b +c,d @@`와 선택적 섹션)를 파싱하며, 본문의 모든 줄을 문맥, 추가(`+`), 삭제(`-`) 중 하나로 분류합니다. 옛 줄 번호와 새 줄 번호는 독립적으로 추적되며 1부터 시작합니다. 개수가 0인 헝크 앵커는 통합 diff의 통상 규칙을 따르고, CRLF도 허용되며, 알 수 없는 줄을 만난 헝크는 문서 전체를 실패시키는 대신 거기서 끝납니다.

파싱된 헝크들로부터 `computeGaps`가 헝크 사이의 **변경되지 않은 구간**을 도출하고, `totalLines`(현재, 즉 새 쪽 줄 수)가 있어야 마지막 갭이 존재할 수 있습니다 — 이것이 없으면 뒤따르는 구간이 없습니다. 각 갭은 자신이 앞서는 헝크, 그 이웃의 시작에 붙는지 끝에 붙는지, 그리고 몇 줄을 담고 있는지 압니다.

입력에서 **헝크가 전혀** 나오지 않으면 컴포넌트는 아무것도 렌더링하지 않는 대신, diff를 그대로 담은 `pre.hk-diff-viewer__raw`로 퇴화합니다 — 파싱할 수 없는 붙여넣기도 빈 상자가 아니라 읽을 수 있는 텍스트로 남습니다.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

두 카드는 같은 헝크 헤드(`@@ -1,3 +1,4 @@`와 `+2` / `−1` 통계), 거터 두 개와 `+` / `−` / 빈 부호를 가진 같은 다섯 줄, 그리고 끝의 같은 `5 unchanged lines` 구분선을 렌더링합니다 — `total_lines` / `totalLines`가 `9`이고 그중 헝크가 네 줄을 덮기 때문입니다. 끝 구분선은 여기서 **정적인** `div`입니다(확장 핸들러를 넘기지 않았습니다). 이것이 정직한 기본값입니다.

## 접기, 확장, 스크롤 맵

`contextChunk`(기본값 40)는 확장을 한 번 클릭할 때 드러나는 줄 수입니다. Vue 쪽 갭의 상태 기계는 `idle` → `loading` → 더 많은 행이 드러나거나 `failed`(인라인으로 렌더링되고 다음 클릭에서 다시 시도)입니다. 헝크 헤드는 버튼입니다: 누르면 그 헝크의 본문이 접히거나 펼쳐지고, 헤드는 헝크 안의 유일한 크롬입니다 — 문서상의 범위를 지니지 않습니다.

`scroll-map`은 Vue 쪽에서 특별히 발생하는데, diff가 스크롤 컨테이너를 정직하게 구동할 수 있게 하기 위해서입니다: 맵의 문서 단위는 **새 쪽 파일 줄**이고(삭제된 행은 아무 것도 지니지 않습니다 — 현재 파일에 존재하지 않기 때문입니다), DOM 단위는 렌더링되는 행의 측정 픽셀이며, 전체는 **접기 불변**이라서 한 영역을 확장하면 그 범위가 구분선의 단에서 실제 행으로 옮겨 갈 뿐 문서는 변하지 않습니다. 이를 스크롤 컨테이너의 `mapSegments`에 연결하면 무엇이 접혀 있든 스크롤바는 파일 전체의 지도로 남습니다.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

렌더링된 Rust 카드는 헝크 두 개와 상호작용하는 갭 구분선 두 개(둘 사이에 `37 unchanged lines`, 두 번째 뒤에 `39 unchanged lines`이며 `total_lines: 80` 덕분에 존재합니다)를 지니고, 두 카드는 상호작용의 두 절반을 보여 줍니다. Rust 카드는 `collapsed: Some(vec![1])`을 넘기므로 **두 번째 헝크가 접혀** 있습니다: 헤드만 그려지고 `aria-expanded="false"`이며, 첫 헝크는 본문을 유지하고 `aria-expanded="true"`입니다. 또한 `on_toggle_hunk`와 `on_expand_gap`을 연결하므로 갭 구분선이 정적인 div가 아니라 `data-state="idle"`인 실제 `button`이 됩니다. TSX 카드는 비동기 쪽 절반을 보여 줍니다: `loadContext`가 있으므로 같은 구분선을 누를 수 있고 컴포넌트가 필요할 때 가져옵니다.

**[D] 접기 상태는 Rust에서는 prop이고 Vue에서는 `Set`이며, 가져오기는 리스트가 됩니다.** Vue는 `collapsedHunks`를 `ref<Set<number>>`에 유지하고 가져오기 수명 주기를 스스로 소유합니다(`loading` / `failed` 상태는 왕복에 속합니다). 미러에는 시그널 상태가 없으므로 `collapsed: Option<Vec<usize>>`가 접기 상태이고(`None` = 모든 헝크 펼침), `on_toggle_hunk`는 뒤집을 인덱스를 보고하며, 비동기 가져오기와 `contextChunk`는 **제어된 `revealed` 리스트**로 대체됩니다: 호스트가 가져와 줄을 `DiffContextLine { new_no, text }`로 돌려주면, 미러가 각 갭 안에서 새 쪽 줄 번호로 렌더링 위치를 정합니다. 따라서 갭 구분선의 상태는 두 가지뿐입니다 — `idle`(상호작용, `on_expand_gap` 핸들러가 있음)과 `static`이고, `loading`과 `failed` 상태는 왕복이 없으면 의미가 없습니다. 호스트가 이미 `revealed` 줄로 덮은 범위의 갭은 구분선을 완전히 잃고 그 줄들을 평범한 문맥 행으로 렌더링합니다.

**[D] Rust에는 구문 강조가 없습니다.** `language`는 Vue 전용 prop입니다. 미러에는 문법 엔진이 없고 이를 모델링하지 않으므로 줄 텍스트는 평범한 텍스트 노드입니다(tairitsu가 이스케이프하며 `innerHTML`은 절대 쓰지 않습니다). Vue는 공유 `useHighlight` 인프라를 통해 지연 강조하고 문법이 도착하면 행 색을 다시 입히며, `(language, text)`를 키로 하는 메모를 wasm 모듈이 도착할 때 버립니다.

**[D] Rust에는 `scroll-map`이 없습니다.** 그 emit은 스크롤 컨테이너를 위한 *측정된 픽셀* 맵인데, 레이아웃 엔진이 없으면 측정할 것이 없습니다. 비례 스크롤바가 필요한 Rust 호스트는 `total_lines`와 헝크 범위로 직접 만듭니다.

**[D] Rust에는 `annotations`가 없다.** 거터 배지는 토론 모델(어느 줄에 스레드가 있는지, 몇 개인지, 어느 것이 주의가 필요한지)을 가진 소비자를 위한 상호작용 요소입니다. 미러는 diff를 렌더링할 뿐 그런 모델을 가지고 있지 않습니다. 필요한 Rust 호스트는 미러 바깥에서 배지를 조합합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**속성** — `DiffViewer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 헝크 헤드는 `aria-expanded`를 가진 `<button>`이며 — 본문이 열려 있으면 `"true"`, 접혀 있으면 `"false"` — 내용은 범위 텍스트와 `+n` / `−n` 통계이므로, 낭독되는 이름이 `@@ -1,3 +1,4 @@ +2 −1`처럼 읽힙니다. 따라서 접기 상태는 그려지기만 하는 것이 아니라 진술됩니다.
- 화살표는 상태를 따르며(열림이면 아래, 접힘이면 오른쪽) 장식입니다; 그것을 보는 것에 의존하는 것은 없습니다.
- 줄 번호는 평범한 `<span>`으로 옛 쪽과 새 쪽에 하나씩 있고, 번호가 없는 쪽에는 빈 span이 들어갑니다(삭제에는 새 줄이 없습니다). 문서 순서대로 텍스트로 읽히므로, 스크린 리더는 삭제 줄에 대해 `2`, *(빈 값)*, `−`, `println!("old");`를 듣습니다 — 의미를 전달하는 것은 부호 거터입니다.
- 갭 구분선은 상호작용할 때 `<button>`이고 정적일 때 `<div>`입니다. 레이블이 유일한 텍스트(`5 unchanged lines`)이므로, 동작하는 구분선은 개수를 알릴 뿐 누르면 무슨 일이 일어나는지는 전혀 알리지 않습니다. 그 구분이 중요하다면 주변 맥락("더 많은 문맥 불러오기")을 호스트에 두십시오. 안의 아이콘은 장식입니다.
- 파싱할 수 없는 입력의 폴백은 원문 diff를 담은 `<pre>`입니다 — 역할도, 상호작용 요소도 없고 평문으로 충분히 읽을 수 있습니다.
- 헝크 헤드, 상호작용 갭 구분선, 그리고 각 주석 배지는 포커스 가능합니다. 행 자체는 정지점이 아니므로 긴 파일도 줄마다 하나가 아니라 합리적인 수의 정지점이 됩니다. 스크린 리더는 줄 번호와 부호 사이에서 배지의 레이블을 읽습니다.
- 스크롤 맵(Vue)은 데이터 채널이지 접근성 기능이 아닙니다: 정안 사용자에게 스크롤바의 정직함을 높여 줄 뿐 접근성 트리에는 아무것도 더하지 않습니다.

## 관련 컴포넌트

