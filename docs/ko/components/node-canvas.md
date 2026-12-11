---
title: 노드 캔버스
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas 노드 캔버스

`HkNodeCanvas`는 팬과 줌이 가능한 노드 표면의 기본 뷰입니다: 콘텐츠 한 조각 위의 카메라에 엣지 레이어, 선택적 Canvas2D 레이어, 화면 공간 오버레이, 미니맵 도크를 갖춘 형태입니다. 산업 토폴로지, 미디어 파이프라인, 토픽 맵, 사다리 다이어그램은 모두 같은 형태 — 콘텐츠 위의 카메라 — 이며, 이 컴포넌트가 바로 그 형태입니다.

- 콘텐츠가 자유 형식(월드 단위로 그릴 수 있는 무엇이든)이고 컴포넌트의 역할이 카메라일 때 사용하십시오: 고정 그리드에 맞춘 휠 줌, 드래그 팬, `fit()`, 핀치, 그리고 화면 ↔ 월드 매핑입니다.
- 콘텐츠가 컴포넌트가 대신 배치하는 상자 집합이고 노드 드래그와 자체 소유 카메라를 가진 그래프는 [Board](./board.md)입니다. 카드의 레인 보드는 [Kanban](./kanban.md)이고, 모든 것의 밑바탕이 되는 빈 마운트는 [BlankCanvas](./blank-canvas.md)입니다.
- 그 밖의 모든 것 — 노드 모양, 노드 데이터, 노드 배치 — 은 사용자의 몫이며, 기본 슬롯을 통해 **월드** 단위로 그립니다.

## 임포트

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS`는 기본값 객체입니다(`zoomFactor` 1.05, `minZoom` 0.2, `maxZoom` 4, `zoomGridStep` 0.05, `fitPadding` 40, `fitCap` 1.25). 미러는 같은 여섯 값을 `NODE_CANVAS_*` 상수로 고정합니다. Rust에서 미러는 평범한 함수 `NodeCanvas(NodeCanvasProps { … })`입니다.

## 네 개의 레이어와 카메라 변환

렌더링은 위에서 아래로 다음과 같습니다:

```text
div.hk-node-canvas [data-pannable] [aria-label] [touch-action:none]
  canvas.hk-node-canvas-canvas     ← your 2D context target (pointer-events: none)
  svg.hk-node-canvas-edges         ← the routed edges, inside the camera transform
    g[transform="translate(X Y) scale(K)"]
  div.hk-node-canvas-layer         ← the default slot: WORLD units
    style="transform: translate(Xpx, Ypx) scale(K)"
  div.hk-node-canvas-overlay       ← the overlay slot: SCREEN units, unscaled
  div.hk-node-canvas-minimap       ← the minimap slot, in a corner
```

카메라는 `{ k, x, y }`입니다: `k`는 줌 배율(1이 1:1)이고 `x` / `y`는 콘텐츠 원점을 **화면** 픽셀 단위로 평행 이동시킵니다. 레이어는 `transform-origin: 0 0`에서 `translate(x, y) scale(k)`를 적용하므로, 월드 좌표 `w`는 `w · k + (x, y)`에 칠해집니다. 오버레이는 의도적으로 *확대되지 않습니다* — 크롬은 어느 줌에서도 읽힐 수 있게 유지됩니다.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "0px",
  top: "0px",
  width: "160px",
  height: "64px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};
const tag: CSSProperties = { position: "absolute", bottom: "8px", right: "8px", color: "#8b949e", fontSize: "12px" };

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      contentBounds={{ x: 0, y: 0, width: 520, height: 260 }}
      minimap={false}
      ariaLabel="Pipeline"
      v-slots={{
        default: () => <div style={node}>Compressor</div>,
        overlay: () => <span style={tag}>1:1</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            aria_label: Some("Pipeline".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;padding:12px;background:#1d232c;color:#c9d1d9;border-radius:8px",
                    "Compressor"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "1:1" }
            },
        }
    }
}
```

