---
title: 代码高亮
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight 代码高亮

`CodeHighlight` 是一张代码**卡片**：一个带语言标签与复制控件的头部、一道可选的行号槽，以及放在 `pre > code` 里的源码，并带 `language-<lang>` 类，好让外部高亮器去装饰它。它在这座库的两侧都存在——Rust 的 `CodeHighlight` 与 Vue 的 `HkCodeHighlight`——是同一份视觉与行为契约。

它是一对**维护中的配对件**，而不是退役件：同一张卡片在两侧，守同一份契约。用户的裁决（2026-12-13，2026-12-14 复述）是两侧渲染器保持对等——*两边要对等*——而这一对如今两侧都在。Rust 的 `CodeHighlight` 与 Vue 的 `HkCodeHighlight` 渲染自**同一张**样式表（`HkCodeHighlight.scss`，以 Vue 包为唯一家，crate 编译它的 vendored 镜像）：类名相同、头部两个簇相同、行号槽与 `pre > code` 主体相同、复制控件相同、六套调色板令牌也相同。chest 报名向导的代码卡片是第一个 Vue 消费者：它渲染一行式安装命令（PowerShell / CMD / Bash），并依赖卡片自己在右上角的复制控件。`lagrange`——那个过去把每张代码卡片都经本 Rust 组件渲染的文档站生成器——在 lagrange #262 里带了这张卡片**自己的副本**，已经不再依赖本 crate；那条迁移与这一对无关。两半都在本页记录，API 一节把每个属性与它的对应项并排列出。

- 一份 **diff** 不归本组件：[DiffViewer](./diff-viewer.md) 解析并折叠改动。
- 一个**交互式**会话是 [Terminal](./terminal.md)；这张卡片是静态文本。
- **渲染文档内部**的围栏代码块归 [MarkdownRenderer](./markdown-renderer.md) 管；这张卡片是宿主自己放置的独立区块。

