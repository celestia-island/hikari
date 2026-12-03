---
title: ScrollPin 滚动吸附
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin 滚动吸附

`HkScrollPin` 是带留白契约的粘性内容：插槽贴着最近的标记滚动宿主的一条边，永不滚走，而宿主的留白也跟着它走，于是吸附的工具栏或步骤头保有自己的呼吸空间，不会紧贴在上方的页头下面。它就是一个朴素的 `position: sticky` 包装——它渲染的全部也只有这些，外加那份决定留白从哪来的契约。

- 滚动区域本身请用 [HkScrollContainer](./scroll-container.md)；这个组件是放进去的东西。
- 要在滚动的列表上方浮起一颗药丸或一个停靠栏，那是 [HkScrollProgressDock](./scroll-progress-dock.md)，不是吸附。
- 页头属于卡片而不属于滚动区域时，卡片自己的标题插槽才是该去的地方。

## 导入

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

本页只记录 Vue 实现：`packages/components/src` 不提供 Rust 版滚动吸附，所以下面每个示例都是 TSX。

## 边

`side` 是要吸附到的宿主边：`top`（默认）、`bottom`、`left` 或 `right`。纵向滚动器吸附顶边与底边，横向滚动器吸附左边与右边；与宿主声明的轴向相矛盾的边只报一条开发期警告，而不是运行时错误，所以不匹配在开发时就一直可见。

吸附必须位于宿主的滚动流里——不能放在 `position: absolute` 或 `position: fixed` 的祖先里，也不能在它与宿主之间隔着 `overflow: hidden` 的祖先，那会破坏粘性。层叠由组件处理：吸附浮在滚动内容之上，宿主可以通过 `--hk-scroll-pin-z` 或 `z` prop 重新调整层级。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## 策略

`strategy` 决定宿主为内容预留的那段留白归谁所有：

- `auto`（默认）读取宿主：自己会绘制边槽的宿主（带 `data-pad-cover` 属性并声明了对应的 `--hk-scroll-pad-*` 值）解析为 `offset`；其他宿主一律解析为 `bleed`。
- `offset` 停在宿主声明的边槽线上，由宿主去画吸附上下的那块区域，于是滚过去的内容消失在留白之下，而不是从缝隙里透出来。
- `bleed` 把宿主文档流里的内边距吃进吸附自身（内边距加一个负外边距），于是吸附自己的背景盖住内边距区，留白随吸附内容一起走。这只对落在边界上的吸附安全——顶部 bleed 吸附必须是滚动内容的第一个元素，底部 bleed 吸附必须最后一个——否则负外边距会盖住前面的兄弟元素。
- `none` 是一个贴着边的朴素粘性元素，用于没有声明内边距的宿主，或选择退出这份契约的调用方。

解析出的策略写在根节点上成为 `data-strategy`，样式表因此只有一个开关可以挂。解析只在挂载时跑一次：换了宿主的吸附需要调用方重新给 key。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

上面两个吸附都落在滚动内容的边界上，正因此 `bleed` 对它们是正当的——那也正是 `auto` 在「不自己绘制边槽的宿主」上解析出的策略。位于文档流中段的工具栏应当给 `strategy="none"`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## 无障碍

- 吸附本身不添加角色、名字或 Tab 停靠点：它只是一个包装。放进去的东西保留自己的语义，所以吸附里的工具栏仍然是工具栏，吸附的内容也仍然按阅读顺序可达。
- 粘性内容待在布局给它的位置，所以 DOM 顺序就是阅读顺序：作为滚动内容第一个子节点的吸附，既在屏幕上、也在无障碍树里排在它浮在其上的一切之前。
- 吸附时遮住内容的那一行只是视觉覆盖；它下方的内容仍然在树里，所以屏幕阅读器用户不必滚动就能读到完整列表。
- 宿主未被标记或边与宿主轴向矛盾时，组件会在开发期给出警告。两条警告都指向真实的可用性缺陷——没有留白契约的吸附会紧贴边缘，纵向滚动器上的横向吸附则永远不会粘住。
- 这里不持有任何监听器，所以卸载无需清理，吸附也不留下状态。

## 相关组件

- [HkScrollContainer](./scroll-container.md)——被标记的滚动宿主，吸附就贴在它的视口里。
- [HkScrollProgressDock](./scroll-progress-dock.md)——停靠在视口边缘的行段药丸。
- [HkEdgeGlow](./edge-glow.md)——绘制出来的边缘色带，用于会隐藏而不是粘住的内容。
- [HkCard](./card.md)——自己的页头是滚动正文上方固定一行的卡片。