`children` / `overlay` / `minimap_slot` 필드에는 기본값이 없으므로 그 각각은 전달 시 `Option<Element>`입니다. `children`과 `overlay`는 위에서처럼 맨 `rsx!` 블록을 받습니다(이 컴포넌트의 슬롯 규칙입니다). **빈** 슬롯은 `rsx! {}`로 쓸 수 없습니다 — 매크로가 “Expected element, braced expression, or control flow”로 거부하기 때문입니다 — 따라서 기본 콘텐츠가 없는 캔버스는 `rsx! { span { } }` 같은 빈 엘리먼트를 대신 넘깁니다.

## 줌, 팬, 맞춤, 클램프

`camera`를 `v-model:camera`로 넘기지 않는 한 Vue가 카메라를 소유합니다. 제어된 카메라일 때는 작은 대기 요청 큐를 통해 사용자의 쓰기를 다시 반영하고 자동 맞춤을 멈춥니다. 제스처 집합은 다음과 같습니다:

- **휠**은 틱마다 `zoomFactor`만큼 줌하며, 포인터를 기준점으로 삼고 `zoomGridStep`에 맞춰 스냅하며(`0`이면 스냅 끔) `[minZoom, maxZoom]`으로 클램프합니다.
- **드래그**는 팬입니다. 누름이 드래그로 인정되려면 일정 거리를 이동해야 하며(`PAN_SLOP`), 그렇지 않으면 탭입니다.
- **핀치**는 두 터치 포인터의 중점을 중심으로 줌합니다(`pinchable`일 때).
- **`fit()`**은 `contentBounds`를 `fitPadding`을 둘러 맞추며, 작은 그래프가 확대되지 않도록 `fitCap`에서 상한을 둡니다.
- **`clampToBounds`**(기본 켜짐)는 콘텐츠 외곽을 보이는 가장자리에서 반 화면 이상 밀어내는 카메라를 거부합니다.

`fitOnLoad`는 시작 시 컴포넌트의 **자체** 카메라를 맞추고, 카메라가 손으로 움직인 뒤에는 영구히 멈춥니다 — 따라서 늦게 도착한 `contentBounds` 변경이 사용자의 뷰를 버릴 수 없습니다. `fitControlled`는 호스트가 공급한 카메라를 그 첫 맞춤에 참여시킵니다.

