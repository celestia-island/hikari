---
title: Divider 分隔线
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider 分隔线

`HkDivider` 是纯展示的分隔线：一个带 1px 边框的裸 `div`，四条互相正交的修饰轴——`orientation`、`tone`、`variant`、`spacing`——外加一个仅纵向有效的 `length`。它没有子节点、没有文本、没有状态，并且从无障碍树里隐藏，所以它永远不会变成屏幕阅读器要播报的分隔符。

- 两段正文之间的线是分隔线；需要标题与正文的一整块面板是 [HkSectionCard](./section-card.md)。
- 要分隔列表内部的行，列表自己的行距才是该去的地方——每行之间加一条分隔线，是列表本就该自己承担的镶边。
- 没有线的间隙是间距，不是分隔线：这里的 `spacing` 只决定分隔线自带的那点呼吸空间有多大。

## 导入

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Divider(DividerProps { … })`。在 `rsx!` 里每个 prop 都可以省略；全部五个都省略时，得到的就是 Vue 组件默认渲染的那条朴素 `hk-divider` 分隔线。

## 方向与色调

`orientation` 选轴：`horizontal`（默认）是未经修饰的基础类，占满整条行内宽度；`vertical` 加上 `hk-divider-vertical`，变成一条沿 flex 行的块向拉伸的线。`tone` 是墨色强度——默认是 `subtle`，`faint` 是分区之间更淡的发丝线，`input` 是分隔输入行时更重的线。只有非默认值才会写出修饰类，所以类名列表与配置一样短。

纵向分隔线会撑满所在 flex 行的高度——给它一行 `alignItems: "stretch"`（或交叉轴的默认值），它就跨越最高的邻居；或者固定一个 `length`，它便按那个尺寸居中。`alignItems: "center"` 的行对拉伸的分隔线同样没问题，因为 `align-self: stretch` 胜过容器的对齐。

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## 线型、间距与纵向长度

`variant` 换的是笔画：`solid` 是默认值，不写出任何类；`dashed` 加上 `hk-divider-dashed`。`spacing` 是分隔线周围的呼吸空间——`none`（默认，完全没有外边距），然后是 `xs` / `sm` / `md` / `lg` / `xl`，横向分隔线写成 `margin-block`、纵向分隔线写成 `margin-inline`，所以同一个档位会随轴的不同表现为纵向留白或横向留白。

`length` 是纵向分隔线沿自身轴的尺寸：`stretch`（默认）保持 `align-self: stretch` 与 `height: auto`；其他任何档位都把分隔线居中（`align-self: center`）并固定高度。横向分隔线完全忽略 `length`——样式表里所有长度规则都限定在 `.hk-divider-vertical` 之下。

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**属性** — `Divider`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## 无障碍

- 分隔线在两种形态下都是 `aria-hidden="true"`，所以它对辅助技术不可见：既无法播报一条边界，也无法获得焦点或被键盘到达。
- 承载含义的视觉分隔——「这两组是不同的东西」——需要在标记里承载这份含义：一个标题、一个带标签的分组，或你自己围绕内容写的 `role="separator"` 元素。分隔线只是样式。
- 因为分隔线是装饰，丢失样式表的页面只是丢掉了那条线。表单或列表里没有任何东西需要靠分隔线才能被理解。

## 相关组件

- [HkSectionCard](./section-card.md)——带标题的分区：标题、提示和一张卡片，那正是分隔线只能暗示的结构。
- [HkScrollContainer](./scroll-container.md)——这个家族其他页面所讲的边缘，就属于它的滚动区域。
- [HkCard](./card.md)——被分隔的分区通常坐在其中的带边框表面。
