---
title: SecretRevealModal 密钥揭示对话框
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal 密钥揭示对话框

`HkSecretRevealModal` 是只显示一次的密钥面板：一个 API key、一个 token 或一个生成的密码被恰好显示一次，带一句「只显示一次」的提示和一个复制动词，因为服务以后再也不会显示它。值是 prop——它从哪来、何时丢弃（通常是关闭时）由调用方决定。

- 在创建流程的末尾用它，当刚创建的凭据必须在消失前被复制走：一个新的 API key、一个签名密钥、一个邀请链接。
- 当值是用户*自己输入*的输入项时用 [MessageBox](./message-box.md)；这个面板永远显示一个用户尚未拥有的值。
- Rust 镜像加了一道 Vue 形态没有的长按揭示闸（见第二节）——在一条两边都跑的流程里承诺「值就在屏上」之前，请先读那处差异。

## 导入

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```
```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Rust 一侧有两个导入事实要紧。第一，**镜像住在 `theme` 模块里**，与设置和主题对话框相邻，而 crate 根的 `pub use theme::*` 被它显式的 `pub use theme::{…}` 列表遮蔽了（那个列表点名的是 provider、调色板与钩子，不是对话框）——所以 crate 根 glob 带不进 `SecretRevealModal`，必须用指名路径。第二，`rsx!` 组件块收的是裸标识符：块级的 `use hikari_components::theme::SecretRevealModal;` 才能让 `SecretRevealModal { … }` 在宏里解析。对着围栏闸试过三种写法，下面三种结果都是真的：