미러는 이 모든 것을 호스트가 구동하는 순수 헬퍼로 바꿉니다: `node_canvas_zoom_by`, `node_canvas_fit_camera`, `node_canvas_settle`, `node_canvas_clamp_camera_to_bounds`, `node_canvas_lod_level`, `node_canvas_layer_transform`, `node_canvas_world_to_screen`입니다.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.6, x: -40.0, y: -24.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Compressor"
                }
                div { style: "position:absolute;left:260px;top:120px;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Radiator"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "160%" }
            },
        }
    }
}
```

스냅샷은 **제어된 정지 화면**입니다: 원점에서 평행 이동된 1.6배 카메라입니다. 어떤 것도 애니메이션되지 않고 제스처도 실행 중이 아닙니다 — Rust 폴드가 카메라 prop이 콘텐츠를 놓는 위치를 보여 주며, 그것은 카메라를 직접 구동하는 호스트가 보게 될 바로 그 모습입니다.

## 엣지: 라우팅, 방향, 주입된 마크업의 결과

엣지는 `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`이며, `from` / `to`는 **월드** 좌표입니다. `edgeRouting`이 기본 전략을 고르고 개별 엣지가 이를 오버라이드합니다: `bezier`(제어점이 앵커 측 법선을 따라 빠져나가는 3차 곡선, 기본값), `orthogonal`(맨해튼 엘보), `direct`(직선)입니다. `fromSide` / `toSide`(`N` / `S` / `E` / `W`)는 라우터가 델타로 추측하지 않도록 선이 어느 쪽에서 나가고 도착하는지 고정하고, `subpaths`는 손으로 라우팅한 구간을 위해 보이는 기하를 통째로 대체합니다.

`interactiveEdges`는 기본적으로 꺼져 있습니다. 켜면 모든 엣지 위에 굵고 보이지 않는 히트 스트로크가 추가되고, 나머지를 흐리게 하는 호버 강조(`hoverDimming`)와 `edge-hover` / `edge-click` / `edge-contextmenu` 이벤트가 생깁니다 — 엣지에서의 터치 길게 누르기는 컨텍스트 메뉴를 합성하므로 포인터와 터치가 하나의 메뉴 경로를 공유합니다.

**[D]** Rust 미러의 엣지 레이어는 주입된 마크업입니다: tairitsu의 엘리먼트 트리에는 SVG 네임스페이스 생성 경로가 없어서, `<svg>` 전체가 `display:contents` 호스트 위에서 `dangerous_inner_html`을 거칩니다. 주입된 서브트리는 vdom 이벤트 바인딩을 싣지 않으므로, 그쪽에서 호버 / 클릭 / 컨텍스트메뉴 프로토콜은 **호스트 측**입니다. 마크업은 여전히 모든 스트로크에 `data-edge-id`와 `data-edge-type`을 노출하고, 호버와 선택은 제어 prop(`hovered_edge_id` / `selected_edge_id`)이며, 규칙은 순수 헬퍼로 남습니다: `node_canvas_edge_classes`, `node_canvas_edge_hit_width`, `node_canvas_edge_hold_survives`입니다.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Camera = { k: number; x: number; y: number };
type Edge = {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  routing?: "bezier" | "orthogonal" | "direct";
  dashed?: boolean;
};

const frame: CSSProperties = { height: "200px" };
const camera: Camera = { k: 1, x: 0, y: 0 };
const edges: Edge[] = [
  { id: "steam", from: { x: 160, y: 32 }, to: { x: 300, y: 32 }, label: "steam", routing: "bezier" },
  { id: "water", from: { x: 160, y: 96 }, to: { x: 300, y: 96 }, routing: "orthogonal", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      camera={camera}
      edges={edges}
      edgeRouting="direct"
      interactiveEdges={true}
      selectedEdgeId="water"
      contentBounds={{ x: 0, y: 0, width: 460, height: 160 }}
      minimap={false}
      ariaLabel="Two-pipe schematic"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        NodeCanvas {
            width: 640.0,
            height: 200.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 460.0, height: 160.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            edge_routing: EdgeRouting::Direct,
            interactive_edges: true,
            selected_edge_id: Some("water".to_string()),
            edges: vec![
                NodeCanvasEdge {
                    id: "steam".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 32.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 32.0 },
                    label: Some("steam".to_string()),
                    routing: Some(EdgeRouting::Bezier),
                    ..Default::default()
                },
                NodeCanvasEdge {
                    id: "water".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 96.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 96.0 },
                    routing: Some(EdgeRouting::Orthogonal),
                    dashed: Some(true),
                    ..Default::default()
                },
            ],
            children: rsx! { span { } },
            overlay: rsx! { span { } },
        }
    }
}
```

`selectedEdgeId`는 호스트의 선택이며, 호버 여부와 관계없이 해당 엣지를 선택 클래스에 유지합니다. Vue에서는 prop이고 Rust에서는 `selected_edge_id`이며, 두 형태 모두 페이로드를 같은 방식으로 씁니다. 위의 Vue 예제들이 카메라와 엣지 형태를 로컬로 선언하는 이유는, 배럴이 컴포넌트와 `NODE_CANVAS_DEFAULTS`는 내보내지만 기하 인터페이스는 내보내지 않기 때문입니다 — 컴포넌트가 그것들을 패키지 루트가 아니라 자체 모듈에서 다시 내보냅니다.

## 인쇄 모드와 은퇴한 내보내기

`printMode`는 표면을 고정된 종이 상자로 바꾸고(`printPaper`가 크기를 고르며 `auto`는 뷰포트를 따릅니다), `data-pannable`을 없애고, 휠을 포함한 모든 제스처를 해제합니다 — 인쇄 표면은 스크롤을 절대 받지 않습니다. 미러는 `print_mode` + `print_paper`를 유지하고 `node_canvas_paper_size`로 상자를 고정합니다.

