---
title: 蛇形解锁
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock 蛇形解锁

- 它**不是验证码**：服务端什么都不核对。它存在的意义是让一次破坏性动作付出足够的动作注意力，从而不可能由于意外或肌肉记忆发生。
- 在删除窗口里用它（[DeleteGateWindow](./delete-gate-window.md) 把它挂成唯一的确认控件）；只有当宿主自己拥有周围的确认流程时，才直接挂载它。
- 只需要一个决定的确认是 [HkConfirmDialog](./confirm-dialog.md)；这个控件的代价本身就是重点，所以它属于不可逆操作。

## 导入

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` 仅 Vue 有：`packages/components/src` 里既没有 `serpentine_unlock.rs` 也没有 `pub fn SerpentineUnlock`，所以本页的 Rust 一侧在这一批里没有对应物。三个字符串 prop 必填——`label`、`grabHint`、`trackingHint`；其余（`seed`、`turns`、`tone`、`disabled`、`resetKey`）是可选调校，而 `tone` 默认是 `"danger"`。

## 轨道与抓手

轨道每次挂载生成：一条三行折线，从左边界的垂直中线上开始，做 3–5 次带种子的 90° 拐角、水平与垂直腿严格交替，最后以一段水平腿回到右边界的中心线上。`turns` 是拐角数的区间 `[min, max]`；画出的数量是在其中带种子抽取并吸附到可构造的奇数值，所以偶数请求会向**下**夹，默认是 `[3, 5]`。

`seed` 让轨道可复现——生产环境省略它（每次挂载一座新迷宫就是预期行为），测试与设计评审传固定数字。`label` 点名即将发生的事（"this workspace"）；`grabHint` 是抓住抓手之前的指示，`trackingHint` 是行走过程中的指示。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` 默认是 `"danger"`（删除类强调），中性闸门用 `"default"`；修饰符类是 `hk-serpentine--danger`。轨道本身是 `aria-hidden` 下的一条朴素 SVG 折线，已走过的部分用 `stroke-dashoffset` 画出一层覆盖——视觉进展是装饰，被*宣告*的进展是提示行。

## 跟踪、松开与回弹

在静止抓手 24px 内的按下会抓住它；轨道别处的误点在先被忽略，所以一次手滑杀不死运行中的回弹。跟踪期间指针被投影到轨道上（最近点），进展就是投影后的弧长比例——轨道的弧比它的 x 跨度长，因为还有垂直腿，所以走到远边缘恰好落在 1。跟踪刻意宽容：距轨道 30px 内抓手跟随，之外抓手停在原地（一次触摸抖动不该毁掉这次行走），而且没有失败状态。

在 98% 或之后松开即确认；更早的松开发出 `cancel(progress)` 并让抓手弹回。在 `prefers-reduced-motion: reduce` 下弹簧塌成即时复位。`disabled` 让闸门惰性并把它移出 Tab 顺序；`resetKey` 让抓手弹回，并在外部取消之后清掉已确认状态。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

重新武装按钮是宿主自己的：它清掉 `disabled` 并递增 `resetKey`，这正是那个 prop 所服务的外部取消路径。闸门在每个指针与键盘入口处都读 `disabled`，所以删除运行期间翻转它的父组件是冻结闸门，而不是和它赛跑。

## 键盘路径

闸门可获焦，它的全部工作都能不用指针完成：聚焦它，按住 `Space` 抓住抓手，用方向键操纵——每次按下沿轨道前进二十分之一——松开，然后在终点按 `Enter`。`Escape` 按当前进展取消。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

上面 `tone="default"` 的闸门是中性变体——同样的行走，没有危险强调，这正是"转移所有权"这类后果可逆的动作该有的形状。

**仅 Vue。** 这个组件没有 Rust 孪生，所以本页每个示例都只有 TSX；承载它的删除窗口也没有 Rust 组合，需要蓄意闸门的 Rust 宿主会在镜像的模态框旁边自己造一个。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## 无障碍

- 闸门根是名为 `label` 的 `role="group"`，所以这个组宣告它即将做什么（"this workspace, group"），并包住这次行走。
- 它是一个 Tab 停靠点（启用时 `tabindex="0"`，`disabled` 时 `-1`），有完整的键盘路径——`Space` 抓取、方向键操纵、在终点 `Enter` 确认、`Escape` 取消——所以这个手势永远不是纯指针的。
- 提示行是 `aria-live="polite"`，按 20% 的档（0、20、40、60、80、100）上报进展，两个方向都重新计算：这次行走给读屏用户提供与视觉进度条给所有人提供的同样的路标。
- 轨道 SVG 与抓手是 `aria-hidden` 的装饰：折线的任何东西都不暴露，所以几何形状可以逐次挂载变化，而读屏永远不会遇到一个无意义的形状。
- 行走完成之后、父组件对它执行动作期间，闸门带 `aria-busy`，提示行显示转圈而不是成功标记——闸门不知道父组件的动作是否成功，对勾会宣称一个它并不拥有的完成。**源码缺陷：** 闸门根只在一个尝试被确认时渲染 `aria-busy="true"`——行走之前与期间的状态什么都不带，而这个属性从未与父组件真正拥有的忙碌阶段（提示行里的转圈）配对。因此删除运行期间，读屏听到的是移动的提示文本，而组上没有任何忙碌指示。
- `prefers-reduced-motion: reduce` 把回弹弹簧换成即时复位；闸门的行为不变，只是丢掉动效。

## 相关组件

- [DeleteGateWindow](./delete-gate-window.md) — 把这扇闸门以 `danger` 调性挂成唯一确认控件的确认窗口。
