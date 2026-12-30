---
title: 小地图
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap 小地图

- 在 [ImageViewer](./image-viewer.md) 里它是整场会话的画布下方导航器，并带有 `collapsible` 供用户隐藏；查看器不再在适应态退到仅工具栏形态（用户指示 2026-12-30），仅工具栏形态如今是宿主的显式选用。
- 可以用同一套相机模型把它单独挂载在任何表面之上——一块画布、一个三维场景、一块画板——喂它 `zoom` / `panX` / `panY`，并处理 `zoomTo` / `reset` / `panDelta`。
- 没有 `imageSrc`、没有盒子、也没有 `toolbarOnly` 时它什么都不渲染；无话可说的地图不被画出来。

## 导入

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

Rust 形态是一个普通函数 `Minimap(MinimapProps { … })`。Vue 里盒子类型是 `{ id, bounds: { x, y, w, h }, color }`；Rust 里同样的形状是 `MinimapBox { id, bounds: MinimapRect, … }`，而枢纽是 `Option<MinimapPoint>`。`content_bounds` 与缩放治理都带默认值，所以一个空的组件块渲染出可用的工具栏。

## 地图、盒子与视口矩形

画出的地图是固定的 200×110 viewBox。它展示的世界矩形是内容在每轴上外扩 `max(content * 0.5, viewport * 0.3)` 的过度平移量，用 `min(sx, sy)` 拟合，并在较短轴上居中——那个过度平移正是让视口矩形能走过内容边缘而不离开地图的东西。`overpan` 就是这个外扩量，以内容尺寸的比例表示：默认 `0.5`，`0` 则只显示内容本身，这正是图片导航器想要的（它的视口矩形离不开图片，于是图片会填满卡片而不是只占四分之一）；视口下限随该比例缩放——视口的 60% 乘以 `overpan`，默认时为 30%。每个盒子是它自己颜色、28% 不透明度的圆角矩形；枢纽是一个带投影的小实心圆；视口是 85% 不透明度的虚线空心矩形，由相机推导（`left = -panX / zoom`，然后投影）。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` Rust 地图是经 `dangerous_inner_html` 渲染在一个 `display: contents` 宿主上的一段受信标记字符串，因为宿主栈在 HTML 命名空间里创建元素，而 `rsx!` 的 `svg { … }` 子节点永远不会被绘制。进入那段标记的每个消费方字符串（`color`、`imageSrc`）都做属性转义，数字由保持 `100` 而不是 Rust 的 `100.0` 的同一个辅助函数格式化进百分比标签。

## 图片背景与仅工具栏形态

`imageSrc` 把地图变成图片导航器：图片填满它的 `imageBounds`（回退到 `contentBounds`），盒子画在它上面。那是查看器使用的形状，也是为什么设了 `imageSrc` 之后即便没有盒子地图也会渲染的原因：图片本身就是内容。

`toolbarOnly` 去掉地图、保留缩放条。它存在的场合只有一种：宿主的视口矩形在静止时信息为零，但仍然欠用户缩放控件。查看器过去会在适应缩放时选择它；从 2026-12-30 起它改为让整张卡片常驻并保持 `collapsible`，所以这个形态成了宿主的显式选择。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

上面的治理是一台 30%–800% 的相机，正是一个 `MAX_ZOOM` 为 8、适应比例又小的查看器所需的：默认范围是 50%–200%、步长 5% 的相机，原生范围更宽的宿主三项都要覆盖。

## 缩放条与它的滑块

这条栏分三个席位：复位按钮（prop 允许时）在最左端，± 缩放对分列居中的百分比标签两侧、构成一组，折叠按钮（prop 允许时）在最右端。`zoomStepPercent` 是按钮的步进，夹到 `[minZoomPercent, maxZoomPercent]` 内；按钮在范围端点通过 `canZoomIn` / `canZoomOut` 自我禁用，宿主在相机下限动态时自己计算这两个值。

标签是一个按钮，打开一个从条向上弹出的滑块。`zoomTo` 携带 `source`：`"step"` 给 ± 按钮，是一个**相对**的一级请求，消费方可以按方向应用；`"slider"` 给那个弹出，是一个**绝对**目标，消费方必须落到其上且绝不越过。滑块本身只受 min/max 约束——给按钮把门的那些端点刻意不给它把门，所以下限动态的宿主在自己的 `zoomTo` 处理函数里夹取。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue 发出 `zoomTo(percent, source)`；镜像把两者折成一个 `MinimapZoomRequest { percent, source }`，即 `MinimapZoomSource::{Step, Slider}`。滑块弹出在 Rust 里是**受控**的（`slider_open` + `on_slider_open_change`），因为 crate 没有文档级监听器接缝：Vue 在弹出打开期间往 `document` 上装捕获阶段的 `pointerdown` / `keydown` 监听器，标签切换它，真正的拖地图会关掉它——镜像保留切换与拖动关闭，把 Escape 与外部点击留给宿主。

折叠在 Rust 侧同样受控：Vue 的 `collapsed` 在非受控形态下是 `undefined`（组件持有这个标志），而镜像把 `collapsed` 当作 prop 收下并在 `on_collapsed_change` 上报意图。折叠也会关掉弹出，与 Vue 一样。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

上面第二张地图是折叠可供性：一个小号半透明地图图标按钮坐在卡片原先的位置，按下它时在 `on_collapsed_change` 上上报 `false`，好让宿主能再把它展开。

**快照限制。** Rust 围栏针对交给它的状态渲染静止的装饰——地图、条，以及设了 `slider_open` 时的弹出——而没有任何处理函数运行，所以快照永远不展示进行中的拖动，或宿主为响应按下而打开过的弹出。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**属性** — `Minimap`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## 无障碍

- 缩放条是一排原生 `<button>`，每个由本地化的 `aria-label` 命名（"Zoom out"、"Zoom in"、"Reset view"、"Hide minimap"）；字形是 `aria-hidden` 的装饰。
- 百分比标签是一个带 `aria-haspopup="dialog"` 与 `aria-expanded` 的按钮，所以读屏知道它会打开东西、以及那个东西是否开着。弹出里的滑块是一个普通滑块，取值就是缩放级别。
- 步进按钮在范围端点自我禁用——原生 `disabled`，所以只要状态还在它就离开 Tab 顺序；复位按钮在不提供时是不存在而不是禁用，那才是"没什么可复位"的诚实形状。
- 地图本身是装饰：`svg` 没有 role、没有 title、没有文本替代，里面的形状不可触及。相机的真实状态是标签里的百分比，那是读屏用户听到的唯一数字。
- 折叠可供性是一个名为 "Show minimap" 的单个按钮，可见内容是一个地图字形，带 `aria-hidden`——所以标签就是完整的名称，字形不会被读作文本。
- Rust 镜像里两条指针路径都只认鼠标：卡片绑定 `mousedown` / `mousemove` / `mouseup`，所以触摸不会产生拖动，离开卡片的拖动在指针回来之前停止发出（卡片自己的 `mouseup` 与 `buttons == 0` 守卫仍会结束它）。缩放按钮在两侧都是键盘可达的路径，平移留在宿主自己的表面上。

## 相关组件

- [ImageViewer](./image-viewer.md) — 这张地图所导航的查看器，也是两者共同假定的相机模型。
