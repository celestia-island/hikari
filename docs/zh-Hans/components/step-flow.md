---
title: StepFlow 步骤流
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow 步骤流

`HkStepFlow` 是多步表单或向导正文的容器：一个可选、绑定当前步骤的步骤页头，下面是按方向滑动、把一步内容换成下一步的舞台。页头本身就是 `HkTimeline` 步骤条，所以「我在哪一步」那一行和「回到那里去」的能力都来自应用其余部分所用的同一个组件，而不是另一个略有不同的版本。

- 只要页头——一条只读的进度行，或一条不带正文的可选择步骤条——请用 [HkTimeline](./timeline.md)。
- 两块完全不带步骤模型、只做交换的内容用 `HkCrossfade`；这个组件还会同时推导、编排并动画化页头。
- 碰巧带步骤的设置对话框组合这个组件，而不是重新实现那套互换；流程住在抽屉里时，设置类表面就是该去看的地方。

## 导入

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 一侧是普通函数 `StepFlow(StepFlowProps { … })`。每个 prop 在 Rust 侧都有默认值，因此 `rsx!` 里没有必填项——`steps` 与 `current_key` 只在 Vue 侧必填（这里是 `[]` 与 `""`）；`collapse` 默认 `auto`，而正文的编舞由宿主驱动（见最后一节）。

## 页头与舞台

`steps` 是按顺序排列的流程（`key`、`label`，以及可选的 `disabled`），`current_key` 点明正在舞台上的那一步。页头完全像 `HkTimeline` 那样从这一对推导每一步的状态：当前步之前的步骤为已完成，当前步为活动并带 `aria-current="step"`，其余为待进行。`timeline_clickable` 让已完成的步骤可选，并通过 `update:modelValue` 报告选中项——用户就是这样往回走到更早的一步。

`hide_timeline` 去掉页头、只留舞台，适用于步骤名写在别处的流程。`collapse` 原样转发给页头；注意页头只有在 `collapse` 为 `always` 时才会采用紧凑的三格窗口形态，因为 `auto` 需要一次测量，而这个流程并不做。

`direction` 驱动滑动：前进时新正文从前导一侧滑入，后退时从尾部一侧滑入。在 TSX 里组件从自己的索引历史推导它；在 Rust 镜像里它是你传进来的 prop——应当调用 `step_flow_direction_from_keys` 来推导。

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

TSX 那一半把这个流放在它所承载的裸 [HkTimeline](./timeline.md) 旁边——同样的三步、同样的当前键，所以流程渲染出的页头一眼可见就是应用其余部分所用的步骤条。Rust 那一半是停在第二步的流程，并设置了 `timeline_clickable`，让页头上已完成的步骤采用它的按钮契约；TSX 里旁边那条裸 `HkTimeline` 与流程画的是同一个页头。

## 互换：先滑动，再形变

步骤切换分两个先后窗口播放。在**滑动**窗口里，旧正文滑出、新正文滑入，两者都带着页头一起动，同时承载它的抽屉被要求保持高度冻结；在**形变**窗口里，旧节点被回收，抽屉拿到它的新高度，于是折叠（如果有）独自扫过。两个窗口分开是有意的：单一并发动画曾让手机 GPU 跟不上，并表现为整片区域的闪烁。

舞台的 `data-direction` 为 `forward` 或 `back`，正文的类负责把过渡摆好（滑动期间进入的正文上是 `hk-stepflow-enter-from`，离场的是 `hk-stepflow-leave-to`）。减少动态效果和没有样式表的宿主都立即落定，既没有滑动，也没有会再活一会儿的计时器。

