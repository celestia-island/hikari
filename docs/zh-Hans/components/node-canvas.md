---
title: 节点画布
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas

`HkNodeCanvas` 是可在其上平移、缩放的内容型节点表面的基础视图：一台压在内容之上的相机，外加一层连线层、一层可选的 Canvas2D 层、一层屏幕空间浮层与一处小地图停靠。工业拓扑、媒体流水线、主题地图与梯图都是同一个形状——内容之上的一台相机——而这一个就是那个形状。

- 当内容是自由格式的（任何你能用世界单位画出来的东西）、而组件的职责就是这台相机时用它：固定网格上的滚轮缩放、拖动平移、`fit()`、捏合，以及屏幕 ↔ 世界映射。
- 内容是一组由组件替你摆放的盒子、带节点拖拽且自带相机的图，是 [Board](./board.md)。卡片泳道板是 [Kanban](./kanban.md)；所有东西底下那块空的挂载点是 [BlankCanvas](./blank-canvas.md)。
- 其余一切——节点外观、节点数据、节点布局——都归你，通过默认插槽以**世界**单位画出来。

## 导入

`NODE_CANVAS_DEFAULTS` 是默认值对象（`zoomFactor` 1.05、`minZoom` 0.2、`maxZoom` 4、`zoomGridStep` 0.05、`fitPadding` 40、`fitCap` 1.25）；镜像把同样这六项钉为 `NODE_CANVAS_*` 常量。Rust 里镜像是普通函数 `NodeCanvas(NodeCanvasProps { … })`。

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

## 四层与相机变换

渲染自上而下：

相机是 `{ k, x, y }`：`k` 是缩放系数（1 就是 1:1），而 `x` / `y` 以**屏幕**像素平移内容原点。那一层从 `transform-origin: 0 0` 施加 `translate(x, y) scale(k)`，所以世界坐标 `w` 画在 `w · k + (x, y)` 处。浮层刻意*不*缩放——外观在任何缩放级别下都保持可读。

`children` / `overlay` / `minimap_slot` 这几个字段没有默认值，所以各自在线上是 `Option<Element>`；上面 `children` 与 `overlay` 接收裸 `rsx!` 区块（本组件的插槽规则）。一个**空**插槽不能写成 `rsx! {}`——宏会以 "Expected element, braced expression, or control flow" 拒绝它——所以没有默认内容的画布改成传一个空元素，例如 `rsx! { span { } }`。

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

## 缩放、平移、适宽与夹持

除非你把 `camera` 作为 `v-model:camera` 传入，否则 Vue 掌管相机；在受控相机下，它通过一个很小的待处理请求队列把你的写入镜像回去，并停止自动适宽。手势集合：

- **滚轮**每格按 `zoomFactor` 缩放，以指针为锚点，吸附到 `zoomGridStep`（`0` 关闭吸附），并夹持在 `[minZoom, maxZoom]` 内。
- **拖动**平移；一次按下必须先移动一段距离才算拖动（`PAN_SLOP`），否则它是一次轻触。
- **捏合**围绕两个触摸指针的中点缩放（当 `pinchable` 时）。
- **`fit()`** 用 `fitPadding` 在其周围为 `contentBounds` 取景，并以上限 `fitCap` 封顶，好让一张极小的图不被放大。
- **`clampToBounds`**（默认开启）拒绝任何会把内容外壳推出可见边缘超过半个视口的相机。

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

`fitOnLoad` 在启动时给组件**自己的**相机取景，并在相机被手动移动过之后永久停止——所以迟到的 `contentBounds` 变化不会把用户的视图丢掉。`fitControlled` 让宿主提供的相机也参与那一次初始取景。

镜像把这一切变成由宿主驱动的纯辅助函数：`node_canvas_zoom_by`、`node_canvas_fit_camera`、`node_canvas_settle`、`node_canvas_clamp_camera_to_bounds`、`node_canvas_lod_level`、`node_canvas_layer_transform`、`node_canvas_world_to_screen`。

这张快照是一张**受控静止画帧**：相机在 1.6 倍、平移到原点之外。没有任何东西在动，也没有手势在跑——Rust 折叠区展示的是 camera prop 把内容放在哪里，而那正是自己驱动相机的宿主会看到的结果。

## 连线：走线、边侧与注入标记的后果

一条连线是 `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`，其中 `from` / `to` 是**世界**坐标。`edgeRouting` 选默认策略，单条连线可以覆盖它：`bezier`（一条三次曲线，控制点沿锚点边法线离开，是默认值）、`orthogonal`（一个曼哈顿折角）或 `direct`（一条直线）。`fromSide` / `toSide`（`N` / `S` / `E` / `W`）钉住线从哪一侧离开与会合，而不是让路由器按差值去猜；`subpaths` 对人工走线的连接整段覆盖可见几何。

