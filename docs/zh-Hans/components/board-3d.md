---
title: 三维画板
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D 三维画板

`HkBoard3D` 是本家族的三维场景面：一个带画布的容器、一台可环绕/缩放/平移的世界相机、世界锚定的 HTML 标签片、一张可选的可折叠小地图，以及一层给页面自带装饰的浮层。每个类场景的页面都建在它上面。

画板掌管场景的*手感*——相机策略、环绕窗口、适应与飞行数学、拾取、主题同步——而页面掌管内容。它与 [Board](./board.md) 的关系，就像三维场景之于二维节点图：同一套"面掌相机、页面掌对象"的切分，只是跑在真正的 Three.js 渲染器上。

这是一个**组合件**。它的两个子件各有页面：

- [Minimap3D](./minimap-3d.md) — 画板停靠在右下角的那张角落折叠小地图。
- [StarSystem](./star-system.md) — 建在这块画板上的现成星系 / 行星 / 卫星场景。

### 何时使用

- 内容是处于世界坐标、透过一台可移动相机观察的对象时用它：三维拓扑、运维场景、模型查看器。
- 二维节点图是 [Board](./board.md)；在任意 DOM 之上的相机是 [NodeCanvas](./node-canvas.md)；渲染器归宿主所有、只需要一张素净满幅画布的是 [BlankCanvas](./blank-canvas.md)。
- Rust crate 是 WASI 目标：它掌管每一处算术与那层表面——一个画布槽位、标签层、受控装饰——但没有 WebGL、没有场景、没有拾取。第二节讲的就是这条分界。

画板自带页面内卡片的圆角：根元素按主题的 `--radius-lg` 取圆角并裁切自己的图层，宿主不必再包一层圆角容器。需要全出血用法时在画板（Vue）或其祖先元素上设 `--hk-surface-radius: 0`——Rust 形态没有 style prop，经宿主类或包装元素设置。

## 导入

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

Rust 组件是一个普通函数 `Board3D(Board3DProps { … })`，位于 crate 根，与它的值类型在一起。有两个 prop 是必填的，因为它们既没有默认值也不是 `Option`：`minimap_slot`（一个 `Element`，挂进停靠位）与 `children`（浮层）。漏掉任何一个都是编译错误，所以没有小地图的画板也仍要传点什么——一个空片段或一行占位。

Vue 侧有两个导出是层号而不是 props：`BOARD3D_MAIN_LAYER` 与 `BOARD3D_HELPERS_LAYER` 是画板自己使用的渲染层，之所以导出，是为了让宿主自己的辅助对象能选择同一套分层。

## 表面、相机与两侧

Vue 在挂载时构建 `THREE.WebGLRenderer`、`PerspectiveCamera` 与 `OrbitControls`，跑一个帧循环，对已注册对象做射线拾取，并掌管整段 GPU 生命周期。`fov`、`initialPosition`、`initialTarget`、`minDistance`、`maxDistance`、`enablePan` 与 `transparentBackground` 在**挂载后是静态的**——相机只构造一次，所以改动其中任何一个都需要重新挂载。

`[D]` Rust 镜像没有这些东西。它的画布是一个**槽位**：宿主通过 `canvas_id` 取得那个元素，打开自己的上下文并持有场景、内容与射线检测。与之交换的是，镜像把每个决策导出为纯函数——`board3d_resolved_pose`（两次夹取都已应用）、`board3d_orbit_window` 与 `board3d_orbit_elevation_window`（规范化后的窗口）、飞行位姿（`board3d_fly_pose`、`board3d_focus_pose`、`board3d_frame_pose`、`board3d_topdown_pose`）、拾取换算（`board3d_pointer_ndc`）与裁剪公式（`board3d_clipping_planes`）——所以宿主能逐字节复现 Vue 的相机。

`ready` 是小地图停靠位的闸门；`failed` 把表面换成兜底插槽（或一条本地化说明），`error` 携带宿主捕获到的任何消息。Vue 的 `ready(engine)` 事件与它的 `error` 事件没有直接对应物：那边没有可交出去的引擎句柄。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 环绕窗口、标签与浮层

相机的距离窗口是 `minDistance` / `maxDistance`（默认 2 … 600）；颠倒的窗口会被规范化。仰角窗口是 `minPolarAngle` / `maxPolarAngle`，单位为从场景 `+Y` 轴量起的度数，默认是整个 0…180° 球面。**两值相等会把仰角钉住，只留方位角作为唯一的环绕轴**——正球体选择器需要的转台——而颠倒的窗口同样规范化。画板不在 `interactive` 状态时，Rust 侧两个窗口都放宽到全范围，因为外部驱动的相机绝不能被顶着干。

