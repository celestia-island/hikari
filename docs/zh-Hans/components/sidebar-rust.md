---
title: 侧边栏（Rust 版）
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar 侧边栏（Rust 版）

`Sidebar` 是一个 Rust crate 原生组件（镜像之前的原件）：Rust crate 的多级导航树——一个 `<nav aria-label="Sidebar navigation">`，其子节点是若干 `SidebarSection`、`SidebarItem` 与 `SidebarLeaf`，每一级折叠自己的子节点。它让既有 Rust 页面继续构建；新代码应优先使用 Vue 一侧的面板，[HkSidebar](./sidebar.md)。

这三个行组件没有自己的页面，所以本页把它们与提供选择上下文的容器一起记录。

- 两者**不是**彼此的镜像，尽管同名。`HkSidebar` 是仅 Vue 的面板：一个带 `header` / `footer` 插槽的 `<aside>`、一条带悬停窥视的可折叠图标轨道，而它自己一行都不渲染——宿主把一个菜单放进去。这里的 `Sidebar` 是 Rust 的 `<nav>`，自带分区、条目与叶子的树。两个语言里的同名意味着两个不同的组件。
- 迁移一个已经在渲染这种形态的 Rust 页面时用它；新表面请用 [HkSidebar](./sidebar.md)，它掌管外框，把导航交给它所包裹的菜单。
- 要的是路径而不是树，用 [Breadcrumb 面包屑（Rust 版）](./breadcrumb-rust.md)；在同一文档内部的页内轨道用 `Anchor`。

## 导入

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

每个都是接收自己属性结构体的普通函数：`Sidebar(SidebarProps { … })`、`SidebarSection(SidebarSectionProps { … })`，另外两个同理。四个属性结构体都在 prelude 里，而四者的所有字段都有默认值——一行既没有 `id` 也没有标题也是合法的，渲染为空。唯一必须刻意书写的是嵌套插槽：在 `SidebarSection` 与 `SidebarLeaf` 上，`children` 字段裸写（`children: rsx! { … }`），而在 `SidebarItem` 上它是 `items: Option<Element>` 插槽，写成 `Some(rsx! { … })`；`SidebarItem` 的 `content` 插槽同样写 `Some(…)`。

## 容器与选择上下文

`Sidebar` 渲染一个 `<nav class="hk-sidebar">`，带 `role="navigation"` 与写死的 `aria-label="Sidebar navigation"`，追加 `class`，并且——让这些行真正起作用的那一部分——向它下面的一切提供 `SidebarContext`：当前的 `active_id` 和一个 `on_select` 回调。`SidebarLeaf` 读取那个上下文，拿自己的 `id` 与 `active_id` 比较，相同就把自己标为 `data-active="true"`，并在点击时用自己的 `id` 调用 `on_select`。

所以形状是 `Sidebar { active_id, on_select, … rows … }`，状态归宿主所有：按下叶子报告 id，宿主再把新的 `active_id` 传回去。因为没有进入上下文项的机制，`SidebarItem` 永远不报告按下。

样式表给面板 `width: 100%` 与 `height: 100%`，所以它填满宿主给它的盒子；没有带尺寸的父级时，它在文档流里塌成内容宽度。

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## 分区、条目与叶子

`SidebarSection` 是顶层分组：一个可点击的页头（`div.hk-sidebar-section-header`，装着标题、可选的 `secondary_title` 和箭头），它会切换子节点容器上的 `data-expanded` 属性，该容器的 `aria-hidden` 跟随同一状态。`default_expanded` 是初始值，也是快照所展示的值；`class` 追加在分区自身类之后，是分区唯一的样式钩子。

`SidebarItem` 是中间层：一个始终可见的页头、一个可选的 `content` 元素（宿主的 `a`、徽标，或这一行本该用来代替标签显示的任何东西）和一个可选的 `items` 元素——即嵌套的行。只有带 `items` 的条目才拿到箭头，也只有那时页头才会切换：没有子节点的条目可以点击，但行为惰性。

`SidebarLeaf` 是末端的行：一个 `div`，带 `role="button"`、`tabindex="0"`、`data-id`、`data-active` 及其子节点（另加可选的 `secondary_label`）。它就是报告选择的那一行。

嵌套是任意的：每多一层 `.hk-sidebar-item-children`，页头内边距就多缩进 0.5rem，到第四层的规则为止。

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## 行内的宿主内容与宿主类

`SidebarItem` 的 `content` 插槽整体替换标签标记；样式表让其中的 `a` 相对这一行的内边距定位，从而铺满整个页头行，所以宿主链接得到全宽命中区。`SidebarLeaf` 没有内容插槽——它的子节点就是这一行的正文——所以那里的链接是宿主自己放在子节点里的 `<a>`，而指针落在的是那个锚点，不是 `div`。

四个组件都接收 `class`；在行上它追加在该行自身类之后，这是这一族唯一的样式钩子——整个家族没有 `style` prop。

`on_select` 是 `Callback<String>`：示例给的实现把 id 写进宿主信号，这也正是活页面用的接法。快照从不运行它——示例里的标记只来自 `active_id`。

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Sidebar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**属性** — `SidebarSection`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**属性** — `SidebarItem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**属性** — `SidebarLeaf`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## 无障碍

- 容器是带 `aria-label` 的真正 `<nav>`，而该区域播报的摘要就是写死的 "Sidebar navigation"——页面上每个实例名字都一样，宿主无法改名。
- 只有叶子在 Tab 顺序里（`role="button"`、`tabindex="0"`）；分区与条目是带 `onclick` 的普通 `div`，所以折叠只能靠指针操作。叶子上也没有按键处理：Enter 与空格什么都不做，因为没有任何东西把按键变成点击。
- 叶子把自己播报为一个按钮，名字就是这一行的文字，但没有东西说明哪一行是当前项：`data-active` 是样式表读取色调用的属性，既没写 `aria-current` 也没写 `aria-pressed`。
- 折叠分区的子节点是 `display: none` 加 `aria-hidden="true"`，所以它们同时离开阅读顺序和 Tab 顺序——这很一致，但页头本身仍不向屏幕阅读器暴露展开状态（`aria-expanded` 设在页头 `div` 上，而那个 `div` 没有按钮角色可以承载它）。
- 箭头是图标集里的装饰性 SVG，不带 `aria-hidden`；它们不给任何行增加名字。
- Vue 一侧的面板 [HkSidebar](./sidebar.md) 解决的正是这个外框（一个带页头与页脚插槽的 `<aside>`、一条轨道、一个移动端抽屉）；它的导航行来自宿主在内部挂载的菜单。

## 相关组件

- [HkSidebar](./sidebar.md)——同名的 Vue 面板；新表面的外框，且不是本组件的镜像。
- [Breadcrumb 面包屑（Rust 版）](./breadcrumb-rust.md)——位置是一条路径而不是一棵树时，用那条 Rust 轨迹。
- `Anchor`——单一文档内部的页内轨道。
- [Layout](./layout.md)——旧页面框架，它的 `Aside` 正是这个面板通常被放进的那一列。
