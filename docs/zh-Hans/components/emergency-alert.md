---
title: 紧急告警
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert

`HkEmergencyAlert` 是提示条家族的全屏接管：当某个状况在解决之前会让正常工作失效——配额耗尽、所有平台链路都断了——一层压暗的层加上一条信号条纹带就会占满屏幕，内含色调图标、上方的微型小字、一条标题、可选的描述、该严重度的错误码胶囊、宿主动作，以及内置的 "Hide for now" 稍后处理。

它服务于紧急告警上下文的**渲染方 / 宿主**，本身不是有状态组件：告警通过 `useEmergencyAlert`（或模块级函数）举起、稍后处理与清除，本组件只画那个上下文当下持有的东西。在外壳层面挂载**一次**，紧挨着提示条。

- 当某个状况阻断工作本身时，用这个上下文；一条可关闭的通知是 [Toast](./toast.md) 或 [Alert](./alert.md)，而区域性故障是 [ErrorBoundary](./error-boundary.md)。
- 带子从不阻塞：层是 `pointer-events: none`，只有带子本身可交互，所以告警立着时下面的工作照常进行（这是一条刻意的用户指令——一条无法一边工作一边绕过的告警是对话框，不是这个）。
- 本组件**仅 Vue**——Rust crate 没有紧急带。

## 导入

`HEmergencyAlert` **不接受任何 prop**，也不发出任何事件。整套 API 就是它所读取的上下文：`raiseEmergencyAlert(opts)`、`clearEmergencyAlert(id)`、`snoozeEmergencyAlert(id)` 与 `unsnoozeEmergencyAlert(id)`，或响应式的 `useEmergencyAlert()` 视图（`alerts`、`raise`、`clear`、`snooze`）。

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

## 举起一条告警

一条告警由**调用方自选、带命名空间**的 id 标识。用同一个 id 再次举起会就地更新已有条目——严重度、标题、描述、错误码、小字、动作、可关闭性——而一次更新不会让稍后处理复活：用户隐藏过的告警会一直隐藏，直到它那个事件被清除。

`EmergencyAlertOptions` 就是全部输入：`id`、`severity`（`"danger"` 或 `"warning"`）、`title`，以及可选的 `description`、`code`、`kicker`、`actions`、`dismissible`（默认 `true`）与 `onSnooze` 钩子。标题与描述应当是预先翻译好的——组件只翻译自己的标签和默认小字。

`kicker` 为空时，默认小字就是严重度词（"CRITICAL ALERT" / "WARNING"）。可选字段是真正可选的：一条没有 `code` 的告警不显示胶囊，一条没有 `description` 的告警不显示描述行。

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

## 带子：优先级、色调与「+N」行

只有一条告警占据带子。`danger` 压过 `warning`，同一严重度内由更早举起的一方（`seq`）决胜。被稍后处理的告警永远不会占据带子。

其余处于活动且未被稍后处理的一切不会悄悄消失：带子会打印一行 "+N · more alert(s) pending"，它本身是一个 polite live region，好让读者知道带子展示的是若干个状况里最糟的那个，而不是唯一的那个。

色调就是严重度：层上是 `is-danger` 或 `is-warning`，第一个动作上是 `danger` 或 `primary`，错误码则是 error 或 warning 徽标。根节点是 `role="alert"` 加 `aria-live="assertive"`，这是家族里唯一的 assertive 表面。

`[D]` `.hk-emergency` 层的 z 带取自 `--hk-z-emergency`（默认 96000）：在错误落地页（95000）之上，严格在窗口标题栏（100001）之下。它的上边缘按 `--hk-chrome-band-inset` 内缩，与对话框用的是同一份双腿契约，所以在原生外壳里标题栏保持可见可拖——告警从不盖住它。遮罩是固定的 55% 黑色，刻意与主题无关：读主题背景 token 的遮罩在浅色主题下会变成一层白纱，就不再读作接管了。

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

## 主题化带子

带子是主题包应当**整体**重绘的那类表面——背景、警告图标、动效——它提供两类钩子，主题永远不必在选择器优先级上压过组件规则。下表的材质 / 动效变量都在使用处以 `var(--…, fallback)` 读取、不在任何规则里声明，所以主题只需在 `:root[data-theme="…"]` 上设一次，就会继承到挂在 body 上的层：

