---
title: TransitionContainer 过渡容器
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer 过渡容器

`HkTransitionContainer` 是键控的**形变**容器：绑定的键一变，旧内容淡出，容器自身的宽度和 / 或高度动画到进场内容的自然尺寸，然后新内容淡入。它内部的溶解是 [Crossfade](./crossfade.md)——本组件包住那个舞台，并在它周围加上测量出来的尺寸变化与编排。

- 当这次交换既改变**内容**又改变**盒子**时用它：面板高度不同的标签页、在多个模式之间切换的编辑器、状态在一行与三行之间交替的卡片。对于盒子不变的交换，纯溶解就够了，代价也更低。
- `swapKey` 是台上内容的身份，这同一份契约归 [Crossfade](./crossfade.md) 所有：同一个值什么都不交换。
- 它自己从不碰滚动器。每次落定的交换都以 `{ key, previous, durationMs }` 发出 `swap`，宿主把它转给滚动容器自己的 `scrollTo`，于是滚动条随之适配，光标或锚点滑行过去，而不是瞬移。

## 导入

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` 是普通函数 `TransitionContainer(TransitionContainerProps { … })`；在 `rsx!` 里每个 prop 都可以省略，Vue 形态的默认插槽是必填的 `children` 字段。`swap_key` 在 Vue 侧被声明为 `required`，在 Rust 里默认为空字符串——在那里空键是一个合法的「台上什么都没有」状态，所以镜像不强制它。`MorphAxis` 与 `CrossfadePhase` 住在 `hikari_components` 里（不在 prelude 里），但在 `rsx!` 里写出的枚举值不需要导入。

## 形变与它的编排

内层舞台上的 ResizeObserver 把测量结果灌进容器的内联宽 / 高；对这两个属性的 CSS 过渡负责实际形变——在别的线程上，且可取消。当观测器不可用时（较旧的 webview、SSR、测试 DOM），容器降级为普通的自动尺寸：一次没有形变的溶解，而不是一个坏掉的布局。

编排只是一个决定：当进场内容需要的盒子与出场内容不同时，**进场**一侧被推迟一个溶解拍，并用一像素的 epsilon，使亚像素的噪声换不来一拍。变高时，盒子边长、旧内容淡出，新内容在盒子到位后淡入；变矮时，旧内容先在完整的旧高度上淡出，盒子之后再塌缩；盒子相同，则保留普通的同步溶解。测量为空（没有布局：什么都读成零）读作「同一个盒子」，所以编排降级为溶解，而不是降级成一次坏掉的溶解。实现出来的规则在 Vue 里是 `resolveEnterDelay`，在 Rust 里是 `transition_container_resolve_enter_delay`。

`axis` 选哪些轴形变——`height`（默认）、水平形变用 `width`、自由浮动的卡片用 `both`——`tag` 定宿主元素。

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**快照是静止的一帧：形变不在其中。** Rust 围栏把容器钉在形变中途——`transition-property:height`、`transition-duration:300ms` 以及内联携带的固定高度——而那个被钉住的盒子，恰恰就是 ResizeObserver 在从旧尺寸走向新尺寸途中会写下的值。快照里没有任何东西在动；补间发生在宿主运行时把这次样式变化套用到一份活的布局上之时。

## 测量出来的跨度归宿主所有（Rust）

Vue 自己测量、自己调度：它在 `watch(swapKey)` 里钉住出场尺寸，在 flush 之后测量进场的那一代，设置一个落定定时器并释放钉住。tairitsu 没有 DOM 生命周期钩子，所以镜像把测量作为 **prop**、把决定作为 **纯函数** 交给宿主调用：

- `pinned_width` / `pinned_height`——要钉住的盒子，只在 `axis` 正在形变的轴上应用（另一轴保持 auto），形变落定时清除。
- `enter_delay`——这一次交换**解析后**的保持时长，也就是 `transition_container_resolve_enter_delay` 返回的任何值；它被写作 `--hk-crossfade-enter-delay` 并转发给内层舞台。
- `reduced_motion` / `animations_off`——宿主掌握的事实。形变跑在内联的 `transition-duration` 上，任何样式表媒体查询都覆盖不了它，所以这个闸必须住在组件里：任一事实为真都把时长归零。Vue 自己按每次交换读取同样这两个事实。
- `phase`——内层交叉淡入的受控状态，于是溶解类严格按照 [Crossfade](./crossfade.md) 所记录的那样跟随宿主的时钟。
- `previous` / `previous_key`——冻结的出场那一代，原因与溶解里相同。

落定的算术也被钉住了：`transition_container_settle_delay_ms` 是 Vue 的 `max(choreoEndsAt - now, 0) + 40`（那 40ms 的余量），`transition_container_choreo_ms` 是形变加上被推迟的进场，`transition_container_swap_payload` 构建 Vue `swap` 事件所携带的 `TransitionContainerSwap`。镜像什么都不发——没有定时器就没有事件；宿主自己的落定才是触发器，载荷也由它自己构建。

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both` 写出 `transition-property:width, height`，`enter_delay: 300.0` 是盒子变化时宿主本会从决定函数拿到的解析后保持时长——这一静止帧就是盒子被钉住、两代都在舞台的格子里、进场的那一代被保持在一拍透明度的那个时刻。`phase: CrossfadePhase::Entering` 正是把溶解类放进被钉住的盒子里的东西，所以同一帧静止也显示出每一代正被往哪个方向带。Vue 事件里的 `durationMs` 是**整段**编排，含被推迟的进场，那也正是滚动滑行应当覆盖的跨度。

