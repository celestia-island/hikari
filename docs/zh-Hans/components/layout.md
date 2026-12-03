---
title: Layout 布局
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout 布局

`Layout` 是仅 Rust 一侧的应用骨架：固定背景、通栏页头、一行同时装侧栏与滚动主区的正文，以及通栏页脚。它摆放的四块——`Header`、`Aside`、`Content`、`Footer`——没有自己的页面；本页把它们和负责编排它们的框架放在一起讲。

本页记录的是一处**旧件迁移面**。`Layout` 在组件页面出现之前就落在 Rust crate 里，而 `packages/vue/src` 不提供 `HkLayout`，所以它没有 Vue 孪生，也没有共享样式表镜像。请把它的形态视为冻结，而不是本库的范式。新的工作里，宿主自己的页面骨架（围绕页面真实区域的一层 CSS 栅格或 flex 外壳）取代 `Layout`：这个组件把 `100vh` 的盒子、页头 64px 却按 `calc(100vh - 60px)` 算的正文，以及一层 `Background` 硬编码进每一棵树，与已经掌握自身布局的页面相冲突——而 `Header` / `Aside` / `Footer` 在这样的外壳里仍可单独使用。

- 浮在页面或画布之上的栏是 [DockBar](./dock-bar.md)；页面骨架是宿主自己的标记。
- 框架之后的内容是普通分区：`Section` 用于带标题的块，`Space` 用于间隙，[Divider](./divider.md) 用于分隔线。
- 响应式分列系统是 [Grid](./grid.md)。

## 导入

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

每一个都是直接接收自己属性表的普通函数：`Layout(LayoutProps { … })`、`Header(HeaderProps { … })`。`Layout` / `Header` / `Content` / `Aside` 以行内参数表声明，所以它们的 `*Props` 结构体不由 prelude 再导出——宿主需要写出该类型时就显式导入。`Footer` 是声明了 `FooterProps` 的那一个，它在 prelude 里；`Grid` / `Row` / `Col` 遵循同样的划分（见 [Grid](./grid.md)）。在 `rsx!` 里每个 prop 都可以省略，唯独必填的 `children` 插槽不行——它在这五个组件上都没有默认值（省略时以 `` `children` is required but was not provided `` 报错）。在这些示例里，`children` 在 `Layout`、`Header`、`Aside` 上写作 `children: Some(rsx! { … })`——这是宏在这里接受的形状——在 `Footer` 与 `Content` 里则写作裸的 `children: rsx! { … }`，与这两个块接收的形式一致；`header`、`aside` 与 `right_content` 是 `Option` 插槽，写作 `Some(rsx! { … })`。

## 框架（Layout、Header、Aside、Footer）

`Layout` 有三个插槽 prop 和一个默认插槽：`header` 在顶部通栏渲染，`aside` 变成侧栏并打开 `hk-layout-has-sidebar` 类（主区旁一条 260px 的固定列），`footer` 在底部通栏渲染，子节点填满 `<main class="hk-layout-content">`——框架里唯一的滚动区域。`glassmorphism` 与 `background_color` 声明了但样式表两者都忽略：根是 `transparent`，而 `hk-layout-light` 会覆盖自己的背景，所以框架背后唯一被画出的东西，是组件永远第一个发出的那个 `Background` 元素。

框架是 `height: 100vh` 加 `overflow: hidden`，所以无论挂在哪里它都占据整个视口；因此放在文档示例里时，它填满的是舞台，而不是被舞台框住。

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header 与 Aside

`Header` 是粘性顶栏：高 64px，`position: sticky` 停在 `top: 0`，`z-index: 100`，底部有边框，直到 `bordered: false` 把它切成透明变体。它的子节点是前置簇；`right_content` 是钉在对侧边缘的尾部元素。`show_menu_toggle` 加上汉堡按钮，它在 768px 以上是 `display: none`，只在窄视口上可达，`on_menu_toggle` 是宿主为它准备的处理函数。

`Aside` 是侧栏列：`width` 取 `sm` / `md` / `lg` 之一（按样式表自己的值是 200 / 260 / 320px——`Layout` 为它编排的那一列硬编码 260px），`variant` 取 `light`，或任何其他值表示 `dark`，而 `header` / `footer` 是框住滚动内容区域的可选元素插槽。`rtl` 为这个实例覆盖主题的布局方向。有两个 prop 声明了却是惰性的：`collapsible` 与 `initial_open` 只是给一个本地 `use_signal` 赋初值，样式表里没有任何规则读它，所以抽屉永远不会真的在面板周围合上——需要折叠的宿主请自己实现。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content 与 Footer

`Content` 是主区包装：`background_color` 默认是 `var(--hi-background, #f5f5f5)`，`padding` 默认是字符串 `"p-6 lg:p-10"`——组件把它原样写进 `style="padding: …"`，所以这个默认值只有作为某个 CSS 数值的 padding 声明才成立，想要预期内缩的宿主请传一个真正的长度。`scrollable`（默认开启）会加上 `overflow-y-auto`。

`Footer` 是居中的、内边距 24px 的条带，带上边框；它的子节点是唯一的内容。`Header` 与 `Aside` 都待在框架的正文行里，而 `Content` 是主区不是框架自带 `<main>` 时你会去用的那个包装。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Layout`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**属性** — `Aside`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**属性** — `Content`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**属性** — `Header`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**属性** — `Footer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 框架渲染真正的 `header`、`main` 与 `footer` 元素，所以辅助技术能从标签名得到 `banner` 与 `contentinfo` 地标——但只在框架是页面顶层布局时成立；把它嵌进另一个 article / section，那些地标就变成有作用域的地标。
- `Aside` 渲染裸 `<aside>`，只有在被命名时才是 complementary 地标；给它的页头插槽一个真正的标题（`h2`），那一列才能被地标跳转或标题跳转跳过。
- 滚动区域是 `<main class="hk-layout-content">`；键盘用户只有在它获得焦点时才能把它当作可聚焦的滚动盒子到达，所以请让获得焦点的内容待在它里面，而不是把这个区域本身当作停靠点。
- `Header` 可以渲染的菜单开关带硬编码的 `aria-label="Toggle menu"`，并在 768px 以上被 CSS 隐藏；只有当那个抽屉存在时，把 `on_menu_toggle` 指向抽屉，按钮才名副其实。
- `Layout` 往每一棵树里画一个 `Background` 元素，并且不给它任何文本；它是装饰，不承载名字。

## 相关组件

- [DockBar](./dock-bar.md)——浮在页面或画布之上、而不是待在框架里的停靠所用的浮动栏。
- [Grid](./grid.md)——宿主可以用来搭自己骨架的分列系统。
- `Section`——带标题的内容块，间隙用 `Spacer`。
- `Container`——页面内容的响应式最大宽度包装。
- [Divider](./divider.md)——手搭骨架各区域之间的分隔线。