- `use hikari_components::theme::SecretRevealModal;`（块级）+ `SecretRevealModal { … }`——**能编译**，也是这里的围栏所用的（`SecretRevealModalProps` 来自 prelude）。
- `rsx! { theme::SecretRevealModal { … } }`——**失败**：``error: unexpected token``，插入符落在标签的 `::` 下。组件块收的是裸标识符。
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` 作为普通函数调用、其 vnode 以 `{node}` 渲染——**能编译**：完全限定路径在 Rust 里没问题，只是不能在组件块里。`use hikari_components::theme::*;` 也行，代价是把整个 theme 模块的名字都拉进围栏。

`SecretRevealModalProps` *是*在 prelude 里的（它与其他 theme props 一起再导出），所以第二行就够拿类型——第一行那个指名 `use` 只管组件函数本身。

## 面板：提示、值框与复制动词

框架是一个 34rem 的 [Modal](./modal.md)，其标题被组合成 `"{label} — {title}"`，其中 `title` 默认本地化的「Secret」，`label` 是调用方给这个密钥起的名字（「API Key」「Webhook signing secret」）。显式的 `title` 完全压过组合——包括空字符串，那是 Vue 的 nullish `??` 与镜像的 `Some("")`。

内容区分三部分。一行提示（警告字形加 `notice`，默认「Shown only once」）——正是这句话让用户不至于过早关掉对话框。一个 `code.s-secret-modal-value` 框装着密钥，以 `data-revealed` 作状态钩子。以及一行动作，含复制动词：它是一个原生 `button`、带自己的样式表类，而不是库里的 `Button`，并且像 Vue 一样受非空 `value` 约束——空白字符也算密钥。

页脚是单个 secondary 的「Close」动词，发出 `update:modelValue(false)`。复制**不会**关闭面板：一个粘贴错了的值还需要再复制一次。

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```
```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

两张卡片都画出这个面板。TSX 卡片明文显示密钥，因为 Vue 就是明文渲染的；Rust 卡片显式传 `revealed: true` 来画出同一个状态，因为快照从不执行长按。去掉那一个字段，Rust 卡片就会遮蔽该值——下一节解释原因。

## Rust 的闸：长按揭示与固定掩码

**[D]** Rust 形态把值挡在一道 Vue 没有的受控揭示之后。`revealed`（默认 `false`）决定 `code` 框里装什么：为真时是密钥；为假时是一个**固定的八点掩码**，既不携带密钥也不携带它的长度。被遮蔽时框上还带 `aria-label`「Hold to show」，以及供宿主样式用的 `data-revealed="false"`。

手势是鼠标家族：`mousedown`（只认主键，并调用 `preventDefault`，所以长按永远不会选中文本）通过 `on_reveal_request` 发出 `true`；`mouseup` 与 `mouseleave` 发出 `false`。这一套里没有 document 级的 pointer-up，所以一个 `buttons == 0` 的 `mousemove` 充当兜底——那是发生在元素从未听说的某个地方的释放。按住移动（任一键按下）是空操作。空密钥不发出任何东西，所以在空框上长按揭示不了不存在的东西。

有两条后果宿主必须预先计划。触摸按压本身不会驱动揭示——没有 `touch*` 绑定，只有宿主平台为一次轻点合成的那些鼠标兼容事件。而且状态是 prop，所以在宿主写入 `revealed: true` 之前什么都不会揭示；这也是本页围栏显式传该标志的原因，因为快照没有指针可长按。

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

默认状态：框显示 `••••••••`，不管密钥的真实长度是多少，复制动词是活的（值非空），无障碍名称告诉用户这个值是刻意藏起来的。对一个还没接 `on_reveal_request` 的 Rust 宿主来说，这是诚实的默认：面板退化成「这里有个密钥，按住看」，而不是在截图里把它漏出去。

## 复制，以及由谁执行

Vue 的复制动词运行剪贴板服务并用本地化轻提示确认；`copied` 只在写入成功时触发，所以被拒绝的剪贴板权限是沉默的，而不是假成功。两边闸门相同：空的 `value` 禁用按钮，处理器再检查一次，所以被禁用的按钮不会被一次误入的合成点击触发。

`[D]` wasip2 没有剪贴板，这个版本也没有轻提示宿主，所以 Rust 镜像通过 `on_copied` 报告按压，由**宿主**执行写入（以及任何确认）。按钮仍然受内容约束——面板从不提供一个办不到的复制——但一个在 `on_copied` 上什么都不做的 Rust 宿主，交付的是一个看得见却什么都不做的按钮。

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

空状态：`value` 是 `""`，所以复制动词带原生 `disabled` 属性渲染，只有 Close 可操作。这是面板打开之后创建调用失败时页面会落到的状态——也正是「禁用是真实属性、不是视觉样式」的原因。

## 交互

交互示例把打开标志与复制确认都放在宿主里，Rust 宿主对 `revealed` 用的也是这个形态。这张卡片的 Rust 一侧就是上面的声明式形态：快照既不跑处理器，也不跑长按。

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**属性** — `SecretRevealModal`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## 无障碍

- 框架是 [Modal](./modal.md) 对话框：`role="dialog"`、`aria-modal="true"`，由组合标题 `"<label> — <title>"` 命名。传一个具体的 `label`——作为对话框名称，「API key」比「Secret」读起来好。
- 提示在阅读顺序里排第一，因为它是真正要紧的那句指示：屏幕阅读器用户应当在到达该值之前先听到「只显示一次」。
- 值框是一个装着纯文本的 `code` 元素，所以它按需逐字符读出，也可以被选中。两边都没有任何由长度推导出来的掩码会泄漏密钥的规模。
- 复制动词是一个受内容约束的真按钮。禁用时它被播报为不可用并被 Tab 跳过；如果用户能到达它，请为那个状态配一个可见的解释（提示行就是合适的地方）。
- 在 Rust 一侧，被遮蔽时值框带 `aria-label`「Hold to show」与 `data-revealed="false"`。揭示通道是绑在 `code` 框上的指针长按（`mousedown` / `mouseup` / `mouseleave` / `mousemove`），不是键盘操作——必须完全可键盘操作的 Rust 表面，请给面板配一个自己的显式揭示控件来写 `revealed`。
- 复制确认在 Vue 上是视觉的（一个轻提示），在 Rust 上归宿主负责。无论你渲染什么确认，都把它作为文本渲染在屏幕阅读器够得到的地方——只在按钮上变个颜色，会让这些用户失去轻提示给到视力正常用户的那个确认。

## 相关组件

- [Modal](./modal.md)——面板所依托的框架与关闭契约。
- [MessageBox](./message-box.md)——命令式提示，用于由用户自己提供的值。
- [CopyBadge](./copy-badge.md)——行内复制入口，当值可以留在页面上时。
- [ConfirmDialog](./confirm-dialog.md)——在密钥被轮换或吊销之前的确认。
