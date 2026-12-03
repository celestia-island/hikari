---
title: DirectionalSwap 定向切换
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap 定向切换

`HkDirectionalSwap` 是带方向感的内容交替：面板从一条边滑入，同时朝另一条边交叉淡出，于是这段动效说明了读者是**前进**还是**后退**。它是步骤流、向导、引导式轮播以及「源码 / 预览」切换所用的词汇。

- 当这次交换带*方向*时用它。如果内容变化没有方向，[Crossfade](./crossfade.md) 才是正确的原语——而且是有意如此：它的契约是「纯透明度，从不是变换」，每一个现有消费者都依赖这一点，所以位移住在这个第二个组件里，而不是那个组件上的一个 prop 里。
- 与溶解一样，它把两代内容叠进同一个网格单元，所以整个交替期间这个单元都保持**较高**那一代的高度，表面永远不会在动画中途塌缩。高度不同的面板之间的交换，仍然会在交换开始和结束的那一帧跳变；选择加入的 `animateHeight` 就是对策，下面会讲。
- 这个组件是**仅 Vue 的**：`packages/components/src` 不发布 `DirectionalSwap`，所以 Rust 宿主没有它的镜像。最接近的 Rust 方案是 [Crossfade](./crossfade.md) 里的溶解，与 [TransitionContainer](./transition-container.md) 里测量过的形变。

## 导入

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` 是组件；`resolveSwapDirection` 与 `SwapDirection` 是它旁边的具名导出。`resolveSwapDirection(order, previous, next)` 把宿主自己的顺序翻成 `"forward"` / `"back"`：比较两个键在 `order` 里的位置，只有当下一个位置更靠前时才回退。两侧任一侧的位置未知都判为**前进**，所以一次不是步骤的交换（一次标签切换、一次模式翻转）仍得到一个一致且可重复的方向，而不是在两个方向之间闪烁。

## 方向、轴向与位移

`direction` 是数据，而不是宿主必须记住的类：前进从末端边进场、经起始边离场，后退镜像它，而这个选择以 `data-direction` 落到宿主根上。`axis`（默认 `horizontal`，纵向堆叠的表面用 `vertical`）以 `data-axis` 落上去，几何归样式表所有——不是组件：每个轴一套规则，所以水平与垂直共用同一对自定义属性。

RTL 又把水平词汇镜像回去：在 `[dir="rtl"]` 下，前进在屏幕上朝另一个方向行进，这正是「读者前进了」在从右到左布局里的含义。

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` 是交替时长（毫秒，家族默认 300），`travel` 是距离（像素，默认 24——有意取得小：一次位置变化，而不是一次翻页）。两者都作为内联自定义属性（`--hk-swap-duration`、`--hk-swap-travel`）写到宿主上，样式表的规则与高度补间正是靠它读同一个时钟。上面第二次交换展示了 `axis="vertical"` 与 `travel={12}`：另一个轴上的 `back` 交换、更短的位移；方向与轴向属性就是预览里作为数据展示的部分，而位移本身是一段预览无法定格的动画。

## 高度、选择加入的高度补间，以及交换事件

网格保证了一件事，而这个保证是有代价的：整个交替期间单元都保持**较高**那一代，所以高度不同的面板之间的交换会跳变——交换一开始就变高，结束那一帧又变矮。`animateHeight`（选择加入，默认关闭）恰好软化这一点：包装在进场拷贝插入之前的高度上被冻结，在与位移相同的时长和缓动下补间到进场那一代的**自身**高度，然后在进场落定且不再有离场拷贝残留之后释放回 `auto`。

这段补间对宿主假定两条契约：宿主不在 `.hk-dswap-item` 上钉 `height` / `min-height`（读取会还原条目的拉伸，钉住就击穿了它——要给面板定尺寸，请给条目的子元素定），并且宿主是 border-box、自己没有内边距或边框（读取的是 `getBoundingClientRect` 的数字，写进 `height`）。机制是夹住两次写入的强制布局三明治，**全程没有任何动画帧**——帧门控的目标写入在后台标签页里会饿死。

