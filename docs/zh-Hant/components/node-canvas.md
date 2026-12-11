---
title: 節點畫布
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas 節點畫布

`HkNodeCanvas` 是可平移縮放節點表面的基礎視圖：一塊內容之上的攝影機，帶邊層、選填的 Canvas2D 層、螢幕空間覆蓋層與小地圖停靠。工業拓撲、媒體管線、主題地圖與階梯圖都是同一形狀——內容之上的攝影機——而這就是那個形狀。

- 當內容是自由格式（任何你能用世界單位畫的東西）、而元件的工作是攝影機時用它：固定網格上的滾輪縮放、拖曳平移、`fit()`、捏合，以及螢幕 ↔ 世界的對映。
- 內容是一組由元件替你定位的方塊、帶節點拖曳與自有攝影機的圖形是 [Board](./board.md)。卡片泳道板是 [Kanban](./kanban.md)；所有東西底下那個空掛載是 [BlankCanvas](./blank-canvas.md)。
- 其餘一切——節點外觀、節點資料、節點版面——都是你的，經由預設插槽以**世界**單位畫出。

## 匯入

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` 是預設物件（`zoomFactor` 1.05、`minZoom` 0.2、`maxZoom` 4、`zoomGridStep` 0.05、`fitPadding` 40、`fitCap` 1.25）；鏡像把同樣六項釘成 `NODE_CANVAS_*` 常數。在 Rust 裡鏡像是普通函式 `NodeCanvas(NodeCanvasProps { … })`。

## 四個圖層與攝影機變換

渲染由上而下：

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

攝影機是 `{ k, x, y }`：`k` 是縮放係數（1 是 1:1），而 `x` / `y` 以**螢幕**像素平移內容原點。圖層從 `transform-origin: 0 0` 套 `translate(x, y) scale(k)`，所以世界座標 `w` 畫在 `w · k + (x, y)`。覆蓋層刻意*不*縮放——外觀在任何縮放下都保持可讀。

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

`children` / `overlay` / `minimap_slot` 欄位沒有預設值，所以它們在線路上各是 `Option<Element>`；`children` 與 `overlay` 在上面取裸 `rsx!` 區塊（這個元件的插槽規則）。**空**插槽不能寫成 `rsx! {}`——巨集以「Expected element, braced expression, or control flow」拒絕它——所以沒有預設內容的畫布改傳空元素，例如 `rsx! { span { } }`。

## 縮放、平移、貼合與夾限

除非你把 `camera` 當 `v-model:camera` 傳，否則 Vue 擁有攝影機；使用受控攝影機時，它經由小小的待決請求佇列鏡像你的寫入並停止自動貼合。手勢集是：

- **滾輪**每格以 `zoomFactor` 縮放，以指標為錨、吸附到 `zoomGridStep`（`0` 停用吸附）並夾限進 `[minZoom, maxZoom]`。
- **拖曳**平移；按壓必須移動足夠距離才算拖曳（`PAN_SLOP`），否則它是輕觸。
- **捏合**以兩個觸控指標的中點縮放（`pinchable` 時）。
- **`fit()`** 以 `fitPadding` 框住 `contentBounds`，封頂於 `fitCap`，好讓極小的圖形不被吹大。
- **`clampToBounds`**（預設開）拒絕任何會把內容凸包推過可見邊緣超過半個視窗區的攝影機。

`fitOnLoad` 在啟動時框住元件**自己**的攝影機，並在攝影機被手動移動之後永久停止——所以晚到的 `contentBounds` 變更無法丟掉使用者的視圖。`fitControlled` 讓宿主提供的攝影機選擇啟用那次首框。

鏡像把全部變成宿主驅動的純輔助項：`node_canvas_zoom_by`、`node_canvas_fit_camera`、`node_canvas_settle`、`node_canvas_clamp_camera_to_bounds`、`node_canvas_lod_level`、`node_canvas_layer_transform`、`node_canvas_world_to_screen`。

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

快照是**受控靜止幀**：1.6 倍的攝影機、平移離開原點。什麼都不動、也沒有手勢在跑——Rust 折頁展示 camera prop 把內容放到哪裡，那正是自己驅動攝影機的宿主會看到的。

## 邊：走線、側邊與注入標記的後果

一條邊是 `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`，`from` / `to` 以**世界**座標。`edgeRouting` 選預設策略而個別邊可覆寫它：`bezier`（控制點沿錨點側法線離開的三次曲線，預設）、`orthogonal`（曼哈頓折角）或 `direct`（直線）。`fromSide` / `toSide`（`N` / `S` / `E` / `W`）釘住線離開與到達的側邊，而不是讓路由器從差值猜；`subpaths` 為手走線的段落完全覆寫可見幾何。

`interactiveEdges` 預設關閉。開啟它會在每條邊上加上肥厚的隱形命中筆畫、讓其餘變暗的懸停高亮（`hoverDimming`），以及 `edge-hover` / `edge-click` / `edge-contextmenu` 事件——邊上的觸控長按會合成 context menu，所以指標與觸控共用一個選單路徑。

**[D]** Rust 鏡像的邊層是注入標記：tairitsu 的元素樹沒有 SVG 命名空間建立路徑，所以整個 `<svg>` 經由 `display:contents` 宿主上的 `dangerous_inner_html` 過去。注入的子樹不帶 vdom 事件綁定，所以在那裡 hover / click / contextmenu 協定是**宿主側**的。標記仍在每條筆畫上揭露 `data-edge-id` 與 `data-edge-type`，懸停與選取是受控 props（`hovered_edge_id` / `selected_edge_id`），而規則以純輔助項存活：`node_canvas_edge_classes`、`node_canvas_edge_hit_width`、`node_canvas_edge_hold_survives`。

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

`selectedEdgeId` 是宿主的選取，並讓那條邊保持選取類別而不論懸停；在 Vue 它是 prop，在 Rust 是 `selected_edge_id`，而兩種形態拼負載的方式相同。上面的 Vue 範例在本機宣告攝影機與邊的形狀（`type Camera` / `type Edge`），因為 barrel 匯出元件與 `NODE_CANVAS_DEFAULTS` 但不匯出幾何介面——元件從自己的模組再匯出它們，不是從套件根。

## 列印模式與退役的匯出器

`printMode` 把表面變成固定紙張盒（`printPaper` 選尺寸，`auto` 跟隨視窗區），丟掉 `data-pannable`，並解綁每個手勢包括滾輪——列印表面永不接收捲動。鏡像保留 `print_mode` + `print_paper`，並經由 `node_canvas_paper_size` 釘住盒子。

Vue 也暴露 `exportSVG()` 與 `exportPNG()`。那些在鏡像裡**已退役**：它們建 DOM 節點，而 WASI 宿主做不到。向量負載已經以注入標記在 DOM 裡，所以 Rust 宿主序列化它所渲染的東西。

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

## 互動

Vue 的手勢搭指標家族：`pointerdown` / `pointermove` / `pointerup` / `pointercancel` 加上視窗層級的釋放，帶真正的指標捕獲與保持視窗區量測最新的 `ResizeObserver`。鏡像把整台機器改基於**滑鼠家族**（`mousedown` / `mousemove` / `mouseup`），並把它的手勢狀態放在以 `instance_key` 為 key 的模組層級註冊表裡，Vue 的 `PAN_SLOP` 仍閘控第一次移動。

後果是陳述出來的，不是意外：

- **觸控平移不可用。** 觸控螢幕不產生 `mousemove` 序列，所以滑鼠式鏈永不啟動。
- **離開表面的平移停止追蹤**直到指標回來；根層級的 `mouseup` 結束表面內的釋放，而表面外的釋放是宿主要回報的（`node_canvas_blur` 是逃生口）。
- **雙指標捏合從元件自己的綁定到不了**：滑鼠讀作一個指標 id。純捏合機器仍匯出給追蹤真指標 id 的宿主。
- **滾輪不步進任何東西。** 處理器在 `zoomable` 時呼叫 `preventDefault`（頁面不得在畫布底下捲動）並讀取負載的任何部分：宿主經由 `camera` prop 驅動攝影機。
- **`instance_key` 必須非空**手勢才會註冊。未設的 key 會把所有預設 key 的畫布別名進同一個共用註冊表槽，所以註冊表函式在空字串上短路。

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

這是互動卡片：滾輪以指標為中心縮放並吸附到 0.05 網格、背景拖曳平移，而 `fit()` 經由元件暴露的手柄可用。它沒有 Rust 背景——快照是靜止幀而整張卡片就是手勢。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**屬性** — `NodeCanvas`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 根是從 `ariaLabel` 取 `aria-label` 的 div，但沒有角色的 `div` 不是具名區域：那個標籤大多無作用。請把畫布包進頁面需要的地標。
- 裡面沒有東西可聚焦，兩種形態也都沒有附鍵盤平移或鍵盤縮放。僅限滑鼠的表面是誠實的讀法；鍵盤路徑是宿主的工作。
- `touch-action: none` 只在 `pannable` 或 `zoomable` 且在列印模式之外時行內設定，所以消費手勢的表面阻止頁面在手指下捲動，而列印表面永不如此。
- 邊的命中筆畫只在 `interactiveEdges` 期間存在，而它們是不可聚焦的 path 元素——它們開啟的 context menu 僅限指標與觸控。請為同一個動作提供第二條路徑。
- `printMode` 去掉手勢表面但保留視覺負載，那對「渲染它，不要與它互動」是正確的形狀。

## 相關元件

- [Board](./board.md) —— 替你定位方塊並擁有自己攝影機的節點與邊畫板。
