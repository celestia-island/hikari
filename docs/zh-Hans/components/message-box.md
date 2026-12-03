---
title: MessageBox 消息框
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox 消息框

`HkMessageBox` 是 Windows 风格的消息框：一个 26rem 的小 modal，用来显示一条通知、问一个是非问题，或收集**一个**值。在 Vue 一侧它不是一个组件——它是一个带三个命令方法的服务对象，每个方法挂载自己短命的宿主并返回一个代表用户决定的 promise。

- 从那些自己没有渲染树、无法承载对话框的代码里用它：一个点击处理器、一个键盘快捷键处理器、表格行回调里的删除确认。调用点 await 那个 promise 再据此行动。
- 这个框刻意做到最小——最多一个输入项，没有给任意内容的插槽。一旦你需要两个字段、一个复选框或一个列表，就用 [Modal](./modal.md) 搭一个带表单的真对话框，把它作为组件挂载。
- Rust 一侧是相反的形态：`MessageBox` 是一个普通 `#[component]`，`open` 时渲染同一个框，并通过 `on_resolve` 汇报——它是一个组件镜像，不是服务。下面最后一节讲的就是这处差异。
- 对页面*确实*会渲染的决定，[ConfirmDialog](./confirm-dialog.md) 是按钮顺序相同的声明式孪生。

