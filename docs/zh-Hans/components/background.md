---
title: Background 背景
icon: paintbrush-vertical
component:
  layer: layer2
  group: motion
  order: 210
  rust: Background
---

# Background 背景

`Background` 是 Rust crate 的全视口渐变层：一个固定在窗口上、位于所有内容之后的 `div.hk-background`，画一圈径向渐变，其圆心会漂移、两种颜色会呼吸。在浏览器里，一个动画循环每一帧重写这条渐变的各项自定义属性；在浏览器之外，它渲染一个空的固定层，用样式表的回退渐变。

本页记录的是一处**旧件迁移面**。`Background` 在组件页面存在之前就已落在 Rust crate 里，而设计系统没有它的 Vue 孪生体——`packages/vue/src` 不发布 `HkBackground`，所以 Vue 的 barrel 里没有任何东西导出它。记录它，是为了让已经在挂载它的宿主继续工作，也为了让替代品有一份明示的契约；请把它的形态当作已冻结，而不是页面外壳的家族范式。

- 它**完全没有视觉 prop**——唯一的字段是 `children`，而且它把子节点渲染在固定层**内部**，而不是在它们背后。一切视觉都来自主题与浏览器的动画循环。
- 它是环境背景，不是卡片也不是面板：里面没有任何东西可交互，它以 `z-index: -1` 配合 `pointer-events: none` 存在，所以永远接不到点击。
- 另一个仅 Rust 的环境效果是 [Glow](./glow.md)——围绕一个子节点的聚光，而不是一整页的场。

## 导入

```rust
use hikari_components::*;          // Background, BackgroundComponent
use hikari_components::prelude::*; // BackgroundProps, rsx!, VNode
```

`Background` 是普通函数 `Background(BackgroundProps { … })`；在 `rsx!` 里这唯一的字段可以省略（`children` 默认为空元素）。`BackgroundProps` 在 prelude 里，所以结构体名与元素形态就是一页所需的全部。

## 层与它的子节点

组件只构建一个节点：`div.hk-background`，`children` 在它里面。两种构建里渲染的就这些——仅浏览器的部分是副作用，不是标记。

`children` 本身值得一句警告。样式表让这个层每一边都 `position: fixed`、`z-index: -1`、`pointer-events: none`，所以作为子节点传进去的任何东西都被画在**一个可穿透点击、在所有东西背后的盒子里**：放进去的真实控件在浏览器里点不到，尽管它在快照里渲染得完美。实践中这个字段要么什么都不放，要么只放有意做成惰性的装饰。

静态渐变是样式表自己的回退——一圈以 `--bg-center-x` / `--bg-center-y`（默认 `50%` / `50%`）为圆心、在 `--bg-color-1`（默认一种浅灰）与 `--bg-color-2`（默认一种淡粉）之间的径向渐变，并在 `background` 上有一条 `0.1s` 的 ease-out 过渡。

```hikari rust
rsx! {
    Background {
        children: rsx! {
            div { style: "position:relative;z-index:1;padding:24px",
                h1 { "Celestia" }
                p { "Content in front of the fixed gradient layer." }
            }
        },
    }
}
```

快照是样式表的**回退**状态：那个固定层没有任何内联自定义属性，因为写它们的动画循环只存在于浏览器里。这就是诚实的静止帧——读者在还没跑过任何一帧之前看到的渐变，也是宿主在没有任何时钟的目标上看到的同一条渐变。

## 浏览器构建每帧做什么

在 `wasm32-unknown-unknown` 上，组件注册一个效果，启动一个 `requestAnimationFrame` 循环，而循环每帧重写层上的四个自定义属性：

- `--bg-center-x` / `--bg-center-y`——渐变的圆心，绕着中点在一个半径 20% 的圆上走，**周期 60 秒**；
- `--bg-color-1` / `--bg-color-2`——两种颜色，其饱和度与明度由一个正弦调制，**周期 4 秒**（±5%），也就是那阵「呼吸」。

这两种颜色从页面的主题里挑，做法是从最近的 `.hk-theme-provider` 上读 `data-theme`；没有 provider（或没有该属性）时用默认调色板——默认主题用浅色调，`tairitsu` 用一对深墨与靛蓝。渐变色有意在循环里内联定义，所以这个组件不依赖任何需要选择加入的颜色集合。

