---
title: Timeline 时间线
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline 时间线

`HkTimeline` 是本设计系统的步骤条：一行（或一列）有序的步骤，每一步相对同一个当前键处于已完成、活动或待进行，由连接线相连，已完成步骤可选。它的指示器同时充当位置标记——走过的步骤画一个勾，其余画步骤序号。

- 它是**步骤**条，不是事件流：它展示在固定序列中的进度。Rust 镜像的模块注记说明了这一点：那里记着已退役的 `TimelineItem` 事件流外壳被这个步骤条表面所取代，而那张画日期事件列表的旧聚合页正是这个组件*不是*的那种形状。
- `HkTimeline` 也正是 `HkStepFlow` 所承载的页头，所以驱动一份互换正文的步骤条应当放在 [StepFlow](./step-flow.md) 上，而不是在这里手搓。crate 里另一个 `Stepper` 是另一种步骤条——它有自己的 `hk-step*` 类族、一对朴素的 `current` / `total`，没有逐步名字——它不是这个组件的第二个名字。
- 页头是摆在页面内容之上的；对于区域滚动时要保持可见的内容，钉驻契约是 [ScrollPin](./scroll-pin.md)。

## 导入

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 一侧是普通函数 `Timeline(TimelineProps { … })`。在 `rsx!` 里每个 prop 都可以省略；此时 `current_key` 默认空字符串，它匹配不到任何步骤，于是所有步骤都是待进行——与 Vue 里 `currentKey` 什么都不指时形状相同。

上面 TSX 导入的两行值得一说，因为它们并不对称。`HkTimeline` 从包根再导出，但步骤类型不是：barrel 只导出组件的 `default` 绑定，所以 `TimelineStep`（以及 `TimelineCollapse`）来自组件自己的模块路径 `@celestia-island/hikari/components/HkTimeline`，由包的 `./components/*` 子路径导出覆盖。根层的 `import type { TimelineStep } from "@celestia-island/hikari"` 会让 `vue-tsc` 报 `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`

## 由当前键得出的状态

每个状态都只由 `current_key` 推导：它之前的步骤为 `completed`，指示器里画一个勾；它所在的为 `active`，带 `aria-current="step"`；它之后的为 `pending`，画它们从 1 开始的序号。只有最后一步被标为 `data-last`，其余每一步之后都带一条连接线。

`orientation` 把同一个步骤条变成一列——`horizontal`（默认）或 `vertical`——连接线随轴改变。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## 可点击的步骤

开启 `clickable` 后，未禁用的已完成步骤会变成可操作：它取得 `data-clickable`、`role="button"` 与 `tabindex="0"`，在被点击或按下 Enter / 空格时报告自己的键。别的步骤都不监听——活动步骤和待进行步骤完全没有处理器，所以步骤条只能往回走到用户已经做过的工作。在不可点击的步骤条里没有任何步骤可操作，因此它根本不增加 Tab 停靠点。

`disabled` 让某一步留在这条路径之外却又不隐藏它：下面的示例里有一个尚不该进入的 `Archive` 步骤，所以它在流程里可读，但不可点。Rust 那一半是同一条步骤条，只是面向键盘的属性都在，因为快照永远不触发处理器。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## 紧凑窗口，以及两种形态的差异

`collapse` 决定这一行放不进宿主时步骤条怎么办：`always` 渲染紧凑窗口形态（上一步、当前步与下一步作为三个固定格，仍在隐藏步骤的一侧，连接叠层淡出），`never` 永远渲染整行，`auto` 先测量。窗口只在步骤多过它能显示的数量时才有意义——三步的时间线本身就是它自己的窗口，无论 `collapse` 说什么都保持全量模式。

**[D]** `auto` 是两种形态唯一无法共享的那一列。Vue 用离屏的 `max-content` 克隆在 `ResizeObserver` 下测量这一行的自然宽度，再次展开前有 16px 的迟滞。Rust 镜像什么都不测：`collapsed` 是宿主报告的**受控 prop**，所以 `auto` 只有在宿主这么说之后才启用窗口。**[D]** `nav_dir`（紧凑窗口擦入的方向）同样是 prop 而不是索引历史；`None` 让 `data-dir` 缺席，于是首次渲染时什么都不动——正是 Vue 的契约。**[D]** `TimelineStep::icon` 在两个类型上都存在，但两个渲染器都从不渲染它；它只为类型对齐而存在。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"` 是窗口的可移植形态：它不需要测量，所以两个示例在宿主不报告 `collapsed` 的情况下也一致。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `select` | `string` |

### Rust

**属性** — `Timeline`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## 无障碍

- 活动步骤带 `aria-current="step"`，屏幕阅读器用户靠它把自己放进流程里，而不必读每一段标签。
- 指示器是 `aria-hidden="true"`，里面的序号或勾是装饰；步骤的可访问名就是它的标签文字，所以请按步骤是什么来命名，而不是按它的位置。
- 在可点击的步骤条里，已完成的步骤取得 `role="button"`、`tabindex="0"` 与 Enter / 空格处理；不可选择的步骤不在 Tab 顺序里，所以纯信息性的步骤条根本不增加键盘停靠点。
- `disabled` 的步骤留在列表里且保持可读：它是惰性的，不是隐藏的，所以流程的形状在遇到闸门时依然完整。
- 在紧凑窗口里，连接叠层是 `aria-hidden="true"`；三个格仍带相同的状态和相同的 `aria-current` 标记，所以精简视图不丢语义——只是省掉了不在屏幕上的步骤。

## 相关组件

- [HkStepFlow](./step-flow.md)——把这条步骤条当作在步骤间互换正文的页头。
- [Stepper](./stepper.md)——crate 里另一种步骤条：一对 `current` / `total` 之上的编号方块，没有逐步名字，也没有选择。
- `HkCrossfade`——用于交换没有步骤模型视图的同位溶解。
- [ScrollPin](./scroll-pin.md)——把页头钉在滚动区域之上。
- [SectionCard](./section-card.md)——设置页上步骤条通常坐在其上的带标题面板。