`interactiveEdges` 默认关闭。打开它会在每条连线上加一条粗大的隐形命中描边、让悬停高亮把其余部分压暗（`hoverDimming`），并带来 `edge-hover` / `edge-click` / `edge-contextmenu` 事件——在连线上长按触摸会合成上下文菜单，所以指针与触摸共享一条菜单路径。

**[D]** Rust 镜像的连线层是注入的标记：tairitsu 的元素树没有创建 SVG 命名空间的路径，所以整个 `<svg>` 都经由 `display:contents` 宿主上的 `dangerous_inner_html` 进入。被注入的子树不携带 vdom 事件绑定，所以悬停 / 点击 / 上下文菜单这套协议在那里是**宿主侧的**。标记仍然在每条描边上暴露 `data-edge-id` 与 `data-edge-type`，悬停与选中是受控 prop（`hovered_edge_id` / `selected_edge_id`），而那些规则作为纯辅助函数存活：`node_canvas_edge_classes`、`node_canvas_edge_hit_width`、`node_canvas_edge_hold_survives`。

`selectedEdgeId` 是宿主的选中项，会让那条连线无论是否悬停都留在选中类里；Vue 里它是 prop，Rust 里是 `selected_edge_id`，两种形态拼写载荷的方式相同。上面那些 Vue 示例在本地声明相机与连线的形状（`type Camera` / `type Edge`），因为 barrel 导出组件与 `NODE_CANVAS_DEFAULTS`，却不导出这些几何接口——组件从自己的模块里重新导出它们，而不是从包根。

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

## 打印模式与已退役的导出器

`printMode` 把表面变成一个固定的纸面盒子（`printPaper` 选尺寸，`auto` 跟随视口），去掉 `data-pannable`，并解绑包括滚轮在内的每一个手势——打印表面从不接收滚动。镜像保留 `print_mode` + `print_paper`，并通过 `node_canvas_paper_size` 钉住那个盒子。

Vue 还暴露 `exportSVG()` 与 `exportPNG()`。这些在镜像里**已退役**：它们要构建 DOM 节点，而 WASI 宿主做不到。矢量载荷已经作为注入标记存在于 DOM 中，所以 Rust 宿主把自己渲染出来的东西序列化出去。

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

## 交互

Vue 的手势走 pointer 家族：`pointerdown` / `pointermove` / `pointerup` / `pointercancel` 加一个 window 级释放，带真正的指针捕获和一个保持视口测量最新的 `ResizeObserver`。镜像把整台机器换基到 **mouse 家族**（`mousedown` / `mousemove` / `mouseup`）上，并把它的手势状态存在一个以 `instance_key` 为键的模块级注册表里，Vue 的 `PAN_SLOP` 仍然把关第一次移动。

这些后果是声明过的，不是意外：

- **触摸平移不可用。** 触摸屏不产生 `mousemove` 序列，所以基于鼠标的那条链从不启动。
- **离开表面的平移会停止跟踪**，直到指针回来；根节点的 `mouseup` 结束表面内部的释放，而表面之外的释放要由宿主上报（`node_canvas_blur` 是逃生口）。
- **双指捏合够不着**组件自己的绑定：鼠标读作一个指针 id。纯捏合机器仍然导出，留给跟踪真实 pointer id 的宿主。
- **滚轮不步进任何东西。** 处理器在 `zoomable` 时调用 `preventDefault`（页面不得在画布底下滚动），却读取载荷中的任何东西都不看：宿主通过 `camera` prop 驱动相机。
- **`instance_key` 必须非空**手势才会注册。未设置的键会把每个默认键的画布混叠进同一个注册表槽位，所以注册表函数对空字符串短路。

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

这是那张交互式卡片：滚轮以指针为中心缩放并吸附到 0.05 网格，背景拖动平移，`fit()` 通过组件暴露的句柄可用。它没有 Rust 背景——快照是静止画帧，而整张卡片就是那个手势。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**属性** — `NodeCanvas`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 根节点是一个从 `ariaLabel` 取 `aria-label` 的 div，但没有角色的 `div` 不是有名称的区域：这个标签基本是惰性的。请把画布包进页面需要的地标里。
- 里面没有任何东西可聚焦，两种形态也都不提供键盘平移或键盘缩放。仅鼠标的表面才是诚实的读法；键盘路径是宿主的工作。
- `touch-action: none` 只有在 `pannable` 或 `zoomable` 且不在打印模式时才内联设置，所以消费手势的表面会阻止页面在手指底下滚动，而打印表面永远不会。
- 连线命中描边只在 `interactiveEdges` 时存在，而且它们是不可聚焦的 path 元素——它们打开的上下文菜单只支持指针与触摸。请为同一动作提供第二条路径。
- `printMode` 移除手势表面但保留视觉载荷，这正是「渲染它，不要与它交互」的正确形态。

## 相关组件

- [Board](./board.md)——替你摆放盒子的节点与连线板，并且自带相机。
