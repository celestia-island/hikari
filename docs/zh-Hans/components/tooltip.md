---
title: 文字提示
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip 文字提示

`HkTooltip` 是轻量提示：一个锚定在触发器上的文字泡泡，悬停或聚焦后延迟一小会儿出现，指针或焦点离开就消失。在 Vue 一侧同一个组件还带第二种模式——`trigger="click"`——它把泡泡变成一块带自己动作的小确认表面。

- 用它做*描述*某个控件的注解：一个字形的含义、一个被截断的值、一个键盘快捷键。它是文本，点击模式下外加一个决定——绝不是选项菜单；要列表用 [PopupSelect](./popup-select.md)，要带内容的面板用 [Popover](./popover.md)。
- 悬停模式下泡泡装不下任何需要用户点击的东西，它也从不挡住指针：样式表设了 `pointer-events: none`，所以提示永远吃不掉召唤它出来的那次点击。点击模式只在泡泡可见时恢复指针事件。
- 它与 [Popover](./popover.md) 并列，而不是建在它之上：两者都是 popup-manager 表面（文字提示分带），两者都不是由 [FloatingLayer](./floating-layer.md) 搭成的。[SelectPanel](./select-panel.md) 与 [PopupSelect](./popup-select.md) 都不渲染它；在选择器某一行上放文字提示，是宿主自己的决定。

## 导入

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

Rust 形态是 `Tooltip(TooltipProps { … })`；触发器是 `children: Element` 字段，在 `rsx!` 里可以直接写成组件的子节点。每个 prop 都可以省略——`text` 默认 `""`（Vue 也把它做成可选，`String` 加 `default: ""`），`placement` 默认 top，`delay` 默认 300 ms。

## 悬停、聚焦、延迟与四条边

文字提示在 `mouseenter` 与 `focusin` 上启动（焦点事件会冒泡，所以包装层用 `in`/`out` 这一对而不是 `focus`/`blur`）。过了 `delay` 泡泡出现；离开则隐藏它并取消一次待定的显示。在 Vue 运行时里，焦点这一半跟随平台的 `:focus-visible` 启发式：脚本在**指针**手势之后安放的插入符——用鼠标打开窗口时把焦点落到首个控件、宿主脚本移动焦点——不算键盘可见，不弹出提示——**取键盘输入的控件（`input`、`textarea`）除外**：平台总是把它们标成 focus-visible，所以鼠标打开的窗口里，带 title 的文本框仍会弹出提示；用**键盘**打开的窗口则保留它所聚焦控件的提示，那正是键盘读者的线索；引擎没有该伪类时退回旧行为，任何焦点都会弹出。因焦点而弹出的提示，在指针于触发器之外再次 **`pointerover`** 时收起（收起的是「进入」外部元素这一刻，而非其内部的移动）——Rust 镜像两条都没有，见「无障碍」下的 `[D]` 注。空的 `text` 什么都不显示——空泡泡比没有泡泡更糟，两个运行时都对它设了防御。

位置是四条边之一——`top`（默认）、`bottom`、`left`、`right`——间隙 8px（Rust 一侧的 `TOOLTIP_GAP_PX`，Vue 的 `runtime/tooltipPosition.ts` 里也是同一个 `TOOLTIP_GAP_PX`）。几何在两边都是**纯函数**：`tooltip_position_declarations(rect, placement, max_width)` 按 Vue 的顺序返回五条声明——`width: max-content`、可选的 `max-width`、`top`、`left`、`transform`——而 `tooltip_position_style` 把它们拼成一条行内字符串。

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

两张卡片渲染同一个 DOM 契约：`span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger`（那个按钮）以及 `div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content`。差别在于泡泡*如何*变得可见——而在本页的卡片里，两个泡泡都不可见：静态预览没法悬停一个触发器（见下面的注记）。

