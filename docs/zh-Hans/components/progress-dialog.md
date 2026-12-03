---
title: ProgressDialog 进度对话框
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog 进度对话框

`HkProgressDialog` 是**单例**任务窗口：一个全局表面，由服务调用打开而不是由 prop 打开，显示一个标题、要么一条确定进度条要么一个不确定的转圈，以及一段可滚动的日志尾巴。它渲染在 [HkModal](./modal.md) 之上，且 `closable: false`——一个用户无法在中途按 Escape 关掉的任务。

- 当长操作既用文字也用百分比汇报进度时用它：一次导入、一次构建、一次迁移、一次批量上传。
- 一个应用里只有**一个**这样的窗口。这正是重点：调用方不渲染组件，而是调 `showProgressDialog({ title })`，拿一个句柄往里推行和数值。两个并发任务会争同一个表面，所以把它们排队，或者给第二个任务它自己的内容区。
- 要小型的行内指示器，就用进度条本身——[ProgressBar](./progress-bar.md)——或者 [Spinner](./spinner.md)。要一个用户*能*关掉的 modal，用 [Modal](./modal.md)。

## 导入

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```
```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

两套实现的导出方式不一样，这是在照着本页写代码之前最该知道的一件事：

- **Vue** 从包入口导出表面组件（`HkProgressDialog`），但服务——`showProgressDialog`、`useProgressDialog` 与 `ProgressDialogHandle` 类型——**没有**从 `@celestia-island/hikari` 再导出；它只能经由包的 `./composables/*` 子路径取到，就像上面的导入那样。
- **Rust** 从 crate 根导出组件（`ProgressDialog`）与整套服务（`show_progress_dialog`、`use_progress_dialog`、`ProgressDialogHandle`、`ProgressDialogState`、`MAX_LOG_LINES`），所以惯用的 glob 会一次性全拿到。

Rust 的 `ProgressDialog` 是这个家族「每个 prop 都可以省略」规则的例外：**它根本不收 prop。** 它渲染的一切都来自单例 store，所以 Rust 围栏无法靠传参画出一个打开的窗口——下面的示例必须先打开 store。

## 一个 store，三个动词

`showProgressDialog({ title })`（Rust：`show_progress_dialog(title)`）创建或**重置** store——设标题、清空日志、`value` 归 `null`、`max` 归 `100`、`open` 为 true——并返回一个句柄。句柄在两边都恰好有三个动词：

- `log(line)` 追加一行。超过 200 行就裁掉头部（Vue 的 `MAX_LOG_LINES`、Rust 的公开 `MAX_LOG_LINES`），所以话多的任务不会让 DOM 无限增长。
- `setProgress(done, total?)` 设值，并（在给了总数时）设分母。没给总数就沿用之前的 `max`——两边规则相同。
- `close()` 把 `open` 翻成 false。

**每一次 `showProgressDialog` 调用都会重置整个 store**，不只是标题：日志被清空，进度回到不确定态。所以一个想保留早先日志的两阶段任务必须复用第一个句柄，而不是开第二个。每个应用只有一个 store，所以任务进行中第二个调用方打开它会悄悄接管第一个调用方的窗口。

`value` 为 `null` 时内容区显示居中的转圈；`setProgress` 一跑过，它就显示一条带百分比标签的小进度条。指示器下方的日志放在 `.s-progress-dialog-log` 这块等宽字体的窗格里，而且至少要有一行才会被渲染。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```
```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

两张卡片显示同一个窗口：标题、带标签的 42/120 进度条，以及两行日志。没有 prop 可传——表面读取单例，所以状态必须先种进去。

## 日志、滚动与两种形态

日志窗格**不是**自己的滚动区域。它在 modal 的内容区滚动体里无上限地增长，而那才是这个窗口唯一的滚动条（2026-09-08 的一次审计移掉了窗格过去带的嵌套滚动轨）。Vue 则靠每次来一行就把该窗口滚到底来保持最新一行可见。那个跟随 watch 需要测量 DOM，而 Rust 镜像把它省掉了：日志单纯增长，滚动是宿主的事。

`close()` 是窗口消失的唯一途径，因为 modal 以 `closable: false` 渲染，而这个组件的 `update:modelValue` 处理器是有意的空操作。由此有一个调用方必须预先考虑到的后果：**✕ 永远不渲染，Escape 和遮罩按压也都关不掉这个窗口。** 如果任务可能卡住，给用户另一条出路——在它周围的页面上给一个取消按钮，或一个调用 `close()` 的看门狗。

