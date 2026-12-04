---
title: LogWindow 日志窗口
icon: logs
component:
  layer: layer3
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow 日志窗口

`HkLogWindow` 是带标签页的服务日志查看器：一条标签条盖在各自独立的行缓冲之上，一个暂停开关、一个自动滚动开关、一个复制控件与一个清空控件，都在一个固定高度、会滚动的体里。**行是 prop**——调用方一直在往后追加——而组件从不拥有缓冲：清空会发出 `clearTab(key)` 让宿主重置那个标签页，复制则读取当前标签页拼接后的行。

在 Vue 一侧，这个查看器*就是*一个模态：它在体外渲染 `HModal`，并从宿主取 `modelValue` / `title` / `width`。Rust 形态只渲染体，窗口外壳留给调用方——体完全一样，框不一样。

- 没有标签页、没有控件、也没有模态的单一实时尾部是 Rust 的 `InfiniteTail` / [Terminal](./terminal.md)；日志查看器要的是标签页与控件。
- 它*本身*就是那个表面的终端（xterm、键盘输入、图像协议）是 [HkTerminal](./terminal.md)——本组件是已收集行的只读查看器。
- 给自己分类的彩色条目不归本组件管：它只给自己画出来的东西分类（见下）。

## 导入

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` 是 barrel 的具名导出（旧别名 `HLogWindow` 与 `HLogTab` 类型也是）。Rust 形态是普通函数 `LogWindow(LogWindowProps { … })`；`LogTab` 与 `LogLevel` 是 crate 根名字、**不在** prelude 里，而 `LogWindowProps` 在。

## 标签页、活动标签与级别类

`tabs` 是 `{ key, title, lines }` 的有序列表——Vue 里是一个数组 prop，Rust 里是 `Vec<LogTab>`。活动标签在 Vue 里是一个**闭包内的局部量**（一个 `ref<string>`），配一个 watcher：列表一旦不再包含它就重置到第一个标签，列表清空时重置为空。那个 watcher 立即运行，所以首次渲染时第一个标签就是活动的。切换标签会尾部跳到新缓冲的底部，因为这正是日志查看器的用处。

行的严重级别是推导出来的，不是传进来的：`levelOf` 把行转成大写并取第一个匹配——`ERROR` → `error`、`WARN` → `warn`、`DEBUG` 或 `TRACE` → `debug`，其他一切 → `info`——条目拿到 `s-log-entry s-log-entry-{level}`。镜像把同一个分类器移植为 `log_level_of`，顺序也相同。

**[D] 镜像多了一个筛选。** `levels: Option<Vec<LogLevel>>` 只保留列出的级别；`None` 或空列表保留一切（一个被清空的选择器永远不会让窗口变白）。Vue 没有这个 prop——它给行分类，却从不隐藏任何一行。所以在 Rust 一侧，筛选视图画出的 `s-log-entry` 行会比标签页缓冲里的少，而复制载荷仍然来自**未筛选**的缓冲（`log_copy_text(active_lines)`），这对「复制这个标签页」是诚实的行为，但在你于其上搭一套日志筛选 UI 之前值得知道。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

这张卡片唯一无法诚实展示的是 Vue 的模态：在预览里 TSX 形态渲染进 `HModal`，所以卡片打开时是一个完整的日志*窗口*，带标题栏与宽度，而 Rust 卡片是 180px 高的裸 `div.s-log-viewer`。同样的体，不同的框——这就是本页第一处差异。

## 自动滚动、跟随与暂停开关

`autoscroll` 在 Vue 里是本地 `ref(true)`，在镜像里是受控 `bool`（默认 `true`）。两者不是同一条接线：Vue 的 `autoFollow` prop 是 `autoscroll && !paused`，而钉住由它的 `HScrollContainer` 实现——用户待在底部附近时视口跟着最新一行走，暂停则解除钉住。镜像没有滚动引擎，所以它算出同样的启用规则（`log_follow_active`），并把它作为 `data-follow="true" | "false"` 暴露在滚动区域上；当 `max_lines` 限定了列表时，它还只画尾部那个窗口，所以一个跟随中的查看器仍然显示最新的行、却没有任何滚动效果。

`paused` 在 Vue 一侧是**可选受控**的：prop 给本地 ref 播种，watcher 从它重新同步，而开关带着下一个值发出 `update:paused` 并自己写回 ref。在镜像里 `paused: bool` 就是状态——开关通过 `on_pause_toggle` 汇报下一个值，由调用方拥有这次翻转。暂停时，暂停控件带 `data-active="true"`，它的 title 从 "Pause" 翻成 "Resume"；自动滚动保持自己的 `data-active`。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

这一对在**两边都刻意处于暂停**，好让快照稳定而不是一个移动的尾部：Rust 卡片展示暂停控件带 `data-active="true"`、自动滚动控件活动，而滚动区域带 `data-follow="false"`（`follow` 是 `autoscroll && !paused`）。四种条目在两边都看得见：四行分别给出 `s-log-entry-info`、`-debug`、`-warn` 与 `-error`，用的是同一条首匹配规则。

## 复制、清空与诚实的反馈

复制与清空在**活动标签没有行时都是禁用的**（两种形态里按钮上都带 `disabled=""`）。复制以 `"\n"` 拼接各行并交给剪贴板；清空发出活动标签的键，别的什么都不做。行数变化会重新评估这两个按钮，所以清空了自己缓冲的宿主会看到它们变成禁用，不需要任何额外接线。

复制反馈才是两种形态真正不同的地方，而这是一个运行时事实、不是样式选择：Vue 通过 `useClipboardWithToast(useToast())` 复制，所以复制控件的提示条**从不**翻成 "Copied"——提示条（toast）是唯一信号（双信号的复制控件是有意退役的）。镜像没有剪贴板 API，所以 `on_copy` 把拼接后的文本交给宿主，而表面保持不变。想要反馈的 Rust 宿主自己渲染本家族的 `ToastComponent` 并展示结果。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

第一个标签页刻意是空的。在 Rust 卡片里活动标签就是第一个，所以复制与清空输出 `disabled=""`，滚动区域渲染 `div.s-log-empty` 并写着 "No log lines yet"；在 TSX 卡片里同样这个状态可以通过按 "worker" 标签达到。选中第二个标签会重新启用两个控件，并画出两行 `s-log-entry-info`。

还有两处差异值得说明：

- **`model_value` 给整个组件设闸。** 镜像在 `model_value` 为假时返回空节点，与「这个窗口不在屏上」一致。在 Vue 里闸是 `HModal` 的 `modelValue`，所以模态关闭时*体*仍然在树里；镜像的提前返回是更严格的读法。
- **图标。** Vue 用 Lucide 的 Pause / Play / ScrollText / Copy / Eraser；镜像把它们映射为 `MdiIcon::{Pause, Play, List, ContentCopy, Close}`，因为极简集合不带 scroll-text 或 eraser 字形。于是自动滚动按钮戴着列表字形、清空按钮戴着 ✕——同样的位置、同样的 title，不同的图。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**Props** — `LogWindow`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 滚动区域在 Vue 一侧是一个具名的 `region`：`HScrollContainer` 拿到 `scrollRole="region"` 与一个默认取窗口标题（"Logs"）的 `scrollLabel`，所以日志体可以通过地标导航到达，并按名字被播报。镜像的 `div.s-log-viewer-scroll` 把跟随状态作为 `data-follow` 携带，却**没有角色、也没有名字**——键盘或屏幕阅读器用户在那儿遇到的是一块无名的溢出盒。需要对齐的宿主，把镜像的输出包进一个带标签的区域里。
- 四个标签触发器是普通 `<button>` 元素，唯一的文本就是可见的标题——没有 `role="tablist"`、没有 `role="tab"`、没有 `aria-selected`、也没有 `aria-controls`。活动标签只靠 `data-active="true"` 标记，而辅助技术看不见它。屏幕阅读器用户能逐个按下标签，却不会被告知当前是哪一个；如果这个区分要紧，请把活动标签的名字放进周围的标题里，或者在宿主由 CSS 驱动的标记里加 `aria-pressed`。
- 暂停 / 自动滚动、复制与清空是只有图标的按钮：各自带一个 `title`（"Pause" / "Resume"、"Autoscroll"、"Copy"、"Clear"），里面的字形是渲染细节。`title` 会被播报为描述、而不是名字，而且它在触摸设备上不暴露——这四个是本组件里最弱的几个名字。它们的 i18n 键在 Vue 里是 `hikari::log.*`，在镜像里是 `components.hk.log_window.*`，英文回落相同。
- 复制 / 清空的禁用状态是真正的 `disabled` 属性，所以两者都被 Tab 顺序跳过、并被播报为不可用，而不是悄悄什么都不做。
- 切换标签不把焦点移到任何地方，也不播报任何东西：新缓冲的行就那么出现了。宿主需要播报这次变化，活动区域的更新得由宿主来做。
- 空状态是滚动区域里的文本（"No log lines yet"），所以空标签读作空，而不是像一个坏了的部件。

## 相关组件

- [Terminal](./terminal.md)——可交互的 xterm 表面，用于需要键盘输入与转义序列处理、而不是一列已收集行的流。
