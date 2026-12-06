---
title: ScreenIdentify 屏幕标识
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost 屏幕标识

`HkScreenIdentifyHost` 是回答"这是哪块屏幕？"的那层胶水：每扇窗口挂载一次，应用任何部分都能要求一张大号编号卡片在显示器某个角落、压在一切之上闪几秒。它不掌管编号，也不掌管传输——屏幕如何互相找到、各自带什么编号由应用决定；hikari 掌管停留时长、倒计时、图层与卡片。

- 挂载一次，放在外壳装饰旁边——不是每页一个，也不是每个路由一个。第二个宿主会渲染出第二张卡片。
- 它画的卡片是 `HkScreenIdentifyCard`，那是纯呈现件，调用方已经拥有载荷与图层时可以直接挂载。从任何地方通过 screen-identify context 触发闪烁，而不是通过这个组件。
- 它停靠的图层是环境 HUD，也就是 `AmbientLayer` 掌管的那条带；宿主除了角落之外对图层不选任何东西。

## 导入

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

Vue 一侧是 barrel 里的真实组件，外加状态那一半的三件东西——用于响应式访问的 `useScreenIdentify`，以及任何模块都能发起的命令式调用的 `showScreenIdentify` / `dismissScreenIdentify`。Rust 一侧性质不同：`ScreenIdentifyHost` 与 `ScreenIdentifyCard` 是 crate 根组件（不需要 `theme::` 路径），而状态那一半是一组自由函数——`show_screen_identify`、`dismiss_screen_identify`、`use_screen_identify`——底层是一个 `thread_local!` 信号而不是模块单例，因为一个页面就是一扇窗口。

写围栏之前要知道的一件事：宿主在渲染时读那个信号，所以未被触动的页面渲染出**空**。静态示例仍然可以直接带载荷挂载 `ScreenIdentifyCard` 来演示那张卡片，下面的第二节就是这么做的。

## 挂载一次，以及它接合的两半

宿主的全部职责就是渲染里的一行：状态未激活时返回空 vnode，否则在 `AmbientLayer` 里渲染 `ScreenIdentifyCard`。它不决定任何策略——没有传输、没有编号、没有应用规则。

`placement` 是卡片停靠的角落：`bottom-left`（默认座位）、`bottom-right`、`top-left`、`top-right`。这个值是*逻辑*的，所以在从右到左的语言里左右那一对会镜像，而上下边不动——"bottom-left" 指的是阅读起始的角落，而不是物理角落。`label` 是转发给卡片的无障碍名称覆盖；不设它，卡片就用编号与可选的屏幕名组合出自己的本地化名称。

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

卡片渲染为空，是因为全新的进程里没有在飞的闪烁——那才是正确的静止状态，不是坏掉的示例。契约的每一条臂（空闲 → 显示 → 计时 → 关闭）都是 `ScreenIdentifyState` 上的纯函数，所以宿主不用浏览器就能给自己的接线做单元测试。

## 载荷: 编号、名称与停留时长

一次请求携带全舰队通用的 `number`（Rust 侧是字符串——Vue 接受数字或字符串，且两种都能打印）、一个可选的稳定 `name` 用于编号下面那行，以及一个可选的 `duration_ms`。`None` 取三秒的默认停留；`Some(0)` 让卡片一直开着直到被关掉——也就是宿主在卡片是一次确认提示而不是一闪而过时想要的"不倒数，我自己关"模式。

停留时长通过共享滚动数字按**整秒**打印，所以大于九秒的值会被截掉十位：标识本来就是为了瞄一眼，格式化器假定余数是个位数。在飞期间的第二次 `show` 不会延长旧的截止时间——它会用新载荷重新开始闪烁并递增一个代际计数器，于是在飞的定时器链会注意到不匹配并停下，而不是和新的一次打架。

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## 卡片本身，以及宿主携带的运行时

`HkScreenIdentifyCard` 是每个宿主共享的视觉语法：一个夹进视口的大方块，固定的浅色表面与黑色数字，好让这个标记隔着一个房间也能认出来，并且在每种主题下看起来都一样；数字是唯一喧闹的元素，可选的屏幕名与滚动倒计时是角落徽标。`seconds_left` 大于零时挂载倒计时；为零则完全隐藏徽标。`placement` 与 `label` 的行为与宿主上完全一致，因为宿主只是转发它们。

**[D]** 状态那一半是镜像偏离 Vue 的地方，而这些偏离正是 Rust 宿主必须应对的。Vue 调度 `setTimeout` + `setInterval`；tairitsu 没有组件作用域的定时器钩子，所以镜像通过一个代际计数器调度一条 `platform::set_timeout` 链，而越过截止时间的那一次 tick 就是结束闪烁的那一次。有两个 Vue 缺陷是被修掉而不是照搬的：一次 tick 可能清掉停留超时从而让闪烁永远保持激活，以及一次 tick 可能提前一帧画出零余数。保持打开的闪烁（`duration_ms: 0`）在两种实现里都不调度任何链。无障碍名称从 `hikari-i18n` 的键组合，而不是 Vue 的 i18n context；镜像把宿主的整个决定暴露为纯函数 `screen_identify_host_content`——空闲什么都不渲染，激活时把卡片渲染在环境图层上。

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

这正是闪烁进行时宿主画出的那张卡片：编号、它下面的稳定名称，以及徽标上的三秒。`countdown_key` 是仅供镜像使用的标识，用于共享翻转注册表——宿主用编号加闪烁代际组合，好让同一编号的再次闪烁从静止槽位开始；空值回退到只用编号，与这里的写法完全一样。

卡片下方的环境图层是让这个标记得以存活的东西：它乘在 HUD 带上，那条带绘制在每个弹层之上（包括模态背景），而且它关掉自己的指针事件，所以卡片永远不会挡住点击。卡片带 `role="status"` 与无障碍名称；图层刻意不带标签，因为给一个装饰性宿主加第二个地标只会增加噪音。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**属性** — `ScreenIdentifyHost`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## 无障碍

- 卡片是 `role="status"`，带一个由编号与可选名称组成的 `aria-label`——"Screen 3" 或 "Screen 3, Studio left"——或传了显式 `label` prop 时就用它。编号 span 与名称 span 是那个带标签状态区域里的普通文本。
- 倒计时徽标是 `aria-hidden` 的：秒数是视觉节奏提示，不是读屏需要的信息，而在状态区域上宣告一个不断变化的数字只会是噪音。所以停留时长是被感受的，不是被读出来的。
- 卡片上没有任何东西可获焦，它上方的环境图层是指针惰性的，所以闪烁永远不抢焦点，也从不拦截按下。这就是 `dismissScreenIdentify` 以程序化路径而非按钮形式存在的原因。
- 因为宿主在空闲时不渲染任何东西，状态区域只在闪烁进行时出现在无障碍树里——这正是 `role="status"` 节点本该有的礼貌宣告行为，而不是一个永久的空区域。
- 放置值是逻辑的，所以在从右到左的语言下会镜像；上下边不移动。在同一个角落附近摆放其他装饰的宿主应使用同一个逻辑座位。

## 相关组件

- [AmbientLayer](./ambient-layer.md) — 宿主停靠卡片的 HUD 带，也是掌管"绘制在每个弹层之上（包括模态背景）"的那个组件。
