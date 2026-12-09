---
title: Markdown 编辑器
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor Markdown 编辑器

`HkMarkdownEditor` 是本家族标准的双栏 markdown 编辑器。左边是 textarea；它上方是工具栏，其中每个动作都是对当前选区的一次纯字符串变换；右边是通过 [MarkdownRenderer](./markdown-renderer.md) 对该源码的实时渲染。工具栏右端的分段控件挑哪些栏显示——仅源码、双栏，或仅渲染。

编辑器刻意不持有文档模型、不做持久化、不管上传路径。图片拖放与粘贴只是被*上报*（每个文件一个 `imageDrop` 事件），从不内嵌或上传：宿主负责上传，并插入自己的标记。

这是一个**组合件**。它的四个子件各有页面：

- [MarkdownRenderer](./markdown-renderer.md) — 绘制预览栏的渲染器。
- [MermaidDiagram](./mermaid-diagram.md) — 当宿主注册了引擎时，` ```mermaid ` 围栏变成的图表面。
- [MarkdownEditor（Rust 版）](./markdown-editor-rust.md) — 同名的、更老的仅 Rust 编辑器，与前者不共享代码。
- [RichTextEditor](./rich-text-editor.md) — 仅 Rust 的工具栏外壳，是另一个组件，没有 Vue 一侧。

### 何时使用

- 当用户写 markdown 并想不离开输入框就看到结果时用它；模板编辑器、消息撰写器、报告正文。
- 只读渲染是单独的 [MarkdownRenderer](./markdown-renderer.md)——本组件是编辑的那一半。
- 三栏行为不是用户在数据模型里挑的模式：`view` 是 prop，控件发出 `update:view`，所以这个选择是否被记住由宿主决定。

## 导入

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

两侧都传普通 props。`[D]` 这两个名字描述的是**不同的组件**，不是同一个东西的两种拼写：Vue 导出是 `HkMarkdownEditor`（而且它是组合件的主页面），而 crate 根的 `MarkdownEditor` 是更老的 Rust crate 原生编辑器（镜像之前的原件），记在 [MarkdownEditor（Rust 版）](./markdown-editor-rust.md)。`HkMarkdownEditor` 没有 Rust 镜像；本页示例里的 Rust 那一侧就是那个原件，所有差异都在下面标出。

本模块导出的两个纯辅助函数——`applyWrap` 与 `applyLinePrefix`——可以单独使用，适合想在自己的工具栏里沿用同样选区语义的宿主。

## 两栏与三种视图

`view` 取 `"text"`、`"both"`（默认）或 `"preview"` 之一。源码栏保持**挂载**，只是在预览视图中隐藏，因为卸载 textarea 会在每次往返时丢掉它的撤销历史、光标与滚动位置；预览栏无状态，只在显示时挂载。

这里的几何是一份契约：根是 `overflow: hidden`，每个栏包裹都是 `min-height: 0` 的 flex 项。给根设了边界的宿主——一条 `flex: 1` + `min-height: 0` 的链，或者一个显式高度——得到两个在家族浮层轨道下方自行滚动的栏，所以很长的渲染永远不会把编辑器撑出它的宿主。而让根随内容撑开的宿主拿到的是 12rem 的下限，编辑器可能随渲染一起长高。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## 工具栏与纯选区变换

每个格式化动作都是 `(source, selectionStart, selectionEnd)` 的纯函数，返回重写后的源码以及要恢复的选区：粗体 `**`、斜体 `*`、删除线 `~~` 与行内代码用 `applyWrap`，项目符号、有序、标题与引用行用 `applyLinePrefix`。有序列表从其各行从 1 起编号。**链接**动作是唯一一个把光标移出被包裹文本的包裹动作：选区变成链接文字，光标始终停在空的 URL 槽里。

源码栏隐藏时该动作被禁用，因为在看不到选区时执行格式化动作会读作空操作。动作之后，textarea 会在一次补丁之后重新获得焦点与恢复后的选区，所以下一次击键落在用户预期的位置。

`[D]` Rust 一侧的工具栏（镜像之前的原件的）是另一种东西：它的动作包裹的是**当前整个值**而不是选区——对 `abc` 按粗体得到的是 `**abc**`，而不是在加亮片段两端加一对标记——而且它没有链接/URL 光标规则。Vue 工具栏的选区语义才是家族标准；原件保持原样。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## 视图控件、图片与禁用态

视图控件是家族的单选药丸条：选择器显示三个药丸之一，按下即替换选择并发 `update:view`。提交一个过期的绑定（已退役的 `view="split"`）会在开发环境中让 prop 校验失败，而不是悄悄渲染出没有活动药丸的界面。

`imageDrop`（默认开启）以每个文件一个 `imageDrop` 事件上报拖放与粘贴进来的图片文件。组件从不内嵌或上传：它只认领图片载荷，其余一律落回浏览器默认行为，并在拖动悬停于其上时给源码栏加标记。宿主监听、上传，并插入自己的标记。

`disabled` 连同 textarea、格式化动作与视图药丸一起传播，所以整个编辑器读起来是惰性的，而不是一个带着活工具栏的字段。`placeholder` 交给 textarea，而 textarea 自带无障碍名称，不依赖占位符。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- textarea 带显式的无障碍名称（"Message body"），一种并没有 `<label>`、但对读屏仍然有效的命名方式，`placeholder` 只是提示性的。
- 预览栏是名为 "Preview" 的 `role="region"`，读屏用户可以直接跳到渲染结果里，而不用把它当作散落的文本一路 Tab 过去。
- 格式化动作是带无障碍名称的图标按钮（"Bold"、"Italic"、"Strikethrough"、"Inline code"、"Link"、"Heading"、"Bullet list"、"Ordered list"、"Quote"）；它们的图标带 `aria-hidden`，所以名称是唯一的宣告。
- 视图药丸是带 `aria-pressed` 的 `role="group"` 药丸；只有活动的那个处于按下态，所以当前视图是被陈述出来的，而不是靠位置暗示。
- 禁用是集体的：textarea 原生 `disabled`，按钮与药丸也带 disabled 属性，所以字段惰性时工具栏里没有任何东西还能被触及。
- 拖放高亮是一个属性，而不是仅靠颜色的提示，而且放入的图片产生的是宿主级事件，不改变编辑器自己的 DOM——所以不存在明眼用户看得到、读屏用户会漏掉的静默状态变化。
- `[D]` Rust 的 crate 原生编辑器渲染的是无标签的 `<button>`，`title` 是它们唯一的名称（"Bold"、"Italic"……），而它的模式按钮（"Edit"、"Preview"、"Split"）没有 `aria-pressed`；它的 textarea 有占位符但没有无障碍名称。仅 Rust 的宿主必须自己提供名称。

## 相关组件

- [MarkdownRenderer](./markdown-renderer.md) — 这个编辑器挂载的预览渲染器，也是内容只读时该用的组件。
