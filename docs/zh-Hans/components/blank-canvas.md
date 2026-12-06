---
title: 空白画布
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas

`HkBlankCanvas` 是满幅挂载的基础视图：一个 100% × 100% 的宿主盒、一道尺寸就绪闸门、resize 与 teardown 信号，以及一层画在挂载点之上的浮层。组件本身**什么都不画**——没有背景、没有网格、没有空状态、没有行动号召——这正是它作为画布底座而非面板的原因。

- 当一个视图*就是*一块画布、别无其他时用它：一座 3D 孪生把整个表面交给 three.js 渲染器，一个嵌入式编辑器把它交给宿主嵌入的任何东西。那些视图的形状不是本库该建模的布局。
- 尺寸闸门是为一个具体的 bug 存在的：拿一个 0 × 0 的元素去初始化 WebGL 上下文（或编辑器），正是「首帧不对、过一会儿才定下来」那种闪烁的成因。等一帧布局，比重建整个表面便宜。
- 内容之上的相机是 [NodeCanvas](./node-canvas.md)；用连线接起来的盒子组成的图是 [Board](./board.md)。那两个都是丰富的表面——这一个只是它们底下的空盒子。

## 导入

`BlankCanvasSize` 是 `{ width, height }`，单位是整数 CSS 像素，两侧都导出。Rust 里镜像是普通函数 `BlankCanvas(BlankCanvasProps { … })`。

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

## 三层

渲染恰好是三个元素：

挂载点是 `position: relative` 根节点里 `position: absolute; inset: 0` 的一块，所以宿主的渲染器可以按这个元素的盒子自行定尺寸，而组件不贡献任何它自己的布局。浮层是 `inset: 0`，层上 `pointer-events: none`、每个直接子节点重新启用 `pointer-events: auto`——设备卡、引导线与 HUD 面板坐在画布之上，而画布在它们之间照常接收手势。

`children` 的形状是本组件的 rsx 插槽规则：`BlankCanvasProps::children` 是唯一没有默认值的字段，所以它在线上是 `Option<Element>`，且接收一个裸 `rsx!` 区块。`overlay` 则接收 `Some(…)`，因为它声明为 `Option<Element>`。两张卡片*不是*同一张图：Vue 的显示挂载点里一个由插槽渲染的占位件加一枚浮层徽标，而 Rust 镜像要到下一节才会再次出现，因为那里的插槽内容是宿主标记，而不是组件特性。

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

## 就绪闸门与尺寸记账

Vue 保留一个 `ready` ref，在第一次非零测量时翻转它。它的 `publish()` 决策表很短，镜像把它导出为纯函数，好让自己跑观察者的宿主做出逐字节相同的决策：

| 情形 | 会发生什么 |

| --- | --- |

| 未就绪，任一轴测量为 0 | 什么都不做；下一次读数再试 |

| 未就绪，测量为非零 | 置 `ready`，**调用一次** `onMount(el, size)` |

| 已就绪，尺寸未变 | 什么都不做 |

| 已就绪，尺寸变化 | 存下来，调用 `onResize(size)` |

`blank_canvas_measure(width, height)` 用 `Math.round` 语义取整（半数朝 +∞），所以一个 10.5px 的盒子在两侧都读作 11，而不是 Rust 默认的半数远离零得到的 10。`blank_canvas_publish(ready, previous, next)` 就是上面那张表但不带副作用，`blank_canvas_size_after` 是「只存变化的盒子」那一半，`blank_canvas_has_size` 是非零判断。

这道闸门以 `data-ready` 发布：就绪后 Vue 写 `data-ready=""`，之前则省略该属性，镜像通过 `blank_canvas_data_ready` 做同样的事。

两个盒子除了 `data-ready` 之外完全相同，而宿主的 CSS 正是靠这个属性在表面拿到真实尺寸之前把它藏起来。Vue 从不让你设置 `ready`——它是推导出来的；镜像把它作为 prop 暴露，恰恰因为它没有自己的观察者。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

## 哪些被镜像了，哪些归宿主

Vue 组件掌管生命周期：`onMounted` 安排一个 `requestAnimationFrame` 与一个 `ResizeObserver`，`publish()` 触发 `onMount` / `onResize` 回调，而 `onBeforeUnmount` 断开观察者并**只在**闸门曾经打开过时触发 `onUnmount`（一个从未初始化过的表面没有东西可释放）。

镜像承载不了那种状态，也够不到观察者，所以分工是：

- **没有 `onMount` / `onResize` / `onUnmount` prop。** 会触发它们的观察者归宿主；一个永远不可能触发的 prop 只是个死通道。镜像*确实*交付了上面那张决策表，好让宿主的观察者与 Vue 的达成一致。
- **`expose({ size, ready, measure })` 没有 Rust 对应物。** Vue 里你通过模板 ref 读取盒子；Rust 里你持有自己测量得出的 `BlankCanvasSize`，并据此把 `ready` 传下去。
- **prop 是 `aria_label` / `children` / `overlay` / `ready`**——对应 Vue 的 `ariaLabel`、默认插槽、`overlay` 插槽以及内部的 `ready` ref。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
        }
    }
}
```

Vue 的 `BlankCanvasSize` 值在到达回调之前已经取整，所以存了原始 `getBoundingClientRect()` 宽度的宿主，会在一边拿到小数、另一边拿到整数。先取整；`blank_canvas_measure` 就是做这件事的函数。

两个宿主通过导出的表得出同样的判定：在一个尚未就绪的表面上测量 640×360 的盒子，得到 `blank_canvas_publish(false, size(0,0), size(640,360))` → 挂载事件；而后一次读到的 640×361 得到尺寸变化事件；任一轴为 0 则什么也得不到。于是自己跑观察者的宿主，不必复制 Vue 的闭包就能复现 Vue 的行为。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**属性** — `BlankCanvas`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## 无障碍

- 根节点是普通 div。`ariaLabel` 变成它的 `aria-label`，但没有角色的 div **不是**一个有名称的区域——辅助技术多半会忽略这个标签。如果这个表面必须是地标，就把它包进 `<main>` / `<section>` 地标，或给包装器一个角色；光有标签不够。
- 组件不贡献任何可聚焦元素，也没有 Tab 停靠点。任何键盘可供性都是宿主的。
- 浮层是 `pointer-events: none` 加逐子节点重新启用，这是一条命中测试规则而非无障碍规则：浮层的子节点仍在 Tab 顺序里，所以在这里搭的 HUD 必须自己管理焦点，并且不能吞掉画布的键盘手势。
- 挂载点没有 `role="application"`，所以屏幕阅读器在其上停留在浏览模式。实现了自己键盘模型的渲染器，应当由宿主把它宣告为这样一个角色，而不是由这个盒子。
- 没有任何东西播报就绪转换。靠 `onMount` 启动加载的宿主应当自己播报结果；`data-ready` 是样式钩子，不是 live region。

## 相关组件

- [NodeCanvas](./node-canvas.md)——内容之上的相机表面；比一块空白挂载点高一级的下一步。
