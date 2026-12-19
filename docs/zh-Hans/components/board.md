---
title: 画板
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board

`HkBoard` 是每一个图状页面都建立其上的共用节点与连线表面：一台世界相机、一层常开的工程点阵、按世界坐标定位的节点外壳，以及在它们之间经可选的中转节点走线的 SVG 连线。画板拥有图的*手感*——缩放阶梯、平移夹持、适宽、节点拖拽、小地图——而页面拥有布局。

- 当内容是一组位于固定世界坐标、彼此之间有连接关系的盒子时用它：一张拓扑图、一个运维场景、一张手工摆放的示意图。
- 卡片在列之间移动的泳道板是 [Kanban](./kanban.md)；给渲染器用的空白满幅底座是 [BlankCanvas](./blank-canvas.md)；在自由内容之上、没有节点模型的相机是 [NodeCanvas](./node-canvas.md)。这三者是刻意分开的——画板不是看板，也从来不是。
- 节点的*布局*仍归页面：画板把「怎么连、怎么动」标准化，它从不强加某种排布。

## 导入

Vue 形态导出为 `HkBoard`；barrel 里还有 `HBoard` 与 `HKanban` 风格的别名，所以既有页面无论 import 哪个拼写都照常工作。Rust 里镜像是普通函数 `Board(BoardProps { … })`。

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

## 节点、坐标与隐藏的中转点

一个节点是一个**世界矩形**：`id`、`x`、`y`、`w`、`h`，外加可选的 `label`、`kind`、`hidden`、`passthrough`、`draggable` 以及一个作用域插槽能接收的自由格式 `data` 载荷。位置是世界单位——相机按 `screen = world · k + (x, y)` 映射，带 `transform-origin: 0 0`——所以用户缩放或平移时节点坐标从不变化。

`hidden: true` 是中转点的惯用法：节点什么都不画，却仍然算作一个连线端点，页面就是靠它把直角拐弯烘进一条路径。`kind` 变成 `hk-board-node--{kind}` 修饰符，而省略了作用域插槽的节点回退到提供的、显示 `label` 的外壳。

Rust 镜像用同样的数据渲染同样的 DOM——但它是画在**你传入的受控**相机里，而不是它为你算出的相机里：Vue 在挂载时适宽（`fitOnMount` 默认 `true`），而镜像没有可挂钩的挂载，所以它照 `camera` 说的画。这是下一节要展开的第一个差异。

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

## 连线、锚点与走线

一条连线是 `id`、`from`、`to`、可选的 `via`（一串中转点 id）、一个路径 `style`、两端的锚点模式、`ink`、`dashed` 与 `width`。锚点决定线从哪里离开盒子——中心、最近边、上边、左上，或给同一条节点分出的每条边各分一格的 `fan` 散布——而路径决定两个锚点之间的形状。`via` 让连线穿过中转节点的中心，一条平直的直角走线就是这样变成楼梯状的。

`width` 默认 1.5，`ink` 默认 `rgb(var(--color-primary) / 38%)`。`ink` 的**空字符串**不是「没有墨」：那是一条空描边，因为回退只对缺席的值生效。

Rust 里的 `BoardEdgeStyle` 与 `BoardAnchorMode` 就是 Vue 以字符串 prop 命名的同样四种路径样式（straight / bezier / orthogonal（默认）/ spine）与同样五种锚点模式（center、nearest、top、top-left、fan），所以两张卡片画出同样的三条线。`label` 为空**且**没有插槽内容的节点，在两侧都会渲染成一个空的外壳盒子——请设置 label 或提供内容。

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

## 相机：Vue 里适宽，Rust 里受控

Vue 在一个 composable 里掌管相机：一条 5% 的几何缩放阶梯并带一段动画沉降、以指针为锚点的滚轮缩放、双指捏合、夹持的背景平移、适宽与重置，外加一个保持视口测量最新的 `ResizeObserver`。镜像承载不了其中任何一样——vnode 层没有可测量的 DOM 节点，组件也不许持有信号状态——所以它把相机、视口与小地图当作 **prop** 接收，并把决策表面作为纯函数交付：

- **阶梯**——`board_clamp_k`、`board_level_of`、`board_k_of`、`quantize_board_k`、`board_step_rung`。
- **映射**——`board_to_screen`、`board_to_world`、`board_zoom_at`。
- **取景**——`board_clamp_pan`、`board_fit`、`board_tween_cam`、`board_ease_out_cubic`、`board_tween_progress`。
- **内容**——`board_bbox`、`board_content_bounds`。
- **手势**——`board_drag_position`、`board_drag_moved`、`board_press_is_click`。
- **连线**——`board_fan_ordinals`、`board_anchor`、`board_edge_path`、`board_via_path`、`board_edge_paths`。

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

