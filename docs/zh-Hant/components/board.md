---
title: 畫板
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board 畫板

`HkBoard` 是每個圖形頁面所建於其上的共用節點與邊表面：一個世界攝影機、一片常駐的工程圓點格、以世界座標定位的節點外殼，以及在它們之間經由選填接點節點走線的 SVG 邊。畫板擁有圖形的*手感*——縮放階梯、平移夾限、貼合、節點拖曳、小地圖——而頁面擁有版面。

- 當內容是一組固定在世界上某處、彼此之間有連線的方塊時用它：拓撲圖、作業場景、手工擺放的圖。
- 卡片在欄之間移動的泳道板是 [Kanban](./kanban.md)；給渲染器的空白滿版掛載是 [BlankCanvas](./blank-canvas.md)；沒有節點模型的自由格式內容之上的攝影機是 [NodeCanvas](./node-canvas.md)。三者刻意分開——畫板不是看板，也從來不是。
- 節點*版面*仍是頁面的事：畫板統一「怎麼連、怎麼動」，從不強迫某種排列。

## 匯入

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

Vue 形態匯出為 `HkBoard`；barrel 裡也有 `HBoard` 與 `HKanban` 風格的別名，所以既有的頁面用哪種拼法都能繼續運作。在 Rust 裡鏡像是普通函式 `Board(BoardProps { … })`。

## 節點、座標與隱形接點

節點是一個**世界矩形**：`id`、`x`、`y`、`w`、`h`，外加選填的 `label`、`kind`、`hidden`、`passthrough`、`draggable`，以及作用域插槽收到的自由格式 `data` 負載。位置是世界單位——攝影機以 `transform-origin: 0 0` 對映 `screen = world · k + (x, y)`——所以節點座標永遠不會因為使用者縮放或平移而改變。

`hidden: true` 是接點的慣用法：節點什麼都不畫，卻仍算作邊的端點，這就是頁面把直角轉角烤進走線的方式。`kind` 變成 `hk-board-node--{kind}` 修飾類，而省略作用域插槽的節點回落到所提供、顯示 `label` 的外殼。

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

Rust 鏡像從同樣的資料渲染同樣的 DOM——但渲染在**你傳進來的受控**攝影機裡，而不是它替你貼合好的攝影機：Vue 在掛載時貼合（`fitOnMount` 預設 `true`），而鏡像沒有掛載可鉤，所以它照 `camera` 說的畫。那是下一節要拆解的第一個差異。

## 邊、錨點與走線

一條邊是 `id`、`from`、`to`、選填的接點 id 清單 `via`、走線 `style`、兩端的錨點模式、`ink`、`dashed` 與 `width`。錨點決定線從盒子的哪裡離開——中心、最近的邊、上方、左上，或給同一節點出去的每條邊各自座位的 `fan` 散佈——而走線決定兩個錨點之間的形狀。`via` 讓邊穿過接點節點的中心，這就是一條普通正交路徑變成階梯的方式。

`width` 預設 1.5，`ink` 預設 `rgb(var(--color-primary) / 38%)`。`ink` 的**空字串**不是「沒有墨」：它是空白筆畫，因為回落只套用在值缺席時。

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

Rust 裡的 `BoardEdgeStyle` 與 `BoardAnchorMode` 就是 Vue 以字串 prop 命名的同樣四種走線樣式（straight / bezier / orthogonal（預設）/ spine）與同樣五種錨點模式（center、nearest、top、top-left、fan），所以兩張卡片畫出同樣三條走線。`label` 為空**且**沒有插槽內容的節點，在兩側都渲染成空的殼盒——請設定標籤或提供內容。

## 攝影機：Vue 裡貼合，Rust 裡受控

Vue 在 composable 裡擁有攝影機：5% 等比縮放階梯配動畫安定、以指標為錨的滾輪縮放、雙指捏合、夾限的背景平移、貼合與重設，外加一個維持視窗區量測為最新的 `ResizeObserver`。鏡像無法持有任何這些——vnodes 層沒有 DOM 節點可量，元件也不得持有 signal 狀態——所以它把攝影機、視窗區與小地圖當成 **props** 接收，並改以純函式提供判斷表面：

- **階梯** —— `board_clamp_k`、`board_level_of`、`board_k_of`、`quantize_board_k`、`board_step_rung`。
- **對映** —— `board_to_screen`、`board_to_world`、`board_zoom_at`。
- **取景** —— `board_clamp_pan`、`board_fit`、`board_tween_cam`、`board_ease_out_cubic`、`board_tween_progress`。
- **內容** —— `board_bbox`、`board_content_bounds`。
- **手勢** —— `board_drag_position`、`board_drag_moved`、`board_press_is_click`。
- **邊** —— `board_fan_ordinals`、`board_anchor`、`board_edge_path`、`board_via_path`、`board_edge_paths`。

