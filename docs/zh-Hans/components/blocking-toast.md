---
title: 阻塞提示
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast 阻塞提示

`HkBlockingToast` 渲染轻提示形状的、阻塞流程的同意询问：一张紧凑卡片，坐落在瞬态栈所用的同一个固定顶部行尾列里，装着 tone 字形、可选加粗标题、消息、一个 Confirm 按钮和一个 Cancel ✕。它从不自动消失——流程等用户的回答，或等一个可选的超时。它是闸门 `useBlockingToast` / `use_blocking_toast` 的渲染器；`BlockingToastCard` 是那张卡片（Vue：`HkBlockingToastCard`），随安排它的宿主一起记录。

- 当答案阻塞调用方时用它——「Remove this device?」「Let this group's admins view your usage?」——而一个居中 modal 又太重时。
- 用户可以忽略的消息是 [Toast](./toast.md)；会持续成立一阵的条件是 [PersistentToast](./persistent-toast.md)。
- 询问会**堆叠**：每次 `showBlockingToast` 调用都立刻渲染自己的卡片并独立落定。第二个询问从不等待第一个。

## 导入

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

Vue 组件导出为 **`HBlockingToast`**（不是 `HkBlockingToast`）。Rust 形态是宿主的 `BlockingToast(BlockingToastProps { … })`，以及单张卡片的 `BlockingToastCard(BlockingToastCardProps { … })`。

## 提问：Vue 上是 promise，Rust 上是回调

`showBlockingToast(message, options)` 在 Vue 上返回 `Promise<boolean>`：Confirm 时 `true`，Cancel **或**超时时 `false`。Rust 的闸门没有什么可 await 的，所以结果以回调形式到达——`BlockingToastOptions` 上的 `on_confirm`、`on_cancel`、`on_timeout`——而 Vue 折到一起的两个结果在这里是分开的，因为超时通常想要不同的文案。把同一个处理器传给 `on_cancel` 和 `on_timeout`，就能拿回 Vue 的形状。`resolveBlockingToast(id, true)` 以程序方式落定一个询问；`clearBlockingToasts()` 把所有待定询问都作为已取消落定。

闸门从一个队列渲染，所以请在壳层**挂载一次**宿主，就在轻提示宿主旁边。每张卡片带 `role="alertdialog"`，`aria-label` = `title ?? message`；Confirm 按钮在 danger 卡上是 `danger`、在另外两种上是 `primary`，永远是小号；Cancel 是尺寸 24 的家族 ghost ✕，其无障碍名称是解析出的取消标签，而按钮顺序是**主动作在前（左）、关闭在后（右）**——与其他确认表面一致。

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```
```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

两张卡片问同一个问题。TSX 那张是活的：按 Remove 或 Keep device，它下面的那行就翻成 `removed` 或 `kept`；放它 30 秒，它就翻成 `kept`——超时 resolve `false`，与取消产生的值相同。Rust 卡片是静的：danger tone、`Alert` 字形、danger 按钮里的 Remove，以及作为 ✕ 名称的 Keep device；在示例里按它什么都不落定，因为文档页没有挂载 store。

## Tone、标签与 Rust 的接缝

三种 tone：`info`（默认，「Confirm」）、`warning`（一个 `AlertTriangle` 字形）与 `danger`（破坏性的那个）。每个标签都回落到 i18n——`hikari::blockingToast.confirm` / `hikari::blockingToast.cancel`——所以没传 `confirmLabel` / `cancelLabel` 的卡片仍以用户的语言读出；取消文本**只**活在 ✕ 的无障碍名称里（`aria-label` + `title`），从不作为可见文本出现。

> **Rust 差异，源码里写明的。** Rust 的确认按钮直接发出 `hk-btn*` 契约（`hk-btn hk-btn-primary hk-btn-sm`），而不是组装 Rust 的 `Button`——它如今就是 `HButton` 的镜像、发出同样的 `hk-btn*` 类，所以差异只在代码形态而不在标记；容器就地渲染，没有逐卡的行内 z-index（样式表的分带给卡片排序，最新的在最后）；过渡与离开几何钉位没有复刻；而 danger 字形是 `MdiIcon::Alert`，因为 lucide 的 `XCircle` / `CheckCircle` 并不是这些名字所画的字形（打包的是 `circle-alert` 与 `check`）。

> **Rust 缺口。** `BlockingToast` 以 `items` 收它的 prop（`Option<Vec<BlockingToastItem>>`，`None` 渲染共享队列）——没有任何 prop 能让文档页展示它没有排队的卡片，而围栏里的 `BlockingToast { items: … }` 编不过：`error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`。`BlockingToastOptions` 还携带 `on_confirm` / `on_cancel` / `on_timeout`，而 Vue 的选项只携带数据，所以直接用 `BlockingToastItem` 造卡片；`timeout_ms: blocking_toast_timeout_ms(Some(n))` 是 store 施加的同一次归一化（`Some(0)` 意思是「不超时」）。

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

同一表面上的警告卡：三角形字形、一行标题、消息，以及作为确认标签的 Retaliate。`cancel_label` 留空，所以 ✕ 由 i18n 默认的「Cancel」命名——那是回落路径，不是缺少名称。

<!-- api:start -->
## API

### Vue

### Rust

**属性** — `BlockingToast`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**属性** — `BlockingToastCard`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## 无障碍

- 卡片是 `role="alertdialog"`，`aria-label` = `title ?? message`，所以一次播报命名的是那个问题，而不是念原始的正文。
- 与 modal 不同：没有焦点陷阱、没有滚动锁、没有初始焦点——询问等待期间用户可以在别处继续工作。卡片靠正常的 Tab 顺序抵达，而且它**不是**活动区域，所以排队的询问不会在每次无关更新时被重复播报。
- Confirm 按钮的可见文本就是它的名称。Cancel 控件是一个图标按钮，其 `aria-label` 与 `title` 是解析出的取消标签，所以即使按钮只显示一个 ✕，「Keep device」也会被听到。
- 顺序两次编码意义：字形命名 tone，而主动作 / 关闭的顺序（确认在左、取消在右）是各确认表面通用的家族惯例。
- 超时对辅助技术是沉默的：没有任何东西会播报这个询问将要过期。如果截止时间要紧，就把它写进消息里。

## 相关组件

- [Toast](./toast.md)——这些卡片旁边的瞬态栈。
- [IconButton](./icon-button.md)——取消所骑的 ghost ✕ 座位。
- [Button](./button.md)——确认按钮克隆其间距与标签的按钮家族。
- [PersistentToast](./persistent-toast.md)——条件成立期间常驻的芯片，而不是只问一次。
