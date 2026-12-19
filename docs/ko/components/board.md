---
title: 보드
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board 보드

`HkBoard`는 그래프 같은 모든 페이지가 올라가는 공유 노드-엣지 표면입니다. 월드 카메라 하나, 언제나 켜진 엔지니어링 점 그리드, 월드 좌표에 배치된 노드 셸, 그리고 선택적 접합 노드를 거쳐 그들 사이에서 라우팅되는 SVG 엣지입니다. 보드는 그래프의 *감각* — 줌 사다리, 팬 클램핑, 맞춤, 노드 드래그, 미니맵 — 을 소유하고, 페이지는 레이아웃을 소유합니다.

- 콘텐츠가 고정된 월드 위치의 상자들이고 그들 사이를 무언가가 연결할 때 쓰십시오. 토폴로지 맵, 운영 장면, 손으로 배치한 도해입니다.
- 카드가 열 사이를 옮겨 다니는 레인 보드는 [Kanban](./kanban.md)이고, 렌더러를 위한 빈 전체 bleed 마운트는 [BlankCanvas](./blank-canvas.md)이며, 노드 모델 없는 자유 형식 콘텐츠 위의 카메라는 [NodeCanvas](./node-canvas.md)입니다. 셋은 일부러 분리되어 있습니다. 보드는 칸반이 아니며 결코 아니었습니다.
- 노드 *레이아웃*은 페이지의 일로 남습니다. 보드는 연결과 이동 방식을 표준화할 뿐, 배치를 강제하지 않습니다.

## 임포트

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

Vue 형태는 `HkBoard`로 내보내집니다. 배럴에는 `HBoard`와 `HKanban` 스타일 별칭도 있어서, 어느 표기로 임포트하던 기존 페이지는 계속 동작합니다. Rust에서 미러는 평범한 함수 `Board(BoardProps { … })`입니다.

## 노드, 좌표와 숨겨진 접합

노드는 **월드 사각형**입니다. `id`, `x`, `y`, `w`, `h`에 선택적 `label`, `kind`, `hidden`, `passthrough`, `draggable`, 그리고 스코프 슬롯이 받는 자유 형식 `data` 페이로드가 붙습니다. 위치는 월드 단위입니다. 카메라가 `transform-origin: 0 0`으로 `screen = world · k + (x, y)`를 매핑하므로, 노드 좌표는 사용자가 줌하거나 팬해도 바뀌지 않습니다.

`hidden: true`가 접합 관용구입니다. 노드가 아무것도 그리지 않으면서도 엣지 끝점으로 계산되어, 페이지가 경로에 직각 모서리를 구워 넣는 방식입니다. `kind`는 `hk-board-node--{kind}` 수정자가 되고, 스코프 슬롯이 생략된 노드는 `label`을 보여 주는 제공된 셸로 대체됩니다.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px", borderRadius: "8px", overflow: "hidden" };