所以 Rust 宿主把想要的相机写进 `camera`，再读回手势事件来产生下一个。默认值就是 Vue 的：`min_k` 0.2、`max_k` 4、`grid_size` 24、视口 800×600，适宽上限 1.25 除非 `fit_cap` 覆盖它。**[D]** 有一个 prop 被刻意不转发：`on_wheel` 声明了，但镜像只把自己的滚轮监听器绑到 `preventDefault` 上（可交互的画板不能让页面在手势底下滚动），从不调用它。这是一个选择，不是平台限制——相机是宿主的，经 `camera` 驱动。

这就是 Rust 折叠区展示的那张受控静止画帧：相机在 1.6 倍、聚焦于原点之外，网格关着，好让变换在一张快照里读得清。里面没有任何东西在动，因为快照从不跑补间。

## 交互

Vue 的画板默认可交互（`interactive`）：滚轮以指针为中心缩放，在背景上拖动会在夹持范围内平移，`draggable` 的节点按世界坐标移动并以 `node-move` 发出活节点引用加新的 `x` / `y`，而在释放时按下任一节点都会发出 `nodeClick`。`minimap` 挂载钉在右下角、接到同一台相机的 `HkMinimap`。

Rust 镜像改为转发原始事件：`on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel`（全部受 `interactive` 把关，与 Vue 的处理器完全一样），以及逐节点的 `on_node_pointer_down`，携带节点的世界矩形加带类型的指针。Chromium 的 `pxScale()` 修正是宿主的事，喂进 `board_drag_position` 的 `px_scale`。

- **`nodeClick` 的推导方式不同。** Vue 在根节点上跟踪按下并施加 3px 的容差，所以在节点上结束的拖动不算点击。镜像从节点盒子自己的 `click` 事件触发 `on_node_click`——原生 click **没有位移阈值**，所以在同一个节点上结束的拖动同样会触发。必须吞掉拖动尾部 click 的宿主，用 `board_press_is_click` 把关。
- **手势的结束是被复原的，不是被观测到的。** Vue 在 `window` 上监听释放；这里的组件做不到。根节点自己的 pointerup 覆盖画板内部的每一次释放，而当按下仍被锁存时，第一个报告没有任何按钮被按下的指针移动，就作为「发生在别处的释放」被上报。
- **双指捏合够不着。** 镜像只跟踪一次按下，所以捏合无法从它自己的事件里重建；`board_zoom_at` 仍然导出，留给跟踪真实 pointer id 的宿主。

**[D]** `snap` 只在 Vue 侧：落点规则以纯函数 `snapGridPoint` 交付，由宿主决定拖拽的节点是否吸附到格点、以什么单位吸附；`board_drag_position` 仍是不吸附的落点（整世界单位），不增加格距参数。这与上面的 `on_wheel` 是同一种切分：手势归宿主，而镜像只提供几何——它没有吸附规则，想要同样落点的 Rust 宿主需要自行移植 `snapGridPoint` 并施加在未取整的落点（`start + delta`）上，而不是施加在已取整的 `board_drag_position` 上。它与 `grid` 相互独立：后者只负责画圆点，所以 `grid: false` 配 `snap: true` 仍会吸附到未绘制的格线上。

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

Vue 样例是交互式的那个：拖动期间画板**原地**改写节点对象并发出活引用，所以宿主必须传深响应、可变的节点对象，而不是冻结的副本。Rust 样例是同一张图作为静止画帧——快照从不跑手势，所以「Drag me」盒子停在数据放它的位置。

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

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**属性** — `Board`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 画板根节点是一个既无角色也无无障碍名称的 div，节点外壳也是 div：整张图会被播报成一串文字，没有节点、连线或连接关系的概念。需要这张图可导航的宿主，应当提供同一份数据的并行文本或列表表示。
- 表面上没有任何东西可聚焦。没有键盘平移、没有键盘缩放，也没有可聚焦的节点——键盘用户根本到不了那张图。小地图也改变不了这一点。
- `draggable` 节点既报 click **又**报 press；Vue 的 3px 容差正是那里让拖动不变成点击的东西，而 Rust 镜像没有这道护栏（见交互一节），所以 Rust 宿主必须自己把关。
- 鼠标与笔通过真正的 pointer 家族驱动镜像的手势；触摸屏只在宿主转发指针链的地方才给出可用的轻触与可用的单指平移，而这里没有捏合。
- 点阵是装饰性的（`pointer-events: none`），不会被播报；`grid: false` 在视觉上移除它，但元素仍然挂载。

## 相关组件

- [Kanban](./kanban.md)——泳道加卡片的板，用于在列之间移动的工作项，而不是用连线接起来的节点。