## 导入

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` 是 crate 根上的普通函数 `CodeHighlight(CodeHighlightProps { … })`，而 `CodeHighlightProps` 在 prelude 里。`CodePalette` 是 crate 根上的名字，**不在** prelude 里——要指名它就从 `hikari_components::*` 导入。Vue 那一半是从包桶导出的组件，字段与 Rust 相同、只是拼写按 Vue 的来：`codeHtml` 对应 `code_html`，`lineNumbers` 对应 `line_numbers`，`showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` 对应各自的下划线版本，`labelExtra` / `actions` 是具名插槽——默认值两侧一致。

## 头部与它的两个簇

头部是可选的（`show_header`，默认 `true`）。渲染时，**左**簇放标签以及宿主挂在它后面的额外记号，**右**簇先放宿主的 `actions`，再放卡片自己的复制控件——这是本家族的头部件动作次序，卡片自己的控件离角落最近。

标签是 `label`（若设置），否则是原始的 `language` 令牌。`language` 身兼两职：它既是可见的令牌，**又是** `code` 元素上的 `language-{lang}` 类，后者正是外部高亮器（Prism、highlight.js）的接入点——组件自身不带分词器。`label_extra` 是标签之后的槽位（徽标、`<kbd>` 提示、文件名小片）。

`show_header: false` 关掉**整个**头部——`actions` 与复制控件都属于头部，会一起消失——所以关掉它的宿主必须自己渲染仍然需要的每个动作。

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

这张 Rust 卡与它的 Vue 半边合起来就是组件的全部默认形状。渲染出来的卡片带 `data-framed="true"`、`data-palette="tokyonight"`、一个含 `rust` 标签与 `Copy` 按钮的 `.hk-code-highlight-header`、一道三行的槽，以及一个承载源码的 `pre.hk-code-highlight-code > code.language-rust`。

同一张卡片打开 `wrap`——两半各一个可运行示例：

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

## 源码、行号与框架模式

`code` 是源码文本；行号槽把它从 1 编到 `line_count`，每行一个 `div.hk-code-highlight-line-number`，而 `line_numbers: false` 会整道跳过行号槽。`framed`（默认 `true`）保留卡片自己的边框、圆角与阴影；嵌入的窗格传 `false`，让外层卡片拥有唯一的框架。`max_height` 给内容盒设上 `max-height` 与 `overflow-y: auto`，长文件因此能留在对话框里。 `wrap`（默认 `false`）改为软换行：sheet 里 `.hk-code-highlight-wrap` 那条规则给代码列加上 `white-space: pre-wrap` 与 `overflow-wrap: anywhere`，于是动辄数百字符的一行式安装命令仍然可读，而不是跑到代码列的右边界之外——正是 chest 向导那些命令的形状。

`code_html` 是给已经高亮过的宿主的逃生口：已高亮的**源码标记**胜过 `code`，并被当 HTML 注入。之所以有它，是因为服务端高亮器（文档渲染器里的 syntect 流水线）没法把纯文本交给这张卡片而不丢掉自己的 span——卡片只管外壳，令牌标记归能产出它的人。只传可信标记：它是不转义注入的。

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

第二张卡片一次展示全部头部槽位：标签是文件名 `src/main.rs`（它覆盖 `rs` 令牌），"readonly" 注记搭在 `label_extra` 里，宿主的 "Raw" 按钮在右簇里位于复制控件**之前**，内容封顶 `12rem` 并自带滚动，而 `palette: CodePalette::GithubLight` 把 `data-palette` 属性切成 `github-light`。`language` 依然以 `language-rs` 抵达 `code` 元素，尽管可见标签已不再显示它——两个角色相互独立。

## 调色板、复制与诚实的反馈

`palette` 选六套自足的令牌集之一——`TokyoNight`（默认）、`Catppuccin`、`Gruvbox`、`Nord`、`OneDark`、`GithubLight`——每一套都以 `data-palette` 值发布，因此也就以一组明确的 CSS 变量发布。**渲染出来的**卡片根节点始终带着默认那一套（组件总会发出 `data-palette`，而令牌规则正是以它为键），所以一个都不选也仍然画出可读的令牌；这六套是当作内容出厂的，Rust 宿主因此不需要主题提供者。**卡片 sheet 里的每一条规则都限定在 `.hk-code-highlight` 之下**，包括 Prism（`.token-*`）与 syntect（`.comment`、`.keyword` 等）两套词汇表的令牌映射：这张 sheet 会被 `register_all()` 装进宿主的 bundle，裸 `.label` / `.tag` / `.number` 选择器否则会重绘宿主自己的文档。一个从不渲染卡片的宿主，既拿不到规则，也拿不到 `:root` 自定义属性。（Vue 一侧那条不相干的围栏代码路径 [MarkdownRenderer](./markdown-renderer.md) 走的是宿主提供的全局 `hljs`，两者不共用调色板词汇。）

`copyable`（默认 `true`）加上复制控件；`copy_as_icon`（默认 `false`）把它渲染成本家族标准的 `IconButton` 而不是文字按钮，`copy_icon_size` 选那个图标的档位。复制控件自己的标签读 `components.hk.code.copy`，结果则读 `components.hk.code.copyOk` / `components.hk.code.copyFailed`（crate 组件目录里的拼写；宿主经由自己的 bundle 提供翻译）。控件的**表面是恒定的**——它从不翻成 "Copied"，也没有重置计时器——而真正的写入结果被推进 crate 自己的提示条存储，键为 `components.hk.code.copyOk` / `components.hk.code.copyFailed`：渲染本家族 `ToastComponent` 的宿主会看到 "Copied" 或 "Copy failed"，没有它的宿主什么也听不到。点击是无声的，而按钮从不说谎。

在 Vue 那一半，同样两种面：文字按钮，以及 `copyAsIcon` 时本家族的 ghost `HkIconButton`（带复制字形，档位由 `copyIconSize` 决定）。它的可访问名与提示条取自既有的目录键（文字面用 `hikari::protocol.copy`，图标面用 `hikari::clipboard.clickToCopy`），写入走 `useClipboardWithToast(useToast())`，所以结果是本家族共用的提示条（`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`），而不是卡片自己的局部表面。那边的面同样恒定：不翻成 "Copied"，也没有重置计时器。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**属性** — `CodeHighlight`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 无障碍

- 复制控件是真正的 `<button>`，`aria-label` 与 `title` 来自同一个 i18n 键（`components.hk.code.copy`），所以提示条与可访问名一致，而可见的 "Copy" 一词是按钮的子节点、不是它唯一的名字。图标变体保持同样的两个属性，并藏起自己的字形。
- 头部标签是普通的 `<div>`，不是标题：代码卡片不增加大纲条目。需要这个区块出现在大纲里的页面，用带标题的 `SectionCard` 包起来。
- 行号是没有角色的 `<div>`，数字是文本；屏幕阅读器会把行号槽读成与代码交错的数字，这就是为什么在渲染文档里、数字只是噪音时值得设 `line_numbers: false`。
- `code_html` 以受信任 HTML 注入，且**不**做消毒——宿主传什么就成为 DOM 的一部分，包括任何属性。请传你自己产出的标记，绝不要传用户输入。
- 复制结果只经由提示条存储播报：没有 `ToastComponent` 的宿主，无论复制成功还是失败都不会给屏幕阅读器用户任何反馈，恒定的按钮表面也不给任何视觉反馈。若这件事要紧，请自己推一条播报。
- 没有键盘陷阱，也没有焦点管理：唯一的停靠点是宿主的 `actions` 与复制控件，按渲染顺序。
- Vue 那一半的图标面是真正的 `<button>`，`aria-label` 与 `title` 取自 `hikari::clipboard.clickToCopy`；字形住在按钮自己的图标盒里，自身不带可访问名。

## 相关组件

- [Terminal](./terminal.md) —— 那个活的、可输入的表面；代码块不再静止时自然的去处。
- [MarkdownRenderer](./markdown-renderer.md) —— 渲染文档内部的围栏代码路径。
