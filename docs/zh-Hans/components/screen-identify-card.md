---
title: 屏幕标识卡片
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard 屏幕标识卡片

`HkScreenIdentifyCard` 是那张回答"这是哪块屏幕？"的大号编号卡片——一个大方块、一个黑色数字、它下面一个可选的屏幕名，以及角落里一枚滚动倒计时徽标。它属于 screen-identify 家族，其宿主（[ScreenIdentifyHost](./screen-identify.md)）把它挂载在环境 HUD 图层上；卡片本身是纯呈现件，只画给它的东西。

- 只有当调用方已经拥有宿主正常提供的那两半时——载荷/倒计时状态与它停靠的图层——才直接挂载它。否则挂载一次宿主，通过 screen-identify context 触发闪烁。
- 卡片刻意不受主题影响：固定的浅色表面与黑色数字，所以贴在成墙显示器上的编号在每种主题下读起来都一样，而且隔着一个房间也认得出。
- 说的是连接状态、而不是屏幕身份的小状态药丸是 `StatusPill`——另一个家族，另一件差事。

## 导入

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` 是 Vue barrel 为这张卡片提供的导出（连同 `ScreenIdentifyPlacement` 类型）；宿主重新导出同一个模块。Rust 侧 `ScreenIdentifyCard` 与 `ScreenIdentifyCardProps` 都在 **crate 根**——不需要 `theme::` 路径、不需要额外导入，因为卡片的 props 在 prelude 里。`rsx!` 块拼法对它可用，与本批里别处的 `theme::` 镜像不同：

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

这里的示例用显式调用形式（`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`），因为它们把卡片包进一个定尺寸容器里，而调用形式让辅助函数的返回类型一目了然。

## 编号、名字与标签

`number` 必填，是卡片大声喊出的东西：按约定是全舰队通用的、从 1 起算的屏幕编号，不过任何短标签都行。Rust 镜像把它当 `String` 收下，因为卡片只负责打印它——Vue 接受数字或字符串，两种都同样打印。`name` 是印在下面的稳定屏幕名（一个窗口标签、一个房间名、一个用户标题）；为空或缺失时那一行不渲染。

`label` 覆盖组合出的无障碍名称。不设时，卡片用编号、以及（存在时）名字组合出名称：本地化的 "Screen {number}" 或 "Screen {number}, {name}" 句子。想要不同措辞的宿主——词序不同的语言——应当传 `label`，而不是重设那句话的样式。

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

同一张卡片的三种形状：只有编号、编号加名字，以及组合句会把屏幕名说得很别扭时用的显式标签。中间那张卡片的名称行是让编号对站在机器前的人可读的东西；编号才是让它隔着房间可读的东西。

## 倒计时徽标与角落

`secondsLeft`（Vue）/ `seconds_left`（镜像）就是整个倒计时契约：大于零就把滚动数字徽标挂到角落，为零或缺失就完全隐藏它。停留时长本身没有 prop——卡片不持有定时器，它渲染的是状态那一半算出来的数字。这让卡片能在静态快照里使用，也让计时不必浏览器就能测。

`placement` 放置卡片：`bottom-left`（默认）、`bottom-right`、`top-left`、`top-right`。这个值是逻辑的而不是物理的，所以从右到左的语言会镜像左右那一对，而上下边留在原地；样式表对水平那一对用 `inset-inline-*`，对垂直那条用 `top` / `bottom`。Rust 侧 `countdown_key` 是仅镜像使用的 prop：它是共享翻转注册表的键身份，所以同一编号的再次闪烁从静止槽位开始数字，而不是从上次闪烁处往下动画。空值回退到只用编号。

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

四个角落里的两个，各剩两秒。每张卡片携带的 `data-placement` 属性正是样式表为角落几何所依据的，所以取值与可见位置不可能漂移。

## 按契约只做呈现，以及宿主的职责

卡片什么都不拥有：它画出交给它的编号、名字与秒数然后返回。让一次标识*感觉*像标识的一切——停留、计时、自动关闭、第二次请求时重启、把卡片压在窗口之上的图层——都属于状态那一半与宿主。这条分界正是同一张卡片能用在静态文档预览里、用在测试里、也用在活应用里而没有任何行为分支的原因。

**[D]** 镜像把倒计时过一遍 crate 自己的数字组件，因此用同样的方式命名它生成的 DOM；它无法复现的是 Vue 免费得到的重新挂载——这正是 `countdown_key` 存在的原因。无障碍标签从 `hikari-i18n` 的键（`components.hk.screenIdentify.label` / `labelNamed`）组合，做与 Vue 相同的 `{number}` / `{name}` 替换，而非空的 `label` 在两种实现里都胜出。

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

零秒卡片是保持打开的状态（请求里的 `duration_ms: 0`），徽标缺席是因为没有可倒数的停留；卡片一直留着直到宿主关掉它。两种实现渲染的正是这样。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**属性** — `ScreenIdentifyCard`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## 无障碍

- 卡片是 `role="status"`，由组合出的句子命名——"Screen 7" 或 "Screen 7, Studio left"——或由显式 `label` 命名。`role="status"` 是礼貌实时区域，所以编号在卡片出现时被宣告，而不只是在有东西获焦时。
- 倒计时徽标在 `aria-hidden` 的 span 里：它每秒都变，而宣告一个滴答的数字会埋掉唯一要紧的那条宣告。停留时长是被感受的，不是被读出来的。
- 卡片不暴露任何可获焦元素、也没有点击目标。需要它消失的用户依靠停留结束或宿主的 `dismissScreenIdentify`；卡片刻意没有可 Tab 过去的关闭按钮。
- 名字行是带标签区域里的普通文本，不是第二个名称——所以读屏听到的是一句话，而不是一个编号后面跟一段无标签碎片。
- 放置是逻辑的（感知 inline 起始），所以宣告的位置不随视觉角落镜像而变；把兄弟装饰摆在同一个角落的宿主应使用同一个逻辑值。

## 相关组件

- [ScreenIdentifyHost](./screen-identify.md) — 把这张卡片挂到环境 HUD 图层上、并持有停留、倒计时与触发通道的组件。
