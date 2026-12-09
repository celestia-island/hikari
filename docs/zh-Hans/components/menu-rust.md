---
title: 菜单（Rust 版）
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu 菜单（Rust 版）

`Menu` 是 Rust crate 里较早的菜单容器：一个 `<ul role="menu">`，它的类列表来自调色板（`hk-menu`，外加 inline / mode / compact / popover 标记），子节点就是行。`MenuItem` 是一行，`SubMenu` 是一组可折叠的行。本页记录的是一个**Rust crate 原生组件（镜像之前的原件）**——它让既有的 Rust 页面继续构建；新表面应当使用 Vue 的菜单 [HkMenu](./menu.md)。

`MenuItem` 与 `SubMenu` 没有各自的页面；它们连同把它们放进上下文的容器一起记录在这里。

- 同名的陷阱。 [HkMenu](./menu.md) 是建立在 下拉表面之上的仅 Vue 级联菜单；这个 `Menu` 是一个自带行组件的行内 Rust 列表，而 **Vue 里没有任何东西镜像它**。
- 在迁移一个已经在渲染这种形态的 Rust 页面时用它：一个静态、始终可见的动作或链接列表。从触发器打开菜单请用 Vue 的 [HkMenu](./menu.md)；需要不自带行的菜单容器，请用当前的 [MenuPanel](./menu-panel.md)。
- 一个活的菜单需要的子状态——哪一行是活动行、哪个分组展开着——被闭包在这些组件内部；宿主一点都看不到。在依赖选中状态之前，请先读第三节。

## 导入

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

每个都是接收自己属性结构体的普通函数：`Menu(MenuProps { … })`、`MenuItem(MenuItemProps { … })`、`SubMenu(SubMenuProps { … })`。这三个属性结构体都在 prelude 里；`MenuMode` 与 `MenuItemHeight` 不在。除 `MenuItem::height` 与 `SubMenu::height` 之外每个字段都有默认值——那两个没有 `#[default]`，所以行的 `rsx!` 块必须点名高度（`MenuItemHeight::Default` 或两个密度变体之一）。

`Menu` 与 `SubMenu` 都接受一个 `children` 元素。在 `Menu` 与 `SubMenu` 上都要**裸写**（`children: rsx! { … }`）；给其中任何一个套 `Some(…)` 都是类型错误。

## 容器、模式与密度

`Menu` 在它的 `<ul>` 上构建一份类列表：`hk-menu`，`inline` 为真时的 `hk-menu-inline`，模式类（默认 `hk-menu-vertical`，`MenuMode::Horizontal` 下是 `hk-menu-horizontal`），`compact` 为真时的 `hk-menu-compact`，`in_popover` 为真时的 `hk-menu-popover`，然后是 `class`。`<ul>` 带 `role="menu"`，并原样渲染 `children`——容器不加任何行、分隔线或标题。

`default_active` 灌入一个没有行去读的信号，`mode` 与 `compact` 是两个呈现开关，而 `glow` / `in_popover` 只通过一个 `MenuItem` 会读的 context 传递（见下文）。`on_select` 声明了却从未被调用：没有行向它汇报选中。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

## 行：`MenuItem` 与 `SubMenu`

`MenuItem` 渲染 `li.hk-menu-item[role="menuitem"]`，`data-key` = `item_key`，禁用标志写成（非标准的）属性 `aria_disabled` = `"true"` / `"false"`，挂一个点击处理器，内部是一个 `div.hk-menu-item-inner`，装着可选地包住 `icon` 的 `span.hk-menu-item-icon` 和包住 `children` 的 `span.hk-menu-item-content`。`class` 追加在该行自身的类之后，`height` 加上 `hk-menu-height-default` / `-compact` / `-extra-compact` 之一。

行的点击只在它未被禁用时执行：它先带着鼠标事件调用 `onclick`，然后——如果该行位于一个带 `request_close` 的 `Menu` 内——调用那个关闭回调。这是行参与的唯一一处菜单级行为，它为弹层场景而存在：在弹层里按下的一行会关闭弹层。

`SubMenu` 渲染 `li.hk-menu-submenu[role="none"]`，带 `data-key`、一条标题带和一个嵌套的 `<ul role="menu">`。标题带是一个 `div`（不是按钮），带高度类、同样的 `aria_disabled` 属性、可选图标、一个装 `title` 的 `span`，以及一个展开时朝下、收起时朝右的 `Arrow` 字形。除非分组被禁用，在标题上按下会翻转一个由 `default_expanded` 灌入的信号。嵌套列表的可见性是内联写死的：`display: block` / `none`、`opacity` 1 / 0、`translateX(0)` / `translateX(-8px)`，外加固定的 `padding-left: 1em`——它的 `aria-hidden` 跟随展开状态。

