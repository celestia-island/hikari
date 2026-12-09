---
title: Markdown 编辑器（Rust 版）
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor Markdown 编辑器（Rust 版）

`MarkdownEditor` 是一个 Rust crate 原生组件（镜像之前的原件）：Rust crate 更老的 markdown 编辑器——一个带边框容器，有可选工具栏、一个模式切换（Edit / Preview / Split）与一个简化渲染器。它让既有 Rust 页面继续构建，而它只是名字上属于 markdown-editor 组合件。

它**不是** [MarkdownEditor](./markdown-editor.md) 的镜像。Vue 的 `HkMarkdownEditor` 是另一个组件，解剖结构也不同：一个双栏编辑器，工具栏动作是对当前选区的纯变换，通过 [MarkdownRenderer](./markdown-renderer.md) 实时预览，三路视图控件，以及一条图片拖放上报通道。这个文件里的东西没有一样与它共享。

### 何时使用

- 在迁移一个已经渲染这种形状的 Rust 页面时用它；新工作用 Vue 的 [MarkdownEditor](./markdown-editor.md)。
- 它没有 Vue 一侧：`packages/vue/src/index.ts` 不导出 `MarkdownEditor`，只导出 `HkMarkdownEditor`。
- 外壳相似的仅 Rust 兄弟是 [RichTextEditor](./rich-text-editor.md)，它的行为更少。

## 导入

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

组件位于 `hikari_components::production` 并在 crate 根重新导出，所以普通那两行就够了——这是少见的没有作用域问题的 theme 家族页面。每一个都是直接接受自己 props 的普通函数：`MarkdownEditor(MarkdownEditorProps { … })`。每个字段都有默认值，所以在 `rsx!` 里每个 prop 都可省略；手写 `MarkdownEditorProps` 的宿主应从 `hikari_components::production` 导入它，就像 crate 自己的测试那样。

`mode` 与 `size` 在 props 声明里没有 `#[default(...)]` 属性，所以 `#[define_props]` 宏从枚举自己的 `Default` 填它们——`Edit` 与 `Medium`——与那些确实带属性的字段完全一样。因此结构体每个字段都有默认值，`MarkdownEditorProps::default()` 总是有效的。

## 工具栏与简化渲染器

`toolbar: true`（默认）时组件渲染一排九个格式按钮，加一条分隔线和三个模式按钮。格式按钮是 Bold、Italic、Heading、Code Block、Link、Image、List、Numbered List 与 Quote；模式按钮是 Edit、Preview 与 Split，活动那个带一个额外的类。

`[D]` 每个格式按钮包裹的是**当前整个值**，不是当前选区：对 `abc` 按 Bold 得到 `**abc**`，Link 得到 `[abc](url)`，Code Block 把整段文本包进一个围栏块。Vue 编辑器的选区语义在这里不适用，而这是对家族标准的一处缺陷，不是设计选择——这些按钮读起来像选区动作，行为却像整文档动作。

预览是 `render_markdown_simple`，一次字符串替换，不是 markdown 解析器：它转义 `<`、`>` 与 `&`，把 `\n# ` 变成标题，盲替换 `**` / `*` / `` ` `` 为 `<strong>` / `<em>` / `<code>`，最后把每个换行变成 `<br>`。转义在前、替换在后，所以发出的标签能幸存，但对任何真实的文档结果都是不平衡标记——单个 `**` 会产生一个孤立的 `<strong>`。把预览当作示意性的就好。

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## 模式、尺寸与高度覆盖

`mode` 是初始模式，不是活绑定：组件在挂载时把它复制进内部状态，工具栏的模式按钮改的是那个内部状态。用不同 `mode` 重新渲染的宿主不会移动编辑器——这是接线之前值得知道的 Rust 侧受控/非受控错配。

`size` 写入三个带最小高度——`150px`、`250px` 或 `400px`——的类之一，而 `height` 把一条原始 `height: …;` 声明前置到根的内联样式里，它胜过最小高度。`class` 追加在容器类之后，是想要自己尺寸的宿主的逃生舱。

容器是 flex 列：工具栏保持自然高度，内容区取 `flex: 1`，所以根本意是由宿主限定边界的。不设边界时它会长到内容的高度。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## 内容、变更上报与没有对应物的东西

`value` 播种内容信号；`on_change` 在每次输入之后以**整个字段值**触发，绝不是这次击键插入的那一段——所以想做 diff 的宿主得自己保留上一个值。编辑发生在一个普通 textarea 里，这意味着浏览器的撤销栈、光标与滚动行为都是浏览器的，不像 Vue 编辑器那种工具栏驱动的选区恢复。

`placeholder` 交给 textarea。没有 `disabled`、没有只读模式、没有图片拖放通道、没有独立于模式按钮的视图控件，也没有连到家族其余部分所用渲染器的链接。`line_numbers` 在 props 上声明了，但**没有任何代码路径读它**——设它什么都不变。

`[D]` 整个面是单向的：Rust crate 渲染标记并通过 `on_change` 上报；挂载之后，除了重新挂载，宿主没有任何机制去移动编辑器内部的模式或内容。

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `MarkdownEditor`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 模式按钮是带可见文本（"Edit"、"Preview"、"Split"）的普通 `<button>`，所以它们由标签命名；活动模式只靠一个类传达，**没有 `aria-pressed`**——读屏用户分不清当前是哪个模式。
- 九个格式按钮是无标签的 `<button>`，唯一的名称是一个原生 `title`（"Bold"、"Italic"、"Heading"、"Code Block"、"Link"、"Image"、"List"、"Numbered List"、"Quote"）；其中三个显示文本字形（`H`、`Link`、`"`），六个显示图标。这个 `title` 实践上就是无障碍名称，也是浏览器的提示。
- textarea 带 `placeholder`，但**没有无障碍名称**——没有标签、没有 `aria-label`——所以需要名称的宿主得包一层或自己提供文本。
- 预览区域是带 `dangerous_inner_html` 的普通 `div`：它的标题与强调以标记形式进入无障碍树，但没有区域 role、没有名称，内容变化时也没有实时宣告。
- 焦点不被管理：模式切换与工具栏按下重渲染子树却不移动焦点，所以键盘用户留在浏览器把他们留下的地方，而不是被带到 textarea。

## 相关组件

- [MarkdownEditor](./markdown-editor.md) — 与本组件同名的 Vue 双栏编辑器；新工作优先用它。
