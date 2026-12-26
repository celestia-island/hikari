---
title: 气泡
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover 气泡

`HkPopover` 是本库通用的锚定表面：一块钉在触发器上的面板，被传送出 DOM 流，落在十二种位置中的任意一种，桌面上它身后有一层页面压暗，手机上则是底部抽屉形态。它拥有表面、别的什么都不拥有——内容宿主的插槽——所以每一个「在这个控件旁边打开点什么」的交互都建立在它之上。

- 当内容属于某个触发器、且应当可关闭时用它：从页头按钮弹出的筛选面板、从某一行弹出的详情卡片、从工具条动词弹出的紧凑表单。要悬停提示就用 [Tooltip](./tooltip.md)——一个装不下控件的泡泡；要一列选项就用 [SelectPanel](./select-panel.md) 或 [PopupSelect](./popup-select.md)。
- **它是这一组的铰链。** [PopupSelect](./popup-select.md) 为它的列表层挂载它（Rust 镜像字面上渲染一个嵌套的 `Popover`）；[Tooltip](./tooltip.md) 是它在同一批 popup-manager 分带上的轻量兄弟；[ContextMenuProvider](./context-menu-provider.md) 与 [SelectPanel](./select-panel.md) 借用这一族的*表面*语法（`.hk-select-popout*` 画布与行内 `position: fixed` 几何）而不是本组件。[FloatingLayer](./floating-layer.md) 与 [AmbientLayer](./ambient-layer.md) 是两条常开的分带，不是锚定表面。
- 触发器归宿主：本组件从不渲染按钮、从不自己切换、也从不决定何时打开。`modelValue` / `open` 在两边都是受控的。

## 导入

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

Rust 形态是 `Popover(PopoverProps { … })`；内容是 `children: Element` 字段。在 `rsx!` 里面板内容可以**直接**写成组件的子节点（那是默认插槽的镜像），而且每个 prop 都可以省略——除了 `open`，它默认 `false`，所以关闭的气泡什么都不渲染。Rust 的默认值里 `backdrop` 为 `true`、`placement` 为 `bottom`。

> **Rust 的 `open` 默认 `false`，而 Vue 那边是必填 prop。** Vue 把 `modelValue` 设为 `required: true`，所以那里根本没有可争议的「默认状态」——这处分歧只咬到一个忘了写 `open: true` 的 Rust 宿主。它同时也意味着**本页每一个 Rust 示例都显式传 `open: true`**：否则锚定面板对快照就是不可见的，而且即便打开，面板也是按行内几何画出来的，不是来自某个交互式运行时。

## 位置、几何与抽屉分支

实例还暴露 `reposition()`：在下一动画帧重新测量锚点与面板。当布局移动对观察器不可见时（例如查看器缩放改变了祖先的 transform，锚点位移但尺寸不变）由宿主调用它。

十二种位置是 `side` × `start | center | end`；裸的边（`top`、`bottom`、`left`、`right`）意思是*居中*。Vue 在每次面板打开或视口移动时测量锚定元素，然后在视口留白之内翻转并夹紧。Rust 形态收一个**矩形**——`PopoverAnchorRect { x, y, width, height }`，由宿主用 `platform::get_bounding_client_rect` 或 `anchor_rect_from_element_id("<id>")` 测量——而纯函数 `popover_position_style(placement, anchor, offset)` 写出 `left` / `top`（`Top*` / `Left*` 侧则是 `bottom` / `right`）加上对齐用的 `transform`。两边侧向偏移都默认 4px。

抽屉分支在 Rust 里由 `sheet_on_mobile` + 当前视口宽度（`< 768px`）决定，在 Vue 里由 `useBreakpoint().isMobile` 决定。在抽屉分支上，面板带 `role="dialog"`、`aria-modal="true"`、`tabindex="-1"`、一个抓手、一条标题带和一个关闭按钮；锚定分支只有 `role="dialog"`，别的模态化性质一概没有。

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

`padding` 收的是 crate 共享的内嵌枚举——每个容器都读的同一个 `HkPad` 标尺。它住在 `hikari_components::utils`，**不在** prelude 里，也不在 crate 根，所以上面第二条 Rust 围栏自带一行 `use hikari_components::utils::HkPad;`：引擎的围栏包装只导入 crate 根 glob 与 prelude。省掉 `padding` 就永远用不着那一行。

两张卡片画出同一个打开面板、同样的修饰符：`div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content`，带 `role="dialog"` 和 `aria-label="Details"`。TSX 卡片行为像真的气泡——按触发器、点别处、按 Escape；Rust 卡片是打开框架的静态陈述，`backdrop: false` 是因为它坐在一个有边框的舞台里，否则会把整张卡片压暗。

> **快照注记。** Vue 气泡只在它的打开边沿之后挂载（`machine.mounted`），所以它在静态快照里出现，是因为那里 `open` 一开始就是 `true`。Rust 镜像只要 `open: true` 就从第一次绘制开始渲染——没有要等的动画机，这也是 Rust 卡片展示不了离开过渡的原因。

`[D]` **Rust 里没有自动翻转，也没有夹紧。** 镜像原样使用给定的侧 / 对齐——即 Vue 的 `autoFlip: false` 路径——因为翻转与夹紧需要面板的*实测*盒子，而 crate 没有 ref + 测量的配对。实际后果：靠近视口边缘的 Rust 面板可能溢出；宿主自己选一个放得下的位置。

