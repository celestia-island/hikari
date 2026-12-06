---
title: 删除确认窗
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow 删除确认窗

- 确认面是一扇普通窗口（底下是 [HkModal](./modal.md)）——标题、主体、关闭；这道闸门不发明新的浮层；
- 确认控件是 [HkSerpentineUnlock](./serpentine-unlock.md)，以 `danger` 调性挂载，由它掌管轨道、抓手、键盘路径与回弹；
- 消息插槽是要填 [HkDeleteFact](./delete-fact.md) 标签的，每个关键事实一个，好让这次操作明确点名它的对象，而不是对着一团匿名的东西挥挥手。

- 任何删除类动作，只要代价要用别人的数据来衡量——一个工作区、一组仓库、一个带附件的账号——就用它。
- 这个插槽的 HOUSE RULE（内部规矩）是契约的一部分，不是风格建议：文案必须带上对象的名称（有逐语言别名时也带上）、它的所有者、它的大小或计数，以及挂在它上面的所有东西的名字——每一项都包在一个事实标签里。
- 只需要一个按钮的确认是 [HkConfirmDialog](./confirm-dialog.md)；这扇窗口要用户付出真实的动作注意力，这正是它只留给不可逆操作的原因。

## 导入

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` 仅 Vue 有：`packages/components/src` 里既没有 `delete_gate_window.rs` 也没有 `pub fn DeleteGateWindow`，所以本页的 Rust 一侧在这一批里没有对应物。这个组件是一层很薄的组合——它把 `HkModal` 套在 `HkSerpentineUnlock` 外面并转发消息插槽——所以需要同样闸门的 Rust 宿主，会用镜像的模态框配自己的确认控件来拼。

## 窗口与它的消息

`open` 是窗口的可见性（`v-model:open`），`title` 是窗口标题，默认插槽是消息区——窗口替它渲染外层包裹，所以标签放进去不需要知道任何类名。关闭窗口即放弃操作：`update:open` 变为 false，别的什么都不会发生。`confirm` 只发一次，发生在完整走过一遍、且在终点松开之后；父组件在那里执行真正的删除。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` 是确认者即将删除的东西（"this workspace"）：它既在闸门自己的提示行里、也在它的无障碍名称里点明这次走过的动作，所以要让它是一个能嵌进句子的名词短语。`grabHint` 是抓住抓手之前的指示，`trackingHint` 是拖动过程中的指示。

## 行走、调性与代价

`turns` 是拐角数的区间 `[min, max]`，闭区间；实际数量是在其中做一次带种子的抽取，并被吸附到可构造的奇数值——轨道最后一段是结构性的，所以偶数请求会被向下夹到边界，省略区间则保留默认的 `[3, 5]`。风险更高的删除要更多拐角，这是唯一能调节手势代价的旋钮。

`seed` 让轨道可复现。生产环境省略它，每次挂载都会生成一座新的随机迷宫；测试与设计评审传固定种子。删除 RPC 在飞时，`disabled` 把闸门关掉。轨道每次挂载只生成一次，所以重新打开同一扇窗口不会画出新迷宫——需要为第二个目标换一条新轨道的调用方，要重新挂载窗口（换 `key`），因为闸门组件自己的 `resetKey` 没有被这层包裹转发。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## 事件与父组件的职责

窗口上报三件事：`update:open`（窗口请求关闭）、`confirm`（行走完成）与 `cancel(progress)`（提前松开，携带抓手沿轨道走了多远，`0..1`；父组件可以记录它，也可以忽略）。父组件在 `confirm` 上的职责就是删除本身——删除运行期间闸门保持忙碌，这正是 `disabled` 的用途。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

上面的 `onConfirm` 会翻转 `disabled`，从而冻结闸门——删除运行期间，第二次按下不会重新武装轨道。要用新目标重新打开窗口的父组件，也应改变目标的身份，因为轨道本身只会被 `seed` 或重新挂载重新播种。

**仅 Vue。** 本页每个示例都只有 TSX，原因见「导入」一节：这个组合没有 Rust 孪生。Rust 页面通过挂载镜像的模态框配自己的确认面来得到同样的形态，并链到 [SerpentineUnlock](./serpentine-unlock.md) 了解轨道自身的契约。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## 无障碍

- 这扇窗口是普通的模态面：一个 `h1` 标题、消息插槽，以及一条关闭路径。Escape 与浮层遵循模态框自己的可关闭规则，所以闸门继承家族的关闭契约，而不是另发明一套。
- 闸门本身是一个由 `label` 命名的 `role="group"`——读屏用户会听到 "this workspace, group"，然后是提示行；提示行是 `aria-live="polite"`，会随尝试的进展而变化。
- 闸门可获焦（启用时 `tabindex="0"`，`disabled` 时 `-1`），并有完整的键盘路径：按住 `Space` 抓取，方向键操纵，在终点按 `Enter`，`Escape` 取消。因此闸门不是纯指针控件。
- 父组件在行走完成后执行动作期间，闸门带 `aria-busy`，它的提示行显示转圈而不是成功标记——闸门无法知道删除是否成功，那里的对勾会宣称一个它并不拥有的完成。
- 事实标签是带标签与取值的普通 span；它们在消息里读作文本，所以围绕它们的句子结构由父组件来写（"Deleting … created by …"）。

## 相关组件

- [SerpentineUnlock](./serpentine-unlock.md) — 这扇窗口作为唯一确认路径挂载的蓄意动作控件。
