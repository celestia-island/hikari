---
title: 紧急告警稍后处理托盘
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray

`HkEmergencySnoozeTray` 是被稍后处理的紧急告警的去处：「暂时隐藏」不能让一条告警就此消失，所以带子会最小化成一枚常驻胶囊，停在右上角外观条的尾部角落——桌面标题栏与浏览器页头共享的那条带子。宿主把托盘挂在那里，紧挨着窗口控制按钮。

它是对上游成员的**纯组合**：胶囊是 `HkPersistentToast`（严重度色调图标、标签，以及悬停 / 钉住的详情卡），行是 `HkPersistentToastGroup`（前 N 个可见，其余折进 `+N` 计数）。这里没有任何自造的胶囊标记。

- 只要挂载了 [EmergencyAlert](./emergency-alert.md) 就该用它：二者是同一流程的两半——带子负责一直立着的状况，托盘负责用户隐藏掉的东西。
- 没有任何告警处于稍后处理状态时，托盘**什么都不渲染**，所以没有东西要展示时它不占用外观行一丁点空间。
- 本组件**仅 Vue**——Rust crate 没有托盘，也没有紧急上下文。

## 导入

`HEmergencySnoozeTray` 有两个 prop，都与宽度有关：

- `iconOnly`（默认 `false`）把每枚胶囊折叠成它的色调图标。什么时候折叠由宿主决定——预期是 `useBreakpoint().isMobile` 驱动——因为断点是外观条的上下文，不是托盘自己的事。
- `maxVisible`（默认 `0`，意思是「让托盘自己决定」）是在 `+N` 计数接管之前显示几枚胶囊。`0` 解析为 **`iconOnly` 时 1 枚**、**否则 3 枚**，这恰好就是移动端「单图标加计数」的形态。

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

它读取共享的紧急告警上下文（`useEmergencyAlert`），所以不需要任何 prop 就知道该显示什么。

## 胶囊：色调、标签与详情卡

每条被稍后处理的告警变成一枚胶囊，色调跟随其严重度——`danger` 告警用 error 色调，`warning` 告警用 warning 色调——标签则是告警的标题。胶囊是截断而不是折行，这正是详情卡存在的原因：悬停或聚焦一枚胶囊会打开一张钉住的卡片，展示原始提示条文字（色调图标、标题、描述）。

那张卡就是托盘讲述的全部故事。托盘自己的「Show again」按钮已被**退役**——恢复一条被稍后处理的告警现在住在 [NotificationBell](./notification-bell.md) 面板里，那是日志的表面。因此隐藏了一条告警的用户会在两个地方找到它，而只有铃铛能把它带回来。

胶囊不带复制或关闭的入口：它们是一行提醒，不是控制面。

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

## 窄条与折叠

启用 `iconOnly` 时，每枚胶囊去掉标签，只剩色调字形——仍然是真正的按钮，仍然完全可以经详情插槽交互，并通过取自标签文字的 `aria-label` 被播报。托盘没有把标签从辅助技术手里拿走，只是从像素里拿走。

分组显示前 `maxVisible` 枚胶囊，并为其余渲染一个 `+N` 计数。那个计数是普通 span，不是可交互元素，所以一长串被稍后处理的告警无法从托盘展开——铃铛面板才是完整列表。

因为托盘是带 `min-width: 0` 的 `inline-flex`，它可以待在一行 flex 外观里而不把行撑宽；分组把溢出的部分折起来，而不是把胶囊折到第二行。

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

## 它住在哪里，以及它不做什么

托盘属于外观条的尾部角落、窗口控制按钮旁边，并且只挂载一次——与 [EmergencyAlert](./emergency-alert.md)、[NotificationBell](./notification-bell.md) 遵循同样的每外壳一次规则。它自己的样式表刻意写得很少：只定义托盘的行内排布与详情卡的内容块，别的都没有。胶囊的墨色来自上游的色调类。

没有计时器、没有轮询，也没有自己的状态：告警上下文一变托盘就重新渲染，而一条不再被稍后处理的告警（被取消稍后处理、被清除，或被重新举起为活动状态）就那样从行里消失。

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## 无障碍

- 每枚胶囊都是真正的 `<button>`，无障碍名称来自告警标题，即使在 `iconOnly` 模式下也是如此——标签从像素移到了 `aria-label`，并没有被丢掉。色调由胶囊的色调类和图标表达，而不是由名称表达，所以一枚 warning 胶囊与一枚 danger 胶囊播报的是同一种名称。
- 详情卡在悬停**与聚焦**时都会打开，所以被截断告警标题的完整文字无需指针也能触及。除了一直把焦点留在胶囊上，键盘没有办法让它保持打开，而且没有任何东西播报存在详情入口。
- `+N` 计数是既无角色也无浮层的普通文字：屏幕阅读器用户听到计数，却无法从托盘到达被折叠的胶囊。带恢复动作的完整列表在铃铛面板里。
- 没有任何东西处于稍后处理状态时，托盘什么都不渲染，所以外观行没有空的占位，也没有可聚焦的死区。
- 托盘不是 live region：托盘在屏幕上时稍后处理一条告警会静默地加一枚胶囊。播报该状况的是告警自己的 assertive 带子；托盘只是让它保持可见。
- 胶囊按 DOM 顺序停在外观尾部角落，所以阅读顺序就是告警顺序，而不是严重度顺序：托盘不按色调排序。

## 相关组件

- [EmergencyAlert](./emergency-alert.md)——那个带子，它的 "Hide for now" 把告警送到这里。
- [NotificationBell](./notification-bell.md)——列出被稍后处理事件并带 "Show again" 动作的面板。
- [BlockingToast](./blocking-toast.md)——另一个「关闭会被记入日志而不是丢失」的成员。
