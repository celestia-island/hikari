---
title: ProtocolModal 协议对话框
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal 协议对话框

`HkProtocolModal` 是条款 / EULA / 隐私 modal：一段你必须读完的 markdown 内容，底部有一个 Decline 和一个 Accept 动词。它是对 [Modal](./modal.md) 的薄包装——框架、背景与关闭路径都归 modal——它自己的契约讲的是：对于一个内容区是一份文档的表面，「接受」意味着什么。

- 当用户必须先同意某件事才能继续时用它：首次运行的许可证、一份数据处理通告、政策变更后的重新同意。
- 当问题只有一句话、无需阅读时用 [ConfirmDialog](./confirm-dialog.md)；正文只有一段话的协议属于那里，不属于这里。
- 内容区永远是 markdown（`content`），永远不是插槽：两套实现用不同的渲染器渲染它，这个差异在下面记录，而不是被藏起来。

## 导入

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `ProtocolModal(ProtocolModalProps { … })`。在 `rsx!` 里每个 prop 都可以省略；`open: false`（默认）时它什么都不渲染。

## 受控打开，以及三个页脚动词

`modelValue`（Rust：`open`）是调用方的状态。关闭框架——✕、背景按压、Escape——只带着 `false` 发出 `update:modelValue`；那算不算拒绝由调用方决定，而这正是协议的要点：关闭不等于拒绝。

接受与拒绝是分开的 emit（`accept` / `decline`，Rust 里 `on_accept` / `on_decline`），而且**无论哪一个之后组件都不会自己关闭**——接受意味着什么由调用方决定（记录同意，然后关闭；记录拒绝，然后带着不同结果关闭）。Rust 那些显眼的辅助函数是同一条规则上的纯函数：`protocol_modal_actions(content, accept_label, decline_label)` 按 Vue 的顺序、带 Vue 的启用标志返回这三个动词，而 `protocol_modal_can_accept(content)` 是那道闸。

页脚顺序是 Copy、Decline、Accept，调门依次为 secondary、secondary、primary。顺序与禁用标志不是装饰：Copy 与 Accept 都受非空 `content` 约束，所以文档加载失败的 modal 无法被接受——而空字符串是唯一的约束条件，空白字符也算内容。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```
```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

两张卡片都画出打开的文档：48rem 框架、带 ✕ 的标题行、渲染后的 markdown，以及三个动词。TSX 卡片的动词只发出事件、不关闭；Rust 卡片的动词接法相同，但快照不跑处理器。

## 宽度、单滚动条规则与窄屏

`width` 接受预设（`xs` … `xl`）或任意 CSS `max-width` 值，默认 `48rem`——比表单对话框宽，因为内容区是阅读宽度下的散文。`[D]` Vue 形态把该 prop 类型化为 `ModalWidth`（命名预设）；其他任何 CSS 长度在运行时都能用，但 Rust 形态收的是普通 `String`，差别是类型检查的严格度，不是行为。

每个窗口恰好一条滚动条：内容区随内容增长，[Modal](./modal.md) 的内容区滚动体是唯一的滚动器。旧的 `bodyHeight` prop——一个嵌在 modal 自己滚动器里的、带高度上限的滚动区域，也就是本库存在的意义所要消除的双重滚动——已作为死 API 退役；这一族里从来没有消费者传过它。`.s-protocol-modal` 包装类是一个外壳钩子类，不是被绘制的表面：一切视觉都来自 modal 自己的样式表。

在手机上 modal 停靠为底部抽屉，同一条单滚动器随之而来；散文按抽屉宽度重排，页脚带保持钉在内容区下方。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```
```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

TSX 卡片打开一个真实、更窄的窗口，里面是一段话的协议；Rust 卡片声明同一个 36rem 框架的打开状态。只有一段话就没有什么滚动条可谈——单滚动条规则只有在文档很长时才看得出来，那是下一节。

## Markdown、复制动词与两个渲染器

**渲染器不同。** Vue 通过 `HMarkdownRenderer` 渲染（一条 `marked` 管线，在浏览器里用 DOMPurify 消毒）。Rust 镜像通过它自己的 `MarkdownRenderer` 渲染，那是一个单一的确定性渲染器，转义源文本，从不注入宿主原始 HTML。包装类逐字节相同，所以对普通的标题、列表、强调与引用，两张卡片看起来一样——但它们不是同一个引擎，依赖原始 HTML 的协议会渲染出不同的样子。

**复制动词在 Rust 一侧归宿主。** Vue 的 Copy 运行剪贴板服务并弹一个轻提示；wasip2 没有剪贴板，这个版本也没有轻提示宿主，所以 Rust 镜像通过 `on_copy` 报告按压，由宿主执行复制（以及任何确认）。按钮仍然受内容约束，所以它在没有东西可复制时永远不会是活的。

**[D]** Rust 形态经由 modal 的 `footer` 插槽而不是它的 `footer_actions` 列表来渲染动词。镜像的 `ModalAction` 确实带 `on_click`，但它是 `EventHandler<()>`——单元载荷——而这三个动词需要在处理器内部拿到内容闸与动词身份；插槽让每个按钮两者兼得，所以 DOM 仍是同一条 `.hk-modal-footer` 带，同样的三个小按钮、同样的顺序，而且每个处理器都是活的。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```
```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

两张卡片都显示**空**协议：两边 `content` 都是 `""`，所以 Copy 与 Accept 带原生 `disabled` 属性，只有 Decline 是活的。标题是两条回落路径：TSX 卡片省略 `title` 拿到本地化的「Agreement」，Rust 卡片显式传它。这就是页面在文档拉取失败时会落到的状态——也正是这道闸要紧的原因：用户永远可以拒绝一份空协议，永远不能接受它。

## 交互

交互示例把打开标志放在 `ref` 里，并把 Accept 当作页面自己拥有的决定：接受先记录同意再关闭，拒绝先记录拒绝再关闭。组件本身在动词之后从不写 `modelValue`。这张卡片的 Rust 一侧就是上面的声明式形态；快照没有处理器可跑。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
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
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**属性** — `ProtocolModal`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## 无障碍

- 框架是 [Modal](./modal.md) 对话框：`role="dialog"`、`aria-modal="true"`、`aria-label` 来自标题（不传时是本地化的「Agreement」，而显式的空标题仍然为空——Vue 的 `??` 是 nullish 语义）。
- 内容区是普通的 markdown 输出——标题、列表与强调保留它们的原生语义，所以屏幕阅读器用户可以按标题浏览文档。协议里请用真正的标题（`##`），而不是加粗段落。
- 动词是页脚带里的真按钮，按阅读顺序排列。无论视觉还是 Tab 顺序，拒绝都在接受之前；主动词在最后。
- 被禁用的 Accept 是原生 `disabled` 按钮：它被播报为不可用，也不可聚焦。既然常见原因是文档加载失败，周围的页面就应当说明文档加载失败，而不是让用户对着一个死掉的动词猜。
- ✕ 关闭而不作答。这是刻意的，也正是组件不把关闭当成拒绝的原因。
- Rust 遵循同样的属性；焦点陷阱、Escape 去重与焦点恢复只来自 modal 镜像的 `role` / `tabindex`——Rust 宿主自己放置并恢复焦点。

## 相关组件

- [Modal](./modal.md)——本页所建立的框架、滚动器与关闭契约。
- [ConfirmDialog](./confirm-dialog.md)——无需阅读文档时的一句话决定。
- [MessageBox](./message-box.md)——命令式孪生，用于从调用点拉起的同意。
- [Drawer](./drawer.md)——侧面板，当文档是页面的同伴而不是一道闸时。
