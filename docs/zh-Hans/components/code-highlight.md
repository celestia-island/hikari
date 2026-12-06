---
title: 代码高亮
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight 代码高亮

`CodeHighlight` 是一张代码**卡片**：一个带语言标签与复制控件的头部、一道可选的行号槽，以及放在 `pre > code` 里的源码，并带 `language-<lang>` 类，好让外部高亮器去装饰它。它是代码块在 Rust 一侧的渲染，在组件文档页出现之前就诞生于文档与编辑器这一族。

本页记录的是一个**旧件迁移面**。`packages/vue/src` 里没有 `HkCodeHighlight`，也完全没有 Vue 孪生件：Vue 侧的代码渲染器是 `HkMarkdownRenderer` 的围栏代码块（通过懒加载的 `useHighlight` 基础设施高亮）与 `HkToolBlock`，两者都不镜像这张卡片的外壳。记录这个 Rust 组件，是为了让 Rust 宿主能继续用它，也为了最终的替代者有一份明确的契约可迁；**请把它的形状视为冻结的，而不是新代码 UI 的家族范式。**

- 等到 Tab 条替代品出现时，方向是反的：[Terminal](./terminal.md) 与 markdown 渲染器拥有那些*活的*表面，而今天需要代码卡片的宿主，是用 `SectionCard` + `MarkdownRenderer` 搭一个，而不是把这个组件发到新地方去。
- 一份 **diff** 不归本组件：[DiffViewer](./diff-viewer.md) 解析并折叠改动。
- 一个**交互式**会话是 [Terminal](./terminal.md)；这张卡片是静态文本。

## 导入

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` 是 crate 根上的普通函数 `CodeHighlight(CodeHighlightProps { … })`，`CodeHighlightProps` 在 prelude 里。`CodePalette` 是 crate 根名字、**不在** prelude 里——要指名它就从 `hikari_components::*` 导入。本页没有 TSX 导入，因为 Vue 一侧没有东西可导入。

## 头部与它的两个簇

头部是可选的（`show_header`，默认 `true`）。渲染时，**左**簇放着标签与宿主接在它后面的任何额外标记，而**右**簇先放宿主的 `actions`，然后是卡片自己的复制控件——即本家族的头部动作次序，卡片自己的控件最靠近角落。

标签在有 `label` 时用它，否则用原始的 `language` token。`language` 干两件事：它是可见的 token，**也是** `code` 元素上的 `language-{lang}` 类，那是外部高亮器（Prism、highlight.js）的接入点——组件本身不带任何分词器。`label_extra` 是标签之后的插槽（徽标、一个 `<kbd>` 提示、一个文件名 chip）。

`show_header: false` 关掉的是**整个**头部——`actions` 与复制控件都是头部作用域的，随它一起消失——所以关掉它的宿主必须自己渲染仍然需要的每一个动作。

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

这张单围栏卡片就是组件的整个默认形状，而它是一段单围栏是刻意的：**没有 Vue 对应物可配对**，而写一个假的 TSX 孪生件恰恰是旧件页绝不该做的事。渲染出来的卡片带 `data-framed="true"`、`data-palette="tokyonight"`、一个带 `rust` 标签与 `Copy` 按钮的 `.hk-code-highlight-header`、一道三行的行号槽，以及一个装着源码的 `pre.hk-code-highlight-code > code.language-rust`。

## 源码、行号与带框模式

`code` 是源码文本；行号槽把它从 1 编到 `line_count`，每行一个 `div.hk-code-highlight-line-number`，而 `line_numbers: false` 时整个行号槽跳过。`framed`（默认 `true`）保留卡片自己的边框、圆角与阴影；嵌入式的窗格传 `false`，好让外层卡片拥有唯一的框。`max_height` 在内容盒上设 `max-height` 加 `overflow-y: auto`，长文件就是这样待在对话框里的。

`code_html` 是给已经自己高亮过的宿主的逃生口：已经高亮的**源码标记**压过 `code`，并作为 HTML 注入。它之所以存在，是因为服务端高亮器（比如文档渲染器里的 syntect 管线）无法在不丢弃自己 span 的前提下把纯文本交给这张卡片——卡片管的是外壳，token 标记属于能产出它的人。仅限受信标记：它不经转义直接注入。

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

第二张卡片一次展示所有头部插槽：标签是文件名 `src/main.rs`（它压过 `rs` token），"readonly" 注记放在 `label_extra` 里，宿主的 "Raw" 按钮在右簇里排在复制控件**之前**，内容被限到 `12rem` 并自带滚动，而 `palette: CodePalette::GithubLight` 把 `data-palette` 属性切到 `github-light`。`language` 仍然以 `language-rs` 到达 `code` 元素，尽管可见标签已经不再显示它——这两个角色是彼此独立的。

## 调色板、复制与诚实的反馈

`palette` 从六套自成一体的 token 集合里选一套——`TokyoNight`（默认）、`Catppuccin`、`Gruvbox`、`Nord`、`OneDark`、`GithubLight`——每套都发布成一个 `data-palette` 值、因而也就是一套显式的 CSS 变量。一个都不选时 `data-palette` 留在默认值、卡片也不自造调色板 CSS，这是刻意的：与 Vue 侧的 `HkToolBlock`（它读宿主主题的 `--code-*` 家族）不同，这张卡片把调色板作为内容一起发出去，好让 Rust 宿主在没有主题提供者的情况下也拿到可读的代码块。

`copyable`（默认 `true`）加上复制控件；`copy_as_icon`（默认 `false`）把它渲染成本家族标准的 `IconButton` 而不是文字按钮。两者读同一个 `hikari.code.copy` 键。控件的**表面是恒定的**——它从不翻成 "Copied"，也没有重置计时器——而真正的写入结果被推进 crate 自己的提示条存储：渲染本家族 `ToastComponent` 的宿主会看到 "Copied" 或 "Copy failed"，没有它的宿主什么也听不到。点击是无声的，而按钮从不说谎。

<!-- api:start -->
## API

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
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 无障碍

- 复制控件是真正的 `<button>`，`aria-label` 与 `title` 来自同一个 i18n 键（`hikari.code.copy`），所以提示条与可访问名一致，而可见的 "Copy" 一词是按钮的子节点、不是它唯一的名字。图标变体保持同样的两个属性，并藏起自己的字形。
- 头部标签是一个普通 `<div>`，不是标题：代码卡片不增加大纲条目。需要这个块进大纲的页面，把它包进一个带标题的 `SectionCard`。
- 行号是 `<div>`，数字作为文本、没有角色；屏幕阅读器把行号槽读成与代码交错的数字，这就是在一份已渲染的文档里值得设 `line_numbers: false` 的原因——那里的数字是噪音。
- `code_html` 作为受信 HTML 注入，并且**不**做净化——宿主传什么就成了 DOM 的一部分，包括任何属性。只传你自己产出的标记，绝不传用户输入。
- 复制结果只经由提示条存储播报：没有 `ToastComponent` 的宿主，对一次成功或失败的复制都不给屏幕阅读器用户任何反馈，而恒定的按钮表面也不给任何视觉反馈。如果这要紧，请自己推送播报。
- 没有键盘陷阱、也没有焦点管理：唯一的停靠点是宿主的 `actions` 与复制控件，按渲染顺序。

## 相关组件

- [Terminal](./terminal.md)——活的、可以往里敲的表面；一个不再静态的代码块的自然去处。