**[D]** Rust 镜像是那套编舞的纯状态机，不保留 Vue 的任何计时器、测量或 ref。它把整个互换当作一个值接收：`swap`（`Some(StepFlowSwap::slide(leaving_key))` 打开滑动窗口，`settle()` 转入形变窗口，`None` 是空闲），离场正文由 `leaving_children` 渲染。作决定的辅助函数都已导出——`step_flow_begin_swap`、`step_flow_direction_from_keys`、`step_flow_bodies`、`step_flow_body_classes`——而 `step_flow_is_complete` / `step_flow_completed_count` 为宿主要画的任何完成提示回答「流程是否走完」。[D] `data-body-id` 在 Vue 是单调的挂载计数器，但镜像没有挂载标识，所以它携带的是正文的舞台序数（离场正文为 `0`，当前正文为 `1`）。**[D]** 带实测高度差的 `hk-stepflow-swap` 自定义事件在 Rust 没有对应物：测量和抽屉都归宿主。

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

Rust 那一半正处于滑动中途，因此在舞台上同时显示两段正文——离场的在前，带着 `hk-stepflow-leave-to`。TSX 那一半没有等价可传的 prop：Vue 自己挂载和退役它的两段正文，连同那些让窗口闭合的测量与计时器，所以它的舞台只会被看到静止状态。这也是本页没有互换交互演示的原因：值得展示的每个状态都是过渡中的一帧，而那正是 Rust 的 prop 所控制的。

## 粘性页头与宿主的分内事

`sticky_header` 把页头钉在滚动宿主的顶端，遵循滚动钉驻契约：页头取得 `hk-scroll-pin`、`data-side="top"`，以及 `bleed`（默认）或 `offset` 的 `data-strategy`。最近的滚动宿主声明了 `data-pad-cover` 时，Vue 会自行选 `offset`；**[D]** Rust 镜像把这个选择作为受控 prop `sticky_strategy` 接收。

**[D]** 滚动钉驻样式表本身在这一波没有镜像，所以 Rust 页头会发出标记，但除非宿主提供那一层，钉驻行为就是贴边的。**[D]** 焦点处理同样留在宿主：Vue 在第一个动画帧之前模糊离场正文中被聚焦的字段（被聚焦的输入框会让 Android 的自动填充面板在整个滑动过程中频闪），同时刻意把焦点留在触发这次切换的时间线步骤上，而这需要 `document.activeElement` 加上一次活的 DOM 遍历，镜像够不到。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `StepFlow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 无障碍

- 页头就是真正的 `HkTimeline`：活动步骤带 `aria-current="step"`，而设置 `timeline_clickable` 后，每个启用的步骤都是 `role="button"`、带 `tabindex="0"`，既响应点击也响应 Enter 与空格。尚未完成的步骤不进入 Tab 顺序，所以键盘路径只会走过用户可以回去的步骤。
- 步骤正文是普通 `<div>`，没有自己的地标。因为正文在切换时会重新挂载，若流程对辅助技术重要，请自行播报这次变化——页头的 `aria-current` 会移动，但没有任何东西自动播报「四步中的第二步」。
- 不要把流程做成按 Enter 提交的表单，除非那个 Enter 被限定在正文里：时间线的步骤是按钮，误按一次 Enter 会导航而不是提交。
- 一次互换会把焦点从正文里带走：Vue 在第一个动画帧之前模糊离场正文中被聚焦的字段，所以在步骤里打字的键盘用户一导航就丢了这个字段。把确认放在正文自己的按钮里，而不是依赖字段里的 Enter，并在流程继续时主动移动焦点（移到新步骤的第一个字段）。减少动态效果时滑动被去掉、互换立即落定，于是那次模糊成了过渡仅剩的东西。
- 正文被重新挂载的步骤是一棵全新的子树；如果你想用程序把焦点放回去，请在互换落定之后做，而不是在滑动期间。

## 相关组件

- [HkTimeline](./timeline.md)——本组件承载的页头，也是没有正文可换时的正确选择。
- `HkCrossfade`——两个视图交换而没有步骤模型时所用的同位溶解。
- [ScrollPin](./scroll-pin.md)——`sticky_header` 所遵循的留白契约。
- [SectionCard](./section-card.md)——步骤流通常坐在其上的带标题面板。
