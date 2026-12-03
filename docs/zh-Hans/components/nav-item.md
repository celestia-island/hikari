---
title: NavItem 导航项
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem 导航项

`HkNavItem` 是导航列表中的一行——它会根据这一行*是*什么来挑选元素：页内动作用 `<button>`，目的地用 `<a>`，子项是片段链接的手风琴分组则两者都不用。三个分支共用同一套行语法（尺寸令牌来自本库的菜单项样式表），所以由这些行搭成的侧栏，无论每一行指向何方，行高、图标格与悬停底色都保持一致。

- 一行是一个目的地或一个分组。把若干行堆成应用侧栏、替你标出当前路由并发出导航事件的横带是 [NavSidebar](./nav-sidebar.md)。
- 容纳一叠行的可滚动面板是 [Sidebar](./sidebar.md)；本页只讲这一行。
- 尾部的箭头是图标集里的右箭头，分组展开时转四分之一圈；分组的开关就是这一行本身，而不是另一个独立的展开按钮。

## 导入

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

Rust 一侧是普通函数 `NavItem(NavItemProps { … })`。在 `rsx!` 里每个 prop 都可以省略。镜像把 Vue 的 `children` 数组 prop 改名为 `sub_items`——`children` 仍保留插槽含义（Vue 的默认插槽）——并把 Vue 内部的两处状态挪到 prop 上，这正是下面第三节的主题。

## 一行渲染成哪个元素

分支按固定顺序判定：非空的子行列表优先于 `to`，`to` 优先于 `href`，三者都没有的行就是普通按钮。分支的差别不止于标记：

- `to` 分支在 `active` 时带 `aria-current="page"`，`href` 分支不带；
- 两个锚点分支都会发出 `click`；被禁用的锚点保留 `href` 形态但会变暗并吞掉按下事件（`aria-disabled` 加上样式表的开关），而被禁用的按钮带原生 `disabled` 属性，因此会被 Tab 顺序跳过；
- 分组分支在按钮外面套一层 `div`，且子项只在分组展开时才存在。

每一个 `to` / `href` 都要经过本库的 URL 白名单（`http:`、`https:`、`mailto:`、`tel:`、以 `/` 开头的路径、`#` 片段以及 `./` / `../` 可以通过；其余一律变成惰性的 `"#"`）。子行是例外：它们总是链接到同一文档内的 `#<child.id>`，因为片段无法携带协议。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## 图标与标签插槽

这一行的内容是两个插槽，各自只在真正有内容时才套一层自己的 span：前置字形用 `icon`，标签用 `default`。样式表掌管图标格（16px），并给标签加省略号，所以长名字会被截断，而不是把这一行撑宽。

子行还有自己的第三个格子：`badge`，一颗推到行尾的小药丸。徽标只存在于子行上——Vue 的 `NavItemChild` 是唯一读取它的地方——所以需要计数的顶层行请把计数放进标签插槽。

在 Rust 镜像里，图标是有类型的 `MdiIcon` 而不是组件，而 `icon_slot: Some(empty_vnode())` 会刻意保留一个空的图标格，这正是 Vue 的插槽存在性测试在插槽函数什么都不返回时的行为。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## 手风琴分组，以及驱动它的两种方式

在 Vue 里，手风琴分组的展开状态是私有的：组件持有一个初始为折叠的 `expanded` ref，分组的按钮翻转它，子行随之出现在分组内部。外部什么都读不到这个状态，也没有事件汇报翻转——按钮按下永远不会到达 `click` 的 emit（执行的是分组自己的处理器，而不是行的处理器）。因此 Vue 侧需要知道分组是否展开的宿主，无法从这个组件里拿到它；宿主要么带着自己的子列表重新渲染该分组，要么用自己的手风琴标记。

Rust 镜像无法把这份状态留在组件内部——框架的组件体内钩子是渲染作用域的——所以它把标志暴露成受控 prop：`expanded` 表示分组是否以展开状态渲染，按下时用它*将会*取得的值（`!expanded`）调用 `on_toggle`。宿主保存这个标志并传回去。同一约束带来两处镜像差异：Vue 测试的是子数组是否存在，所以空数组 `[]` 仍会渲染手风琴外壳，而镜像测试的是是否为空（Rust 的 `Vec` 分不清「没有」和「空」）；箭头字形是库图标标记挂在一个不参与绘制的宿主上，这属于渲染细节而不是行为差异。

因为镜像不持有任何状态，一个带 `sub_items` 且 `expanded: false` 的 `NavItem` 在下面的快照里渲染的是折叠外壳、没有子项——在宿主翻转标志之前，箭头是两行之间唯一可见的差别。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**属性** — `NavItem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## 无障碍

- 元素跟随这一行的职责，原生语义因此免费得到：按钮用 Enter 或空格按下，链接用 Enter 访问，禁用状态通过 `disabled`（按钮）或 `aria-disabled`（锚点）到达辅助技术。
- `to` 行上的 `active` 会加上 `aria-current="page"`。同样的 `active` 放在 `href` 行或普通按钮上只改变外观——那两个分支没有当前页语义——所以标记当前位置的行应当用 `to` 来构建。
- 分组的按钮是 `<button type="button">`，名字取自它的标签插槽，箭头靠类旋转而不会被播报；两种形态下这个按钮都不带 `aria-expanded`，所以手风琴分组的展开／折叠状态目前只体现在视觉上。
- 焦点环画在这一行自己的盒子里（`outline-offset: -2px`），这让缩进子块里那些子行的焦点环依然可见。
- 被禁用的锚点即使无法访问，仍在 Tab 顺序里；被禁用的按钮则不在。一行不可用时，请有意识地挑选分支，而不是让一行变得无法到达。

## 相关组件

- [NavSidebar](./nav-sidebar.md)——把这些行现成串成一条带，自带路由匹配与导航事件。
- [Sidebar](./sidebar.md)——容纳一叠行的可滚动面板，可选图标轨道。
- [Breadcrumb](./breadcrumb.md)——横向路径，用于页面之上的层级，而不是页面内部的导航。
- [SidebarRailToggle](./sidebar-rail-toggle.md)——把一叠行折叠成图标轨道的圆形控件。
