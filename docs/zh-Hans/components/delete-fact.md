---
title: 删除关键事实
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact 删除关键事实

- 读者为了认出手上删除的目标所需的每一个事实用一个标签：名称（有别名时带上别名）、所有者、大小或计数，以及挂在它上面的资源名字。
- 标签刻意极小、也没有状态：它是一对 `<span>`，一段标签、一段取值，没有什么可获焦，也没有什么可关掉。
- 承载它的闸门是 [DeleteGateWindow](./delete-gate-window.md)；真正确认删除的控件是 [SerpentineUnlock](./serpentine-unlock.md)。

## 导入

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` 仅 Vue 有：`packages/components/src` 里既没有 `delete_fact.rs` 也没有 `pub fn DeleteFact`，所以本页的 Rust 一侧在这一批里没有对应物。两个 prop 都是必填字符串——`label` 是事实的名字（"Name"、"Owner"、"Repositories"），`value` 是那条事实的内容（"ml-lab"、"demiurge"、"7"）。

## 标签与取值

组件在自己的包裹里恰好渲染两个 span：`.hk-delete-fact-label` 放事实的名字，`.hk-delete-fact-value` 放取值。没有分隔符、没有图标、没有插槽——两者之间的视觉区隔是样式表的事，所以标签在消息中间仍然是一个两词短语，而不是它自己的卡片。

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

上面两个值都是普通字符串，这就是整个 prop 面：标签无法渲染标记、嵌套标签或链接。取值本身就是列表的事实（"ci-cache, datasets, checkpoints"）写成一个字符串，其余交给消息自己的措辞。

## 在闸门的消息里

标签真正的家是删除窗口的默认插槽。那扇窗口自己渲染消息包裹，所以标签直接放进去——不用管类名、不用管布局——每一个都成为用户去碰抓手之前读到的那句话的一部分。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## 一个事实一个标签

这条规矩正是让这个标签值一个组件的原因：删除闸门必须不留下任何匿名的东西。用户辨认目标所依据的别名、那个会注意到的所有者、能一眼核对的计数，以及随之而去的东西的名字——每个事实都有自己的标签，因为标签是眼睛能落上去的东西，而一段散文是眼睛在奔按钮的路上会跳过去的东西。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

第二段展示了这个标签在做它被造出来要做的事：标签坐在*一句话里面*，所以阅读顺序是句子的，不是表格的。**仅 Vue。** 这个组件没有 Rust 孪生，所以本页每个示例都只有 TSX；Rust 删除闸门把这些事实渲染成它自己确认控件旁边的普通 span。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## 无障碍

- 一个标签是包裹 `<span>` 里的两个普通 `<span>`：没有 role、没有 `aria-label`、没有可获焦部分，所以它在周围句子读起来就是它本来的文字——"Name ml-lab"。
- 因为标签与取值视觉上分开、却不作为一对被宣告，标签应是一个短名词（"Name"、"Owner"）而不是完整句子；读者听到的是两个词背靠背，而包裹什么也不告诉他。
- 标签里没有任何可交互的东西，所以它永远不会成为 Tab 停靠点，也不可能从它下方闸门的抓手上偷走按下。
- 标签不带仅靠颜色的信号：强调是字体上的，而标签/取值的区分在强制颜色模式下仍然存在，因为两者都仍是文本。
- 标签不是标题也不是地标——一个带若干事实的闸门仍然只有一套无障碍结构：窗口的标题与消息插槽。

## 相关组件

- [DeleteGateWindow](./delete-gate-window.md) — 这个标签存在的意义就是填满的确认窗口；它的消息插槽是这个标签唯一预期的家。
