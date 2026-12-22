---
title: 倒计时位
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit 倒计时位

`HkCountdownDigit` 是单个会滚动的倒计时格——`5s`、`4s`、`3s`——旧数字向上翻出，新数字从下方滑入。每次变化都会重建这一对翻转元素，于是两个关键帧都从 0% 重新开始，滚动读起来是一次「跳一下」，而不是一次重渲染。它是自足的：两个关键帧挂在组件自己的内联 `<style>` 上，所以在任何地方都能用，不必导入样式表。

- 它是一个**格**，不是一个时钟：完整的 `HH:MM:SS` 倒计时是一排这样的格，每个数字一格，各自由自己的值驱动。除最后一格外都传入 `unit={null}`，整排就会读作一个时长，而不是重复单位。
- 末尾的 `s` 单位按 0.75em、60% 不透明度绘制，让这一格读作时长而不与数字抢注意力。
- 需要精确读出剩余时间而不是「感觉」时，在旁边放一段纯文本读数——滚动只是宿主已经知道的那个数字上的装饰。

## 导入

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## 静止档位

这一格渲染 `String(value)`——整数、普通小数、`0`。下面的 Vue 示例是活的：它每秒从 5 往下数，每次变化都会滚动。Rust 围栏把同样的值渲染成一排静止画面，因为快照只截取一帧、装不下 0.3 秒的翻转动画；其中每一格展示的都是它静止时的数字。

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## 一次滚动的单帧

一帧是一对：翻出的旧片段（`hk-flip-out`，向上翻出）与翻入的新片段（`hk-flip-in`，绝对定位在 `1ch` 的窗口里、从下方翻入）。首次渲染把值与它自己配对，所以不会有动作；值变化时把上一个标签翻出、并让槽位的世代号加一；值不变则是空操作。Rust 镜像用这个世代号给槽位做 key，这正是 Vue 的 `:key` 自增经有 key 的子节点差分表达出的同一件事。

在 Rust 里，翻转记忆放在按线程的注册表里、以 `instance_key` 为键，因为镜像没有逐实例的组件状态——同一屏上的两个倒计时位必须用两个不同的 key。下面的 Vue 示例是活的（按下按钮改值，滚动会重新开始）；Rust 围栏用不同的 key 渲染该值，而门禁只渲染一次，所以它展示的是静止帧。

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**属性** — `CountdownDigit`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## 无障碍

- 这一格是文本 `span`：数字和 `s` 单位都会被读到，顺序如此。没有任何内容对辅助技术隐藏，也没有任何内容被声明为活动区域。
- 每秒跳动一次的倒计时如果包进活动区域，会把屏幕阅读器淹没。请播报**截止时间**（格子外的一句话）或一个粗粒度里程碑，让滚动的格子保持为静默的视觉反馈。
- 翻转只是动画；停掉动画的读者（`prefers-reduced-motion`）看到的仍然是静止数字，而这正是动画结束时的那个值。
- 镜像的翻转记忆会在线程生命周期内保留、没有卸载钩子，所以重新挂载的实例会复用它的槽位而不是从头开始。这对读者不可见，但这就是同一屏上两个格子不能共用 `instance_key` 的原因。

## 相关组件

- [HkDateTag](./date-tag.md) —— 按当前语言格式化的固定瞬间，而不是会变化的时长。
- [HkStatusPill](./status-pill.md) —— 服务状态比秒数更重要时，放在倒计时旁的紧凑读数。
- [HkSpinner](./spinner.md) —— 无从计数的等待指示器。
