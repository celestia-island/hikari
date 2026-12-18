---
title: 确认对话框
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog 确认对话框

`HkConfirmDialog` 是短确认：一条消息、一个主操作动词和一个取消动词，装在紧凑的 24rem 框架里，而不是一个半空的 modal。它是对 [HkModal](./modal.md) 的薄包装——框架、压暗的背景、焦点陷阱、Escape 与遮罩路径全归 modal——它自己的契约讲的是*一次决定*意味着什么：窗口自带的控件走哪条路，调用方收到两个 emit 中的哪一个。

- 当答案是二选一、句子又很短时用它：「删除这 3 条规则？」——一个动词加一个取消。
- 当表面上有表单、多个字段，或有必须让用户先读完才能动手的内容时，用 [Modal](./modal.md)；需要带复选框或键入式确认的更长决策，modal 同样是合适的宿主。
- 需要在并不渲染组件的调用点以命令方式拉起确认时，用 [MessageBox](./message-box.md)——承载同一对按钮的命令式兄弟。

## 导入

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust 形态是普通函数 `ConfirmDialog(ConfirmDialogProps { … })`。在 `rsx!` 里每个 prop 都可以省略，关闭时什么都不渲染。注意 Vue 一侧的打开标志叫什么：这个组件用的是 `open` / `update:open`，**不是** `modelValue`。

## 一次决定、两个按钮与一条关闭路径

这一对按钮住在 modal 的页脚带里：**主操作在前**，取消在后——这是与全族共享的 message-box 次序。这一行是纯视觉行，所以在 `dir="rtl"` 下不需要任何重排逻辑就会镜像。消息在上方的内容区，垂直居中并带 4rem 的下限，所以只有一行的确认不会显得憋屈。

`confirmVariant` 决定确认按钮的墨色：`danger`（默认——确认通常都关乎不可撤销的事）或 `primary`。取消按钮永远是 `secondary`。prop 为空时两个标签分别回落到本地化的 `hikari::confirmDialog.confirm`（「Confirm」）与 `hikari::confirmDialog.cancel`（「Cancel」），所以页面上永远不会出现一个没翻译的空按钮。

`loading` 会锁住这次决定：✕ 消失（modal 以 `closable: false` 渲染），取消按钮 `disabled`，确认按钮显示忙碌态。这正是调用方在等待确认背后的动作时想要的样子——什么都不会被回答两次。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```
```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

两张卡片画的是同一个 24rem 框架，带标题栏和页脚上的那一对。快照里两个按钮都不做事；在 Vue 一侧接上那三个 emit，在 Rust 一侧接上那两个 `on_*` 处理器。

## 窗口控件做什么——以及为什么它永远不是空操作

`open` 在两种形态里都**归调用方所有**，所以一次关闭只是一次请求：组件告诉调用方该关了，自己继续渲染，直到调用方把标志写回去。要紧的部分是这次关闭走*哪一条*通道。

**[D]** Vue 与 Rust 对窗口控件含义的理解不一致，而 Vue 的行为才是产品需要的那个：

- **Vue**——`onModalUpdate` 检查 modal 发来的请求。`true` 原样转成 `update:open`；`false` 走 `onCancel()`，它发出 `cancel` **和** `update:open(false)`。所以 ✕、遮罩按压与 Escape 全都算**取消**：等待答案的调用方得以落定，窗口也降下来。这是刻意的——更早的行为只把关闭转发成 `update:open`，结果对话框留在屏上、调用方的 promise 一直挂着直到卸载（2026-09-11 事故）。
- **Rust**——`on_close` 是**独立的第三条通道**：窗口控件只调 `on_close`。`on_cancel` *不*发出，`on_open_change` *不*以 `false` 调用。因此只接了 `on_open_change` 的宿主会看到一个像空操作一样的 ✕，直到它也接上 `on_close`。

`loading` 在两边都如实镜像：modal 上是 `closable: false`、取消按钮禁用、确认按钮忙碌。Vue 在这个状态下 ✕ 已消失，所以窗口控件那条路被彻底封死。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```
```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

忙碌态框架：标题栏里没有 ✕（modal 以不可关闭渲染），取消按钮变灰，确认按钮转圈。两张卡片是同一个状态，也都不改变它——`loading` 是 prop，不是组件自己会结束的东西。

## 比看上去更宽：哪些东西没有转发

包装层只渲染 modal 表面的一部分固定子集，而这个子集就是全部契约：`title`、`closable` 与宽度预设 `24rem`，加上消息与那一对按钮。HkModal 上其余的一切都够不着——而且两套实现在*这一对按钮画在哪里*上也不一致：