标签是世界锚定的字片：宿主注册对象时带上一个 `label` 元素与一个 `labelOffset`，画板为每个 id 保留一个 `CSS2DObject`，所以重新注册会替换字片而不是叠上一个。Rust 侧标签以数据形式到来——`Board3dLabel { id, text, anchor, offset, class }`——并用同一套数学投影；锚点飞出视锥的字片会取 `display:none` 而不是被移除。

浮层是默认插槽：页面自己的装饰，铺在画布之上，而这一层会让子节点重新选择性加入指针事件。`[D]` Rust 的停靠位是一个朴素的无类容器——它挂载宿主的的小地图内容、什么都不加——因为 Vue 的 `HkMinimap3D` 根已经带了 `hk-minimap hk-minimap3d` 类，再加一层同类包裹会产生 Vue 从不产生的 DOM。

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## 拾取、悬停与小地图停靠位

Vue 掌管拾取：它保留一个 `lastHover`，在悬停与点击时做射线检测，应用 4 px 曼哈顿距离的按下到松开容差，好让拖动不被当作点击，并用已注册的 id 发出 `objectClick` / `objectHover`。一次拖动会取消任何在飞的相机飞行。

`[D]` Rust 镜像无法做射线检测，所以它改为发出**探针**：`on_pick` 携带 `Board3dPointerPick { client_x, client_y, ndc }`，其中 `ndc` 只在宿主提供了 `canvas_rect` 时才存在（Vue 是实时读包围盒的）。`on_pointer_move` 与 `on_pointer_leave` 携带同一类事实，`on_label_click` 上报字片被激活。对宿主 id 的从子到根解析用 `board3d_pick_resolve`。这一切都绑定在**鼠标族**事件上（`mousedown` / `mouseup` / `mousemove`，固定指针 id），所以触摸屏不会产生 `mousemove` 序列，触摸环绕不可用；按着拖出画布会丢掉它的松开，由根自己的 `mouseup` 取消。

小地图停在右下角，画板就绪后挂载 [Minimap3D](./minimap-3d.md)。`minimapCollapsible` 给它折叠可供性，`minimapDefaultCollapsed` 让它以折叠态挂载（渲染器随后在首次展开时惰性初始化，所以挂载时即折叠的地图永远不构建 GL 表面），`minimapDefaultMode` 挑选立体地图或导航球。`[D]` Rust 侧这三个是宿主转发给自己小地图内容的配置——`minimap_collapsible`、`minimap_default_collapsed` 与 `minimap_default_mode` 根本不抵达任何 DOM 属性。

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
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
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**属性** — `Board3D`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## 无障碍

- 画板在两侧都是**没有 role、没有无障碍名称、没有 tabindex** 的视觉表面：它是一个装着 `canvas` 的 `div`。读屏用户能把标签片当作文本触及，但得不到"这里有个三维场景"的宣告，键盘用户也无法让它获焦。
- 标签片才是无障碍内容：Vue 挂上宿主自己的元素（所以语义由宿主决定），而 Rust 镜像把 `text` 投影进一个带宿主 `class` 的 `div`。给注册的元素真实文本，并在它是可供性时给它真实的 role——画板只额外加上 `hk-board3d-label`。
- 所有相机交互——环绕、缩放、平移、拾取——在两侧都仅限指针，而 Rust 侧还额外只认鼠标族，所以触摸或键盘用户没有通往相机的路径。需要一条的宿主应在浮层插槽里渲染自己的控件。
- 兜底说明（"3D is unavailable on this device"）是 `div` 里的普通文本；它不是实时区域，所以挂载之后才翻转 `failed` 的宿主应自己宣告这个变化。
- 小地图同样是指针仪器：它的按钮带无障碍名称，但平移总览与拖动导航球都是拖动手势。见 [Minimap3D](./minimap-3d.md)。
- Vue 里的主题同步通过文档元素上的 `MutationObserver` 完成，所以场景会跟随亮/暗切换，宿主什么都不用做；Rust 侧从宿主取已解析的颜色，宿主自己的主题监听器本就该放在那里。

## 相关组件

- [Minimap3D](./minimap-3d.md) — 这块画板停靠的角落小地图，带它的缩放条、滑块弹出与导航球。
