---
title: WindowedItem 窗口化列表项
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem 窗口化列表项

`HkWindowedItem` 是虚拟化列表里的一个条目：一个包装器，条目在滚动窗口之内时渲染它的内容，在窗口之外时只保留条目的**空间**而不保留内容。那个预留的盒子就是全部的诀窍——内容离开窗口时滚动长度从不塌陷，所以滚动条不抽搐、用户拖动时页面也不重排——而包装器两种情况下都不可见，因此它可以配任何条目标记使用。

- 这个包装器渲染**一个**条目。列表、它的滚动根以及哪些条目存在都归宿主；本组件只回答「这个条目现在该不该画它的子节点」。
- 在 Vue 里，答案来自滚动窗口上下文与该条目自身的几何。在 Rust 里，答案是作为纯函数导出的、由你传入的 `in_window` prop。这种不对称是第三节的主题。
- 用户滚到底部时**会增长**的列表是 [InfiniteTail](./infinite-tail.md)，不是这个：那条尾追加真实行，从不换入换出内容。窗口化的列表有固定长度，滚动条才可信。
- 在 Vue 里发布滚动窗口上下文的容器是处于 `windowed` 模式的 [ScrollContainer](./scroll-container.md)。

## 导入

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

Rust 形态是普通函数 `WindowedItem(WindowedItemProps { … })`；在 `rsx!` 里元素形式是 `WindowedItem { … }`，除 `children` 外每个 prop 都可以省略，而 `children` 自身的 `Default` 是空元素。Vue 的 `as` 在 Rust 里写作 `tag`——`as` 是 Rust 关键字，与其他镜像采用同一处改名——而 `itemKey`、`estimatedHeight`、`overscanScreens` 变成 `item_key`、`estimated_height`、`overscan_screens`。

## 两条分支：真实内容与预留的盒子

根元素总是携带两个 data 属性：`data-state`（`"real"` 或 `"placeholder"`）与 `data-windowed-key`（条目的身份，宿主没给时缺席）。真实分支渲染默认插槽，且**不带**任何内联样式。占位分支渲染插槽的*缺席*：完全没有子节点、`aria-hidden="true"`，以及一条预留高度的内联声明——宿主测量过该条目时用 `measuredHeight`，在此之前用 `estimatedHeight`（默认 96）。

样式表让那个盒子惰性且透明：`pointer-events: none` 与透明背景，所以它既不接收按下也不在表面之上绘制。它在布局里仍然是一个真实的盒子，这正是滚动长度稳定的原因。

`as`（Rust 的 `tag`）选择元素——默认 `div`，`ul` 内用 `li`，文章列表用 `article`。包装器除 `display: block` 与 `break-inside: avoid` 外不添加任何装饰，所以条目的视觉结构完全由它自己的标记拥有。

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

在滚动窗口上下文之外，包装器总是走真实分支——Vue 把缺失的上下文当作「没有可比的基准」，Rust 镜像的 `in_window: None` 也是同一个意思——所以一个孤零零的 `HkWindowedItem` 就是一个普通包装器。这也正是第一个示例渲染得与未包装条目一模一样的原因。

## 谁来决定窗口

在 Vue 里，包装器自己决定——但只在滚动窗口上下文之内，而页面是通过把列表放进一个 `windowed` 滚动容器来发布该上下文的。挂载时它读取该上下文（滚动根与默认 overscan），用绘制出的矩形对照 `clientHeight` 判断条目是否处于根的一屏 overscan 之内——缓冲要乘以根的绘制缩放，因为被缩放过的根会让矩形比布局高度更大——然后用一个 `IntersectionObserver` 让答案保持实时，其 `root` 是滚动根，`rootMargin` 是 overscan——以根自身盒子的百分比写在上下两侧，`Math.round(overscan * 100)%`，所以它随容器缩放，而不是假设一个屏幕高度。当条目重新进入时它会重新测量高度，好让预留的盒子跟随真实的那个。

overscan 的解析顺序是：条目上的 `overscanScreens`，然后是上下文里的值，最后是一屏。缩放运算与边距字符串由 Rust 镜像导出为 `windowed_item_overscan_scale` / `windowed_item_in_buffer` 与 `windowed_item_root_margin`，所以运行自己观察器的宿主能精确复现该裁决。