- **[D] 这一对画在哪。** Vue 把确认按钮对放进 HkModal 的 `footer` 插槽（2026-11-05 的一次迁移，也就是 [MessageBox](./message-box.md) 用的同一个插槽），所以按钮坐在那条带边框的页脚带里。Rust 镜像把消息*和* `hk-confirm-dialog-actions` 行一起作为 `Modal` 的内容区子节点传进去，于是这一对渲染在**内容区内部**，位于框架底部内边距之上，也没有分隔条。类名完全相同（`hk-confirm-dialog`、`hk-confirm-dialog-message`、`hk-confirm-dialog-actions`、`hk-confirm-dialog-btn`），共享样式表对两种位置的这一行尺寸一致；差别只在带。
- **按钮渲染器。** Vue 用 `HButton`（`size="md"`）；Rust 镜像用 crate 自己的 `Button`，`ButtonSize::Md`。两者发出相同的类名契约（`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`），所以这一行看起来一样；把它当作同一个按钮，而不是第二个功能。
- 两种形态都不暴露 `width`、`padding`、`surfaceTitle` 或 modal 的任何运行时 prop：那些决定是封闭的。确认如果需要其中之一，它就不再是确认了——用 [HkModal](./modal.md) 搭。
- `title` 是可选的，省掉它是有代价的。modal 的标题带在存在标题、header 插槽**或** `closable` 时渲染，所以这里的头部永远存在——一个无标题确认会渲染出装着**空 `h2`** 和 ✕ 的横条，它的无障碍名称也是空的。凡是屏幕阅读器会碰到的东西，都传个标题。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```
```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

只有消息、使用默认标签对的确认：「Confirm」与「Cancel」在两边都来自 i18n 资源包，所以同一条围栏在任何页面上都渲染本地化的按钮。这条围栏渲染出的 Rust 标记是框架上的 `aria-label=""`、头部里一个空的 `<h2 class="hk-modal-title"></h2>`，以及内容区里的那一对按钮——这正是这个形态上线前必须补一个 `title` 的原因。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**属性** — `ConfirmDialog`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## 无障碍

- 表面就是 modal 的：`role="dialog"`、`aria-modal="true"`、被困住的 Tab 循环，以及关闭时把焦点还给打开者。确认框架宽 `24rem`；在触摸宽度下两个按钮长到最小 44px 的点击目标，且各自按自己的文案定宽——长确认文案仍保有它的内边距，不会被压到贴边。
- 无障碍**名称**来自 modal 的 `aria-label`，也就是 `title`。没有标题的确认是一个无名对话框，而消息文本是*内容*，不是名称——永远要传 `title`。
- 主动词在 DOM 里排第一，与 message-box 一族一致。`confirmVariant="danger"` 是组件自己携带的唯一信号——而且它只是颜色；措辞（说「Delete」而不是「OK」）是调用方的事，而它才是屏幕阅读器真正念出来的东西。
- 默认标签经 `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel` 本地化，所以不传标签的确认仍会以页面语言播报；自定义标签会悄悄替换掉那个回落，因此得自己翻译它。
- **[D]** Rust 框架无条件写 `aria-label`，所以无标题的确认渲染出 `aria-label=""`，而不是像 Vue 那样干脆省掉这个属性。两种情况下对话框都是无名的——区别只在于属性在不在。
- `loading` 期间取消按钮 `disabled`，✕ 根本不渲染——所以这个对话框是一个真正的死胡同，直到调用方清掉标志。务必让被等待的工作无论如何都把状态落定（失败时也置 `loading: false`，或关掉对话框），否则用户就被困在一个再也关不掉的 Escape 键上。
- **[D]** Rust 的窗口控件在键盘或遮罩关闭时走的是 `on_cancel`，但从不调用 `on_open_change(false)`，所以把 `on_open_change` 当成唯一关闭通道的宿主看不到它关闭。请用 `on_cancel` 处理关闭；如果还需要打开标志被翻转，这个组件给不了——那就用 `Modal` 自己搭。

## 相关组件

- [Modal](./modal.md)——本组件所建立的框架，也是更长决策的宿主。
- [MessageBox](./message-box.md)——承载同一对页脚按钮的命令式兄弟。
- [AdaptiveDialog](./adaptive-dialog.md)——外壳会自适应的对话框，用于手机流程不同的时候。
- [Drawer](./drawer.md)——替代居中打扰的、停靠在边缘的表面。
- [ProgressDialog](./progress-dialog.md)——不可关闭的忙碌窗口，当答案是「等待」而不是「选择」时。