| 钩子 | 绘制什么 | 默认值 |
| --- | --- | --- |
| `emergency.icon`（装饰槽） | 徽章里的字形 | `HkEmergencyIcon`——lucide 三角形；带子把当前 `severity` 转发给装饰件 |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | 字形下面的徽章圆盘 | 圆形：色调渐变、细线环与光晕 |
| `--hk-emergency-band-texture`（+ `-texture-size` / `-position` / `-repeat`） | 叠在色调薄雾与带子底色之上的额外绘制层 | 无 |
| `--hk-emergency-band-border-top` / `-border-bottom`、`--hk-emergency-band-shadow` | 信号边线与立体投影 | 2px 色调线、深而柔的投影 |
| `--hk-emergency-hairline` / `-hairline-glow` | 每条边内侧的 FUI 双线（`transparent` 即退役） | 柔线及其辉光 |
| `--hk-emergency-action-*`（bg / border / color / hover-bg / hover-shadow / hover-filter） | 警告带的主操作芯片 | 薄雾填充、线边框、主题文字墨色 |
| `--hk-emergency-title-*` / `-kicker-*`（font / tracking；`weight` 仅标题） | 标题与微标签字体 | 页面无衬线、mono 微标签 |
| `--hk-emergency-scrim`、`--hk-emergency-scrim-filter` | 带子背后的遮罩 | 55% 黑墨、2px 模糊 |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`、`--hk-emergency-band-transition`、`--hk-emergency-fade-duration` / `-fade-ease` | 进场 / 退场编排 | 320ms 的 `scaleY(0.72)` 升起、240ms 层淡入 |
| `--hk-emergency-icon-idle`、`--hk-emergency-edge-idle` | 稳态循环（`animation` 简写；`none` 即静止） | 徽章呼吸与边线信号脉冲，2.8s |

严重度家族（`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`）保留旧形态：它们声明在 `.hk-emergency` 上并按带子状态重指（`.hk-emergency.is-warning`），主题在**那里**重指。几何（通栏带子、72px 徽章盒、内缩、z 层级）、指针穿透与两个减弱动效开关仍归组件所有：开关规则在每个钩子之后把属性设为 `none`，任何重指的循环都活不过 `prefers-reduced-motion` 或 `.reduce-motion`。

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

注册了自己的 `emergency.icon` 装饰件的主题，在不变的 72px 盒子里画字形；自带徽章的字形用 `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;` 退役圆盘。`HkEmergencyAlert.theme.contract.test.ts` 钉住这套钩子形态。

## 稍后处理、焦点与键盘契约

内置的稍后处理按钮（"Hide for now"）只在条目可关闭时渲染，而稍后处理会把带子隐藏到**该状况清除**为止——不是固定时长。这就是事件契约：稍后处理按 id 记住，清除之后该告警的下一次发生会再次告警，而 `onSnooze` 是宿主的钩子（埋点、横幅计数），不属于状态机的一部分。

焦点跟随带子：

- 带子出现时，会记住带子之外原本聚焦的元素，并在一个 `nextTick` 之后把焦点移到带子的第一个动作上；
- 最后一条带子消失时，焦点才会还给那个元素——**前提是带子仍然拥有它**：如果告警立着期间用户已经把焦点移进了自己的工作里，他们不会被拽回来；
- 在告警已经举起的情况下挂载宿主，会在挂载时把同一套编排跑一遍，并对没有 `document` 的环境做了保护。

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

Escape 会稍后处理，但只在焦点位于带子内、且条目可关闭时才生效；这个按键处理器限定在带子范围内，所以它永远不会与对话框栈自己的 Escape 抢跑。遮罩本身是 `aria-hidden`，也不接收指针事件。

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## 无障碍

- 带子根节点是 `role="alert"` 加 `aria-live="assertive"`：一次举起会打断屏幕阅读器正在说的任何话。这正是紧急表面存在的意义，也正是它必须留给那些会让工作失效的状况的原因——一条能等的警告属于提示条。
- 小字是 `aria-hidden`，图标块也是 `aria-hidden`；标题是 `h1`、描述是段落，所以被朗读的内容是那条带着严重度色调的标题及其解释，而不是装饰性的微型标签。
- 错误码胶囊与 "+N more" 行都是文字。"+N" 行是它自己的 `aria-live="polite"` 区域，所以计数变化时它会被播报，与 assertive 的带子文字分开。
- 焦点确实会移动：举起时带子的第一个动作获得焦点，清除时焦点被还回去——但只在带子仍持有它时。遮罩不困住焦点，而下面的页面按设计保持可聚焦。
- Escape 只在带子内部、且告警可关闭时才稍后处理；因此不可关闭的带子根本没有键盘快捷键，宿主的动作就是出路。
- 稍后处理按钮的文案是 "Hide for now" 而不是 "Dismiss"，这与实际行为相符：告警被最小化，而不是被丢弃——它会在 [NotificationBell](./notification-bell.md) 面板与 [EmergencySnoozeTray](./emergency-snooze-tray.md) 里重新露出。稍后处理之后又去铃铛面板里找这条告警的屏幕阅读器用户，会在那里找到一个 "Show again" 动作。

## 相关组件

- [EmergencySnoozeTray](./emergency-snooze-tray.md)——让被稍后处理的事件保持可达的那条右上角托盘。
- [NotificationBell](./notification-bell.md)——也列出被稍后处理事件及其恢复路径的日志面板。
- [Alert](./alert.md)——内联、可关闭的消息，用于不阻断工作的状况。
