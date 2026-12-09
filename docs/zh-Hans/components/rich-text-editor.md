---
title: 富文本编辑器
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor 富文本编辑器

`RichTextEditor` 是一个仅 Rust 的样式容器，看起来像一个富文本编辑器：带边框的外框，可选的三按钮工具栏（B / I / U），以及显示当前文本的内容区。它作为 Rust 编辑器的兄弟属于 markdown-editor 组合件，也是这一组里最薄的组件。

组件自己的文件头说得很直白：它是一个**基础实现**，提供一个带工具栏 UI 的样式容器，真想做富文本编辑——`contenteditable`、`execCommand`、一个编辑模型——的宿主应当改为集成 ProseMirror、Tiptap 或 Quill。这些按钮不接任何处理函数。

### 何时使用

- 只有当某个 Rust 页面已经在挂载它、且那个页面只需要这套视觉外壳时才用它；这里什么都不编辑。
- 真正能用的编辑器是 [MarkdownEditor](./markdown-editor.md)（Vue，双栏）与它的 Rust crate 原生同名者 [MarkdownEditor（Rust 版）](./markdown-editor-rust.md)。
- 它没有 Vue 一侧：`packages/vue/src/index.ts` 不导出 `RichTextEditor`，也不存在 `HkRichTextEditor`。

## 导入

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` 位于 `hikari_components::production`，并在 crate 根重新导出。每个字段都有默认值——`content` 与 `placeholder` 是空字符串，`toolbar` 打开，`height`、`class` 与 `style` 为空——所以 `RichTextEditorProps::default()` 永远渲染出一个有效组件。

## 外框与工具栏

根是 `.hk-rich-text-editor` 容器：带边框、圆角，带 `:focus-within` 高亮。它是普通块，不是 flex 列，所以除非给了 `height`，内容自然高度决定这个盒子。

`toolbar`（默认打开）渲染一排三个按钮，标为 `B`、`I` 与 `U`。它们是惰性的：没有 `onclick`、没有状态、不影响内容。它们存在的意义是让外壳读起来像编辑器，而组件的文件头明确写着这是样式容器，而不是能工作的编辑器。

`[D]` 工具栏就这些。Vue 编辑器的动作是真的（选区的纯变换），Rust 的 crate 原生编辑器的动作也是真的（整值包裹）；这三个是装饰。

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## 内容、高度与样式逃生舱

`content` 在挂载时被复制进一个内部信号，并打印为编辑器主体的文本。没有变更通道、没有输入元素、没有编辑表面：主体是一个 `div`，它的文本就是内容，而用不同 `content` 重新渲染的宿主不会移动它，因为信号只被播种了一次。

`height` 作为 `height: …;` 前置到根的内联样式里，`style` 原样追加在它之后，所以两者组合：想要一个固定盒子加自己内边距的宿主两个都传。`placeholder` 在 props 上声明了，但**没有任何代码路径读它**——那条想通过 `attr(data-placeholder)` 显示空态占位符的 CSS 规则需要组件从不写入的属性，所以设它什么都不变。

因为 `style` 是写进根 style 属性的原始字符串，这个组件是家族里唯一一处宿主的 CSS 文本直接进入标记的地方；把它当作宿主自己的责任。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## 类、样式与缺什么

`class` 追加在容器类之后，所以宿主可以针对外框而不分叉它。编译后的样式表给容器、工具栏、三个按钮（包括一个染成主色的悬停态）与主体的段落外边距上样式。

编辑器外壳之外需要的一切都不在：没有光标、没有选区、没有撤销、没有粘贴处理、没有格式状态、没有图片处理、没有只读模式、没有事件。段落规则（`.hk-rich-text-editor-editor p`）与空态占位符描述的 DOM 这个组件从不产生——它写文本，从不写段落元素，也从不写 `data-placeholder` 属性——所以那些规则对任何消费方都是暗的。

`[D]` 对真正需要编辑的 Rust 页面，Rust crate 原生的 [MarkdownEditor（Rust 版）](./markdown-editor-rust.md) 才是那个有 textarea 与变更通道的组件；这个两样都没有。

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `RichTextEditor`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 无障碍

- 容器是**没有 role、没有名称、没有 tabindex** 的普通 `div`：它不会被宣告为编辑器、文本框或区域，键盘用户也无法让它获焦。它显示的任何文本都按文档顺序读作散落的文本。
- 三个工具栏按钮是真正的 `<button>` 元素，但名称只是一个可见的 `B` / `I` / `U`——没有 `aria-label`、没有 `title`、没有 `aria-pressed`——所以读屏用户听到的是 "B"、"I"、"U"，完全不知道它们如果真做了事，意思会是粗体、斜体与下划线。
- 它们还在 Tab 顺序里可触及，尽管激活它们什么都不做，这是最糟的组合：焦点停靠点许诺一个动作，却什么也不兑现。
- 没有实时区域、没有编辑字段、没有变更宣告，因为根本没有编辑：内容在挂载后就是静态文本。
- 需要无障碍编辑表面的宿主不该用这个组件；Rust 的 crate 原生编辑器至少有一个真正的 `<textarea>`，而 Vue 编辑器给它的 textarea 与预览区域都命了名。

## 相关组件

- [MarkdownEditor（Rust 版）](./markdown-editor-rust.md) — 有真正 textarea 与变更通道的 Rust 编辑器，用在 Rust 页面确实需要输入的时候。
