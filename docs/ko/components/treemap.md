---
title: 트리맵
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap 트리맵

`HkTreemap`은 패밀리의 네이티브 제곱 트리맵입니다. DOM으로 칠한 셀이고 차트 라이브러리도 `<svg>`도 쓰지 않습니다. 셀은 squarify 알고리즘(Bruls / Huizing / van Wijk)으로 배치되므로 구성이 면적으로 읽힙니다. 가장 큰 잎이 가장 큰 상자이고, 모든 상자는 공간이 닿는 데까지 레이블과 비율을 담습니다.

읽기 순서는 자르기가 아니라 사다리입니다. 높은 셀은 레이블, 값, 비율을 보여 주고, 더 낮은 셀은 레이블만 보여 주며, 텍스트에 너무 작은 셀은 툴팁이 전체 설명을 담은 조용한 색 블록으로 남습니다. 시각적으로 숨겨진 요약과 호버 힌트는 화면에 맞는 것과 무관하게 모든 잎을 항상 설명합니다.

- **대화형** 버전, 즉 그룹을 클릭해 드릴다운하고 팬·줌하며 브레드크럼이 있는 버전은 [TreemapStage](./treemap-stage.md)입니다. 이 페이지는 정적 차트이고 그 페이지는 조작하는 표면입니다.
- 계층이 아니라 비율인 구성은 `DonutChart`나 `BarChart`입니다. 트리맵은 트리에 면적을 부과합니다.
- Rust 형태인 `Treemap`은 `TreemapStage`와 레이아웃 코어를 공유하며(`data::treemap`의 말 그대로 같은 순수 함수들), 문서화된 세 곳(측정, 툴팁, 포매터)에서 Vue와 다릅니다.