`swap` 在交替落定时触发一次，载荷是 `{ key, previous, direction }`，好让宿主把同一套词汇交给它的滚动容器与焦点管理。

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

这个例子有意把方向留在宿主侧——那就是契约——做法是记着当前键旁边的前一个键，并把两者交给 `resolveSwapDirection`；落定的那一行展示 `swap` 载荷携带什么。**本页的两个例子都没有 Rust 围栏**，也不可能有时：`packages/components/src` 不发布 `DirectionalSwap`，所以没有 Rust 形态可渲染，也没有静止帧可画——Rust 一栏对这个组件仅有的答案，是 [Crossfade](./crossfade.md) 里的溶解与 [TransitionContainer](./transition-container.md) 里的形变；快照只渲染标记、不运行过渡，这里连可供渲染的那一帧都不存在。

## 离场拷贝是死内容，而减少动效保留淡出

出场的那份拷贝在交替期间被标上 `inert` + `aria-hidden`（如果离场被取消就还原），所以一个冻结的面板副本永远不会被 Tab 或屏幕阅读器的虚拟光标触达，样式表还会让它对鼠标 `pointer-events: none`。样式表还保留了网格无法表达的那件事——`overflow: clip`——于是比收缩中的盒子更高的面板会从里面滑出去，而不是溢出。

在 `prefers-reduced-motion: reduce` 下保留淡出、去掉位移：组件为这次交换把 `--hk-swap-travel` 归零，媒体查询把两条 `transform` 规则都设成 `none`，高度补间整段跳过（零时长是「跳变」偏好，而不是坏掉的补间）。读取是**每次交换**做的，所以会话中途改过的系统设置会在下一次交替时生效。宿主全局的 `html[data-css-animations="0"]` 开关行为相同。

Vue 的 rAF 门控 `<Transition>` 会像它围绕 [Crossfade](./crossfade.md) 那样卡住，所以这个组件带同样形状的停滞看门狗：窗口在离场条目仍冻结的情况下到期之后，条目被清扫、显式高度（如果补间已备好）被释放、包装被丢弃，此后键就同步生效。`disabled` 是那个逃生口的手动版本。更快的一次后续交换会打断正在运行的补间，而不是重启它：补间停在其中间状态上保持就绪，下一次交替从那里重新冻结，所以看不到跳变。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## 无障碍

- 这次交替不被任何东西播报：读者到达的是进场面板的内容，但没有实时区域触发、也没有名字变化。如果读者必须知道「你到了第三步」，就在面板自己的标题或宿主的状态行里说出来。
- 焦点**不会**替你移动，而离场拷贝是惰性的，所以聚焦在正在离场那个面板里的控件，会在属性落地的那一刻失去焦点。请在改 `swapKey` 之前把焦点移进进场面板；`swap` 事件是交替落定的时刻，而不是焦点该移动的时刻。
- 减少动效去掉平移但保留淡出，因为平移正是对动效敏感的读者要求免掉的那部分，而淡出仍然携带状态变化。高度补间在同一偏好下也被跳过：在那里，跳变**就是**减少动效的契约。
- 宿主元素以数据形式携带 `data-direction` / `data-axis`。没有任何东西依赖它们来表达含义；它们是样式钩子，不是可访问的描述。
- `disabled` 渲染一个没有过渡类的裸条目，于是交换是同步的，永远没有内容停在透明度 0 上等一段不会跑的动画。

## 相关组件

- [Crossfade](./crossfade.md)——不带位移的同位置溶解，也是本组件几何的 Rust 镜像对应物。
- [TransitionContainer](./transition-container.md)——测量过的盒子形变，用于交换改变的是容器尺寸、而不只是内容的时候。
- [ListTransition](./list-transition.md)——键控列表的兄弟，面向行而不是一个面板。
- [PaneHolder](./pane-holder.md)——用于在另一个在屏时仍必须保持挂载的面板，这个键控交换做不到。
