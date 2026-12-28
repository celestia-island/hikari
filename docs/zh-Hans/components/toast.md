---
title: 轻提示
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast 轻提示

`HkToast` 渲染那摞瞬态角落提示：固定顶部行尾列里每个**类型**一张卡片，每张卡显示一条消息（最近一条完成换入的）、一个按类型的字形、一个可选的「N msgs」计数器、一个可选的行内动作按钮、一个可选复制按钮和一个关闭 ✕。它是 store `useToast()` / `use_toast()` 的渲染器；store 决定摞什么，卡片只负责画。

- 当页面需要说一句话同时继续工作时用它——「Saved」「Upload failed」。经 store 推（`toast.success("…")`），永远不要手动挂载卡片：按类型的槽位、时长、消息上限与定时器都归 store。
- 一个必须在流程继续之前被**回答**的提示是 [BlockingToast](./blocking-toast.md)——它从不自动消失。
- 活在控件条上、跟着某个条件的状态芯片（一次进行中的加载、一次上游故障）是 [PersistentToast](./persistent-toast.md)；这样一排放不下时用 [PersistentToastGroup](./persistent-toast-group.md)。

## 导入

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

Vue 组件导出为 **`HToast`**；`HkToast`（以及 `HkToastItem`）不在根入口，所以 `import { HkToast } from "@celestia-island/hikari"` 解析不了——用 `HToast`。它的 prop 是 `teleport`，默认 `true`。Rust 形态是 `Toast(ToastProps { … })`。

## 每个类型一个槽位，以及消息如何落进去

推送按**类型**聚合：`error`、`success`、`warning`、`info`、`loading`——每类至多一个槽位，按首次推送排序。同一类型的每一次后续推送都追加进该槽位的消息列表，最多 `MAX_TOASTS_PER_SLOT`（5）；超过就**丢掉最旧的一条**。连续两次推入相同文本算**重复**：它替换上一条而不是追加，复用其 id，并重新起算关闭时钟。`count > 1` 时卡片显示「N msgs」计数器，而正文一次仍只显示一条——最新那条，等它的换入窗口关闭之后（见下）。

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```
```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

TSX 卡片在挂载时种下三个槽位——一个绿色 success、一个蓝色 info、一个红色 error——各有自己的字形与自己的时钟。Rust 卡片是**定格帧**：什么都没推，所以这摞就是空列。那一侧的 store API 是 `use_toast()`，一个可拷贝的 `ToastStore` 句柄，带 `success`、`error`、`show`、`push`、`loading`、`remove` 与 `slots`。

## 动作按钮、复制按钮与关闭 ✕

行内动作（`action.label` + `action.onClick`，今天就是删除之后的「Undo」）**归最近一次推送所有**：每次推送都设置或清除它，所以一条普通消息会把按钮从共享槽位里拿掉。动作是一次性的，而且卡片**先**关闭、处理器**后**执行——一个抛异常的处理器无法把已关闭的轻提示留在屏上。`copyable` 是单调升级（显式 `true` 会把整个槽位打开且永不再关），只有 `error` / `warning` 默认为 `true`；复制载荷是每条堆叠消息用空行连接起来。✕ 永远移除整个槽位。

Rust 宿主自己提供剪贴板落点：`Toast { on_copy }` 是一个 `Callback<String>`，接收那段连接后的文本，因为 crate 不暴露剪贴板操作。在 `ToastItemView` 里面同一条接缝就是 `on_copy`。

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

一个槽位、两条消息、最新那条被显示、计数器读作「2 msgs」。卡片带着行内动作、复制按钮和 ✕——一行三个控件。Vue 卡片是 live 的：✕ 从 toast store（文档页共享的模块级单例）里移除该条，复制按钮写剪贴板，Retry 执行一个空回调。Rust 卡片是定格帧——它的控件不会动作。

## 计时、轮换与 Rust 差异

每个类型有默认时长：`error` / `warning` 30 秒，`success` / `info` 3 秒，`loading` 永不（`0`）；逐次调用的 `duration` 会覆盖它，`0` 意思是「等 ✕」。时钟在每次向该槽位推送时**重新起算**。多条消息堆叠时，正文以 out-in 方式换到最新那条（约 150 ms 的窗口）——你在快照里看到的卡片是那次轮换的单独一帧，永远不是动画。

> **Rust 差异，源码里写明的。** store 是一个线程本地单例、被每个 `Toast` 宿主共享，所以两个挂载着的宿主渲染同一摞；样式表的 `hk-toast-enter/leave/move` 过渡类与离开几何钉位没有复刻（被移除的槽位在下次渲染时就不在了）；容器就地渲染——`position: fixed` 干活——并失去 overlay 根的层叠栅栏；`error` 用 `MdiIcon::Alert`、`success` 用 `MdiIcon::Check`，这些名字画的是 lucide 的 `circle-alert` 与 `check`，而不是 Vue 所用的 `XCircle` / `CheckCircle` 这对孪生。

> **数字字面量。** 上面的示例用不带数字分隔符的写法拼出时长（`Some(30000)`），与类型默认值的读法一致（`error` / `warning` 30 秒，`success` / `info` 3 秒）。这是风格而非限制——`Some(30_000)` 这种分组写法也是普通 Rust，能正常编译。

> **Rust 缺口。** `Toast` / `ToastItemView` 在 Rust 里不收 icon prop：`ToastItemViewProps` 是 `slot`、`displayed`、`on_remove`、`on_copy`。在 `rsx!` 块里传 `icon: …` 会以 `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'` 失败。渲染 `Toast` 本身是能编的——它会挂上线程本地 store 的容器并打印 store 里已有的内容（`Toast {}` 渲染出一个空的 `div.hk-toast-container`），这正是「宿主还没推送任何消息」时的诚实快照。

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```
```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

TSX 卡片以 `teleport: false` 挂载这摞——那是拥有自己层叠上下文的宿主外壳所用的脸面，否则被传送的分带会被外壳自己的背景压住。Rust 卡片是单消息形态：一条 warning、复制按钮、无计数器、无动作。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**属性** — `Toast`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**属性** — `ToastItemView`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## 无障碍

- 每张卡片都是自己的活动区域：`error` 用 `role="alert"` + `aria-live="assertive"`，其他每个类型用 `role="status"` + `aria-live="polite"`。因此错误会打断屏幕阅读器，其余则排在它正在念的东西后面。
- 计数器（「2 msgs」）是活动区域里的纯文本，所以它与身边那条消息一起被播报——不是一次单独的更新。
- 复制与关闭控件是真按钮，无障碍名称来自 i18n 字符串 `hikari::toast.copy` / `hikari::toast.close`（外加悬停提示用的 `title`）；行内动作的可见标签**就是**它的名称——Vue 刻意不加 `title`，所以提示永远不重复按钮上的字。
- 消息 span 的 `title` 是全文，那是对一条被夹到三行的消息唯一的悬停选项。
- 这摞是一个固定列，没有地标角色，自身除了每张卡上的按钮之外没有任何可聚焦的东西；轻提示从不接收焦点，所以键盘用户只有 Tab 进那个角落才够得到它的按钮。

## 相关组件

- [BlockingToast](./blocking-toast.md)——等待答案的轻提示形状的询问。
- [PersistentToast](./persistent-toast.md)——条件成立期间常驻的控件条芯片。
- [PersistentToastGroup](./persistent-toast-group.md)——这样一排带「+N」溢出的芯片。
- [IconButton](./icon-button.md)——卡片所承载的复制 / 关闭座位。