## 임포트

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap`은 이 모듈의 배럴 기본 내보내기이고(`HkTreemap`, 별칭 `HTreemap`), 호스트에게 필요한 두 타입인 `HkTreemapNode`와 `HkTreemapValueFormatter`도 내보냅니다. `Treemap`은 크레이트 루트의 일반 함수 `Treemap(TreemapProps { … })`이며, `TreemapNode`는 크레이트 루트 이름이지만 프렐류드에 **없습니다**(`TreemapProps`는 있습니다).

## 노드 모델

노드는 `{ id, label, value, color?, children?, labelItalic? }`입니다. **비어 있지 않은 `children` 목록을 가진 노드는 그룹**입니다. 그 노드의 `value`는 결코 신뢰되지 않고 자손에서 도출되므로 `0`을 넘기고 레이아웃이 잎들을 합산하게 하십시오. 자식이 없는 노드는 잎이며 그 `value`가 곧 면적입니다.

`color`는 선택 사항인 불투명 sRGB 색입니다. `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` / `rgba()`, `hsl()` / `hsla()`를 받습니다. 셀은 DOM으로 칠해지므로 CSS 색이라면 렌더링 시점에 기술적으로 모두 동작하지만, 레이블의 대비 잉크와 범례에는 파싱 가능한 구체적 값이 필요합니다. 그래서 파싱할 수 없거나 반투명한 색은 상속된 팔레트 색으로 대체됩니다. 파서는 Rust 쪽에서 엄격합니다(`"10x"`처럼 뒤에 쓰레기가 붙은 문자열은 파싱되지 않고 대체되는데, JavaScript의 `parseFloat`이라면 잘라 버렸을 것입니다).

`labelItalic`은 명시적으로 **알 수 없거나** 귀속되지 않은 버킷을 표시하며, 레이블을 기울임으로 렌더링해 상자가 평범한 범주처럼 읽히지 않게 하고, 자손에게 상속됩니다.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

위의 `api` 그룹은 **의도적으로** `value: 0`을 선언합니다. 실제 가중치(64)는 두 자식에서 나오고, 레이아웃이 합계를 도출하므로 범례도 여전히 `api 64 (64%)`를 출력합니다. 두 카드 모두 구성상 480px 폭입니다. Vue 카드는 `height={240}`을 넘기고 차트가 스스로 폭을 측정하게 하며, Rust 카드는 `width: 480.0`을 명시적으로 받는데, 이것이 아래의 측정 델타입니다.

## 레이아웃, 범례, 사다리

차트는 하나의 좌표 공간에 평평한 셀 목록 하나를 그립니다. 그룹은 색 **판**(그룹의 채움, `aria-hidden`), **머리 밴드**(22px로 제한되며 그룹 레이블과 값/비율을 담습니다)를 기여하고, 이어서 그 자식들이 칠하기 순서상 판 위에 올라탑니다. 깊이 순서가 곧 칠하기 순서이므로 중첩 셀에 z-index 관리가 필요 없습니다.

`showLegend`(기본값 `true`)는 차트 위에 범주형 범례 스트립을 칠합니다. **보이는 잎**마다 항목 하나이며 스와치, 레이블, 값, 백분율을 담습니다. `emptyText`(기본값 "No data")는 빈 상태입니다. `valueFormatter`는 `(value: number) => string`이며, 없으면 기본값은 `String(value)`입니다. 미러는 이를 `Option<Callback<f64, String>>`으로 표기하고 `None`이 정확히 같은 기본값입니다.

사다리는 칠한 폭과 높이를 고정 하한(레이블은 최소 폭 24px, 값과 비율은 56×40)과 비교해 셀마다 계산합니다. 따라서 더 큰 상자가 더 많은 것을 드러내고, 메타 행은 언제나 `value · percent`로 읽힙니다.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

기울임 버킷이 이 짝의 핵심입니다. `unattributed`는 셀과 범례 양쪽에서 `hk-treemap__label--unknown`으로 렌더링되므로, "이게 누구인지 모른다"는 명시적 버킷이 "unattributed"라는 이름의 평범한 범주처럼 읽히지 않습니다. 포매터는 코드에서 두 쪽이 갈리는 지점입니다. Vue에서는 함수 prop이고 Rust에서는 `Callback<f64, String>`이며, 출력은 같고 배선만 다릅니다.

## 측정, 툴팁, 숫자 텍스트

두 형태를 비교할 때 중요한 델타 세 가지가 있고, 셋 모두 외관이 아니라 구조적입니다.

- **Rust에는 측정 API가 없습니다.** Vue는 차트 요소를 측정하고(`ResizeObserver` → `clientWidth` / `clientHeight`) 측정된 박스에 레이아웃하므로 차트가 반응형이며 부모를 채웁니다. 미러에는 그런 API가 없습니다. 캔버스 박스를 `width` / `height` props(각각 기본 320)로 받고 `height`를 `.hk-treemap__body`에 기록합니다. 호스트는 실제로 렌더링되는 폭을 넘겨야 하며, 그렇지 않으면 셀이 잘못된 사각형에 배치됩니다.
- **Rust에는 셀별 툴팁이 없습니다.** Vue는 모든 셀을 `HkTooltip`으로 감싸고 그 래퍼가 곧 절대 위치 셀 프레임이므로, 상자에 호버하면 플로팅 설명이 보입니다. 미러링된 `Tooltip`에는 `style` prop이 없고 래퍼가 `position:relative`이므로 그 프레임을 맡을 수 없습니다. 그래서 미러는 같은 힌트 텍스트를 각 셀의 네이티브 `title`에 넣습니다. 정보는 같고 제시 방식은 플랫폼의 것입니다.
- **`summary_id`가 호스트의 관심사가 됩니다.** Vue는 시각적으로 숨겨진 요약 문단의 id를 `useId()`로 할당하며 인스턴스마다 고유하고 SSR에 안전합니다. 미러는 기본값이 리터럴 `hk-treemap-summary`이므로, 호스트가 서로 다른 `summary_id` 값을 넘기지 않으면 **한 페이지의 두 트리맵이 id를 공유**하게 되고, id 중복은 두 차트의 `aria-describedby`가 모두 첫 문단을 가리킨다는 뜻입니다. 차트마다 하나씩 넘기십시오.

숫자 텍스트도 경계에서 다릅니다. `toFixed(1)`은 0에서 먼 쪽으로 반올림하고 Rust의 `{:.1}`은 짝수 쪽으로 반올림하며 `1e21`은 다르게 출력됩니다. 차트가 담는 보통의 값에서는 둘이 일치하지만, 정확히 중간값인 백분율은 그렇지 않을 수 있습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**속성** — `Treemap`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## 접근성

- 차트 영역은 `ariaLabel`(기본값 "Treemap")로 명명된 단일 `role="img"`이고, 데이터가 있을 때마다 숨겨진 요약 문단을 `aria-describedby`로 가리킵니다. 따라서 스크린 리더 사용자는 수십 개의 이름 없는 상자를 헤매는 대신 차트 이름과 모든 보이는 잎의 완전한 텍스트 설명(`api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)`)을 받습니다.
- 칠해진 모든 셀도 자체 `role="img"`와 `aria-label`(`label: value · percent`) 및 그에 맞는 `title`을 지닙니다. 부모 영역이 이미 설명이 있는 이미지이므로, 이 중첩 이름들은 스크린 리더에게 대부분 중복이며 포인터 호버에는 유용합니다. 해는 없지만 필수도 아닙니다.
- 그룹의 색 판은 `aria-hidden="true"`입니다. 자식 뒤의 채움이지 콘텐츠가 아닙니다.
- `labelItalic` 표시는 **시각적일 뿐**입니다. 마크업이나 접근 가능한 이름 어디에서도 "알 수 없음"이라고 말하지 않습니다. 그 구분이 중요하다면 위 예제처럼 레이블 텍스트에("unattributed") 넣으십시오.
- 보이는 범례는 레이블을 텍스트로 담은 `<li>` 항목들의 평범한 `<ul>`이며 읽을 수 있고 스와치는 `aria-hidden`입니다. 요약의 정보를 중복하므로 스크린 리더는 같은 수치를 두 번 만납니다. 그것을 감수하거나, 요약만 설명으로 원한다면 `showLegend={false}`를 설정하십시오.
- 색은 호스트의 입력이고, 잉크는 각 불투명 판 자체의 휘도(WCAG 대비)에서 도출되며, 흰색도 패밀리의 근접 검정도 AA를 넘지 못하면 순수 검정으로 대체됩니다. **반투명** 색은 측정되지 않고 테마의 텍스트 토큰으로 대체되므로, 낮은 알파의 채움은 여전히 낮은 대비 레이블을 만들 수 있습니다. 불투명한 색을 넘기십시오.
- 정적 차트에서는 아무것도 포커스 가능하지 않습니다. 셀은 버튼이 아니고 Tab 순서에 정지점이 추가되지 않으며, 특정 셀의 툴팁에 도달할 키보드 방법이 없습니다. [TreemapStage](./treemap-stage.md)가 존재하는 이유가 이것입니다. 그쪽 셀은 실제 버튼입니다.

## 관련 컴포넌트

- [TreemapStage](./treemap-stage.md) — 대화형 형제로, 같은 레이아웃 코어에 드릴다운, 팬/줌, 키보드로 활성화 가능한 셀이 있습니다.
