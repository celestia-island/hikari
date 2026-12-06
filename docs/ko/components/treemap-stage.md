---
title: 트리맵 스테이지
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage 트리맵 스테이지

`HkTreemapStage`는 **클릭해 확대해 들어갈 수 있는** 트리맵입니다. 그룹 셀을 클릭하면 그 안으로 드릴다운하며, 자식들이 캔버스 전체에 맞춰 다시 레이아웃되므로 가느다란 조각이던 셀이 갑자기 레이블, 메타, 중첩 구조를 담을 공간을 얻습니다. 그리고 다시 올라올 수 있도록 브레드크럼과 플로팅 뒤로가기 컨트롤이 나타납니다. 잎을 클릭하면 드릴다운 대신 선택이 발생합니다.

스테이지는 두 번째 렌더러가 아닙니다. `HkTreemap`의 순수 레이아웃(squarify, 테마 절구)과 셀 크롬을 그대로 재사용하며, 항상 `HkTreemap`을 임포트하고 그 반대는 아닙니다. 이 방향은 의도적이며 이례적입니다. 라이브러리의 합성물 구성 요소는 보통 부모가 *마운트*하는데, 여기서는 **스테이지가 차트에 의존**합니다. 스테이지가 곧 차트에 카메라와 드릴 경로를 더한 것이기 때문입니다. 어느 페이지도 상대에 `parent`를 설정하지 않으며, 첫 절 끝의 주석을 참조하십시오.

- 드릴다운도, 카메라도, 키보드로 활성화 가능한 셀도 없는 정적 차트는 [Treemap](./treemap.md)입니다. 구성이 조작 대상이 아니라 읽기 대상일 때 사용하십시오.
- 면적 인코딩이 아니라 펼칠 수 있는 행이 있는 트리를 원하는 계층은 `Tree` / `DragDropTree`입니다.
- Rust 형태인 `TreemapStage`는 같은 레이아웃과 셀 크롬을 유지합니다. 카메라와 드릴 경로가 제어 prop이 되고, 미니맵과 줌 바에는 대응물이 없습니다.

