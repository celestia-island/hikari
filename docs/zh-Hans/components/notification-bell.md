---
title: 通知铃铛
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell

`HkNotificationBell` 把铃铛触发器与通知中心面板当作**一个组合**：一枚带未读点的外观级图标按钮，外加一个浮层，列出通知日志记录的一切——一条被关闭的提示条、一道已结算的阻塞闸门、一次紧急告警事件、一个宿主记录的常驻胶囊——每行带复制、忽略与恢复的操作，以及一条 "Clear all" 页脚。

- 每个应用外壳用一次，放在右上角的按钮行里：它就是回答「我是不是漏了什么」的那个表面。
- 日志本身是 `useNotificationCenter`——提示条家族的存储那一半。铃铛只是它上面的一个视图，不是记录的来源。
- 位置归宿主：家族参考位置是右上角动作簇里、设置齿轮左侧的一枚铃铛，绝不是页面主体里的按钮。组件自己负责的只是触发器、那个点和面板主体。
- 本组件**仅 Vue**——组件 crate 里没有铃铛、浮层或日志的 Rust 镜像。

## 导入

`HkNotificationBell` 恰好只有一个 prop，`aboveChrome`（默认 `false`）：当铃铛挂在宿主的窗口标题带**上**时传 `isNative()`，面板就会画在上方标题栏层（`#hk-top-root` / `--hk-z-top-layer`），而不是被它所依附的那一行埋掉。浏览器形态没有标题带，保持默认值。

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

## 已读语义：打开面板就是签收

这个点回答的是「我是不是漏了什么」，而不是「屏幕上有没有东西」。打开面板会把整个日志标记为已读，而这是清除未读标志的唯一方式——没有逐行的「标记已读」，也没有显式命令。铃铛把这个标记直接组合进触发器：`dot` 打开、`dotVariant="primary"`，而 `dotLabel`（"Unread notifications"）只在计数大于零时存在，所以按钮的无障碍名称恰好在标记为真时才增长。

触发器是按 `useChromeActionSize()` 定尺寸的外观级 ghost 图标按钮，所以它与搜索、设置按钮读起来是同一行。它的无障碍名称是 "Notifications"，它声明 `aria-haspopup="dialog"`，并让 `aria-expanded` 与面板保持同步。

记录是**不重放的**：日志条目记录的是「曾经展示过什么」，而不是一次活的再次触发。提示条动作是调用方的闭包，永远不会被重放。唯一的例外是被稍后处理过的紧急告警，它的条目带一条真正的 `onResummon` 路径——由 `useEmergencyAlert` 接好，并用紧急家族自己的 "Show again" 文案命名。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

## 行：色调、分组与状态胶囊

面板按时间从新到旧排序，它的主体是**每条不同的消息**一行，而不是每条记录一行。行按色调 + 标题 + 错误码 + 详情分组，组里最新的那个成员就是这一组的脸——它的时间、它的状态、它的动作。一条组里不止一条记录时，色调字形上会带一枚计数徽标。

这枚计数徽标值得多看一眼，因为它是为两类读者同时写的：可见的上限是 `99+`，并且是 `aria-hidden`；而另一个仅供屏幕阅读器的 span 说出完整的一对（"3 msgs"）。两者都在字形的 `aria-hidden` 盒子之外。

状态词作为标题之后的兄弟胶囊出现：被稍后处理的条目显示 "Hidden"，被清除的显示 "Resolved"。它是兄弟而非标题 span 的一部分，是有意为之——长标题会被省略号截断，而省略号会先吃掉状态词。

行的详情行把 `code` 渲染成 mono 的 `<code>`，其后跟 `detail`；两者都是可选的。时间戳是一个 `<time>` 元素，今天的可见文字是 `HH:mm`，其余情况是 `MM-dd HH:mm`，按活动语言经 `Intl.DateTimeFormat` 格式化。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

## 逐行动作、动效与空面板

每一行最多可以带三个控件，顺序如下：

- **复制**——只对提示条家族默认视为可复制的色调（error 与 warning）提供。它把**完整**记录（标题、错误码、详情，每项一行）写进剪贴板，因为行本身是截断的。
- **忽略**——一个单独的 X 会忘掉这一组里每个可忽略的成员。对仍然活着的紧急事件，它会被**关掉**，因为那条记录握着唯一的恢复把手。
- **恢复**——每个可恢复成员（状态为 `snoozed` 且带 `onResummon`）一个按钮，而不只是第一个：两个相同的紧急事件就是两个事件，各有各的回调。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

行经本库自己的列表编排进出（一段浮起的淡出沉降，加一次 FLIP 位移），它会向动画总线汇报，并在减少动效、总线停靠标志或全局 CSS 动画开关下折叠。一行离开期间，列表在离场窗口（320 ms）内保持它打补丁前的高度，好让最底下的那个残影不被收缩的滚动窗口裁掉；"No notifications yet" 标题只在这个窗口之后挂载，所以它永远不会在淡出的行下面被画出来。

"Clear all" 页脚只在有行时渲染。空日志仍然显示铃铛，这样宿主的右上角在首次使用时不会重排。此时它就是一个普通的 ghost 图标按钮：空状态下渲染没有任何变化，只是那个点没有未读计数可报，而面板主体显示标题而不是行。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## 无障碍

- 触发器的无障碍名称是文案包里的 "Notifications"，而 `dotLabel` 只在未读计数大于零时存在，所以这个标记恰恰在属实时才作为一条无障碍事实存在——而且只在宿主接了 `dotLabel` 时（`HkNotificationBell` 接了；手工搭的 `HkIconButton` 只给 `dot` 得到的是纯装饰，别的什么都没有）。
- 触发器上的 `aria-haspopup="dialog"` 描述的是将会打开什么。这个表面是 `HkPopover` 的 `sheetOnMobile` 模式——宽屏上是锚定浮出层，手机上是从底部弹出的面板，跨断点切换时是活着的——而它在两种形态里都带着 "Notifications" 标题。
- 列表是带 `role="list"` 的 `ul`。当标题承载了消息时，没有行的那个列表是 `aria-hidden="true"`，这样屏幕阅读器就不会在旁边听到一个空列表。
- 计数徽标一分为二：可见的 `99+` 是 `aria-hidden`，一个视觉隐藏的 span 携带着不封顶的 "N msgs" 文字。状态词（"Hidden" / "Resolved"）是行里的普通文字。
- 逐行控件是图标按钮，`aria-label` 取自文案包（"Copy"、"Dismiss"、"Show again"）。复制按钮还额外带一个原生 `title`，因为图标本身就是全部可供性的来源。
- 行的时间戳是带本地化可见文字的 `<time datetime="…">`，所以机器可读的时刻对工具可用，而阅读者听到的是人读的形式。
- 面板是一处展开区，不是通知流：它展示被记录的内容，里面没有任何东西被标成 live region，所以面板开着时新到的行不会被播报。必须播报新到消息的宿主需要自己的 live region。

## 相关组件

- [BlockingToast](./blocking-toast.md)——一道其结算会被记入此日志的闸门。
- [EmergencyAlert](./emergency-alert.md)——那个接管，其被稍后处理的事件带着恢复动作出现在本面板里。
- [EmergencySnoozeTray](./emergency-snooze-tray.md)——铃铛面板关闭期间存放被稍后处理事件的那条右上角托盘。