## 减少动效，以及镜像留给样式表的东西

减少动效的闸住在组件里而不是样式表里，因为内联时长会压过媒体查询。在 `prefers-reduced-motion: reduce` 或宿主的 `html[data-css-animations="0"]` 开关下，形变时长是零——盒子瞬间变化——而溶解那一侧仍由 [Crossfade](./crossfade.md) 自己的媒体查询处理。`duration` 默认是家族的常规 300ms，与家族的 `--duration-normal` 令牌一致。

移植宿主时有一处不对称要记住：**保持属性住在哪里**。Vue 在它的宿主上设置 `--hk-crossfade-enter-delay`，且必须在每次交换之后重置为 `0ms`，否则插槽里嵌套的交叉淡入会继承一拍陈旧的保持。镜像也把属性放在它的宿主上，但会把**同一个解析值**传进内层交叉淡入的 `enter_delay`，内层根上重新声明它——所以继承来的属性与 prop 永远不可能彼此不一致。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**属性** — `TransitionContainer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## 无障碍

- 离场的那一代是惰性的（`inert` + `aria-hidden`），与它所包裹的溶解里完全一样：屏幕阅读器永远不会走过一份过期的面板副本，Tab 也永远不会落进其中。
- 离场拷贝内部的焦点会在那个标记落地时丢失。请在改 `swapKey` **之前**把焦点移进进场内容，并把 `swap` 事件当作「新的盒子就是最终的盒子」，而不是「现在去播报」。
- 容器自己不播报任何东西：没有实时区域，没有读者会念出来的状态属性。尺寸变化纯属视觉。
- 在减少动效下，盒子在一帧内变化，交叉淡入被缩短而不是移除——内容永远不会在等动画时不可见。
- 宿主元素默认是普通的 `<div>`，没有角色也没有名字；Tab 停靠点是插槽自己的控件。

## 相关组件

- [Crossfade](./crossfade.md)——本容器包裹的舞台；溶解与停滞看门狗属于那个组件，不属于这个。
- [DirectionalSwap](./directional-swap.md)——同样的单格堆叠加一段带方向的位移，用于变化的方向比尺寸更重要的时候。
- [ListTransition](./list-transition.md)——键控列表的兄弟：许多行进出，而不是一个盒子形变。
- [PaneHolder](./pane-holder.md)——面板必须保持挂载、而不是被交换并重新测量的时候。
