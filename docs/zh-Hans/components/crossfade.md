---
title: Crossfade 交叉淡入
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade 交叉淡入

`HkCrossfade` 是同位置溶解：旧内容淡出、新内容在原地淡入。它渲染一个单格网格，每一代内容都占据同一格，于是两个版本在交替期间以同一几何叠在一起——它们之间没有空拍，也不会左右并排重排；尺寸跟随内容的宿主，在离场完成之前会一直和两者中较高的那个一样高。

- 只要某个键在命名「台上是什么」、而这次变化应当读作一次溶解，就用它：视图或模式切换、在多个屏幕之间走位的一张认证卡片、一个设置面板。改 `swapKey`，交换就跑；渲染同一个值，什么都不会发生。
- 这次交替是**纯透明度，从不是变换**。这是它的消费者所依赖的契约，所以它也正是 [DirectionalSwap](./directional-swap.md) 作为一个独立组件、而不是这里的一个 prop 存在的原因，也是尺寸会变的交换需要 [TransitionContainer](./transition-container.md) 的原因——那个组件包住本组件，并在它周围编排盒子的形变。
- 如果某个面板必须**保持挂载**、同时另一个在屏幕上（草稿存储、画布、套接字），那溶解就是错的工具：改用 [PaneHolder](./pane-holder.md)。