> **快照展示的是隐藏态（Rust，刻意如此）。** Vue 在第一次启动时才惰性挂载弹层并切换 `.hk-tooltip-visible`；Rust 镜像从第一次绘制就渲染弹层，靠样式表自己的 `opacity: 0` 让它不可见——`HkTooltip.scss` 那条规则的文档注释就是这么说的。两个示例里都没有任何东西会打开泡泡，而静态预览没法悬停一个触发器。因此可见的泡泡**不在**本页示例之列；在 TSX 卡片上，同样那两个按钮会在延迟之后、于悬停或聚焦时真实地显示它。

`[D]` **可见性的载体不同，且是有意的。** Vue 切换一个类名；Rust 镜像写弹层的行内 `opacity`（0 ↔ 1）——正是 `.hk-tooltip-visible` 那条规则所携带的声明——因为在 tairitsu 0.5.22 里组件体钩子是渲染作用域的，一个只活一次渲染的 `visible` 标志会被任何父级重渲染重置。那个类名留在样式表里，供 Vue 形态和自行设置它的宿主使用。

`[D]` **可见环只有在落位之后才亮起（2026-12-16）。** Vue 的 `hk-tooltip-visible` 类挂在 `visible && placed` 上：新挂载的气泡在落位步骤写入坐标之前携带 `hk-tooltip-unplaced`（样式表的 `visibility: hidden`），因此固定定位的气泡绝不会先画在自己的静态位置——即 `body` 末尾——再落到触发器旁。Rust 镜像不受影响：它没有 teleport（弹层就地渲染在锚点处），首帧本就在锚点上，`reveal()` 仍直接写 `opacity`。

`[D]` **惰性挂载没有复刻。** Vue 的弹层只在首次启动之后才存在（一长串从未悬停过的标签提示不会付出被传送的节点、分带注册与指针接线的代价）。Rust 镜像从第一次绘制就渲染弹层，也从不在 popup manager 上注册。

## Rust 镜像不做的事

Rust 的几何是 Vue 定位流程的**最小**变体。锚点数学与 Vue 相同，但有三样东西缺失，而且它们是有意缺失的，不是意外：

- 那一次 `ancestorZoom(document.body)` 除法（`runtime/cssZoom.ts`）——在没有 CSS 缩放的每个根里这个因子都是 1.0；
- `applyTooltipPosition` 的测量并夹紧步骤（翻转、封顶、收缩、视口留白夹紧）——会溢出留白的泡泡**不会**被翻转或收缩，它保持自己的锚定位置；
- `afterLeave` 边沿与任何离开过渡驱动，所以没有「结束离开」事件可报。

