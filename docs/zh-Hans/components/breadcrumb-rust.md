---
title: 面包屑（Rust 版）
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb 面包屑（Rust 版）

`Breadcrumb` 是一个 Rust crate 原生组件（镜像之前的原件）：Rust crate 的路径轨迹——一个 `<nav aria-label="Breadcrumb">` 装着若干 `BreadcrumbItem`，每一项是一个锚点（或普通 span），后面跟一个箭头分隔符。`BreadcrumbSeparator` 是同一个箭头，作为独立元素。它让既有 Rust 页面继续构建；新代码应优先使用 Vue 一侧的路径，[HkBreadcrumb](./breadcrumb.md)。

这三块没有自己的页面——`BreadcrumbItem` 与 `BreadcrumbSeparator` 随编排它们的容器一起记录在本页。

- 两者**不是**彼此的镜像，尽管同名。`HkBreadcrumb` 是仅 Vue 的组件，接收一个 `items` 数组（`{ label, to }`）并渲染它自己生成的 `<ol>`；而这里的 `Breadcrumb` 是 Rust 容器，子节点由宿主书写，每个条目的链接／span 选择由 `href` 与 `onclick` 决定，它既不渲染列表元素，也不自带 `separator`。两个语言里的同名意味着两个不同的组件。
- 迁移一个已经在渲染这种形态的 Rust 页面时用它；新表面请用 [HkBreadcrumb](./breadcrumb.md)，后者掌管列表语义与尺寸档。
- 侧轨里的分区路径是 [Sidebar 侧边栏（Rust 版）](./sidebar-rust.md)；单个「返回列表」链接是 `Link`。

## 导入

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

每个都是接收自己属性结构体的普通函数：`Breadcrumb(BreadcrumbProps { … })`、`BreadcrumbItem(BreadcrumbItemProps { … })`、`BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`。两个带字段的属性结构体——`BreadcrumbProps` 与 `BreadcrumbItemProps`——在 prelude 里；`BreadcrumbSeparator` 把唯一参数直接声明在签名里，所以它的结构体不在。三者所有字段都有默认值，因此在 `rsx!` 里每个 prop 都可以省略——包括 `item_key`，省略时渲染为空字符串。有两种写法**不**可用，都来自那条游走的必填插槽规则：`Breadcrumb` 末尾的 `children` 必须裸写（`children: rsx! { … }`），条目的 `children` 同样（`children: rsx! { span { "Home" } }`——注意那个尾逗号）；给任何一个套上 `Some(…)` 都是类型错误。

## 轨迹与它的条目

`Breadcrumb` 从调色板构建它的类列表（`hk-breadcrumb` 加上 flex 行与 0.5rem 间隙），追加 `class`，并把 `aria-label="Breadcrumb"` 写到 `<nav>` 上。它的子节点就是按顺序排列的条目，仅此而已——组件不添加叶子节点，也不添加尾部残留的分隔符。

`BreadcrumbItem` 有三种形态，由它的两个字段决定：带 `href` 时渲染 `<a class="hk-breadcrumb-link">`；没有 `href` 但有 `onclick` 时渲染 `<span class="hk-breadcrumb-link">`，仍带该处理器；两者都没有时渲染 `<span class="hk-breadcrumb-current">`。每种形态都会在标签**之后**追加一个含箭头的 `span.hk-breadcrumb-separator`，所以三项的轨迹会画三个箭头，最后一个跟在当前页后面。`item_key` 默认为空字符串，而标记根本不读取它。

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## 用按下代替链接，以及 `class`

带 `onclick` 而没有 `href` 的条目对应宿主自己的路由场景：这个 span 不可聚焦，也不带角色，但处理器已经接好；而样式表的 `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` 规则会让最后一项的文字读作当前页并拿走它的指针事件——所以点击处理器应当放在最后一项**之前**的条目上。

容器上的 `class` 追加在调色板类之后，条目上的 `class` 追加在该条目自身类之后；两者都是给单条轨迹调间距的逃生口。

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## 独立的分隔符

`BreadcrumbSeparator` 渲染 `span.hk-breadcrumb-separator`，接收单个 `separator` 字符串，默认为空。空意味着那个 16px 箭头 SVG；任何非空值都作为文字写出来，所以 `separator: "›".to_string()` 给出一个字符分隔符。注意这**不是** `BreadcrumbProps` 上的那个 `separator`——那个声明在容器上，默认 `"/"`，没有任何代码路径读取它，所以它永远到不了条目或页面。

条目本身已经追加了自己的箭头，所以放在条目之间的分隔符会让分隔加倍：独立元素要么与已经压掉箭头的条目搭配使用，要么用作手写轨迹里的分隔线。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Breadcrumb`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**属性** — `BreadcrumbItem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**属性** — `BreadcrumbSeparator`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 容器是真正的 `<nav>`，名字为 "Breadcrumb"，所以屏幕阅读器用户得到一个可跳转的 `navigation` 地标。同一页上两条轨迹会产生两个同名地标；请在宿主标记里把它们分开或给其中一个改名。
- 这里**没有列表**：条目是装着链接和 span 的 `div`，所以层级数量和「当前页」都不会被播报。两个组件都不写 `aria-current="page"`——当前项仅由 `hk-breadcrumb-current` 类和样式表的 last-child 规则标记。
- 箭头分隔符是内联 SVG，不带 `aria-hidden`，也没有标题，所以屏幕阅读器可能停在它上面却没有可播报的内容。最后一项尾随的箭头是常见的元凶；Vue 一侧的轨迹 [HkBreadcrumb](./breadcrumb.md) 会省掉最后一项之后的分隔符。
- 只有 `onclick` 没有 `href` 的条目是 `<span>`：它不可聚焦，也没有角色，所以该动作只能用指针触发。只要轨迹必须能用键盘操作，请给宿主一个真正的链接（一个 `href`）。
- 最后一项的指针事件被样式表拿掉，这对于「你在这里」是对的形态，对于菜单则是错的地方。

## 相关组件

- [HkBreadcrumb](./breadcrumb.md)——同名的 Vue 轨迹；新表面的首选写法，且不是本组件的镜像。
- [Sidebar 侧边栏（Rust 版）](./sidebar-rust.md)——位置是一条路径而不是一棵树时，用那棵 Rust 分区树。
- [Stepper](./stepper.md)——流程中的位置比层级中的位置更重要时，用那条编号序列条。