## 关闭：护盾、宿主，以及那里没有的东西

面板打开期间 Vue 装一个捕获阶段的 `document` 点击监听器；`closeOnBackdrop` 给它设闸，而且无论背景是否压暗页面它都生效。它还放过锚点（`anchorRef.contains(target)`），并且——关键地——放过一个*更高的*弹层，好让在嵌套弹窗里选一项不会把父面板拍上。

Rust 镜像保持同一条规则，并复用 crate 全页面的外点护盾（`overlay::outside_click`）：锚定分支打开期间，落在层宿主之外、也落在 `anchor_selector` 之外的一次点击，通过 `on_open_change(false)` 请求宿主关闭。**把触发器的选择器传给 `anchor_selector`**——否则点在触发器上会先关掉面板，然后触发器自己的切换又把它打开。

`popover_shields(close_on_backdrop, sheet_branch)` 是这道闸的纯函数陈述：只作用于锚定分支，且只在 `closeOnBackdrop` 允许时。抽屉分支通过它的遮罩关闭。

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```
```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```

两张卡片展示的都是「宿主拥有关闭权」的形态：TSX 一侧靠 `backdrop={false}`（没有页面压暗）——然后点一下打开的面板外面，看它关上，因为无背景的气泡在外部点击时仍会关闭，除非 `closeOnBackdrop` 另有说法。Rust 卡片直接把那条路禁掉，另外还传了 `anchor_selector`——那是它唯一能被告知哪个元素是触发器的办法。Rust 卡片从不渲染 `#details-trigger`：快照没有触发器可画，而且没有页面可监听时这个选择器是惰性的（见下一条注记）。

> **快照展示不了什么（Rust）。** `outside_click::arm` 在服务端 / 原生平台上返回 `false`——没有 document 可监听——所以层宿主在渲染出的快照里**不带** `data-hk-outside` 属性。这个行为存在于浏览器构建里；这里展示的标记是诚实的静态帧。不要把缺失的属性读成「护盾不工作」。

> **源码缺陷（Rust）。** `Popover` 的 Escape 处理没有 `defaultPrevented` 守卫，不像 Vue 的 `onPanelKeydown`——Vue 刻意把这个键让给插槽里已经消费掉它的控件（`HkModal` / `HkDrawer` 的优先级规则），而 Rust 镜像无条件关闭。一个自己处理 Escape 的面板（一个嵌套选择器、一个 typeahead）会在同一次按压里既关掉气泡、*又*跑内层处理器。在修好之前，不要在 Rust `Popover` 里往里嵌一层拥有 Escape 的控件。

> **源码缺陷（Rust）。** 抽屉模式的 `aria-modal="true"` 由镜像发出，与 Vue 完全一样，但 Rust 镜像里没有任何东西困住焦点或把它移进抽屉（`tabindex="-1"` 印出来了，焦点却从不放置）。一个被标记为对话框、焦点却停在触发器上的表面是自相矛盾的，辅助技术用户会发现它。Vue 形态在打开时聚焦面板；Rust 宿主必须自己做。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**属性** — `Popover`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

## 无障碍

- 锚定面板是 `role="dialog"`，以 `title` 作 `aria-label`（Vue 传 `title || undefined`，Rust 丢掉空标题）。它是**非模态**的：`aria-modal` 与 `tabindex` 只在抽屉分支上加。给它一个标题——无标题的气泡根本没有无障碍名称。
- 抽屉分支加上 `aria-modal="true"` 并接收焦点（`tabindex="-1"`），一个可关闭它的抓手，以及一行带 ✕ 按钮的标题，那个按钮由本地化的「Close」命名。在手机上气泡*本身*就是一个窗口层；不要再往里放第二个对话框。在 Rust 里聚焦那一半不会发生——见上面的源码缺陷。
- `closeOnBackdrop` 管的是意外的*关闭手势*，不是可关闭性：Vue 在 modal 栈的面包屑关闭抽屉时从不咨询它，而抽屉永远渲染自己的 ✕。不要把它改作「是否模态」的开关。
- Escape 关闭面板，**除非里面的某个控件先消费了那个键**（Vue 检查 `defaultPrevented`）。正是这条优先级让嵌套选择器能独自关闭。
- 气泡打开期间会压制锚点及其子树上的原生 `title` 提示（Vue），所以悬停提示不会在打开的表面之上冒出来。打开*之后*才加进子树的标题不会被压制——它们是有意的内容。
- Rust：没有焦点管理。宿主必须在打开时把焦点移进面板、关闭时还给触发器，并在它把表面寄宿在一个更大的窗口里时用 Escape 关闭面板。
- `[D]` Vue 的 `mouseenter` / `mouseleave` emit 在整个面板上触发，所以宿主可以实现触发器与面板之间的悬停意图移动，而不必走「打开 → 离开 → 关闭 → 进入」的循环。Rust 镜像没有这一对。

## 相关组件

- [PopupSelect](./popup-select.md)——建立在这一层上的选择器。
- [Tooltip](./tooltip.md)——只做悬停的文本提示兄弟。
- [SelectPanel](./select-panel.md)——借用同一画布与几何的下拉表面。
- [FilterTrigger](./filter-trigger.md)——在气泡里寄宿面板的页头入口。
- [FloatingLayer](./floating-layer.md)——比窗口栈活得更久的页面控件，而不是触发器的一块面板。