这个循环有两处属性对宿主重要：

- **它靠类找层，不靠句柄。** 循环在文档里查询 `.<background class>` 并动画**第一个**匹配项。所以同一页上的两个 `Background` 实例驱动并动画的是同一个元素，而不是两个。
- **循环是按次挂载的，而它的清理没有被保留。** 效果构建了一个停止闭包，帧回调在每帧开头检查它，但卸载时没有任何东西调用它，所以循环会一直跑到它找到的那个层离开文档为止。
- **颜色绕过了主题注册表。** `BackgroundComponent` 与每个其他镜像一样实现了 `StyledComponent`，但循环从不经过主题上下文——它每帧从 DOM 上重读 `data-theme`，读不到时回退到默认调色板。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Background {}
        div { style: "position:relative;z-index:1;padding:16px",
            p { "The layer above carries no content; the loop paints it." }
        }
    }
}
```

一个**空的** `Background` 才是常规调用，而这一静止帧恰好显示了它贡献的东西：`hk-background` 类、那个固定盒子与回退渐变。圆心的漂移与颜色的呼吸是逐帧的写入，快照不做这种事——快照是静止的，而这个组件全部可见的行为就是动。

## 为什么它是旧件，以及该改用什么

- **视觉住在 JavaScript 里。** 颜色、位置与呼吸全是来自仅 wasm 循环的逐帧内联写入；服务端渲染、原生目标或快照只拿到回退渐变。替代品应当只用 CSS 得到同样的效果（在自定义属性上写两个 `@keyframes`），好让每个目标一致。
- **它占着整个文档。** `position: fixed` 配 `z-index: -1` 是页面级的决定，不是组件级的，而且对任何自己已经画了背景的宿主来说它是不可见的。如果页面外壳掌管背景，就不要再在它下面加第二个层。
- **动效没有退出选项。** 样式表里没有 `prefers-reduced-motion` 规则，也没有动画开关规则，而循环在浏览器里无条件运行；见无障碍一节。
- **静态背景**用页面外壳自己的表面颜色，或在宿主样式表里写一条 CSS 渐变。这个组件买不到三行 CSS 买不到的东西，却要付出一个逐帧定时器的代价。

<!-- api:start -->
## API

### Rust

**属性** — `Background`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 这个层在任何有意义的意义上都**不在**无障碍树里：它自己没有文字、没有角色、没有名字，唯一的内容就是宿主放进 `children` 的东西。不要在里面放信息。
- `pointer-events: none` 与 `z-index: -1` 让它避开每一个控件，所以它自己不添加任何指针目标。随之而来有两点告诫：子内容会继承这种点击穿透，除非它自己重新启用 `pointer-events`；而子节点即使待在页面背后，也仍然保留它们的 Tab 停靠点——所以放进 `children` 的控件哪里都点不到、却仍然可以被聚焦，这是两种情况里最糟的一种。
- **这条渐变是持续运动，且没有减少动效的退出选项。** 样式表声明不了任何 `prefers-reduced-motion` 规则，而循环无视该偏好照常运行，所以一个要求减少动效的读者，仍然会得到漂移的圆心与呼吸的颜色。如果这在你发布的表面上确实要紧，就在宿主样式表里放一条 `@media (prefers-reduced-motion: reduce)` 规则把 `--bg-center-x` / `--bg-center-y` 钉住（并接受循环仍会继续写它们），或者干脆不挂载这个组件。
- 颜色是背景贡献的唯一通道，而它不携带任何状态——这层色调既不播报也不暗示任何东西。

## 相关组件

- [Glow](./glow.md)——另一个仅 Rust 的环境效果，围绕一个子节点的一圈聚光。
- [Crossfade](./crossfade.md)——有 Rust 镜像的透明度交替，用于内容变化而不是背景。
- [PaneHolder](./pane-holder.md)——保持挂载、由样式表声明显现的面板，是持久背景的镜像范式。
- [ListTransition](./list-transition.md)——有镜像的列表编排，用于看起来像环境、其实是行在变化的时候。
