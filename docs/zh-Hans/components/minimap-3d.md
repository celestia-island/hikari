---
title: 三维小地图
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D 三维小地图

`HkMinimap3D` 是 [Board3D](./board-3d.md) 角落里的立体小地图：场景的一小份第二视图，显示主相机的字形、视平面框与每个对象一个标记，带一条缩放条、一个滑块弹出与一个折叠可供性。它属于 board-3d 组合件，默认由画板挂载。

卡片有两种模式，它们是不同的仪器。`mode="map"` 就是上面描述的那个渲染器。`mode="gizmo"` 是一个**视图控制器**——一个只凭主相机位姿、用 SVG 画出的导航球，外加一条视场角竖列——所以不会有第二个 GL 上下文常驻；条上的开关随时在两者间切换。

### 何时使用

- 你很少自己挂载它：[Board3D](./board-3d.md) 在 `ready` 且未 `failed` 时把它停在右下角，并受它自己的 `minimap` prop 约束。
- 节点图上的二维小地图是它父家族里的另一个组件——[Board](./board.md) 下的 `Minimap`。
- Rust 镜像拥有卡片装饰与控制器数学；地图相机、标记网格与 GL 表面归宿主（见第三节）。

## 导入

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` 需要一个必填的 `engine`——也就是 [Board3D](./board-3d.md) 从 `ready` 发出的 `Board3DEngine`——别的不必填。这个要求是真的：setup 会立刻读 `engine.camera`、`engine.controls` 与 `engine.objects()`，所以一个占位对象会在挂载时抛错。想要这张卡片的宿主挂一块画板，把发出的引擎往下传；Vue 组件没有无引擎形态。Rust 镜像完全不吃引擎：渲染器、场景图、控件与 GL 表面都是宿主状态，所以地图相机以受控 props 抵达。

`collapsible` 在缩放条里长出最小化按钮；`defaultCollapsed` 直接挂载成折叠的地图图标态，此时渲染器在首次展开时才惰性初始化——挂载即折叠的地图根本不构建 GL 表面。`defaultMode` 挑起始模式。 `zoomControls`（默认 `true`）让条上留着 − / 百分比 / + 三件；主视图是透视 3D 相机的消费者会把它关掉——百分比是小地图相机自己的自动适配半径，从不随主相机的缩放而变。复位、模式开关与折叠按钮在两种模式下都留下。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## 地图模式：缩放梯、滑块与复位

缩放梯从 50% 到 250%，步长 15%，100% 意为"全都放得下"，更高意为更近；`zoomPercent` 夹到那个范围内，非有限值读作 100。条上分三个席位：复位与模式按钮在最左端，缩小/放大对分列居中的百分比标签两侧、构成一组，折叠按钮在最右端。按百分比标签打开滑块弹出，它的两端标着梯的边界，它的滑块与家族其余部分用的是同一个 sm 滑块。 设了 `zoomControls={false}` 后，百分比标签与缩小/放大对离开条上；复位、模式与折叠按钮留下。

还原按钮是一个控制按钮，不属于缩放三件套：它在两种模式和 `zoomControls={false}` 下都留在栏上。它把地平线放平（滚转回 0°）、恢复板挂载时的镜头（即使它落在控制器的 10°–120° 梯之外也一样，收窄由宿主的 `applyCameraConfig` 负责）、关闭滑块弹出、把缩放梯落回 100%、重新播种小地图视角，然后调用宿主的 `onReset`。挂载镜头若落在 (0°, 180°) 之外则无法有意义地还原，回落到默认 45°。只读板（`controls.enabled === false`）从不被写入，但宿主的回调照常运行；SCADA 3D 拾版时在那里接自己的相机 fit。

地图相机在主相机周围的球面上环绕，播种得让第一帧就已经是一个有用的角度；拖动扫动它，而重适配节流到 300 ms，好让移动的场景不会每帧都重适配。主相机的字形与视平面框乘在辅助层上，所以标记对着场景解析，而字形保持在上方可读。

`[D]` Rust 侧**滚轮不推进梯**，尽管事件带类型且带真实的 `deltaY`：那个绑定只是为了停住页面滚动、把这个手势挡在画板之外。宿主通过 `zoom_percent` 与 `on_zoom_to` 驱动缩放，按钮与滑块仍然推进它。`[D]` 复位按钮把 Vue 的三件事报成三次调用：`on_reset`、`on_zoom_to(100)` 与 `on_slider_open_change(false)`。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## 控制器模式：导航球与视场角竖列

控制器是一个带环、一个轮廓、三根轴与六个把手的球——每个轴端一个，从后往前绘制——外加一个翻滚点。把手是带 `aria-disabled` 与无障碍名称的 `role="button"`；环是一块给地平线翻滚用的拖动面。画板真的飞不过去的轴端 —— 比如极角窗口够不到那个视图，就像转台地球仪没有极点视图 —— 会带 `data-reachable="false"`、变暗、退出 Tab 顺序并被播报为禁用：一个看起来能用却点了没反应的控件会被读成坏了，所以卡片直接说明场景有哪些视图。同一块 200×110 画面上，环的两侧各有一条弧互为镜像：视场角弧在行末侧（它的列以度数读出镜头），滚转弧在行首侧（它的列读出地平线滚转）。两条弧都是 `role="slider"` 轨道，各带一列数值、一套键盘契约与绝对拖动。两种模式的底栏形状现在一致：控制器原先的滚转三件套已退役，模式按钮变成 "Show minimap"。

滚转弧是一条 −180° 到 +180° 的绝对梯级，直接点名角度——按下或拖动在发生的那一帧就设定滚转（控制器通过 `applyCameraConfig` 驱动宿主自己的控件更新，所以按需渲染的宿主也立刻重绘，而不是等下一次无关的变更），键盘以 1° / 4° 步进、两端是 Home / End，而 ±180° 接缝的读数保留用户走到的符号，因为两者是同一个位姿。`steerable` 是球所反映的东西——画板不接受操控时，控制器降级成读数：没有手势、没有环抓取区、两条弧都禁用。

`[D]` 操控是**上报的，从不执行**：Vue 就地改画板自己的 `OrbitControls`、`camera.up` 与引擎飞行；镜像发出那些控件调用会接受的、已经解析好的数字（`on_steer` 对应 `rotateLeft` / `rotateUp`，`on_dolly` 对应滚轮，`on_fov` 对应 `applyCameraConfig`，`on_axis_view` 对应轴端点击，`on_roll` / `on_roll_to` 对应环与滚转弧）。宿主保留极角窗口，并决定某个轴视图是否可达。镜像没有极角窗口可读，所以问不了那个问题：只要画板可操控**并且挂了 `on_axis_view` 处理器**，它画的每个轴端都是 `data-reachable="true"`，否则六个全是 `false` —— 它通过 `on_axis_view` 上报点击，让宿主来定；同一个布尔值同时驱动它们的 `tabindex` / `aria-disabled`。自己接管吸附的 Vue 宿主定义 `engine.axisView(axis, sign)` —— 这个钩子在场就接管全部六个轴端：控制器摆平地平线、交出这次按下（不发吸附飞行；每次按下都会有的那次飞行取消 `flyTo(..., 0)` 仍会跑），并把每个轴端都标为可达，因为这个问题已经由宿主接手了（一个会为自己的飞行放宽极角窗口的运行时，能飞到窗口单方面说不可达的视图）。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## 折叠、装饰契约与宿主拥有的表面

折叠时在卡片的位置渲染一个小地图图标按钮；按它即展开。拖动进行时条会隐藏自己，而缩放装饰会标记自己的手势，好让按在条上的动作永远不会武装一次环绕。

`[D]` 每个三维 API 都归宿主所有，逐项点名：第二台 `PerspectiveCamera`（fov 48、near 0.1、far 10000）、辅助层字形、视平面框、逐对象的标记网格及其颜色、`addPostRender` / `removePostRender`，以及卸载时的 `dispose()` + `forceContextLoss()`。宿主不注入画布时，镜像渲染 Vue 裸的 `canvas.hk-minimap3d-canvas` 外壳，带同样的 `width`/`height` 属性，所以按类解析元素的宿主仍然找得到它。

`[D]` 标签在来源上不同、措辞上相同：Vue 硬编码 `zoomToolbar.*` 的字面量，而镜像通过 `t()` 读 `components.hk.minimap3d.*` 与 `components.hk.zoomToolbar.resetView`，并用同样的词作回退，所以英文 DOM 完全一致。`[D]` Rust 侧没有文档级的弹出关闭，也没有指针捕获：滑块弹出的 Escape 与外部点击归宿主，而离开卡片的拖动在指针回来之前停止。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**属性** — `Minimap3D`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## 无障碍

- 每个条上按钮都带无障碍名称与匹配的 `title`，模式按钮按点击所带来之物读作 "Show view controller" 或 "Show minimap"；复位按钮保留 "Reset view"，仅地图可见的缩放控件保留 "Zoom out" / "Zoom in" / "Zoom level"，控制器的两条弧各有自己的 slider 名称（"Roll"、"Field of view"）。
- 百分比标签是带 `aria-haspopup="dialog"` 与跟踪滑块弹出的 `aria-expanded` 的按钮，所以弹出被宣告为一个展开控件，而不是凭空出现。
- 滑块弹出两端的刻度标签是 `aria-hidden` 的，因为取值与范围由滑块本身携带；它们只是视觉上下文。
- 折叠态是一个名为 "Show minimap" 的单个按钮——那个状态下恰好只有一个控件，而它只做一件事。
- 导航球为每个把手发出 `role="button"`、`tabindex` 与 `aria-disabled`，所以轴端对辅助技术可见。`[D]` 它们在 Rust 侧**不能由键盘激活**：球作为一整段受信标记字符串抵达，所以无法挂逐节点的按键监听器。在把手容差内的一次按下并松开触发 `on_axis_view`；想要键盘一致性的宿主自己拥有它重新发出的 SVG 的按键处理。
- 平移总览、拖动球与拖动环都是拖动手势，两侧都没有键盘等价物；条上的按钮是键盘可达的子集，这也是它们带名称的原因。
- 卡片是更大指针仪器里的指针仪器：画板本身不可获焦，所以除非宿主在画板浮层里提供自己的控件，这里没有什么是离开指针能触及的。

## 相关组件

- [Board3D](./board-3d.md) — 这张小地图所属的场景面，也是默认停靠它的组件。
