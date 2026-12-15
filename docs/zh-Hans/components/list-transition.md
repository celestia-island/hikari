---
title: 列表过渡
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition 列表过渡

`HkListTransition` 是键控列表的编排：行淡入并缩放进场，移除时收起它们占据的空间，让同辈们滑向新的位置。它是本库中「列表条目变了」的基座容器——行、卡片、瀑布流都经由它跑自己的新增 / 移除 / 重排，而不是手写一段补间，于是这套编排、动画上报以及减少动效下的收拢都只写一次。

- 围绕你渲染的任何键控列表用它：给每一行一个稳定的键，把列表包起来，新增 / 移除 / 移动就免费得到家族动效。应当静默出现的批量渲染列表保持 `appear` 关闭，而这是默认值。
- 它是 [Crossfade](./crossfade.md) 的列表兄弟：那个在原地交换**一代**内容，这个同时动画**许多行**，并且还掌管它们让出的空间。
- 需要保持实例存活的单个面板用 [PaneHolder](./pane-holder.md)；盒子会变的一次内容交换用 [TransitionContainer](./transition-container.md)。

## 导入

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` 是普通函数 `ListTransition(ListTransitionProps { … })`；在 `rsx!` 里每个 prop 都可以省略——空的 `items` 和没有 `leaving` 行是一个合法的空列表，它不渲染任何行，也不会 panic。Vue 形态把行作为带键的默认插槽子节点；镜像把它们作为 `ListTransitionItem { key, content }` 的 `items` 向量，外加一个 `leaving` 向量，装宿主仍持有的那些行。

## 变体、时长与移动轨道

五个进 / 出场变体，在 DOM 里都命名为 `hk-list-{variant}`：

- `pop`（默认）、`slide`、`fade`——标准的进 / 出场淡变；离场的行被抬出流（`position: absolute`），所以空间立即收缩。
- `grow`——带一拍错峰的缩放进场；离场原地收拢，同辈在它之后合拢空隙。
- `reveal`——感知高度的挤压：进场的行从自身高度的 80% 展开，离场的行缩回去，所以容器自身的高度也在动。
- `surface`——窗口编排：行上升 10px，同时从 97% 缩放落定并淡入，离场时再沉回去；同辈滑进腾出的空间。

三个自定义属性携带时钟：移动（FLIP）轨道跑 `--hk-list-duration`（0.3s），进场与离场轨道各跑它的一半（0.15s），并且与移动**同时**开始——旧行在缩小离场时，它的邻居已经在滑行，谁都不等谁。宿主用 `duration` / `enterDuration` / `leaveDuration`（CSS 时间，作为三个属性发布在宿主元素上）按实例覆盖，或者因为自定义属性会继承，在任意祖先上设置这三个属性。

`move` 让同辈们选择加入 FLIP 那一趟；关掉时，宿主元素反而带 `hk-list-move-disabled`。仅 Vue：Rust 镜像仍会写那个类（它叫 `move_enabled` prop），但 tairitsu 打补丁时不跑 FLIP，所以那边无论哪种都滑不起来。

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**快照是静止的一帧；编排不在其中。** Rust 卡片画的是一个批次：`items` 顺序里的三条活动行，外加一条拖在它们后面的保留幽灵。相位是默认的 `Idle`，所以没有行带过渡类，幽灵就只是尾部多出来的一行——一个已经落定的批次的画面。每一个会让它动起来的步骤（行停在 `-enter-from`、同辈们 FLIP、幽灵缩小离场）都由宿主运行时驱动，而快照只渲染标记，不运行其中任何一个。

## 受控批次（Rust）对照 TransitionGroup（Vue）

Vue 的 `TransitionGroup` 通过逐子钩子跑这个批次：`beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` 对同一个上报过渡窗口做引用计数，而 `beforeLeave` 正是把离场的行钉在它打补丁前的几何上的地方，好让绝对定位的幽灵精确停在用户最后看到的位置。tairitsu 没有过渡钩子，所以镜像把这个批次变成一个**受控的 `phase`**：

- `enter`——批次刚被设置：进场行在 `*-enter-from`，离场行在 `*-leave-from`。
- `entering`——运行中：进场行在 `*-enter-to`，离场行在 `*-leave-to`。
- `leaving`——尾部：活动行已落定，只有出场的行还在动。
- `idle`——没有东西在飞：完全没有类。

`list_transition_row_classes` 是完整的类表；`list_transition_name` 在 `disabled` 时给出 `hk-list-none`（此时相位映射不变，只是前缀换了）；`list_transition_ghost_keys` 是保留规则——回到 `items` 里的键永远不会被做成幽灵，重复的键会合并，空键永远不会给行定键；`list_transition_uses_absolute_leave` 是那些离场规则需要宿主几何钉住的那组变体，`list_transition_enter_ms` 是一个变体需要的预算——这也正是每个变体都留在 320ms 上报窗口之内的原因。

有两处结构性差异，即使在一帧静止里也看得见：镜像**把每一行包进一个普通的 `div`，它的类表就是 `list_transition_row_classes()` 返回的相位类**——`hk-list-{variant}-enter-active` 配 `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`，或 `hk-list-{variant}-leave-active` 配 `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`，`disabled` 时前缀换成 `hk-list-none`——并带着补丁键与 `data-list-key`，因为 tairitsu 无法把类注入调用者提供的元素；布局对额外盒子敏感的宿主可以通过 `[data-list-key]` 选中自己的行，或给行内容自己加样式。已经落定的（`Idle`）行不带任何类，也没有第二个固定包装类：`.hk-list-item` 那个盒子曾由已退役的 markdown 样式表绘制，如今这棵树里既无发射者也无规则。另外镜像有五个变体，而不是六个：Vue 的 `surface` 变体（窗口编排）没有对应物，所以 `ListTransitionVariant` 只提供 `pop` / `slide` / `fade` / `grow` / `reveal`，想要 surface 动效的 Rust 宿主得自己做，或者改用 Vue 组件。

行时长在 Rust 里是样式表的自定义属性，不是 prop，所以上报预算是常量 `LIST_TRANSITION_REPORT_MS`（320ms），而不是 Vue 那种按实例放宽。

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

那段围栏钉住的是更有意思的一帧：`phase: Entering` 给两条存活的行放上 `hk-list-slide-enter-to`，给保留的 `one` 放上 `hk-list-slide-leave-to`，它拖在批次后面——这正是幽灵正在离场、幸存者却已经落位的那一帧。`appear` 是仅 Vue 的：受控宿主通过从 `Enter` 开始来表达挂载时的进场，镜像干脆没有这个 prop。

## 减少动效，以及宿主欠的几何

样式表在 `prefers-reduced-motion: reduce` 下、以及宿主 `html[data-css-animations="0"]` 开关下禁用动效——列表恰恰是折叠或筛选可以一次移除十行的地方，而收拢绝不能变成一场放映，给一个明确要求不要的读者看。由于这个退出是写在样式表里的（不是内联时长），媒体查询在两种形态下都能到达它。

Rust 宿主欠镜像的唯一一件事是钉住：对于那些离场规则会把行抬出流的变体（`pop` / `slide` / `fade` / `grow`），幽灵是相对宿主的 padding box 定位的，而一个收缩贴合内容的宿主会在幽灵离开流的那一刻重新贴合它的原点。Vue 在 `beforeLeave` 里把行钉在它打补丁前的几何上，并在同一趟补丁里补偿；镜像把这次测量留给宿主——`list_transition_uses_absolute_leave` 指出需要它的那类变体，保留行的尺寸与位置由宿主自己定。

动画上报在两种形态下都跨批次做引用计数：一批 N 行在共享轨道上设置 N 份声明，轨道一直保持就绪直到最后一行落定——所以必须在 CSS 工作之后仍活着的 JS 编排（行消失后重新定位一张表）不会被提前切断。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**属性** — `ListTransition`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## 无障碍

- 在 Vue 里垂死的行是死内容：离场的行在被抬出流之前先被设为 `inert`，所以它接不到点击，更重要的是接不到 Tab 焦点。光有 `pointer-events: none` 做不到这一点；一次落在离场中途的 Tab 会聚焦一个注定要消失的控件，并在它卸载时把焦点丢给 `body`。镜像无法替宿主把一行标成惰性（它的行是普通盒子）；把幽灵留在身边的宿主也应当这么做。
- 播报批次，而不是播报行：`TransitionGroup` 不添加实时区域，也不添加列表角色，镜像同样不加。如果行的出现或消失不是用户操作引起的（一次筛选、一次刷新），计数该放在宿主自己的状态行里。
- 键是身份，不是标签：动效跟随的是行的 `data-list-key`。给不同内容复用同一个键，会让被移动的行看起来像一次编辑；给同一行换键，会让它看起来像一次移除加一次插入。
- 在减少动效下，行只是出现和消失——是样式表自己的收拢，没有内联时长去覆盖它——所以永远没有内容被停在过渡中途。
- 宿主元素是一个没有角色的普通容器：列表语义（`ul` / `li`，或 ARIA 列表）由宿主提供，本组件既不添加也不移除它们。当这个列表在文档意义上就是一个列表时，传 `tag="ul"` 并用带键的 `<li>` 行。

## 相关组件

- [Crossfade](./crossfade.md)——一代内容在原地被交换；本组件的多行兄弟。
- [TransitionContainer](./transition-container.md)——一次内容交换，其盒子会形变，用于那个「列表」其实是一个单独面板的时候。
- [DirectionalSwap](./directional-swap.md)——带方向感的面板交替；仅 Vue，和本页其余 Vue 侧的差异一样。
- [PaneHolder](./pane-holder.md)——行不能被重建时的保持挂载替代方案。
