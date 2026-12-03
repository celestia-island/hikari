---
title: Typography 排版
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography 排版

`Typography` 是仅 Rust 一侧的文本原子：把一对 class（`hk-typography` 加一个 `hi-typography-{variant}` 档位）套在子节点外面，十一种变体覆盖标题、正文、说明、行内代码、弱化文本与 overline。crate 里唯一给出字号阶梯的地方就是它，所以在 Rust 里渲染正文的宿主会用它，而不是手写 class 列表。

本页记录的是一处**旧件迁移面（legacy migration surface）**。`Typography` 属于在组件文档体系出现之前就落在 Rust crate 里的那一批组件，设计系统中并没有它的 Vue 对应物——`packages/vue/src` 里没有 `HkTypography`，Vue barrel 也就不导出任何同名项，其他页面所描述的共享样式镜像在这里没有对应物。把它写进文档，是为了让 Rust 宿主可以继续使用它，也让将来的替代者有一份明确的契约可以迁移；请把它的形态视为冻结，而不是新正文 UI 的家族范式。

- 最接近的替代是宿主自行做常规排版：在文档上设一次基础字号，让真正的标记承担结构，而不是给每一行都套一层文本外壳。
- 变体之间只有 class 列表与元素标签不同；字号阶梯本身来自 `--hi-*` 变量族（基准 `1rem`，阶梯为 `0.75rem`–`1.25rem` 加上展示级的 `1.5rem`，最大的两级标题是 `1.5rem`–`1.875rem`），而这里没有任何东西把这块绑到主题提供者上：在只接好 `--color-*` 变量族的宿主上，文字保留字号，但取不到周围主题的墨色。
- 键帽不是文本变体，那是 [HkKbd](./kbd.md) 的职责；成段的引用文字是 [HkQuote](./quote.md)。

## 导入

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` 是普通函数 `Typography(TypographyProps { … })`；在 `rsx!` 里元素写法是 `Typography { … }`，`variant`、`class` 与 `style` 都可以省略。默认插槽就是 `children` 字段，它自身没有默认值——没有子节点的块会渲染成一个空元素。

## 字号阶梯

每个变体是一个 class，各 class 之间只差字号、字重与行高。`Body` 是基准档；`H1`…`H6` 沿阶梯下降，前三档带下外边距；`Muted` 与 `Caption` 是安静的档位；`Overline` 增加字距并把文字转成大写；`Code` 换成等宽字族并画出一块安静的行内底色。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## 标签与语义

标签跟着变体走，不跟调用方走：`Code` 渲染 `<code>` 元素，六个标题变体渲染 `<div>`，其余一律渲染 `<span>`。也就是说没有任何变体会产出标题元素——`H1` 是标题的**字号**，不是标题的角色。当一块文字需要真正进入页面大纲时，把 `Typography` 块放进宿主自己写的标题元素里，让大纲与字号阶梯各自独立做决定。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## 变体与应急出口

每个变体都能和 `class`、`style` 搭配：`class` 追加在组件自带的两个 class 之后，`style` 写到同一个元素上，宿主因此可以单独调整一块而不必分叉样式表。要拿到阶梯里没有的字号，这一对就是既定做法。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Typography`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 这个块不添加任何 role，也不提供任何名称：屏幕阅读器播报的就是标签和文字本身，字号阶梯纯粹是视觉的。
- `H1`…`H6` 渲染的是 `<div>`，既不产生可聚焦目标，也不往大纲里加条目。标题语义来自宿主包在块外面的元素；拿这些变体**代替**真标题的页面，读起来会是一整段没有层次差异的文字。
- `Code` 是 `<code>` 元素，辅助技术本来就把它读成代码；把字面文本作为子节点传入、让样式表去画底色——组件不额外加 `aria-label`。
- `caption`、`muted` 与 `overline` 相对 `Body` 只差颜色和字号。当这种区分承载含义（一行警告、一个必选的缩放档位）时，请同时把含义写进文本；样式表的墨色不是语义线索。
- `style` 与 `class` 是仅有的旋钮：宿主把字号改到阶梯之外时，也应顺便核对结果的对比度，因为墨色仍然取自主题的文本槽位。

## 相关组件

- [HkQuote](./quote.md) —— 带强调竖线的引用文字块，用于「有话说」的段落。
- [HkKbd](./kbd.md) —— 键帽原子，用于正文里提到的快捷键。
- [Comment](./comment.md) —— 评论块，其主体正是本原子排版的文本。