## 导入

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox` 是一个对象字面量，不是组件：`HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)`——上面没有别的东西。Rust 形态是普通函数 `MessageBox(MessageBoxProps { … })`；在 `rsx!` 里除 `message` 外每个 prop 都可以省略，而打开状态放在组件自己的注册表里，不在 prop 里。

## 三条命令，三种 promise 类型

`alert` 在被关闭时 resolve `void`。`confirm` 在确认动词上 resolve `true`，在取消、Escape 或背景按压上 resolve `false`。`prompt` 在确认时 resolve 字段的字符串，在任何关闭方式下 resolve `null`。无论哪种情况，关闭通道都只把 promise 落定一次——取消与确认抢跑也不会让它 resolve 两次，因为每次调用都在一个一次性标志后面 resolve 自己的 promise。

这个框在宏任务上打开（`setTimeout(…, 0)`），从不在调用方的点击派发中同步打开：一个在派发中途挂载的框，会看到同一场点击抵达它刚注册的 document 级监听器，于是立刻把自己关掉。宿主在离开过渡结束时回收，最迟 360ms；另外还有一个五分钟的安全网，给永远不会被回答的框兜底——一次丢失的 `afterLeave`（路由切换清空了 DOM）不能把应用漏掉。

`tone` 同时做两件事：它决定图标墨色与确认按钮的调门（`danger` → danger，其余一切 → primary）。取消按钮在 `alert` 下隐藏——按定义 alert 没有取消——对任何设了 `hideCancel` 的框也隐藏。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```
```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

TSX 卡片就是整个 API：三个按钮，每个触发一条命令。按一下，框就出现在页面上方。Rust 卡片是确认形态——一个带 tone、两个动词与请求身份的组件——因为快照从不执行命令；`alert` 与 `prompt` 变体在本页更下方各有自己的 Rust 卡片。

注意两个动词的顺序：确认按钮在前，取消在后——与 [ConfirmDialog](./confirm-dialog.md) 共享的桌面「确认在左 / 取消在右」惯例。这个顺序不是随 RTL 翻转的；那一行按书写方向排布。

## 输入字段，以及是什么在校验它

`prompt` 最多一个字段，由 `HkMessageBoxPrompt` 描述：初始 `value`、`label`、`placeholder`、`"text" | "password" | "number"` 的 `type`、给前后缀用的 `prefix` / `suffix` 渲染函数（一个国际区号芯片、一个单位），以及确认时调用的 `validate(value)` 钩子。在 Rust 一侧，同样的形状是 `MessageBoxPromptSpec`（`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`）；它的前后缀是 `Option<Element>` 插槽而不是渲染函数，所以宿主传 `Some(rsx! { … })`。`validate` 返回一个错误字符串来**阻止**确认；该字符串显示在字段下方，框保持打开。一次新的按键会清掉失败的校验，所以用户永远不会被一句过时的提示困住。Enter 确认（Vue 会检查 `isComposing`，所以 IME 候选列表不算提交）。

空值默认不是校验失败：`validate` 是唯一的规则，所以没有校验器的框接受空字符串。需要必填时写 `validate: (value) => (value.trim() ? undefined : "Enter a name")`。

**[D]** Rust 镜像渲染 crate 的 `Input`，直到 `HkInput` 镜像落地；它的标签行与校验行用 `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error`——这些类 Vue 的样式表并没有样式化，所以它们画成字段后面的普通行，而 Vue 把错误放进输入框自己的错误插槽。两边都靠 Enter 确认。校验器本身是一个 `Rc<dyn Fn(String) -> Option<String>>`（`MessageBoxPromptSpec::validate`）；下面的卡片把它留成 `None`，因为快照没法往字段里打字来展示失败的情形。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```
```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

TSX 卡片真的会跑校验器——按「Create a key」，打一个字符，按 Enter，看错误挡住确认直到下一次按键。Rust 卡片声明同一个已预填 `ci-runner` 的输入；快照没有键盘，所以它只画字段和动词，别的什么都不画。

## Rust 镜像：一个组件，不是服务

这是在比较两侧之前必须弄对的一件事。Vue 的 `HkMessageBox` *就是*一个服务：`HkMessageBox.confirm({…})` 创建应用、promise 与拆卸，调用方手里唯一的东西就是那个 promise。Rust 没有 promise，所以 `MessageBox` 是一个把类 `open` 的生命周期烤进一个小型模块注册表的组件：

- 框只在它的注册表条目处于打开时渲染。条目以 `instance_key` 为键（默认 `"message-box"`；同一页面上两个框必须传不同的键）并用 `request_id` 打戳。**重新展示一个已经落定的框的宿主必须传新的 `request_id`**——注册表保留着已落定标志，落定之后的同一请求会什么都不渲染。Vue 不需要这样，因为每次 `show()` 都挂载一个新宿主。
- 结果以 `MessageBoxOutcome` 抵达 `on_resolve`：`AlertDismissed`、`Confirmed`、`Cancelled`、`PromptValue(String)` 或 `PromptCancelled`。这就是把 promise 载荷摊平成枚举，而一次性闸门住在注册表里，所以同一 tick 内抢跑的确认与关闭仍然只落定一次。
- 恢复路径不是调用点的 `.then()`，而是宿主自己持有的标志：宿主保存「哪个框是打开的」——一个请求 id 的 `Signal<String>`，或一个 `Signal<Option<Request>>`——并在 `on_resolve` 里把它写回 `false`/`None`。这与本库其他每个对话框一样，是同一套调用方持有的契约。
- `hide_cancel` 镜像 Vue 的 `hideCancel`，`kind` 决定存在哪些动词：`Alert` 没有取消，`Confirm` 与 `Prompt` 各有一个，除非设了 `hide_cancel`。
- 输入字段的错误路径在镜像里是活的，crate `Input` 上那条回车即确认的边沿也是。该输入框在这个版本里没有密码变体（它退回到普通的 `type="password"` 字段，而不是 Vue 那种画布点阵表面），所以 `"password"` 的输入会被遮蔽但不是点阵化。错误路径本身：`MessageBoxPromptSpec::validate` 是一个 `Rc<dyn Fn(String) -> Option<String>>`，在确认落定之前运行，返回的任何字符串都被存进注册表并画在字段下方；一次按键就会清掉它。两边都靠 Enter 确认，但 Vue 还会跳过合成中途到达的键（`isComposing`），而这一套的 `KeyboardEvent` 不带这个标志（`Input` 自己的 Enter 守卫也是同一条注记），所以一个确认 IME 候选列表的 Enter 也会顺带提交这个框。

`on_resolve` 对每个请求恰好触发一次：Vue 在落定时 resolve 它的 promise，镜像在落定时调用处理器，此后每次都是空操作。

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

alert 框：一个动词、没有取消、成功 tone 的对勾字形。屏上没有别的东西——alert 没有什么可决定的，这正是它的取消按钮根本不存在、而不是用 CSS 藏起来的原因。

## 交互

`HkMessageBox` 从处理器里调用并 await；没有渲染期状态需要管理。下面的示例是真实的调用点：一个先问再做、且只有问完才动手的破坏性动作——以及在第二次调用里，一个在校验器抱怨时重新追问的输入。这张卡片的 Rust 一侧就是上面的声明式形态；快照没有处理器可跑。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**属性** — `MessageBox`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## 无障碍

- 这个框是 `role="dialog"` 加 `aria-modal="true"`，由它的标题命名（`title`，否则按类型本地化的回落：「Notice」「Please confirm」「Input」）。Escape、背景与 ✕ 都算取消，关闭之后框也绝不会停在半开状态。
- 消息是纯文本——永远不被当作 HTML 解释——而且是框唯一接受的内容。当 `tone="danger"` 时文本块带 `role="alert"`，所以屏幕阅读器在紧急消息出现时就会播报。
- tone 字形是 `aria-hidden`：紧急感在措辞里、在确认按钮的调门里，而不在一个屏幕阅读器叫不出名字的颜色里。
- 焦点落到框架内的第一个控件（确认按钮），关闭时还给打开者——那是 [Modal](./modal.md) 的陷阱。在 Rust 一侧没有陷阱；宿主自己放置并恢复焦点。
- 输入的错误经由输入框自己的错误插槽播报，字段也保留它的标签；框的确认按钮保持可聚焦，所以键盘用户不必移动就能重试。
- `confirmText` / `cancelText` 是调用方提供的字符串，所以必须被精确描述的命令（「Delete 3 rules」而不是「OK」）能这么说。让它们是动词，不是名词。

## 相关组件

- [ConfirmDialog](./confirm-dialog.md)——同样的是非决定，以组件形式给出，给已经自己渲染对话框的页面用。
- [Modal](./modal.md)——框背后的框架，也是表单超出单个字段之后正确的宿主。
- [ProgressDialog](./progress-dialog.md)——长时间运行的对应物，用于比单个答案更长久的工作。
- [Toast](./toast.md)——非阻塞通知，用于任何用户不必确认的事情。