## 导入

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` 是普通函数 `Crossfade(CrossfadeProps { … })`；在 `rsx!` 里元素形态是 `Crossfade { … }`，每个 prop 都可以省略。Vue 形态的默认插槽在 Rust 里是必填的 `children` 字段，另外镜像还多一个 Vue 没有的字段——`previous`，那份冻结的出场内容——因为快照无法像 Vue 的 `<Transition>` 抓住自己的子节点那样抓住一棵子树。

## 溶解，以及快照能显示它的什么

一次交换是这样一个过程：某个条目身份（`swapKey`）在**没有 `mode`** 的默认模式 `<Transition>` 里被另一个替换掉——那处省略就是这个组件的全部：`out-in` 会在两代之间塞回一段退场的空白，`in-out` 则会叠出两份满不透明度的拷贝。条目包装是一个普通的 `div.hk-crossfade-item`，带着 `data-crossfade-key`；两侧都以 `--duration-normal` 和一条 ease-out 曲线运行，离场的那份拷贝还会在交替期间丢掉指针事件，并被标上 `inert` / `aria-hidden`。

`appear` 会溶解挂载时就已在场的那份条目；它默认关闭，因为首次绘制——一个外壳、一个被恢复的视图——永远不该有动画。`tag` 选取宿主元素（默认 `div`），在 Vue 里原样套用；镜像把空字符串回退成 `div`，这样坏掉的元素名永远不可能被渲染出来。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**快照是静止的一帧，溶解本身不在其中。** 上面的 Rust 围栏画出的是交替的某一个瞬间——两代都在格子里，冻结的那份在进场的那份下面——而把这两张定格从透明度 1 带到 0、从 0 带到 1 的动画，由宿主运行时驱动，永远不由快照驱动：快照只渲染标记，不运行过渡。`appear` 的挂载溶解以及下面描述的进场编排同样如此；Rust 一栏能钉住的，恰恰是某一相位下 DOM 里可观察到的内容。在上面那张卡片里，第一次交叉淡入的第二代被停在 `enter-from`（透明度 0），而保留的那份停在 `leave-from`；第二次交叉淡入走的是 `disabled` 路径：一个裸条目，没有幽灵。

## 受控相位（Rust）对照 Transition 钩子（Vue）

Vue 由它的 rAF 门控 `<Transition>` 引擎驱动这个组件：`beforeEnter` / `beforeLeave` 设置上报过渡窗口与交换停滞看门狗，`afterLeave` 让它们落定，离场的那份拷贝在离开途中被标为 inert。tairitsu 没有过渡钩子，所以镜像把这套生命周期变成一个**受控的 `phase` prop**，让宿主当那个时钟：

- `enter`——一次交换刚刚被设置：两代都停在各自的 `*-from` 状态。
- `entering`——并发溶解正在运行：进场的那份在 `*-enter-to`，保留的离场那份在 `*-leave-to`。
- `leaving`——交换的尾部：只有离场的那一代还在动。
- `idle`——没有东西在飞：完全没有过渡类。

镜像对这些状态的类表与 Vue 的 Transition 写出的那套 `hk-crossfade-*` 类相同，所以样式表不需要第二种方言。另外两个 prop 复现 Vue 自行走的路径：`suppressed` 是宿主的看门狗裁决（Vue 内部的 `suppress`），而 `disabled` / `suppressed` 都把进场的那一代渲染成**裸的**——没有过渡类、没有幽灵——那正是 Vue 的降级渲染路径。

**`previous` 由宿主驱动，这是本组件里最大的一处差异。** Vue 的 `<Transition>` 让旧的已渲染子树一直保持挂载，直到 `afterLeave`；镜像无法快照一棵子树，所以宿主把冻结的那一代作为 `previous`、连同 `previous_key` 一起传进来，并在离场落定时把两者都清掉。幽灵只在相位不是 `idle` 且两个键不同时才存在（翻回同一个键，或者前一个键为空 / 缺失，都不会留下任何东西）——并且由于缺失的 `previous` 元素仍然渲染一个**空盒子**，溶解的几何在一个只保留了键的宿主上也能存活。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

两张卡片都是同一个组件相隔一个状态的定格：第一张是一个落定的一代，第二张是一次交换的前一帧。Vue 侧的 `appear` 与 Rust 侧挂载时的 `phase: Idle` 是同一句陈述——「此刻在这里的内容不是靠动画进来的」。镜像完全没有 `appear`：受控宿主通过从 `Enter` 而不是 `Idle` 开始来表达一次挂载溶解，这也正是这个 prop 在它的表里缺席、而不是被忽略的原因。

## 进场编排与停滞看门狗

`enterDelay`（毫秒，默认 `0`）把**进场**一侧钉在透明度 0 一拍，之后它的淡入才开始，于是尺寸会变的交换可以先把旧内容淡出，等盒子就绪后再只把新内容淡入。所套用的延迟不是一条运行时样式：它以 `--hk-crossfade-enter-delay` 自定义属性挂在宿主上，样式表的进场规则在它的简写 `transition` 之后读取它。这个 prop 本身只**放宽组件自己的预算**——看门狗与上报过渡窗口——以覆盖最坏情况下的等待。真正驱动它的组件是 [TransitionContainer](./transition-container.md)。

安全故事的另一半是交换停滞看门狗：预算是 `450ms`（`CROSSFADE_WATCHDOG_MS`）加上非负的 `enterDelay`，这个额度高于一次健康溶解的任何完成时间。如果引擎卡住了（rAF 冻结，离场的条目永远无法卸载），清扫会剥掉那些冻结的类、移除陈旧条目，并切到同步渲染，直到下一次 `swapKey` 重新设置 Transition。

在移植一个宿主之前，有两处不对称值得知道：

- **延迟属性的设置方式不同。** Vue 从外部在**祖先**上设置 `--hk-crossfade-enter-delay`，并且必须在每次交换之后把它重置为 `0ms`，否则插槽里嵌套的交叉淡入会继承整整一段陈旧的等待。镜像在**它自己的根上、由 `enter_delay` 声明**这个属性——嵌套的交叉淡入于是限定自己的保持时长，只有宿主的外层值会通过继承到达它。
- **看门狗是数据，不是定时器。** 在 Rust 里，`crossfade_watchdog_budget_ms`、`crossfade_watchdog_should_remove`（冻结的离场类**且**条目键已不是当前活动键）与 `crossfade_retains_previous` 分别是预算、清扫判据与保留规则；运行它们的时钟归宿主所有。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` 把 `--hk-crossfade-enter-delay:300ms` 写到镜像自己的根上，并把它的预算放宽到 `750ms`——这一帧是**前一帧**：进场的内容已经在格子里，被 `-enter-from` 画成透明，等着这段保持时间到期。对非有限值的钳制是有意的：`NaN` / 无穷都读作没有保持，所以一个坏数字永远不可能把内容停在屏幕之外。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**属性** — `Crossfade`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 离场的那一代是死内容，被同时移出**制表顺序**与无障碍树：溶解期间带 `inert` 与 `aria-hidden="true"`。没有这一点，屏幕阅读器会在整个交换期间走一份过期的面板副本，而一次 Tab 键可能落进一份即将消失的拷贝里。
- **代价是焦点。** 聚焦在离场条目内部的控件，会在 `inert` 落地的那一刻被浏览器失焦——比卸载本会带来的早了整整一个 `--duration`。如果宿主交换的正是用户正在操作的一块区域，应当**先**移动焦点，再改 `swapKey`。
- **减少动效会保留溶解但缩短它**：在 `prefers-reduced-motion: reduce` 下，两条过渡规则都回退到 `--duration-fast`（0.15s）。淡入不携带位移，这正是保留而不是移除这次交替的原因。驱动全局 `html[data-css-animations="0"]` 开关的宿主会在自己的主题样式表里钉住每一条过渡；本组件不为此新增变体。
- 宿主元素默认是普通的 `<div>`，不带角色、不带名字、也没有实时语义——如果读者依赖听见「视图变了」，请自己播报。组件里没有任何东西可聚焦：Tab 停靠点完全属于插槽内容。
- `disabled` 与看门狗的 `suppressed` 路径渲染一个没有过渡类的裸条目，所以不存在任何「内容在等待动画时不可见」的状态。

## 相关组件

- [DirectionalSwap](./directional-swap.md)——同样的单格几何，外加一段带方向感的位移；仅 Vue。
- [TransitionContainer](./transition-container.md)——把这次溶解包进一次测量过的宽 / 高形变里，用于盒子会变的交换。
- [ListTransition](./list-transition.md)——键控列表的兄弟：行进场、离场并合拢空隙。
- [PhaseTransition](./phase-transition.md)——更早的「每状态一个插槽」式交换，带一个 `out-in` 拍与一段固定的淡入。
- [PaneHolder](./pane-holder.md)——面板必须保持挂载、而不是交换时的替代方案。
- [Glow](./glow.md) 与 [Background](./background.md)——仅 Rust 的环境效果：活在内容交换之外的动效。
