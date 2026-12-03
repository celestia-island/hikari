---
title: EdgeGlow 边缘光晕
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow 边缘光晕

`HkEdgeGlow` 是本库唯一的边缘光晕绘制器：一条羽化的渐变色带，铺在它定位父级的一条或多条边上。滚动表面用它说明某条边之外还藏着内容；其他任何会裁剪的东西——图表、轮播、固定页头——都可以直接挂载它，而不必再手写一遍同样的伪元素配方。

- 滚动区域里的色带通常由组件替你挂载：[HkScrollContainer](./scroll-container.md) 为 `fade` 与 `overflowGlow` 绘制它。
- 它不是蒙版：色带贴着一条边、向内渐隐，从不会把整块表面压暗或磨砂，所以要盖住一切之上的浮层是另一个组件。
- 分隔两块内容的发丝线是分隔线而不是色带——用 [HkDivider](./divider.md)。

## 导入

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

本页只记录 Vue 实现：`packages/components/src` 不提供 Rust 版边缘光晕，所以下面每个示例都是 TSX。

## 边

`edges` 取物理边——`top`、`bottom`、`left`、`right`——从不取逻辑上的行内边或块级边。这是刻意的：需要绘制器的调用方都是滚动提示件，而滚动容器本身已经解析过书写方向，并在推导色带的同一趟里把感知到的行内起止映射到物理边，因此这里的逻辑边会让组件与它所绘制的几何对不上。

默认点亮阅读方向的两条水平边（`top` 与 `bottom`）。无论调用方以什么顺序列出，色带都按 `top`、`bottom`、`left`、`right` 的标准顺序渲染，所以 DOM 在各次渲染之间保持稳定。空数组挂载一个不带色带的惰性根，特性开关因此可以在不卸载、不重挂绘制器的情况下启用它的色带。

根是 `position: absolute; inset: 0`，所以宿主必须定位。请把它作为那个定位祖先的最后一个子节点挂载——通常放在滚动的视口之后——好让它画在内容之上。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## 尺寸、羽化与颜色

`size` 是从边向内的色带厚度，`feather` 是色带两端沿行内方向的消散距离；两者都默认取共享的 `--space-24` 令牌，`feather: "0"` 则恢复硬切的色带端点。`color` 是渐变在边上的墨色——向内侧渐隐到透明——默认取 32% 的主色令牌，也就是设置侧栏发布时所用的强度。

每个旋钮都是 CSS 值空间里的普通字符串，所以常见写法是用调用方自己的变量、以库里的值作回退：宿主设 `var(--my-glow-size, var(--space-24))`，就能在树上任何一层给色带换主题。端部羽化用的是一层遮罩而不是第二层渐变，这样在不支持遮罩合成的引擎上几何仍然精确。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## 动画与层叠

`animate` 加上共用的呼吸：不透明度在 0.62 与 1 之间来回摆动，全周期 2.6 秒，是一段无限的 CSS 循环。它默认关闭是有意的：静态色带是一种状态提示（「选中的行在这条边之外」），而会脉动的提示会把注意力吸引到错的地方；动画色带则是环境镶边（「条带滚动期间这条边外还有更多内容」）。

绘制器纯粹是装饰：它是 `aria-hidden`、`pointer-events: none`，不含可聚焦内容，也没有自己的布局。它的 `z-index: 2` 让它待在浮层滚动条镶边（10）与必须保持可交互的回跳按钮（11）之下；循环注册在宿主的动画总线上，所以全局动画开关会暂停它，`prefers-reduced-motion: reduce` 也会。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## 无障碍

- 绘制器在自己的标记里就是 `aria-hidden="true"`，所以它对无障碍树毫无贡献：没有名字、没有角色、也不播报。屏幕阅读器用户永远不会被告知某条边之外还藏着内容。
- 也就是说，光晕在视觉上传达的信息没有可访问的对应物。如果「还有更多」对键盘或屏幕阅读器用户重要，应该由滚动区域自己的 aria 面来承载——来自 [HkScrollContainer](./scroll-container.md) 的具名区域，或宿主渲染的一行状态文本。
- `pointer-events: none` 让色带不会吞掉它所覆盖之处的点击，所以边缘色带永远不会变成下方内容的死区。
- 呼吸循环在 `prefers-reduced-motion: reduce` 下被禁用，也会被宿主的全局动画开关关掉；静态默认值从不移动。

## 相关组件

- [HkScrollContainer](./scroll-container.md)——为渐隐、选中提示与溢出光晕挂载这个绘制器。
- [HkScrollPin](./scroll-pin.md)——另一种边缘提示件：内容留下而不是消散。
- [HkDivider](./divider.md)——发丝分隔线，用于硬性分隔。
- [HkCard](./card.md)——被裁剪的框通常坐在其中的带边框表面。
