---
title: 导航侧栏
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar 导航侧栏

`HkNavSidebar` 是现成的导航带：给它每条应用路由一条条目，它就每条渲染一行，把路由与当前路由相同的那一行标出来，并在按下时发出一个带目标路由的导航事件。它是从一组路由走到一条可用侧栏的最短路径——这些行是 [NavItem](./nav-item.md)，所以这条带继承了那套行语法，而它外围的面板是 [Sidebar](./sidebar.md)。

- 导航需要你自己掌控时——分组、标题、页脚、可折叠的图标轨道——请直接在 [Sidebar](./sidebar.md) 里用 [NavItem](./nav-item.md) 搭行；这个组件永远只渲染一份扁平列表。
- 这条带的路由按普通字符串比较，所以它适合自己掌管路由的宿主。页面之上的祖先路径是 [Breadcrumb](./breadcrumb.md) 的职责。
- 它有两个 prop 并不像名字暗示的那样工作——`collapsed` 在 Vue 里什么都不改变，而 Rust 形态渲染的带子不含面板。两者都在下面写明，而不是留给你去发现。

## 导入

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 一侧是普通函数 `NavSidebar(NavSidebarProps { … })`；Vue 的 `navItems` prop 在这里叫 `items`。在 `rsx!` 里每个 prop 都可以省略，省略列表就渲染出一条空带。

## 条目、当前路由与徽标

每个条目是 `{ key, icon, label, route, disabled?, badge? }`。`icon` 是一个*名字*——组件自带图标表的二十个键之一（`chart`、`plug`、`bot`、`cpu`、`zap`、`folder`、`radio`、`monitor`、`box`、`link`、`key`、`shield`、`bar`、`gauge`、`mic`、`settings`、`panels`、`bell`、`share`、`manifest`）——而不是某个字形组件的名字；表外的键不画图标但保留空的图标格，所以标签依然对齐。

`currentRoute` 与每个条目的 `route` 做精确字符串比较：不做前缀匹配，也不做尾斜杠归一化，所以 `/dashboard/` 与 `/dashboard` 是两条不同的路由。按下时发出 `navigate`，带上被按下条目的路由——这条带从不自己切换当前行，所以路由是否生效由宿主决定。

`badge` 在标签之后渲染一颗小药丸，可访问名是「‹badge› pending」（"3 pending"）。徽标字符串为空时会被跳过。在 Vue 里那段标签文字写死为英文；Rust 形态通过翻译包渲染同样的文字（`components.hk.navSidebar.badgePending`，`"{badge} pending"`），所以宿主可以在那里翻译它。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## 面板，以及 `collapsed` 为什么什么都不做

在 Vue 里，这条带挂载在 `<HSidebar width="224px">` 内部：面板外壳、滚动正文和边框都属于 [Sidebar](./sidebar.md)，这个组件只提供 `<nav>` 和它的行。那个宽度是组件里的字面量，所以无论宿主给它哪一列，这条带在列里永远是 224px 宽。

`collapsed` 在这个组件上声明了，却从未被传进面板——Vue 的渲染只传了 `width`，别的不传。因此不管这个标志说什么，这条带都保持全宽、标签可见；Rust 形态为了表面一致保留了这个 prop，并复现同样的渲染，而不是臆造出一个 Vue 形态根本无法呈现的折叠布局。想要图标轨道，请用 [Sidebar](./sidebar.md) 自己的轨道（它的 `collapsible` / `collapsed` prop），或者自己搭行。

Rust 形态**不**渲染面板：crate 里的 `Sidebar` 是一个 Rust crate 原生组件（镜像之前的原件），所以目前还没有可组合的 `HkSidebar` 镜像。`NavSidebar` 渲染的正是 Vue 嵌在面板里的那条 `<nav>` 带，把面板留给宿主，并以 `nav_sidebar_panel_width()`（`"224px"`）导出宿主必须使用的宽度。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

上面两行完全一样，这是有意为之：`collapsed` 在两侧都是惰性的。

## 图标，以及两套词汇

Vue 把每个条目的图标键解析成一个 lucide 组件，所以这条带画的是那套图标集里的东西。Rust 镜像把同样的二十个键解析到 crate 刻意做小的 `MdiIcon` 枚举上：九个是对应物（`zap`、`mic`、`settings`、`panels`、`bell`、`box`、`chart`、`bar`、`manifest`），其余十一个用的是最小集合里最接近的字形——`plug` 是双向箭头，`folder` 是一本打开的书，`radio` 是右箭头，`monitor` 是纵向分割，`link` 是分支，`key` 是标签，`shield` 是勾选圆圈，`share` 是横向展开，`cpu` / `bot` 则是立方体和气泡。未知的键在两侧都是未命中，图标格留空。`nav_sidebar_icon(key)` 是这份纯映射，宿主需要在别处放同一个字形时可以用它。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `navigate` | — |

### Rust

**属性** — `NavSidebar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## 无障碍

- 这条带是一个 `<nav>` 地标。两侧都不给它自己的可访问名，而它的行是按钮而不是链接，所以「导航」是对按钮的一次按下、随后页面才切换：辅助技术不会把它播报成页面之间的导航。
- 当前行用视觉和 `data-active` 标出，但没有用 `aria-current`——那个属性属于 [NavItem](./nav-item.md) 的 `to` 分支，这条带并不使用该分支。因此当前路由只是一个颜色和字重的变化。
- `disabled` 条目渲染成原生禁用的按钮，所以会被 Tab 顺序跳过，并被播报为禁用。（在 [NavItem](./nav-item.md) 的锚点分支里，同一个标志让该行仍可聚焦。）
- 徽标药丸不带 `aria-hidden`；它的可访问名（"3 pending"）来自药丸上的 `aria-label`，所以计数会在标签之后被读出，而不是作为标签的一部分。
- Rust 形态只提供 `<nav>` 和它的行：宿主在外面套什么地标、面板自身的滚动与焦点行为，都由宿主负责。

## 相关组件

- [NavItem](./nav-item.md)——这条带由之构成的那一行，含手风琴分组与锚点形态。
- [Sidebar](./sidebar.md)——Vue 侧这条带所挂载的面板与图标轨道。
- [SidebarRailToggle](./sidebar-rail-toggle.md)——把面板折叠到图标轨道的圆形控件。
- [Breadcrumb](./breadcrumb.md)——页面之上的路径，表示层级而不是应用内导航。
- [ModalBreadcrumb](./modal-breadcrumb.md)——窗口链横带，用于所讲导航其实是已打开浮层堆叠的时候。
