---
title: 链接
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link 链接

`Link` 是仅 Rust 一侧的锚点原子：一个带 `hk-link` class 的 `<a>`，由宿主给的 `href`、可选的 `target` 与作为文本的子节点组成；随附的状态语法提供悬停下划线及偏移、焦点描边、按下态与已访问墨色。crate 里唯一给出「链接」的地方就是它，所以想要家族式锚点的 Rust 宿主会用它，而不是手写 `<a>`。

本页记录的是一处**旧件迁移面（legacy migration surface）**。`Link` 属于在组件文档体系出现之前就落在 Rust crate 里的那一批组件，设计系统中并没有它的 Vue 对应物——`packages/vue/src` 里没有 `HkLink`，Vue barrel 也就不导出任何同名项，其他页面所描述的共享样式镜像在这里没有对应物。把它写进文档，是为了让 Rust 宿主可以继续使用它，也让将来的替代者有一份明确的契约可以迁移；请把它的形态视为冻结，而不是新链接 UI 的家族范式。

- 最接近的替代是原生 `<a>` 元素：`a { href: "https://example.com", class: "hk-link", "Read the handbook" }` 就能拿到本组件的外观，语义仍是标准元素语义；需要前置记号时在旁边放一个 `Icon`。
- 只有 `href` 与 `target` 来自 prop；链接常用的其他属性——`rel`、`hreflang`、`download`、`aria-*`——组件都不开放，这类链接交给宿主自己的 `<a>`。
- 样式表里的尺寸（`hk-link-xs`…`hk-link-lg`）、颜色（`hk-link-secondary`、`-danger`）、`-underlined`、`-ghost` 与 `-external` class 背后都没有 prop：只能把 class 字符串通过 `class` 传进来才用得到。

## 导入

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` 是普通函数 `Link(LinkProps { … })`；在 `rsx!` 里元素写法是 `Link { … }`，每个 prop 都可以省略——省略 `href` 会渲染成 `href="#"`，即指向当前页。props DSL 只识别带括号的 `#[default(expr)]`；等号写法 `#[default = "#"]` 会解析成键值对并被静默丢弃——这条链接因此长期对外是 `""`，而源码写着 `"#"`；现在源码用宏读得懂的形式声明了这个缺省。请把想要的 `String` 显式传进来，并且一定要传子节点——那就是链接文本，样式表不会画出占位。

<!-- MUT:P1 — 若 props DSL 改为接受 `#[default = expr]`，本句与它声明的缺省同时失真——渲染出的 `href` 变回 `""`，且 `props_default_form_tests.rs::the_link_renders_its_documented_default_href` 转红。MUT:P2 — 上游宏改为对等号形直接报错后，MUT:P1 的前提失效，请改写本句而非删掉锚点。 -->

## href 与 target

`href` 原样写到锚点上；组件既不规范化也不校验它，所以空串就是指向当前页的链接。`target` 为空时不写这个属性——空的 `target` 等于没有 `target`，并不是 `target="_blank"`。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## class 钩子

`class` 追加在 `hk-link` 之后，`style` 写到锚点上。样式表提供了组件自己从不设置的修饰 class，所以想要常驻下划线、安静风格或破坏性风格时，传的是 class 名而不是 prop。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## 行内位置

锚点是 `display: inline-flex`，因此在正文里表现得像行内盒——也正因为它是个 inline-flex 盒，它有自己的基线与对齐方式，前面接一句引导语时可能被顶出一行杂线。周围布局紧凑时，请把 `Link` 单独放在一行，或放进一个短的 flex 行里。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Link`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 名称来自子节点，组件不提供 `aria-label`；一行里重复出现的「Open」会被读成几个同名链接，请让文本说出去向。
- `target="_blank"` 不带 `rel`：新标签页拿不到 `noopener`。组件不开放 `rel`，需要它的外链交给宿主自己的 `<a>`。
- 样式表画了 `focus-visible` 描边（`2px`、偏移 `2px`），所以键盘可以到达也看得见；按下态还会把锚点轻微缩放，样式表的 reduced-motion 块会把这一条关掉。
- 已访问状态有独立墨色（`--hi-secondary`）——用在正文里很有用，用在按钮式链接上会误导。已访问状态不会播报给屏幕阅读器，颜色是唯一线索。
- 之所以有 `hk-link-underlined`，是因为默认链接只在悬停时才出现下划线：嵌在一大段文字里、承载信息的链接应当传上这个 class，而不是只靠颜色区分。

## 相关组件

- [Typography](./typography.md) —— 文本原子，用于链接所在的正文。
- [Arrow](./arrow.md) —— 方向指示器，用于链接文字后面需要一个记号时。
- [HkQuote](./quote.md) —— 引用文字块，用于链接正是某条提示的出路时。