`item_key` 与 `level` 会被携带但布局不去读它们：嵌套关系由宿主的 `children` 表达，而不是 `level`。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded` 默认为 `false`，所以上面两个分组渲染时嵌套列表都是收起的；把它设成 `true`（如下一个例子里的第一个分组）就能看到那些行。重新收起要靠用户按下，而快照从不执行按下。

## 宿主够不到的状态

有三块状态住在这些组件内部、并不对外暴露：

- **展开的分组。** `SubMenu` 拥有自己的信号；按下会翻转它，没有任何东西汇报新值。宿主读不到一个分组是否展开，无法从外部打开它，也无法持久化这个选择。
- **选中状态。** `Menu::default_active` 灌入一个没有行去读的信号，而 `MenuItem` 没有 `active` prop 也没有活动类：没有行能显得被选中。`on_select` 从未被调用，所以宿主必须自己维护「当前行」的概念，并通过 `class` 或该行的 `children` 画出来。
- **辉光。** `MenuItem::glow` 与 `Menu::glow` / `Menu::in_popover` 决定该行是否被包进一层 `Glow` 外壳：`should_glow` 是该行自己的标志 OR（菜单在弹层里 AND 菜单的辉光开启）。`SubMenu` 的标题总是走辉光包装，而且它的包装还去掉了 `MenuItem` 包装上的 `block` 标志，所以两个包装的形状并不完全相同。

`request_close` 是菜单上的一个 `Callback<()>`，每个启用的 `MenuItem` 都会在自己处理器之后调用它；`SubMenu` 既不读它也不往下传，所以分组里的一行不会关闭菜单。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```

两个分组只在 `default_expanded` 上不同：第一个的嵌套列表是 `display: block`，第二个是 `display: none` 加 `aria-hidden="true"`。这个标志就是全部的差别——没有动画，也没有测量。

<!-- api:start -->
## API

### Rust

**属性** — `Menu`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**属性** — `MenuItem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**属性** — `SubMenu`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 容器是真正的 `ul[role="menu"]`，每个 `MenuItem` 是 `li[role="menuitem"]`，`SubMenu` 是包着一条标题带和一个嵌套 `ul[role="menu"]` 的 `li[role="none"]`。角色是就位的，但没有任何东西实现它们所承诺的行为：没有方向键导航、没有游走 `tabindex`、没有 `aria-activedescendant`、没有焦点管理，也没有 Menu 键处理。除非宿主让这些行可聚焦，键盘用户才能到达它们。
- `SubMenu` 的标题是 `div` 而不是按钮：它没有角色、没有 `tabindex`、没有键盘激活，所以分组只能用指针打开。它的展开状态也不会被播报——嵌套列表带 `aria-hidden`，但标题不带 `aria-expanded`，也不控制任何 `aria-controls` 目标。
- 禁用标志以属性 **`aria_disabled`** 到达 DOM——一个下划线，因为渲染就是这么写的——所以辅助技术根本看不到 `aria-disabled`；该行的点击处理器确实检查这个标志，但元素仍可聚焦，DOM 里也没有任何东西把该状态告知屏幕阅读器，所以一个禁用行只是视觉变暗，其余一概沉默。
- `SubMenu` 标题里的箭头字形是内联 SVG，没有 `aria-hidden`，所以屏幕阅读器可能停在它上面却什么也不播报。
- 一行发光时，辉光包装会在 `li` 与它的内容之间插入一个 `div`；这纯粹是呈现，但宿主如果用 `:first-child` 之类的选择器给行做样式，就多一个元素要计入。

## 相关组件

- [HkMenu](./menu.md)——当前的菜单，Vue 一侧：级联弹层或行内 sidebar 变体，不是这个组件的镜像。
- [MenuPanel](./menu-panel.md)——今天两种语言都有的菜单容器，用于这份列表是普通、始终展开的一面板行的时候。
- [MenuActionItem](./menu-action-item.md)——菜单动作当前的行语法，带这个表面所缺的图标格与各种状态。
- [NavItem](./nav-item.md)——当这份列表是路由而不是动作时，那个按行自身职责挑选元素的导航行。
