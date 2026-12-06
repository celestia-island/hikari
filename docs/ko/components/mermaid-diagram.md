---
title: 머메이드 다이어그램
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram 머메이드 다이어그램

`HkMermaidDiagram`는 mermaid 소스 문자열을 실제 다이어그램으로 렌더링합니다: 파싱이 배치된 노드·엣지 모델을 만들어 내고, 그 모델이 라이브러리의 보드 표면 — 팬과 줌이 가능한 월드 카메라, 선택적인 미니맵과 줌 컨트롤 — 에 그려집니다. [MarkdownRenderer](./markdown-renderer.md)가 ` ```mermaid ` 펜스에 대해 이 컴포넌트를 마운트하므로 markdown-editor 복합체에 속합니다.

이 컴포넌트는 파서를 절대 번들하지 않습니다. 다이어그램을 원하는 호스트는 `globalThis.hkMermaidParser`에 엔진을 설치하며 — `globalThis.hljs`로 구문 강조를 제공하는 것과 똑같은 관례입니다 — 자사 엔진은 `@celestia-island/hikari/mermaid` 서브패스 뒤에서 제공됩니다. 엔진이 없거나, 파싱에 실패하거나, 지원하지 않는 다이어그램 유형이면 소스는 평범한 코드 블록으로 폴백합니다: 표면이 깨지는 일은 결코 없습니다.

이 페이지는 **Vue 전용**입니다: `packages/components/src`에 `#[component] pub fn MermaidDiagram`이 선언되어 있지 않으므로 Rust 스냅샷이 없습니다. 아래의 모든 예제는 TSX 펜스입니다.

### 사용 시점

- 호스트가 마크다운 본문 안이 아니라 자체적으로 렌더링하는 mermaid 소스 — 설계 문서, 아키텍처 뷰 — 를 가질 때 바로 사용하십시오.
- 마크다운 안에서는 렌더러를 통해 그냥 얻을 수 있으며, 호스트가 무엇을 등록해야 하는지만 알면 됩니다.
- 카메라, 줌 래더, 미니맵은 보드의 계약이므로 상호작용 어휘도 [Board](./board.md)와 같습니다. 이 페이지는 다이어그램에 특화된 부분만 다룹니다.