Vue는 `exportSVG()`와 `exportPNG()`도 노출합니다. 그것들은 **미러에서 은퇴했습니다**: DOM 노드를 만들어 내는데, WASI 호스트는 이를 할 수 없습니다. 벡터 페이로드는 이미 주입된 마크업으로 DOM에 있으므로, Rust 호스트는 자신이 렌더링한 것을 직렬화하면 됩니다.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            print_mode: true,
            minimap: false,
            aria_label: Some("Printed schematic".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:20px;top:20px;width:200px;height:80px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center",
                    "Printed layout"
                }
            },
            overlay: rsx! { span { } },
        }
    }
}
```

## 상호작용

Vue의 제스처는 포인터 계열을 탑니다: `pointerdown` / `pointermove` / `pointerup` / `pointercancel`에 window 수준의 놓기, 실제 포인터 캡처, 그리고 뷰포트 측정을 최신으로 유지하는 `ResizeObserver`입니다. 미러는 기계 전체를 **마우스 계열**(`mousedown` / `mousemove` / `mouseup`)로 다시 세우고, 제스처 상태를 `instance_key`로 키를 잡은 모듈 수준 레지스트리에 두며, Vue의 `PAN_SLOP`이 여전히 첫 이동을 제한합니다.

그 결과는 우연이 아니라 명시된 것입니다:

- **터치 팬은 불가능합니다.** 터치스크린은 `mousemove` 시퀀스를 만들지 않으므로 마우스 기반 체인이 시작되지 않습니다.
- **표면을 벗어난 팬은 추적이 멈춥니다** — 포인터가 돌아오기 전까지입니다. 루트 수준 `mouseup`은 표면 안에서의 놓기를 종료하고, 표면 밖에서의 놓기는 호스트가 보고해야 합니다(`node_canvas_blur`가 탈출구입니다).
- **두 포인터 핀치는 도달할 수 없습니다** — 컴포넌트 자체 바인딩으로는 마우스가 포인터 id 하나로 읽히기 때문입니다. 순수 핀치 기계는 실제 포인터 id를 추적하는 호스트를 위해 내보내진 상태로 남습니다.
- **휠은 아무것도 단계 이동시키지 않습니다.** 핸들러는 `zoomable`일 때 `preventDefault`를 호출하고(캔버스 아래에서 페이지가 스크롤되어서는 안 됩니다) 페이로드는 전혀 읽지 않습니다: 호스트가 `camera` prop을 통해 카메라를 구동합니다.
- 제스처가 등록되려면 **`instance_key`가 비어 있지 않아야 합니다.** 키가 설정되지 않으면 기본 키를 쓰는 모든 캔버스가 하나의 공유 레지스트리 슬롯으로 별칭 처리되므로, 레지스트리 함수들은 빈 문자열에서 조기 반환합니다.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "40px",
  top: "40px",
  width: "180px",
  height: "72px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};

export default () => {
  const camera = ref({ k: 1, x: 0, y: 0 });
  return (
    <div style={frame}>
      <HkNodeCanvas
        v-model:camera={camera.value}
        contentBounds={{ x: 0, y: 0, width: 460, height: 220 }}
        minimap={false}
        ariaLabel="Pannable pipeline"
        v-slots={{ default: () => <div style={node}>Wheel to zoom, drag to pan</div> }}
      />
    </div>
  );
};
```