**[D]** `use_progress_dialog()`（Rust）/ `useProgressDialog()`（Vue）返回的都是原始 store，不是副本——在 Rust 里是 `Signal<ProgressDialogState>`；每次调用都返回同一个句柄的克隆，所以两个组件读到的是同一份状态。在 Vue 里 store 是 `reactive` 对象，读 `state.logs` 的组件会随日志到来而重渲染；在 Rust 里这个读取是 `ProgressDialog` 渲染时的快照，宿主在信号变化时重渲染。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```
```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

不确定分支：没有调用 `setProgress` 时窗口显示转圈和日志，这对无法汇报百分比的任务正是合适的样子。

## 哪些是仅 Vue 的，以及镜像省掉了什么

- **标题、宽度、可关闭性。** 两种形态钉死同一套控件：`closable: false` 与 `30rem` 宽度。两者都不可配置，所以标题很长的任务会被截断，而不会把窗口撑宽。
- **跟随滚动。** Vue 在每次追加时把窗口滚到最新一行；Rust 镜像没有测量步骤，所以它的日志只是增长，滚动由宿主负责。
- **运行时注册。** Vue 的服务在首次使用时把自己登记进运行时注册表（`readHkRuntime("progressDialog")`），这样实况对话框树可以被检视；Rust 的 store 没有对应物。
- **没有 `afterLeave`，没有后退防护。** 两边都不暴露离开事件。Vue 的 modal 本会为后退手势压入一条历史记录，但防护受 `closable` 约束，而这里是 `false`，所以窗口从不消费后退按压；Rust 框架两者都没有。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```
```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```

只有步数的任务：`setProgress(0, 3)` 预先固定分母，于是之后每次不带总数的 `setProgress(n)` 都保持进度条分三段，只移动填充。

<!-- api:start -->
## API

### Vue

### Rust

**属性** — `ProgressDialog`

<!-- api:end -->

上面两张表是刻意留空的：两种形态在这里都读作无 prop，而生成的
区块就以只打印标题的方式说明了这一点。**`ProgressDialog` 根本不声明任何 prop**——连一个空结构体
都没有——且 Vue 表面也一个都不声明。它们的全部契约就是那个单例服务和它的句柄，记录在「一个
store，三个动词」一节；收尾的
`setProgress` / `close` 行为是这两个组件唯一的 API。

## 无障碍

- 这个窗口是 modal 的 `role="dialog"` 加 `aria-modal="true"`，而且它**是有名字的**：store 的标题既到达框架可见的标题，也到达它的 `aria-label`，所以渲染出的标记带着 `aria-label="<title>"`（对着构建出来的快照验证过）。标题就是唯一的名称——需要更多上下文的任务应当把上下文写进日志行。
- 这里没有活动区域。`log()` 与 `setProgress()` 都不向辅助技术播报任何东西，所以盲人用户只能靠钻进对话框才能得知进度。需要语音进度的页面应当把句柄状态镜像进自己的 `aria-live="polite"` 状态行——store 可读，正是为此。
- **没有任何关闭入口**：没有 ✕、没有 Escape、没有遮罩按压。这对必须跑完的任务是对的，但它意味着逃生阀归调用方所有。永远给进度窗口配一条取消路径（周围页面上的按钮、一个调用 `close()` 的超时），否则卡住的任务就把用户困在一个出不去的窗口里。
- 日志窗格是等宽字体的纯文本：每条是一个裸 `<li>`，没有 role，也没有自己的样式，所以写着「failed」或「skipped」的一行会被当作对话框里的普通文本读出。凡是必须让用户*被告知*、而不是让他去找到的东西，都应当走下面的状态行，而不是靠颜色或它在尾巴里的位置。
- Rust 表面不收 prop，且 store 关闭时什么都不渲染，所以在应用根上挂载一次、只通过 `show_progress_dialog` 驱动的宿主，与 Vue 契约完全一致。

## 相关组件

- [Modal](./modal.md)——本窗口所依托的框架，也是用户必须能关闭时的选择。
- [ProgressBar](./progress-bar.md)——本窗口里的那条轨道，也是所有更小事物的行内指示器。
- [Spinner](./spinner.md)——任务在第一次测量之前显示的不确定态。
- [ConfirmDialog](./confirm-dialog.md)——通常*开启*这类任务的那个决定。
- [Toast](./toast.md)——用于用户在别处时结束的任务的短命通知。