Rust 镜像两半都跑不了——vdom 没有 DOM 生命周期——所以成员资格是一个**受控 prop**：`in_window: Some(true)` 渲染真实分支，`Some(false)` 渲染预留的盒子，`None` 无条件渲染真实分支（即 Vue 的无上下文情形）。`measured_height` 同样是携带宿主最近一次正值读数的 prop；镜像不会对它做钳制，因为钳制会悄悄地与盒子所预留的高度不一致。

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens` 是镜像里唯一从不抵达 DOM 的 prop：它是宿主自己的观察器——以及 `windowed_item_in_buffer`——所消费的数字。在 Vue 里它改为抵达观察器的边距。上面两个示例都解析到真实分支（镜像默认的 `in_window: None`），因为那是静态渲染所能展示的分支。

## 静止的那一帧

窗口化列表由运动定义：用户滚动时行离开窗口，它们的盒子留在原地。快照没有滚动、没有相对于尾巴的视口、也没有观察器，所以**本页每个示例都渲染它的真实分支**——占位分支是静态渲染唯一无法演示的东西。要在快照里读到预留的盒子，请在 Rust 里显式驱动 `in_window: Some(false)`（或者挂载 Vue 组件而不给它 `windowed` 滚动容器，接受真实分支）；属性是 `data-state="placeholder"`、`aria-hidden="true"` 与一条 `height:` 声明。

**[D]** 为此恰恰存在两个仅镜像的 prop：`offset_top` 在预留高度旁边打上 `top:{V}px`，供绝对定位窗口化行的宿主使用——Vue 把定位整个留给宿主的流，而这个文件没法凭空发明一套。`offset_top: None` 时 style 属性与 Vue 逐字节相同。而 `class` 是镜像对「Vue 自动合并进根节点的类」的写法，追加在 `hk-windowed-item` 之后。

窗口化列表的条目是宿主的关切：本组件渲染一个条目，循环、键与总长度都是页面的。Vue 一侧的滚动窗口提供者（由 [ScrollContainer](./scroll-container.md) 的 `windowed` 模式发布）没有 Rust 对应物：在那里滚动根属于宿主，overscan 作为每个条目上的 prop 到达。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**属性** — `WindowedItem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 真实分支是普通内容，没有自己的角色，所以条目的语义来自 `as` 命名的元素以及宿主放在里面的东西。一堆 `as="li"` 包装器放进 `ul` 是真正的列表；同样一堆放进 `div` 就不是。
- 占位分支是 `aria-hidden="true"` 且对指针惰性的：屏幕阅读器永远遇不到空盒子，指针也永远按不到它。预留高度只是布局——辅助技术不会被告知用户在列表里下到多远，这是对的，因为那里没有内容。
- 这里什么都不管理焦点。把一个条目滚出窗口会把它的内容从 DOM 里移除，所以持有焦点元素的条目绝不能允许离开——把获得焦点的条目保持在 overscan 之内，或者在窗口越过它之前把焦点挪到一个稳定的控件上。
- 占位符没有可访问名，也没有实时区域角色；想要播报「正在显示第 21 到 40 行」的列表，用它自己的状态文本说，而不是靠这些包装器。
- 由于占位符在可能时预留的是测量高度而不是估计高度，键盘或屏幕阅读器用户所移动的滚动条保持稳定——偏差太大的估计会把滚动变成跳跃，那先是可用性问题，然后才是视觉问题。

## 相关组件

- [InfiniteTail](./infinite-tail.md)——以真实行增长的列表，带骨架占位与结束注释。
- [ScrollContainer](./scroll-container.md)——在 Vue 里发布滚动窗口上下文的容器；它的 `mode="windowed"` 与 `overscanScreens` 正是这个包装器所读取的东西。
- [CardList](./card-list.md)——非虚拟化的列表表面，用于短到可以整份交付的列表。
- [Skeleton](./skeleton.md)——占位原子，当预留应当看起来像加载而不是空白时用它。
- [Table](./table.md)——表格方面的兄弟，当窗口化的数据是列而不是一列条目时。