## 임포트

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage`는 이 모듈의 배럴 기본 내보내기입니다(별칭 `HTreemapStage`). 차트가 받는 것과 같은 `HkTreemapNode` 형태를 받으며, 이것이 위에서 설명한 의존 관계의 임포트 수준 징표입니다. `TreemapStage`는 크레이트 루트의 일반 함수 `TreemapStage(TreemapStageProps { … })`이고, `TreemapStageProps`는 프렐류드에 있는 반면 `TreemapNode`는 아닙니다.

## 드릴다운, 프리뷰, 브레드크럼

모든 셀은 활성화 가능한 컨트롤입니다. 그룹은 클릭하면 **드릴다운**하고, 잎은 **선택**합니다(`select`와 잎의 id). 두 경로 모두 키보드에도 있습니다. 셀은 `tabindex="0"`이 붙은 `role="button"`이고 `preventDefault`와 함께 Enter와 Space를 처리하므로, 드릴 상호작용 전체에 키보드 등가물이 있습니다.

세분할 만큼 큰 그룹은 자식을 **그 자리에** 비대화형 프리뷰로 칠하므로, 운영자는 드릴다운을 선택하기 전에 구성의 일부를 봅니다. 임계값은 양쪽이 같습니다. 그룹은 확대 픽셀 120×90부터 프리뷰를 칠하고, 90×70 아래로 재귀하며, 깊이 3에서 멈추고 최소 2px를 강제합니다. 그리고 프리뷰는 레이블과 같은 줌 인식 사다리를 쓰므로, 더 높은 줌 단에서 커진 그룹은 내부도 드러냅니다.

루트에서는 **머리도 제목도 없습니다**. 드릴다운하면 `nav` 브레드크럼이 있는 `header`가 나타납니다. `ariaLabel`로 레이블된 루트 버튼, 그다음 단계마다 구분자와 그 단계의 버튼을 담은 `span` 하나씩이며, 마지막 것에 `data-last`와 `aria-current="page"`가 붙습니다. 어떤 크럼을 눌러도 경로가 그 깊이까지 잘립니다. 오른쪽 아래 묶음(미니맵 옆)의 플로팅 뒤로가기 컨트롤은 한 단계만 되돌립니다.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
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
    <HkTreemapStage nodes={nodes} />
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
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

두 카드 모두 **루트** 수준에 있으며, 이것이 스냅샷의 정직한 한계입니다. Rust 형태는 정지 이미지이므로 호스트가 넘기지 않는 한 드릴다운된 단계를 보여 줄 수 없습니다. 대신 프리뷰를 보여 줍니다. `api` 그룹 셀이 이미 `data-depth="0"`에서 `hk-treemap-stage__nested-cell` 블록으로 두 자식을 자기 안에 칠하고 있으며, 이 프리뷰가 클릭 전에 그룹을 드릴 가능해 보이게 만드는 바로 그 요소입니다. TSX 카드에서는 `api`를 누르면 그 단계로 이동하고 브레드크럼이 나타납니다.

## 카메라: 줌, 팬, 미니맵

카메라는 셀 레이어를 확대·이동합니다. 줌 바는 오른쪽 아래 모서리의 접이식 미니맵에 딸려 있으며 50%와 200% 사이를 10% 단으로 오갑니다. 미니맵을 드래그하면 팬하고, 휠은 포인터의 로컬 캔버스 지점을 중심으로 줌합니다. 더 큰 단은 셀을 키우고, 그러면 더 많은 셀이 레이블/메타 사다리 하한을 넘어섭니다. "줌하면 상세가 나타난다"는 별도 렌더러의 성질이 아니라 레이아웃의 성질입니다.

미니맵은 기본적으로 반투명 지도 아이콘 버튼으로 **접혀** 있고(호버하면 불투명해집니다), 줌 바의 최소화 버튼이 다시 접습니다. `zoomPercent`와 `minimapCollapsed`는 선택적으로 제어됩니다. 넘기면 외부에서 카메라를 구동하고, 생략하면 컴포넌트가 상태를 소유하면서도 `update:zoomPercent` / `update:minimapCollapsed`를 계속 발생시킵니다.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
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
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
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
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

이 짝이 첫 번째 짝이 보여 줄 수 없던 드릴 상태입니다. Rust 카드는 `drill_path: ["api"]`를 받으므로 드릴다운된 단계를 렌더링합니다. 브레드크럼이 있는 `header`(루트 크럼 "Treemap", 그다음 `aria-current="page"`가 붙은 `api` 크럼), 캔버스 전체에 다시 배치된 두 자식, 플로팅 뒤로가기 버튼입니다. TSX 카드는 같은 데이터에 **외부에서 제어되는 줌**을 붙여 다른 프로토콜을 보여 줍니다. `v-model:zoomPercent`가 카메라를 호스트에 넘기고, `onSelect`가 잎 활성화를 보고합니다.

**[D] 카메라와 드릴 경로는 Rust에서 prop이고 Vue에서 ref입니다.** Vue는 `drillPath`, `zoom`, `pan`을 내부에서 소유하고 줌/접힘 프로토콜만 발생시킵니다. 미러는 크레이트 어디에도 신호 상태가 없으므로 호스트가 이들을 소유하고, 컴포넌트는 활성화 경계를 노출합니다. `on_drill`(그룹이 활성화되었으니 이 id를 `drill_path`에 덧붙이십시오), `on_select`(잎이 활성화되었음), `on_pop`(크럼이나 뒤로가기 버튼이 `drill_path[..len]`을 요청함)입니다. 순수 헬퍼 `treemap_stage_resolve_drill`, `treemap_stage_rescale_pan`, `treemap_stage_step_zoom`, `treemap_stage_clamp_zoom`을 쓰면 호스트가 Vue의 동작을 정확히 재현할 수 있습니다. "단계를 없앤 새로고침은 경로를 자르고 카메라를 초기화한다"는 규칙까지 포함하며, 이는 감시자가 아니라 명시적인 호스트 결정이 됩니다.

## 미러가 호스트에 남기는 것

스테이지의 세 부분에는 Rust 대응물이 없고, 각각은 누락이 아니라 의도된 부재입니다.

- **미니맵도 줌 바도 없습니다.** `HkMinimap`은 이번 차수에서 미러링되지 않았고, 휠 제스처에는 크레이트가 소유하지 않는 `drawnScale` / 포인터 기하가 필요합니다. 따라서 `minimap_collapsed`는 **뒤로가기 버튼의 논리적 인셋**(`12 + (30|160) + 8`)만 구동하므로, 그 모서리에 자체 컨트롤 묶음을 마운트하는 호스트는 Vue와 정확히 같은 배치를 얻습니다. 단은 `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM`으로 내보내집니다.
- **측정 API가 없습니다.** Vue는 캔버스를 측정하지만(`clientWidth` / `clientHeight`), 미러는 박스를 `width` / `height` props(기본 각 320)로 받습니다. 실제 렌더링 폭을 넘기십시오.
- **셀별 툴팁이 없습니다.** Vue는 각 셀을 `HkTooltip`으로 감싸지만, 미러링된 `Tooltip`은 절대 위치 셀 프레임이 될 수 없으므로 셀은 `aria-label` 옆에 네이티브 `title`을 지닙니다. 같은 텍스트이고 제시는 플랫폼의 것입니다.

i18n 키도 이 레이어의 나머지와 같은 패턴을 따릅니다. Vue는 `hikari::treemap.drillPath` / `hikari::treemap.back`을, 미러는 같은 영어 대체값("Drill path", "Back")과 함께 `components.hk.treemap.*`을 읽습니다.

**이 페이지 짝에 대한 주석.** `HkTreemapStage`는 `HkTreemap`을 임포트하며 그 역은 결코 성립하지 않습니다. 따라서 두 페이지는 합성물과 그 자식이 아니라 내비게이션에서 **평평한 형제**입니다(`order` 490과 500, 둘 다 `parent` 없음). 합성물 그룹은 스테이지가 차트의 일부임을 함축하게 되는데, 의존은 반대 방향입니다. 차트가 재사용 가능한 레이아웃 코어이고 스테이지는 그 위에 세운 표면입니다. 셀이 따르는 레이아웃 규칙을 찾는다면 [Treemap](./treemap.md)에 문서화되어 있고, 구성을 조작하려면 지금 이 페이지가 맞습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**속성** — `TreemapStage`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## 접근성

- 캔버스는 `ariaLabel`(기본값 "Treemap")로 명명된 `role="application"`입니다. 이는 강한 역할이고 보조 기술에 호스트가 상호작용 모델을 소유한다고 알리며, 여기서는 정직합니다. 스테이지가 정말로 화살표, Enter, Space를 가로채 브라우저의 스크롤과 버튼 의미에 맡기지 않기 때문입니다.
- 모든 셀은 `tabindex="0"`이 붙은 `role="button"`이고 이름은 셀의 전체 텍스트(`label: value · percent`)이며, Enter / Space가 `preventDefault`와 함께 활성화합니다. 그룹은 드릴다운하고 잎은 선택하며, 둘은 밖에서 구별되지 않습니다. 스크린 리더 사용자는 "api: 64 · 64%, button"을 듣고 결과를 통해서만 어느 종류였는지 알게 됩니다.
- 그룹 셀 안의 중첩 프리뷰 블록은 양쪽 모두 `aria-hidden="true"`이므로, 프리뷰가 곧 드릴다운할 자식의 낭독을 중복시키는 일이 없습니다.
- 브레드크럼은 `aria-label` "Drill path"를 가진 `nav`이고 구분자는 `aria-hidden`이며, 현재 단계의 크럼은 `aria-current="page"`를 지닙니다. 각 크럼은 실제 버튼이므로 빠져나오는 것은 평범한 Tab-and-Enter 경로이고, 뒤로가기 컨트롤은 유일한 출구가 아니라 추가 수단입니다.
- 뒤로가기 컨트롤은 이름이 `aria-label` "Back" 하나뿐인 버튼이며, 셰브론 글리프는 장식입니다.
- 빈 상태는 텍스트입니다. 데이터가 전혀 없을 때는 `.hk-treemap__empty`, 드릴다운된 단계가 비었을 때(새로고침 후 자식이 모두 사라진 그룹)는 스테이지 수준의 `.hk-treemap-stage__empty`입니다. 둘 다 평범한 텍스트로 낭독됩니다.
- 줌과 팬에는 두 구현 모두 키보드 등가물이 없습니다. 줌 바와 미니맵은 포인터 어포던스이고 휠은 포인터 전용입니다. 키보드 사용자는 드릴다운하고 돌아올 수 있지만 카메라는 바꿀 수 없습니다. 페이지가 읽히기 위해 특정 단에 의존한다면 사용자에게 스크롤을 요구하지 말고 호스트에서 `zoomPercent`를 설정하십시오.

## 관련 컴포넌트

- [Treemap](./treemap.md) — 이 스테이지가 기반으로 삼은 정적 차트로, 같은 레이아웃 코어, 같은 셀 크롬, 상속하는 aria 요약을 지닙니다.
