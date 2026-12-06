---
title: 滚动容器
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer 滚动容器

`HkScrollContainer` 是本库的滚动宿主：一个把它默认插槽变成整块表面上唯一滚动区域的盒子，用浮层滚动条镶边替换原生滚动条，并感知实时的滚动几何，好让宿主挂在边缘周围的一切——渐隐、光晕、停靠栏、回到顶部的信号——都能随之反应。凡是内容会超出它的盒子、而外围布局又不能跟着动的场合，都用它。

- 卡片正文要在自己的边框内滚动的，用 [HkCard](./card.md) 并开启 `scrollable`；那里的滚动归卡片管。
- 要把工具栏或步骤头钉在边缘上、让内容从它下方滚过，把它放进这个容器内的 [HkScrollPin](./scroll-pin.md)，而不是放进绝对定位的包装里。
- 要给正在滚动的列表标出当前可见的行段，把内容包进 [HkScrollProgressDock](./scroll-progress-dock.md)。
- 边缘的渐隐与光晕由 [HkEdgeGlow](./edge-glow.md) 绘制；`fade` 或 `overflowGlow` 开启时，这个容器会替你挂载它。

## 导入

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

本页只记录 Vue 实现：`packages/components/src` 不提供 Rust 版滚动容器，所以下面每个示例都是 TSX。

## 轴向、溢出与渐隐

`axis` 决定滚动方向——`vertical`（默认）、`horizontal` 或 `both`。容器把逐轴感知到的溢出写到根节点上，分别是 `data-h-overflow` / `data-v-overflow`，取值是 `none` / `start` / `end` / `both` 之一，所以宿主可以用纯 CSS 给边缘提示写样式。感知带 1px 死区，亚像素级的布局永远不会被误报成溢出。

`fade` 在内容仍被遮住的那几侧给视口蒙上一层遮罩。`fadeDistance`（默认 96）是被遮住的像素距离：在这段距离内，一段亮起的色带从硬切逐渐过渡到完整色带，所以拖动条带时尾部的渐隐会加深、滚回去时它又退去；值为 `0` 或负数时退化成二值形态——只要某条边亮起，就直接跳到完整色带。

容器需要来自上下文的尺寸边界——栅格拉伸、max-height、flex 父级——否则就没有可滚动的东西。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

横向那个示例正是浮层滚动条与行内轴渐隐存在的理由：一条比它盒子更宽的条带。那里同样可以用 `align="center"`，它会把放得下的内容居中，而溢出的内容回落到行内起始端——这是 `justify-content: center` 给不了的安全居中，因为后者会裁剪而不是滚动。

## 停靠栏、选中提示与溢出光晕

三项可选能力都建立在感知之上。`overflowGlow` 点亮那些仍被内容遮住的物理边缘，并且会呼吸——用于已经去掉原生滚动条、却仍必须说明「还有更多」的表面；`selectionHint` 在匹配 `selectionSelector` 的后代（默认匹配 `aria-current`、`aria-selected="true"` 或 `.is-active`）落在可见段之外时点亮上边缘或下边缘。两项都把共享的 [HkEdgeGlow](./edge-glow.md) 绘制器作为不参与滚动的子节点挂在根上，所以色带永远不会随内容一起滚走。

`dockTop` / `dockBottom` 两个插槽装的是内容滚动时保持停靠的栏：在默认的 `dockMode="pin"` 下，停靠栏是视口的非滚动 flex 兄弟，视口因此按它的高度收缩，内容较短时余下的窗口高度就露在下方。`dockMode="ride"` 则把底部停靠栏挂进文档流、放在内容之后，而且前面垫一块高度恰好等于实测停靠高度的块级间隔——短内容会紧跟在停靠栏之后，长内容在滚动末端也能得到同样的留白。`axis="horizontal"` 时 ride 被忽略，它与 `autoFollow` 一起被列为不支持组合。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

停靠的栏是一个 flex 兄弟：你交给容器的盒子就是整块表面，停靠栏从中取走自己的高度，内容在剩下的部分里滚动。`dockFade` 默认开启，且对停靠栏生效：滚动途中下边缘会在停靠栏之下化开，最后一行贴齐后色带即退去，所以静止不动的列表不会被永久蒙一层阴影。

## 键盘、命名与对外接口

`keyboardScroll`（默认开启）让视口可聚焦（`tabindex="0"`），并处理方向键、PageUp / PageDown、Home 和 End——但只在视口本身持有焦点时生效，所以内层的输入框或按钮仍拿得到自己的按键。按住修饰键时直接放过，IME 与浏览器缩放不受影响。`scrollRole` 与 `scrollLabel` 给视口命名；流式内容请用 `region` 这样非 live 的角色，因为 `log` 与 `feed` 会把追加的每一行都播报出来。

组件对外暴露一组命令式接口：`scrollTo`、`scrollToElement`、`scrollToEnd`、`scrollToStart`、`getScrollElement`、`getScrollTop`、`refresh`、`getOverflow`、`isNearEnd`、`recheck`，以及一个 `backTopVisible` ref。`approachEnd` 配合 `approachDistance`，在视口纵向滚到距末端只有阈值时发出 `approachEnd`——这就是无限加载的钩子。两者都是交互特性，所以这里没有静态示例。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## 无障碍

- 视口默认可聚焦（`keyboardScroll`），这正是键盘用户能够到达滚动区域的原因；把它关掉，是以合规性换少一个 Tab 停靠点。
- `scrollRole` 与 `scrollLabel` 是视口的 aria 面。两者都不给的可滚动区域就是没有名字的：凡是装着独立内容的滚动区域，都请给 `scrollRole="region"` 和一个 `scrollLabel`，好让它出现在屏幕阅读器的地标列表里。
- 内容持续增长时，优先用非 live 的角色。`log` 与 `feed` 带有隐式 live 语义，每追加一行都会读出来。
- Home 与 End 跳到视口开头和结尾时并不改变焦点，所以滚动位置会动，而键盘焦点留在原处。
- 浮层滚动条只是镶边；区域的滚动仍是浏览器自己的那一套，所以键盘或屏幕阅读器用户永远不会被画出来的滚动条挡住。

## 相关组件

- [HkScrollPin](./scroll-pin.md)——这个容器视口内的粘性内容，自带一份留白契约。
- [HkScrollProgressDock](./scroll-progress-dock.md)——标出视口内列表当前可见行段的药丸。
- [HkEdgeGlow](./edge-glow.md)——这个容器为 `fade` 与 `overflowGlow` 挂载的共享边缘绘制器。
- [HkCard](./card.md)——更小的一种表面，滚动的是它自己的正文。
