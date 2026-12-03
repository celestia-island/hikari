---
title: Anchor 锚点导航
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor 锚点导航

`Anchor` 是仅 Rust 一侧的页内导航轨道：一串渲染成按钮的 `AnchorItem`，后面接宿主的子节点——也就是它们指向的那些分区。按下会把该项标为活动，而在浏览器目标上还会把页面滚动到它指名的分区。

本页记录的是一处**旧件迁移面**。`Anchor` 在组件页面出现之前就落在 Rust crate 里，而 `packages/vue/src` 不提供 `HkAnchor`，所以它没有 Vue 孪生，也没有共享样式表镜像。它的形态很窄——一条纯文本按钮的固定侧轨，加上宿主的内容——而平滑滚动行为只在 crate 编译到 `wasm32` 时存在：在其他任何目标上，按下处理器只移动活动标记。新工作里，宿主自己的目录标记就是替代品；在卡片里放一份标题列表，并给滚动容器设 `scroll-behavior: smooth`，覆盖同样的需求，还不用固定定位和依赖目标的滚动。

- 这条轨道是为长文档搭的：每个 `href` 都是片段（`"#section-id"`），而每个目标都必须是同一文档某处带该 `id` 的元素。
- 在页面之间导航而不是在页内导航的菜单是 `Menu` 或 [Sidebar 侧边栏（旧件）](./sidebar-legacy.md)。
- 展示序列中的位置、不含链接的步骤条是 [Stepper](./stepper.md)。

## 导入

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor` 把它的 prop 声明为函数参数而不是结构体字段列表，`#[component]` 据此构建结构体：一个没有 `#[props(default = …)]` 的参数会变成 `Option<T>` 字段，由构建器填入 `Some`。所以 `items` 与 `children` 在结构体上是必填的，调用必须写成 `Some(…)`——`items: Some(vec![…])` 和 `children: Some(rsx! { … })`——只有在别处直接调用该函数的文档才会把 `items` 裸写。`position`、`offset` 与 `class` 自带默认值，可以裸写。`AnchorItem` 是 crate 自己的两字段结构体——`{ href: String, title: String }`——它住在 `hikari_components`，不在 prelude 里。

## 轨道与它的条目

每一项都变成 `<button class="hk-anchor-link">`。轨道的类来自调色板的工具构建器——一个 flex 列、0.5rem 间隙、0.75rem 内边距——所以每个按钮自己的样式表规则（8px / 12px 内边距、不折行、悬停底色）叠在那之上。活动项就是 `href` 被按下的那一项，它带 `hk-anchor-active`。

`position` 默认是 `"right"`，选 `hk-anchor-right`；任何其他值都回退到 `hk-anchor-left`——`"left"` 是唯一非默认的字符串。两个类都是 `position: fixed` 并纵向居中，所以轨道脱离文档流，从那条边内缩 20px 浮在页面上。

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## 子节点插槽与偏移

子节点就是那些分区，`Anchor` 把它们原样渲染在与轨道相同的包裹里——除了 `href` 之外它不去看它们。轨道是固定的，所以它在那层包裹里不占宽度：宿主把它的分区列留在文档流里，按钮则浮在旁边。

`offset` 是以像素计量的 `i32`，默认 `20`。在浏览器目标上，按下会为目标元素算出 `rect.y - offset - scrollY`，并请平台层以 `smooth` 行为滚过去，于是分区顶部落在视口原点下方 `offset` 像素处。粘性页头需要预留的空间正是这个数字的用途；这个常量本身不会被加到别的地方。

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## 滚动从哪来

只有按下处理器受目标门控。组件的 `use_scrollspy` 辅助函数——那个本该让活动标记跟随滚动位置的钩子——同样声明在 `#[cfg(target_arch = "wasm32")]` 下，所以非浏览器构建既不编译也不导出它。按下背后导出的滚动辅助函数（`get_element_rect_by_id`、`get_scroll_y`、`scroll_to_with_options`）是平台模块的普通函数，带空操作桩，所以上面的示例在任何目标上都能渲染并编译；非浏览器目标失去的只是真正的滚动。

轨道由静态构建渲染时，知道这一区分是有用的：快照会显示每一项，而标记一项都不在，因为标记初始为空，只有按下才会填上。

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Anchor`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## 无障碍

- 轨道是一堆 `<button>` 的 `div`，没有列表语义，也没有分组名：屏幕阅读器遇到的是散落的按钮，而不是「本页内容」。轨道是真正的地标时，请在宿主标记里把这一组包进带 `aria-label` 的 `nav`。
- `title` 是按钮唯一的内容，所以可访问名就是条目文字；`href` 从不被渲染成链接，也从不被描述，这在标题读起来像标题时没问题，不像时会误导。
- 没有任何东西暴露哪一项是活动的。`hk-anchor-active` 只是一个带背景变化的类——没有 `aria-current`，也没有按下状态——所以屏幕阅读器用户无法从轨道判断自己在哪。
- 这些按钮是真正的按钮：Tab 按顺序到达，Enter / 空格激活。它们触发的页面滚动是 `smooth` 滚动，浏览器的动态效果规则可以将其抑制。
- 轨道是 `position: fixed` 且纵向居中的：视口很短时，长的 `items` 列表会从上下两端溢出，因为样式表不设最大高度，也没有自己的滚动。

## 相关组件

- [Sidebar 侧边栏（旧件）](./sidebar-legacy.md)——链接指向别的页面而不是别的标题时，用那棵 Rust 导航树。
- [Stepper](./stepper.md)——位置重要而链接不重要时，用那条序列条。
- [Layout](./layout.md)——通常承载文档各分区的旧框架。