const nodes: BoardNodeInput[] = [
  { id: "ingest", x: 40, y: 40, w: 140, h: 56, label: "Ingest", kind: "source" },
  { id: "corner", x: 220, y: 150, w: 0, h: 0, hidden: true },
  { id: "store", x: 300, y: 120, w: 150, h: 56, label: "Store", kind: "sink" },
];
const edges: BoardEdgeInput[] = [
  { id: "e1", from: "ingest", to: "corner" },
  { id: "e2", from: "corner", to: "store", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { id: "ingest".to_string(), x: 40.0, y: 40.0, w: 140.0, h: 56.0, label: "Ingest".to_string(), kind: "source".to_string(), ..Default::default() },
    BoardNode { id: "corner".to_string(), x: 220.0, y: 150.0, hidden: true, ..Default::default() },
    BoardNode { id: "store".to_string(), x: 300.0, y: 120.0, w: 150.0, h: 56.0, label: "Store".to_string(), kind: "sink".to_string(), ..Default::default() },
];
let edges = vec![
    BoardEdge::new("e1", "ingest", "corner"),
    BoardEdge { dashed: true, ..BoardEdge::new("e2", "corner", "store") },
];
rsx! {
    div { style: "position:relative;height:260px;border-radius:8px;overflow:hidden",
        Board {
            nodes: nodes,
            edges: edges,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

Rust 미러는 같은 데이터로 같은 DOM을 렌더링하지만, 대신 만들어 준 카메라가 아니라 넘긴 **제어** 카메라로 렌더링합니다. Vue는 마운트 시 맞추고(`fitOnMount` 기본값 `true`), 미러는 걸 마운트가 없어서 `camera`가 말하는 대로 그립니다. 그것이 다음 절에서 풀어 보는 첫 번째 차이입니다.

## 엣지, 앵커와 라우팅

엣지는 `id`, `from`, `to`, 선택적 접합 id의 `via` 목록, 경로 `style`, 양 끝의 앵커 모드, `ink`, `dashed`, `width`입니다. 앵커는 선이 상자를 떠나는 위치를 고릅니다. 중심, 가장 가까운 변, 위, 왼쪽 위, 또는 같은 노드에서 나가는 모든 엣지에 자기 슬롯을 주는 `fan` 확산입니다. 경로는 두 앵커 지점 사이의 모양을 정합니다. `via`는 엣지를 접합 노드들의 중심으로 이어 붙이며, 평범한 직교 구간이 계단이 되는 방식입니다.

`width`의 기본값은 1.5, `ink`의 기본값은 `rgb(var(--color-primary) / 38%)`입니다. `ink`의 **빈 문자열**은 "잉크 없음"이 아니라 빈 획입니다. 대체값은 값이 없는 경우에만 적용되기 때문입니다.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "280px", borderRadius: "8px", overflow: "hidden" };

const nodes: BoardNodeInput[] = [
  { id: "hub", x: 30, y: 100, w: 130, h: 60, label: "Hub", draggable: true },
  { id: "a", x: 300, y: 20, w: 120, h: 52, label: "Branch A" },
  { id: "b", x: 300, y: 110, w: 120, h: 52, label: "Branch B" },
  { id: "c", x: 300, y: 200, w: 120, h: 52, label: "Branch C" },
];
const edges: BoardEdgeInput[] = [
  { id: "ha", from: "hub", to: "a", style: "bezier", anchorFrom: "fan" },
  { id: "hb", from: "hub", to: "b", style: "orthogonal", anchorFrom: "fan" },
  { id: "hc", from: "hub", to: "c", style: "straight", anchorFrom: "fan", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} gridSize={20} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { draggable: true, label: "Hub".to_string(), ..BoardNode::new("hub", 30.0, 100.0, 130.0, 60.0) },
    BoardNode { label: "Branch A".to_string(), ..BoardNode::new("a", 300.0, 20.0, 120.0, 52.0) },
    BoardNode { label: "Branch B".to_string(), ..BoardNode::new("b", 300.0, 110.0, 120.0, 52.0) },
    BoardNode { label: "Branch C".to_string(), ..BoardNode::new("c", 300.0, 200.0, 120.0, 52.0) },
];
let edges = vec![
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Bezier, ..BoardEdge::new("ha", "hub", "a") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Orthogonal, ..BoardEdge::new("hb", "hub", "b") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Straight, dashed: true, ..BoardEdge::new("hc", "hub", "c") },
];
rsx! {
    div { style: "position:relative;height:280px;border-radius:8px;overflow:hidden",
        Board {
            nodes: nodes,
            edges: edges,
            grid_size: 20.0,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 280.0),
        }
    }
}
```

Rust의 `BoardEdgeStyle`과 `BoardAnchorMode`는 Vue가 문자열 props로 이름 붙이는, 같은 네 가지 경로 스타일(직선 / 베지어 / 직교(기본값) / 스파인)과 같은 다섯 가지 앵커 모드(중심, 가장 가까운 변, 위, 왼쪽 위, 팬)이므로 두 카드가 같은 세 경로를 그립니다. `label`이 비어 있고 슬롯 내용도 없는 노드는 양쪽에서 빈 셸 상자를 렌더링합니다. 레이블을 설정하거나 내용을 공급하십시오.

## 카메라: Vue에서는 맞춤, Rust에서는 제어

Vue는 컴포저블에서 카메라를 소유합니다. 애니메이션으로 안착하는 5% 기하 줌 사다리, 포인터를 기준으로 한 휠 줌, 두 손가락 핀치, 클램프된 배경 팬, 맞춤과 초기화, 그리고 뷰포트 측정을 최신으로 유지하는 `ResizeObserver`입니다. 미러는 그 어느 것도 지닐 수 없습니다. vnode 레이어는 측정할 DOM 노드를 소유하지 않고 컴포넌트는 신호 상태를 지닐 수 없기 때문입니다. 그래서 카메라, 뷰포트, 미니맵을 **props**로 받고, 결정 표면을 순수 함수로 대신 배포합니다:

- **사다리** — `board_clamp_k`, `board_level_of`, `board_k_of`, `quantize_board_k`, `board_step_rung`.
- **매핑** — `board_to_screen`, `board_to_world`, `board_zoom_at`.
- **프레이밍** — `board_clamp_pan`, `board_fit`, `board_tween_cam`, `board_ease_out_cubic`, `board_tween_progress`.
- **콘텐츠** — `board_bbox`, `board_content_bounds`.
- **제스처** — `board_drag_position`, `board_drag_moved`, `board_press_is_click`.
- **엣지** — `board_fan_ordinals`, `board_anchor`, `board_edge_path`, `board_via_path`, `board_edge_paths`.

따라서 Rust 호스트는 원하는 카메라를 `camera`에 쓰고, 다음 카메라를 만들기 위해 제스처 이벤트를 다시 읽습니다. 기본값은 Vue의 것입니다. `min_k` 0.2, `max_k` 4, `grid_size` 24, 800×600 뷰포트, 그리고 `fit_cap`이 덮어쓰지 않으면 맞춤 상한 1.25입니다. **[D]** 한 prop은 일부러 전달되지 않습니다. `on_wheel`은 선언되어 있지만 미러는 자체 휠 리스너를 `preventDefault`에만 묶고(상호작용 보드는 제스처 아래에서 페이지가 스크롤되게 해서는 안 됩니다) 그것을 결코 호출하지 않습니다. 그것은 플랫폼 한계가 아니라 선택입니다. 카메라는 호스트의 것이고 `camera`를 통해 구동됩니다.

```hikari rust
rsx! {
    div { style: "position:relative;height:240px;border-radius:8px;overflow:hidden",
        Board {
            nodes: vec![
                BoardNode::new("zoomed", 40.0, 40.0, 160.0, 64.0),
                BoardNode::new("neighbour", 260.0, 140.0, 160.0, 64.0),
            ],
            grid: false,
            minimap: false,
            camera: BoardCamera::new(-60.0, -30.0, 1.6),
            viewport: BoardViewport::new(560.0, 240.0),
        }
    }
}
```

이것은 Rust 폴드가 보여 주는 제어된 정지 프레임입니다. 1.6배이고 원점 밖에 초점이 맞춰진 카메라에, 한 스냅샷에서 변환이 읽히도록 그리드를 껐습니다. 스냅샷은 트윈을 실행하지 않으므로 여기서 애니메이션되는 것은 없습니다.

## 상호작용

Vue의 보드는 기본적으로 상호작용합니다(`interactive`). 휠은 포인터를 중심으로 줌하고, 배경 드래그는 클램프 안에서 팬하며, `draggable` 노드는 월드 좌표로 움직이고 실시간 노드 참조와 새 `x` / `y`를 담은 `node-move`를 발생시키며, 놓을 때의 노드 누름은 모두 `nodeClick`을 발생시킵니다. `minimap`은 오른쪽 아래에 고정된 `HkMinimap`을 마운트하고 같은 카메라에 연결합니다.

Rust 미러는 원시 이벤트를 전달합니다. `on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel`(모두 Vue 핸들러와 똑같이 `interactive`로 게이트됩니다)과, 노드마다 노드의 월드 사각형과 타입이 붙은 포인터를 담은 `on_node_pointer_down`입니다. Chromium의 `pxScale()` 보정은 호스트의 것이며 `board_drag_position`의 `px_scale`로 들어갑니다.

- **`nodeClick`은 다르게 유도됩니다.** Vue는 루트에서 누름을 추적하고 3px 여유를 적용하므로 노드에서 끝나는 드래그는 클릭이 아닙니다. 미러는 노드 상자 자체의 `click` 이벤트에서 `on_node_click`을 발생시킵니다. 네이티브 클릭에는 **변위 임계값이 없어서** 같은 노드에서 끝나는 드래그도 이것을 발생시킵니다. 드래그 끝의 클릭을 반드시 삼켜야 하는 호스트는 `board_press_is_click`으로 게이트하십시오.
- **제스처의 끝은 관찰되는 것이 아니라 복원됩니다.** Vue는 놓기를 `window`에서 듣지만 여기서 컴포넌트는 그럴 수 없습니다. 루트 자체의 pointerup이 보드 안의 모든 놓기를 처리하고, 누름이 아직 걸린 상태에서 누른 버튼이 없다고 보고하는 첫 pointer-move가 다른 곳에서 일어난 놓기로 보고됩니다.
- **두 손가락 핀치는 닿을 수 없습니다.** 미러는 누름 하나만 추적하므로 자체 이벤트로 핀치를 재구성할 수 없습니다. 실제 포인터 id를 추적하는 호스트를 위해 `board_zoom_at`은 내보낸 채로 남아 있습니다.

**[D]** `snap`은 Vue 쪽에만 있습니다: 착지 규칙은 순수 함수 `snapGridPoint`로 제공되므로, 드래그한 노드를 격자에 붙일지, 어떤 단위로 붙일지는 호스트가 정합니다. `board_drag_position`은 붙이지 않는 착지점(정수 월드 단위) 그대로이며 격자 폭 인자를 갖지 않습니다. 위의 `on_wheel`과 같은 분할입니다. 제스처는 호스트의 것이고, 미러는 기하만 제공합니다——격자 규칙은 없으므로 같은 착지점을 원하는 Rust 호스트는 `snapGridPoint`를 옮겨 와서 이미 반올림된 `board_drag_position`이 아니라 반올림 전 착지점(`start + delta`)에 적용합니다. `grid`와는 독립입니다: 그쪽은 점만 그리고, `grid: false` + `snap: true` 조합에서도 그려지지 않은 경계에 붙습니다.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px", borderRadius: "8px", overflow: "hidden" };

const layout: BoardNodeInput[] = [
  { id: "left", x: 40, y: 90, w: 140, h: 60, label: "Drag me", draggable: true },
  { id: "right", x: 320, y: 90, w: 140, h: 60, label: "Target" },
];
const edges: BoardEdgeInput[] = [{ id: "l-r", from: "left", to: "right" }];

export default () => {
  const nodes = ref<BoardNodeInput[]>(layout.map((node) => ({ ...node })));
  const moves = ref(0);
  return (
    <div>
      <div style={frame}>
        <HkBoard
          nodes={nodes.value}
          edges={edges}
          minimap={false}
          onNodeMove={(node: BoardNodeInput, x: number, y: number) => {
            moves.value += 1;
            const target = nodes.value.find((candidate) => candidate.id === node.id);
            if (target) {
              target.x = x;
              target.y = y;
            }
          }}
        />
      </div>
      <p>Node moves reported: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "position:relative;height:260px;border-radius:8px;overflow:hidden",
        Board {
            nodes: vec![
                BoardNode { draggable: true, label: "Drag me".to_string(), ..BoardNode::new("left", 40.0, 90.0, 140.0, 60.0) },
                BoardNode { label: "Target".to_string(), ..BoardNode::new("right", 320.0, 90.0, 140.0, 60.0) },
            ],
            edges: vec![BoardEdge::new("l-r", "left", "right")],
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

Vue 샘플은 상호작용하는 쪽입니다. 보드가 드래그 중에 노드 객체를 **제자리에서** 변경하고 실시간 참조를 발생시키므로, 호스트는 깊은 반응형의 가변 노드 객체를 넘겨야 하고 동결된 사본을 넘겨서는 안 됩니다. Rust 샘플은 같은 그래프를 정지 프레임으로 보여 줍니다. 스냅샷은 제스처를 실행하지 않으므로 "Drag me" 상자는 데이터가 두는 자리에 그대로 있습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<BoardNodeInput[]>` | `() => []` | — |
| `edges` | `Array as PropType<BoardEdgeInput[]>` | `() => []` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `true` | — |
| `gridSize` | `Number` | `24` | — |
| `snap` | `Boolean` | `false` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `zoomLadder` | `String as PropType<BoardZoomLadder>` | `"geometric"` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `pan` | `String as PropType<BoardPanMode>` | `"clamp"` | — |
| `minK` | `Number` | `0.2` | — |
| `maxK` | `Number` | `4` | — |
| `fitCap` | `Number` | `undefined` | — |
| `fitEndReserve` | `Number` | `0` | — |
| `animated` | `Boolean` | `true` | — |
| `fitOnMount` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**속성** — `Board`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `nodes` | `Vec<BoardNode>` | `[]` | The nodes, in paint order (Vue `nodes`). |
| `edges` | `Vec<BoardEdge>` | `[]` | The edges (Vue `edges`). |
| `interactive` | `bool` | `true` | Wire wheel / pointer gestures (Vue `interactive`; node presses always reach the host, because Vue tracks them for clicks regardless). |
| `grid` | `bool` | `true` | The engineering dot grid (Vue `grid`). |
| `grid_size` | `f64` | `BOARD_DEFAULT_GRID_SIZE (24.0)` | World units per grid step (Vue `gridSize`). |
| `minimap` | `bool` | `true` | The minimap dock (Vue `minimap`). |
| `camera` | `BoardCamera` | `Default::default()` | The camera — CONTROLLED (Vue: `useBoardCamera`'s `camera` ref). |
| `viewport` | `BoardViewport` | `Default::default()` | The measured viewport box (Vue: `viewportSize`, fed by the ResizeObserver). |
| `min_k` | `f64` | `BOARD_DEFAULT_MIN_K (BOARD_K_MIN)` | The ladder's floor (Vue `minK`). |
| `max_k` | `f64` | `BOARD_DEFAULT_MAX_K (BOARD_K_MAX)` | The ladder's ceiling (Vue `maxK`). |
| `fit_cap` | `Option<f64>` | `None` | Ceiling for the fit zoom (Vue `fitCap`; `None` keeps `BOARD_FIT_CAP`). |
| `animated` | `bool` | `true` | Animate camera settles (Vue `animated`; a reduced-motion host snaps instead, which is its call). |
| `fit_on_mount` | `bool` | `true` | Fit the board on mount and after an unplaced start (Vue `fitOnMount`). |
| `minimap_content` | `Option<Element>` | `None` | The rendered minimap (see the header note on the dock). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel gesture (Vue: the imperative non-passive listener). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer press (Vue `onPointerDown`). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer move (Vue `onPointerMove`). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer release (Vue `onPointerUp`; Vue resolves a node click here — see `board_press_is_click`). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer cancel (Vue `onPointerCancel`: an aborted gesture must never synthesise a click). |
| `on_node_pointer_down` | `Option<EventHandler<BoardNodePress>>` | `None` | A press that started on a node (Vue `onNodePointerDown`). |
| `on_node_click` | `Option<EventHandler<BoardNodeRef>>` | `None` | A node's click (Vue `nodeClick`). |

<!-- api:end -->

## 접근성

- 보드 루트는 role도 접근 가능한 이름도 없는 div이고 노드 셸들도 div입니다. 그래프는 노드나 엣지, 연결이라는 개념 없이 텍스트의 연속으로 낭독됩니다. 그래프를 탐색 가능하게 해야 하는 호스트는 같은 데이터의 병렬 텍스트 또는 목록 표현을 노출해야 합니다.
- 표면에서 포커스 가능한 것은 아무것도 없습니다. 키보드 팬도, 키보드 줌도, 포커스 가능한 노드도 없습니다. 키보드 사용자는 그래프에 전혀 닿을 수 없고, 미니맵도 그것을 바꾸지 못합니다.
- `draggable` 노드는 클릭**과** 누름을 모두 보고합니다. Vue에서 드래그가 클릭이 되지 않게 지키는 것이 3px 여유이고, Rust 미러에는 그 보호가 없으므로(상호작용 절 참고) Rust 호스트가 게이트해야 합니다.
- 마우스와 펜은 실제 포인터 패밀리를 통해 미러의 제스처를 구동합니다. 터치 스크린은 호스트가 포인터 체인을 전달하는 경우에만 동작하는 탭과 동작하는 한 손가락 팬을 만들며, 핀치는 없습니다.
- 점 그리드는 장식(`pointer-events: none`)이고 낭독되지 않습니다. `grid: false`는 시각적으로는 없애지만 요소는 마운트된 채로 둡니다.

## 관련 컴포넌트

- [Kanban](./kanban.md) — 노드가 아니라 열 사이를 옮겨 다니는 작업 항목을 위한, 레인과 카드의 보드입니다.