이것이 대화형 카드입니다: 휠은 포인터를 기준으로 0.05 그리드에 스냅하며 줌하고, 배경 드래그는 팬하며, `fit()`은 컴포넌트가 노출하는 핸들을 통해 사용할 수 있습니다. 이것에는 Rust 배경이 없습니다 — 스냅샷은 정지 화면이고 카드 전체가 제스처입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `camera` | <code>Object as PropType&lt;NodeCanvasCamera &#124; undefined&gt;</code> | `undefined` | — |
| `contentBounds` | <code>Object as PropType&lt;NodeCanvasBounds &#124; null&gt;</code> | `null` | — |
| `minZoom` | `Number` | `NODE_CANVAS_DEFAULTS.minZoom` | — |
| `maxZoom` | `Number` | `NODE_CANVAS_DEFAULTS.maxZoom` | — |
| `zoomFactor` | `Number` | `NODE_CANVAS_DEFAULTS.zoomFactor` | — |
| `zoomGridStep` | `Number` | `NODE_CANVAS_DEFAULTS.zoomGridStep` | — |
| `fitPadding` | `Number` | `NODE_CANVAS_DEFAULTS.fitPadding` | — |
| `fitCap` | `Number` | `NODE_CANVAS_DEFAULTS.fitCap` | — |
| `fitFloor` | `Number` | `undefined` | — |
| `fitOnLoad` | `Boolean` | `true` | — |
| `fitControlled` | `Boolean` | `false` | — |
| `pannable` | `Boolean` | `true` | — |
| `zoomable` | `Boolean` | `true` | — |
| `clampToBounds` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapPlacement` | `String as PropType<MinimapPlacement>` | `"bottom-right"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `edges` | `Array as PropType<NodeCanvasEdge[]>` | `() => []` | — |
| `edgeRouting` | `String as PropType<EdgeRouting>` | `"bezier" as EdgeRouting` | — |
| `interactiveEdges` | `Boolean` | `false` | — |
| `selectedEdgeId` | <code>String as PropType&lt;string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `hoverDimming` | `Boolean` | `true` | — |
| `lodThresholds` | `Object as PropType<LodThresholds>` | `() => ({ ...LOD_DEFAULTS })` | — |
| `onFrame` | <code>Function as PropType&lt;((frame: NodeCanvasFrameContext) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `printMode` | `Boolean` | `false` | — |
| `printPaper` | `String as PropType<PrintPaper>` | `"auto" as PrintPaper` | — |
| `tweenMs` | `Number` | `0` | — |
| `pinchable` | `Boolean` | `true` | — |
| `respectReducedMotion` | `Boolean` | `true` | — |
| `pointerScale` | <code>Function as PropType&lt;(() =&gt; { x: number; y: number }) &#124; undefined&gt;</code> | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**속성** — `NodeCanvas`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `camera` | `Option<NodeCanvasCamera>` | `None` | The controlled camera (Vue: `camera`, `v-model:camera`). |
| `inner_camera` | `Option<NodeCanvasCamera>` | `None` | Vue's internal seed camera (used only when `camera` is absent — Vue's `inner` ref, which `fitOnLoad` frames). |
| `content_bounds` | `Option<NodeCanvasBounds>` | `None` | The content hull, in world units — what `fit` frames and what the bounds clamp refuses to strand. |
| `width` | `f64` | `0.0` | The measured viewport in CSS px (Vue: the `ResizeObserver`). |
| `height` | `f64` | `0.0` | — |
| `origin` | `Option<NodeCanvasPoint>` | `None` | The root box's client-space origin, subtracted from a pointer position before a wheel zoom or a pinch (Vue: `getBoundingClientRect()`). |
| `min_zoom` | `f64` | `NODE_CANVAS_MIN_ZOOM (0.2)` | Smallest zoom the camera will settle on. |
| `max_zoom` | `f64` | `NODE_CANVAS_MAX_ZOOM (4.0)` | Largest zoom the camera will settle on. |
| `zoom_factor` | `f64` | `NODE_CANVAS_ZOOM_FACTOR (1.05)` | One wheel/trackpad step multiplies zoom by this factor. |
| `zoom_grid_step` | `f64` | `NODE_CANVAS_ZOOM_GRID_STEP (0.05)` | Zoom is snapped to this grid (0 disables snapping). |
| `fit_padding` | `f64` | `NODE_CANVAS_FIT_PADDING (40.0)` | Padding (px) left around the content when fitting. |
| `fit_cap` | `f64` | `NODE_CANVAS_FIT_CAP (1.25)` | Largest zoom `fit` will choose. |
| `fit_floor` | `Option<f64>` | `None` | Smallest zoom `fit` will choose, independent of the manual minimum. |
| `fit_on_load` | `bool` | `true` | Frame the content immediately instead of starting at 1:1. |
| `fit_controlled` | `bool` | `false` | Also frame a host-supplied `camera` (Vue: `fitControlled`). |
| `pannable` | `bool` | `true` | Whether dragging pans the camera. |
| `zoomable` | `bool` | `true` | Whether the wheel zooms. |
| `clamp_to_bounds` | `bool` | `true` | Keep the content within reach (the bounds clamp). |
| `minimap` | `bool` | `true` | Mount the minimap in the corner (Vue: `minimap`). |
| `minimap_placement` | `MinimapPlacement` | `MinimapPlacement::BottomRight` | Which corner the minimap takes. |
| `aria_label` | `Option<String>` | `None` | The surface's accessible name. |
| `edges` | `Vec<NodeCanvasEdge>` | `[]` | Edges to render between nodes. |
| `edge_routing` | `EdgeRouting` | `EdgeRouting::Bezier` | Default routing strategy for edges (each edge may override it). |
| `interactive_edges` | `bool` | `false` | Make the edge layer interactive: halo ink, the hover/dim class table and the fat hit strokes. |
| `selected_edge_id` | `Option<String>` | `None` | The edge id that stays highlighted regardless of hover — the host's selection. |
| `hover_dimming` | `bool` | `true` | Dim the edges that are neither hovered nor selected while one IS hovered. |
| `lod_thresholds` | `LodThresholds` | `LodThresholds::default()` | Zoom thresholds for level of detail. |
| `print_mode` | `bool` | `false` | Print mode: no gestures, a fixed paper box. |
| `print_paper` | `PrintPaper` | `PrintPaper::Auto` | Paper size for print mode (`auto` follows the viewport). |
| `tween_ms` | `f64` | `0.0` | Camera tween duration in ms (0 disables tweening). |
| `pinchable` | `bool` | `true` | Two-finger pinch-to-zoom on touch devices. |
| `respect_reduced_motion` | `bool` | `true` | Snap tweens when reduced motion is active. |
| `reduced_motion` | `bool` | `false` | Whether reduced motion is active (Vue: a `matchMedia` computed). |
| `pointer_scale` | `(f64, f64)` | `(1.0, 1.0)` | DPI scale provider: maps pointer coordinates to drawn coordinates for a canvas inside a CSS `zoom`/`transform: scale()` container. |
| `hovered_edge_id` | `Option<String>` | `None` | The controlled hovered edge id (Vue's `hoveredEdgeId` ref — see the header for why it cannot be the component's). |
| `instance_key` | `String` | `""` | The gesture registry key (Vue's per-mount closures). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the 2D context. |
| `children` | `Element` | `(empty)` | Default slot: the host draws node content in WORLD coordinates. |
| `overlay` | `Element` | `(empty)` | Overlay slot: screen-coordinate chrome (inspectors, rails, HUD). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the component owns where the map sits, the host owns what it shows. |
| `on_camera_change` | `Option<EventHandler<NodeCanvasCamera>>` | `None` | A gesture (or an imperative camera move) resolved to a new camera. |

<!-- api:end -->

## 접근성

- 루트는 `ariaLabel`에서 `aria-label`을 가져오는 div이지만, role이 없는 `div`는 이름 붙은 영역이 아닙니다: 레이블은 대부분 무효입니다. 캔버스를 페이지에 필요한 랜드마크로 감싸십시오.
- 내부의 어떤 것도 포커스 가능하지 않고, 어느 형태도 키보드 팬이나 키보드 줌을 제공하지 않습니다. 마우스 전용 표면이라는 것이 정직한 해석이며, 키보드 경로는 호스트의 작업입니다.
- `touch-action: none`은 `pannable`이나 `zoomable`일 때 그리고 인쇄 모드 밖에서만 인라인으로 설정되므로, 제스처를 소비하는 표면은 손가락 아래에서 페이지가 스크롤되는 것을 막고 인쇄 표면은 절대 그러지 않습니다.
- 엣지 히트 스트로크는 `interactiveEdges`일 때만 존재하며, 포커스할 수 없는 path 엘리먼트입니다 — 그것이 여는 컨텍스트 메뉴는 포인터와 터치 전용입니다. 같은 동작에 이르는 두 번째 경로를 제공하십시오.
- `printMode`는 제스처 표면을 제거하지만 시각적 페이로드는 유지하며, 이것이 “이것을 렌더링하되 상호작용하지 마라”에 맞는 올바른 형태입니다.

## 관련 컴포넌트

- [Board](./board.md) — 사용자의 상자를 대신 배치하고 자체 카메라를 소유하는 노드·엣지 보드입니다.