## 임포트

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source`는 원본 mermaid 텍스트이며 유일한 필수 입력입니다. 컴포넌트는 변경될 때마다 이를 파싱합니다. 엔진 레지스트리는 반응형이 아니므로 — 호스트가 `hljs`를 배선하는 것처럼 첫 본문이 렌더링되기 전에 부팅 시점에 등록하십시오 — 엔진이 존재하기 전에 마운트된 다이어그램은 엔진 모듈이 확정될 때까지 로딩 상태에 머물다가 그 뒤 스스로 파싱합니다.

## 소스, 엔진, 폴백 래더

파싱은 전역을 읽는 `getMermaidEngine()`을 통해 실행됩니다. 결과는 파싱된 문서(노드, 엣지, 클래스, 노트, 서브그래프)이거나, 파싱 실패로 인한 `null`이거나, 엔진이 아직 거기 없어서 나온 `null`이며, 마지막 두 경우는 의도적으로 다르게 취급됩니다. 엔진 모듈이 아직 로딩 중일 때는 컴포넌트가 원본 소스 대신 스피너를 보여 줍니다. 원본 텍스트를 보여 주는 것은 곧 나타날 다이어그램에 대한 정직하지 못한 미리보기이기 때문입니다. 코드 블록으로 폴백하는 것은 **확정된** 실패일 때뿐입니다.

폴백이 실제로 발동하면 소스를 그대로 담은 테두리 있는(또는 테두리 없는) 노트로 렌더링하므로 내용이 사라지는 일은 없습니다 — 독자는 빈 박스 대신 소스를 봅니다.

엔진은 비동기로 로딩되므로, 확정되는 시점에 반응형 epoch가 파싱을 다시 실행합니다. 그게 없으면 첫 파싱이 실패를 영원히 캐시하게 됩니다.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## 그림을 그리는 보드

배치된 모델은 보드의 노드와 엣지가 됩니다: 도형은 자체 외곽선 페인터를 가집니다 — 둥근 상자, 다이아몬드, 필, 서브루틴, 실린더, 육각형, 평행사변형, 사다리꼴, 플래그, 이중 원 — 그리고 엣지는 스타일, 앵커, 점선, 화살촉, 레이블(클래스 다중도 포함)을 가집니다. 엣지 잉크는 보드의 차분한 기본값이 아니라 기본 색상의 62%로 설정합니다. 다이어그램에서 엣지는 곧 콘텐츠이며, 노드 테두리와 같은 가독성 대역에 있어야 하기 때문입니다.

`height: "auto"`(기본값)는 레이아웃이 제안한 높이를 쓰며 `maxHeight`(기본값 `40vh`, `"none"`이면 적용하지 않음)로 상한을 둡니다. 명시적인 숫자나 CSS 길이를 주면 둘 다 대체됩니다. 기본값은 의도적으로 읽기 쉽게 잡혀 있습니다: 세로로 긴 그래프는 읽을 수 없는 축소판에 자동 맞춤되지 않고 50% 하한으로 팬하며, 작은 다이어그램이 자연 크기보다 확대되지 않도록 `fitCap: 1`이 막습니다.

`framed`(기본값 true)는 단독 다이어그램에 자체 테두리를 줍니다. 삽입 카드는 `false`를 넘겨 바깥 카드만 유일한 테두리를 소유하게 합니다. `grid`는 기본적으로 꺼져 있습니다 — 다이어그램은 지도가 아닙니다.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## 크롬, 상호작용, 그리고 두 가지 호스트

`interactive`는 캔버스 제스처 — 드래그와 휠 줌 — 를 제어하며, 노드 탭은 어느 쪽이든 계속 동작합니다. `minimap`은 보드의 전체 개요(노드 맵, 실시간 뷰포트 사각형, 팬 제스처, 줌 컨트롤)를 켭니다. `minimapCollapsible`은 그 맵이 표준 아이콘 버튼으로 접히게 하고, `minimapFitReserve`는 기본 카메라가 노드를 개요 아래에 두지 않도록 유지합니다.

줌 거버넌스는 추상적인 배율이 아니라 백분율 래더입니다: `minZoomPercent`(50), `maxZoomPercent`(200), `zoomStepPercent`(5)가 단 수이고, `fitCap`(1)은 자동 맞춤의 상한입니다.

진입 경로가 두 가지이며 서로 다릅니다. **단독**일 때는 호스트가 이 컴포넌트를 마운트하고 모든 prop을 소유합니다. **마크다운 안**에서는 [MarkdownRenderer](./markdown-renderer.md)가 각 ` ```mermaid ` 펜스에 대해 `minimap: false`, `interactive: true`로 마운트합니다 — 보고서 맥락은 좁은 읽기 창이라 개요가 소음입니다 — 그리고 재파싱이 바이트 단위로 동일한 펜스를 만나면 이미 마운트된 다이어그램을 *재사용*하므로, 본문을 스트리밍해도 커지고 있는 문단 위의 모든 다이어그램을 다시 배치하지 않습니다.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## 접근성

- 렌더링된 다이어그램은 `role="img"`이며, 접근 가능한 이름은 다이어그램 종류와 첫 번째 비주석 소스 줄(`mermaid graph diagram: graph TD`)로 구성되므로, 스크린 리더 사용자는 그림에 대한 정체성을 얻고 코드 블록이 레이블 더미로 낭독되지 않습니다.
- 로딩 상태는 “Loading mermaid diagram”으로 명명된 `role="status"`이며 스피너를 포함하므로, 기다림이 빈 박스로 보이지 않고 안내됩니다.
- 폴백은 소스를 `<pre><code>`에 담은 `role="note"`이며, 코드로 낭독되고 완전히 읽을 수 있습니다 — 파싱 실패는 아무것도 아닌 상태가 아니라 텍스트로 퇴화합니다.
- 캔버스는 포인터 도구입니다: 팬과 줌은 드래그·휠 제스처로 키보드 대응이 없고, 미니맵이 제공하는 줌 컨트롤은 이름이 붙은 실제 버튼입니다(“Zoom in”, “Zoom out”, “Reset view”). 포인터를 쓸 수 없는 독자도 보드의 DOM 레이블 레이어를 통해 노드 레이블을 텍스트로 읽을 수 있습니다.
- 마크다운 본문에서 다이어그램은 렌더링된 HTML 안의 자체 서브 애플리케이션으로 마운트되므로, 그 레이블은 다른 콘텐츠와 마찬가지로 페이지의 접근성 트리에 참여합니다. 렌더러 자체의 링크와 다이어그램의 노드는 별개의 활성화 경로입니다.

## 관련 컴포넌트

- [MarkdownRenderer](./markdown-renderer.md) — mermaid 펜스에 대해 이 컴포넌트를 마운트하는 렌더러이며, 호스트가 한 번 수행하는 엔진 등록을 문서화한 페이지입니다.