`max_width` 仍然覆盖样式表自带的 280px 上限，且写在与 Vue 相同的位置（先 `width`，再 `max-width`）。

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```

上限正是这两张卡片的要点：同一段长文本在 `max-width: 120px` 处折行，而不是样式表的 280px。Rust 一侧弹层的行内样式从第一次绘制起就是 `width:max-content;max-width:120px`；TSX 一侧则在泡泡启动时写入。两张卡片都无法静态展示折行后的盒子——悬停 TSX 的触发器，或在 wasm 构建里跑 Rust 示例。

给必须镜像这套模型的宿主：键盘模型——常规使用中 `ArrowDown` / `ArrowUp` 与 `Enter` 属于触发器；文字提示自己不管键，悬停模式下 Escape 什么都不做。点击模式下 Vue 形态会在 Escape 上、以及指针按在触发器与泡泡之外时关闭，并把焦点交还触发器。

> **Rust 镜像跑不了什么：触摸。** Vue 把触摸或手写笔按压交给 `runtime/touchHint.ts`（`armTouchHint(wrapper, text, { pointerId, origin })`）：长按显示一条停靠在顶部的提示条，快速轻点什么都不显示，而这次按压的合成鼠标事件会被压制 600 ms（`TOOLTIP_TOUCH_SUPPRESS_MS`）。镜像跑不了那个识别器——它需要 document 级捕获监听器，而 `tairitsu_vdom::DomOps` 是元素作用域的。按压改为以 `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }` 的形式经 `on_touch_hint` 交给出去，由**宿主**自己装配长按并挂载 `TouchHintBar`。什么都不接的宿主就得不到触摸提示：轻点也不会回落到锚定泡泡，这正是 Vue 的「快速轻点什么都不显示」。

> **源码缺陷（Rust）。** 弹层 id 是按**渲染**分配的（组件体里的 `next_tooltip_id()`），而不是像 Vue 那样每实例一次（setup 里的 `popupSeq`）。文档注释承认了这一点（「每次渲染重新分配，而不是每实例一次」），并让测量钩子（`data-hk-tooltip-anchor`）保持同步，好让处理器永远不会指向一个过时的元素——但 Rust 文字提示的每一次重渲染都会在包装层、`aria-describedby` 和弹层上重写这个 id。组件之外任何捕获了该 id 的东西（一个测试、宿主自己的 `describedby` 接线）都会在下一次父级重渲染时失效。

> **源码缺陷（Rust）。** `aria-describedby` 是**静态**渲染在包装层上的，所以页面上每个文字提示——包括密集列表里成千上万个从不显示的——都是一条永久的描述链接。Vue 只在它惰性挂载的弹层存在（`visible`）时才连上它，这就是 Vue 里屏幕阅读器只在这个提示真的弹起时才播报的原因。在 Rust 一侧描述永远挂着；这是有意的取舍（弹层节点永远存在，所以链接永远有效），但它改变了辅助技术在聚焦时读到的东西。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**属性** — `Tooltip`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

## 无障碍

- 泡泡是 `role="tooltip"`；包装层是描述它的锚点。在 Vue 里包装层**在泡泡可见期间**携带 `aria-describedby`；Rust 镜像永久携带——在你依赖「描述何时被播报」之前，请看上面的源码缺陷。
- 提示是补充，永远不是唯一的名称。把真正的含义放在触发器自己的文本或 `aria-label` 里；如果文字提示在失焦时就消失，一个从不悬停的键盘用户什么都得不到。
- 悬停模式不接收指针事件，所以泡泡永远不会盖住它的触发器，本身也无法被悬停。不要把链接放进悬停提示里——它们按设计就不可达。
- `trigger="click"`（Vue）是另一份契约：泡泡变成 `role="dialog"`，包装层上带 `aria-haspopup="dialog"` 与实时的 `aria-expanded`，打开时接收焦点（`tabindex="-1"`），在 Escape 上（把焦点还给触发器）与外部指针按压时关闭，并把关闭的弹层标为 `inert`，好让它的动作既不进 Tab 序列也不被播报。用它做「你确定吗？」这类形式，并把问题传进 `text`——它成为对话框的 `aria-labelledby` 标题。
- 触摸：锚定泡泡就压在手指底下，会遮住正要被检视的那个元素，这正是两边都把这个球交给顶部停靠提示条的原因。快速轻点上什么都不显示。
- `[D]` Rust 镜像没有点击模式、没有 `inert`、没有关闭接线、也没有焦点交还。Rust 一侧的确认表面是带自己 `on_open_change` 的 [Popover](./popover.md)，不是 `Tooltip`。
- `[D]` Rust 镜像没有焦点模态闸、也没有指针让位：任何 `focusin`（含脚本安放）都会显示，只在 focusout 或 mouseleave 时收起。因此脚本安放插入符的窗口在 Rust 侧仍会弹出提示。

## 相关组件

- [Popover](./popover.md)——可交互的兄弟：同样的锚定，但一个真面板、关闭与焦点。
- [IconButton](./icon-button.md)——字形提示通常的触发器。
- [PopupSelect](./popup-select.md)——当控件旁边的东西是一个选择、而不是一段描述时。
- [FloatingLayer](./floating-layer.md)——同一条分带的另一侧：必须比窗口活得久的页面控件。
