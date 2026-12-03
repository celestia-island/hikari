---
title: PhaseTransition 相位过渡
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition 相位过渡

`HkPhaseTransition` 是状态机式的交换：给它一个带 `type` 的 `state` 对象，它就在一个 `mode="out-in"` 的过渡里，渲染以该类型命名的插槽，键由类型加上状态的其余字段构成。它是「这个表面有命名的相位、每个相位有自己的标记」这件事的小巧而更早的原语——加载、空、错误、完成。

- 当相位已经是一组封闭的插槽、每个相位的标记各自独立书写时用它。这次变化是一次短淡入外加一段滑移（`out-in`：旧相位先离场，新相位才到达），一次只一个相位。
- 它与 [Crossfade](./crossfade.md) **不是**同一个工具。那个把两代内容留在同一格里、以纯透明度溶解；这个以插槽为键，跑的是淡入加 `translateY`，两者之间还有一拍退场。如果没有什么必须被裁切、而你不想要空拍，Crossfade 才是现代的选择。
- 它自己没有尺寸编排——盒子跟随相位自身的内容。盒子必须形变的交换是 [TransitionContainer](./transition-container.md)。

## 导入

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` 是普通函数 `PhaseTransition(PhaseTransitionProps { … })`；在 `rsx!` 里每个 prop 都可以省略——相位名与摘要默认为空字符串，`content` 也一样，此时它渲染一个包着空内容的包装。`phase_transition_key` 是构建过渡键的公开辅助函数，于是宿主可以在组件之外钉住同一套键派生。

## 相位、插槽与键

`state` 就是 `{ type, ... }`。组件查找名为 `state.type` 的插槽，并把整个状态作为它的参数渲染；插槽不存在时它渲染 `null`——没有包装，也没有错误。渲染出的内容被包进 `div.hk-phase-content`，包装的键是 `state.type` 加上其余字段的一段 JSON 摘要，所以相位切换会给这个节点换键，同一相位内部一个不相关字段的变化也会给它换键。

因为树是 `<Transition name="hk-phase" mode="out-in" appear>`，第一个相位在挂载时淡入（这里的 `appear` 是无条件的），一次变化先跑出场相位的离场、再跑进场相位的进场，而样式表的曲线是刻意不对称的：两个方向都很快（0.15s），`hk-phase-enter-from` 在 `translateY(8px)`，`hk-phase-leave-to` 在 `translateY(-8px)`。

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**快照是静止的一帧：淡入与滑移都不在其中。** Rust 卡片画进场相位在两拍之间的样子——`hk-phase-content` 包装存在、持有 `key`、承载相位自己的内容；那些 `hk-phase-*` 类以及它们之间的 `translateY` 属于一个正在执行过渡的运行时，而快照不执行任何过渡。按钮行在快照里是惰性的装饰，原因相同：快照永远不跑点击。

## Rust 镜像带走了什么、没带走什么

镜像是一次**适配**，它的文件头也是这么说的。有三处从构造上就不同：

- **没有具名插槽。** tairitsu rsx 没有插槽注册表，所以调用者把当前相位的内容作为 `content`（一个元素）传进来，而不是作为若干插槽中的一个。相位自己的名字仍得到一个 `phase` prop，因为它是键的一部分。
- **键的摘要是调用者的。** Vue 在内部计算 `type + JSON.stringify(entries)`。镜像没有运行时的 JSON 反射，所以宿主传入 `detail`——它自己对同样那些非 `type` 字段算出的摘要——镜像以 `phase + ":" + detail` 为键，当 `detail` 为空时只以 `phase` 为键。这就是 `phase_transition_key` 做的事，也是两种形态即使 DOM 相同、键却**并非逐字节相同**的原因。
- **没有过渡驱动器。** `tairitsu` 没有 `<Transition>` 机制，所以样式表的 `.hk-phase-enter-active` / `-leave-active` 类在 Rust 里没有自动的驱动器：键一变，包装就直接**重新挂载**，想要那段淡入的宿主必须自己套上这些类。CSS 仍在两种形态下都被编译并发布，所以即使行为不同，样式表是一致的。

这个组件在两种形态下也从不遮挡自己的内容：相位从构造上就是互斥的，所以没有堆叠、也没有死拷贝。这正是这个更早的原语比溶解家族**更简单**的那一处——代价是那一拍退场。

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

上面两张卡片正是键摘要的意义所在：同一个 `type`、不同的其他字段，于是是**两个不同的键**、两次独立的交替，而不是一个被悄悄编辑过的相位。Vue 的例子从另一侧展示了同一件事——`attempt` 字段是状态的一部分，所以每次失败都重新进入错误相位并重放它的淡入。在一帧静止里，两张 Rust 卡片看起来无法区分；差异由 `div.hk-phase-content` 里面的键承载，而不是由像素承载。

## 减少动效与样式表

样式表在 `prefers-reduced-motion: reduce` 下保留透明度交叉淡入、去掉两侧的 `translateY` 滑移，并把两条轨道缩短到 `--duration-fast`。宿主全局的 `html[data-css-animations="0"]` 开关由宿主自己的主题样式表处理，它会像钉住其他每一条过渡那样钉住这些过渡——那个媒体块是给从未接上该开关的宿主准备的。在 Rust 形态下，除非宿主自己套上这些类，否则什么都不跑，所以一个减少动效的 Rust 宿主只是没有动效地重新挂载。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**属性** — `PhaseTransition`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## 无障碍

- 相位互斥，交替是 `out-in`，所以任何时刻树里都不会有两个可到达的相位：没有要读的过期副本，也没有幽灵里的焦点陷阱。代价是离场与进场之间的那一拍，期间这块区域短暂为空。
- 什么都不播报。`div.hk-phase-content` 没有角色、也没有实时区域行为，所以从 `loading` 到 `error` 的相位变化对屏幕阅读器是不可见的，除非错误相位自己的标记带着这条消息、并且宿主在旁边放了实时区域。
- 焦点不被管理：聚焦在出场相位内部的控件会随它一起卸载，焦点落到 `body`。如果读者当时正在旧相位里操作，请先把焦点移进进场相位。
- **缺失的插槽什么都不渲染**——没有包装，也没有回退。在 Vue 里那是一块静默的空白区域，所以给你的状态机可能产生的每一个 `type` 都留一个插槽，或者确保未知相位是一块有意的空白。在 Rust 里没有可缺的插槽：`content` 就是宿主传的东西，省略不传也是同一块空白。
- 在减少动效下，交替是一次缩短的、没有平移的淡入；内容仍然改变状态，而仅靠重新挂载的 Rust 形态是瞬间变化的。

## 相关组件

- [Crossfade](./crossfade.md)——同位置、纯透明度的溶解，没有退场拍；本组件大多数用法上的现代替代。
- [TransitionContainer](./transition-container.md)——盒子被测量并形变的内容交换。
- [ListTransition](./list-transition.md)——键控行，用于那些「相位」其实是一个成员会变的列表的时候。
- [PaneHolder](./pane-holder.md)——相位必须保持挂载、而不是被交换的时候。