所以 Rust 宿主把自己想要的攝影機寫進 `camera`，並重讀手勢事件以產生下一個。預設值是 Vue 的：`min_k` 0.2、`max_k` 4、`grid_size` 24、視窗區 800×600，貼合上限 1.25（除非 `fit_cap` 覆寫它）。**[D]** 有一個 prop 刻意沒有轉發：`on_wheel` 有宣告，但鏡像只把自己的滾輪監聽器綁到 `preventDefault`（互動式畫板不能讓頁面在手勢底下滾動），從不呼叫它。那是選擇，不是平台限制——攝影機是宿主的，經由 `camera` 驅動。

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

這是 Rust 那一折所顯示的受控靜止幀：攝影機 1.6 倍、焦點離開原點，格線關掉，好讓變換在單一快照裡看得清。裡面沒有任何東西在動，因為快照從不執行補間。

## 互動

Vue 的畫板預設是互動的（`interactive`）：滾輪以指標為中心縮放，在背景拖曳會夾限內平移，`draggable` 節點以世界座標移動並以即時節點參考加上新的 `x` / `y` 發出 `node-move`，而任何節點按壓在放開時發出 `nodeClick`。`minimap` 掛載釘在右下角的 `HkMinimap`，接上同一個攝影機。

Rust 鏡像改為轉發原始事件：`on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel`（全部由 `interactive` 閘控，與 Vue 的處理器完全一樣），以及每個節點的 `on_node_pointer_down`，帶該節點的世界矩形與具型別的指標。Chromium 的 `pxScale()` 修正歸宿主，餵進 `board_drag_position` 的 `px_scale`。

- **`nodeClick` 的推導方式不同。** Vue 在根上追蹤按壓並套用 3px 容差，所以在節點上結束的拖曳不算點擊。鏡像從節點盒自己的 `click` 事件觸發 `on_node_click`——原生點擊**沒有位移門檻**，所以在同一節點上結束的拖曳也會觸發它。必須吞掉拖曳尾隨點擊的宿主，請用 `board_press_is_click` 閘控它。
- **手勢的結束是被復原的，不是被觀察到的。** Vue 在 `window` 上聽放開；這裡的元件做不到。根自己的 pointerup 涵蓋畫板內的每個放開，而在按壓仍鎖存時、第一個回報沒有按鈕被按著的 pointer-move，會被當作在別處發生的放開上報。
- **雙指捏合搆不到。** 鏡像只追蹤一個按壓，所以捏合無法從它自己的事件重建；`board_zoom_at` 仍匯出給追蹤真實指標 id 的宿主使用。

**[D]** `snap` 只在 Vue 側：落點規則以純函式 `snapGridPoint` 交付，由宿主決定拖曳的節點是否吸附到格點、以什麼單位吸附；`board_drag_position` 仍是不吸附的落點（整世界單位），不增加格距參數。這與上面的 `on_wheel` 是同一種切分：手勢歸宿主，而鏡像只提供幾何——它沒有吸附規則，想要同樣落點的 Rust 宿主需要自行移植 `snapGridPoint` 並施加在未取整的落點（`start + delta`）上，而不是施加在已取整的 `board_drag_position` 上。它與 `grid` 相互獨立：後者只負責畫圓點，所以 `grid: false` 配 `snap: true` 仍會吸附到未繪製的格線上。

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

Vue 樣本是互動的那個：畫板在拖曳期間**就地**改動節點物件並發出即時參考，所以宿主必須傳深度響應、可變的節點物件，而不是凍結的副本。Rust 樣本是同一個圖形的靜止幀——快照從不執行手勢，所以「Drag me」盒子留在資料放它的地方。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**屬性** — `Board`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 畫板根是沒有角色、沒有無障礙名稱的 div，節點外殼也是 div：圖形被播報成一串文字，沒有節點、邊或連線的概念。需要圖形可導覽的宿主，應該把同樣的資料以平行的文字或清單呈現出來。
- 表面上沒有任何東西可聚焦。沒有鍵盤平移、沒有鍵盤縮放、沒有可聚焦節點——鍵盤使用者完全到不了這個圖形。小地圖不會改變這一點。
- `draggable` 節點同時回報點擊**與**按壓；Vue 的 3px 容差才是讓拖曳不變成點擊的東西，而 Rust 鏡像沒有那道閘（見互動一節），所以 Rust 宿主必須自己閘控。
- 滑鼠與筆經由真的指標家族驅動鏡像的手勢；觸控螢幕只在宿主轉發指標鏈的地方才有可用的輕觸與單指平移，而且沒有捏合。
- 圓點格是裝飾（`pointer-events: none`），不被播報；`grid: false` 在視覺上移除它，但元素仍掛載著。

## 相關元件

- [Kanban](./kanban.md) —— 泳道與卡片的板，用於在欄之間移動的工作項目，而不是連在一起的節點。
