---
title: 侧边栏
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar 侧边栏

`HkSidebar` 是导航列表所栖身的停靠面板：一条 `<header>` 带、一个滚动的 `<body>` 和一个 `<footer>` 带，它们套在 `<nav>` 里，`<nav>` 又套在 `<aside>` 里。它管好三件手搓面板总是出错的事——跟随正文穿过密度变化的浮层滚动条、在折叠后依然保留的滚动位置，以及开启 `collapsible` 之后的整套图标轨道能力：悬停才出现的开关、悬停窥视抽屉，以及轨道与全宽两种密度之间的宽度交接。

- 加上 `mobile`，同一个面板就变成全屏抽屉：由宿主开关它，点击遮罩区域会发出 `close`。
- 正文里的行是 [NavItem](./nav-item.md)，或者是由它们组成的整条带 [NavSidebar](./nav-sidebar.md)。页面之上的面包屑路径是 [Breadcrumb](./breadcrumb.md)。
- 本页只有 Vue 一侧：Rust crate 的 `Sidebar` 是一个 Rust crate 原生组件（镜像之前的原件），记录在 [Sidebar 侧边栏（Rust 版）](./sidebar-rust.md)，所以这个面板没有镜像。轨道开关本身见 [SidebarRailToggle](./sidebar-rail-toggle.md)；它的内容交接见 [SidebarRailSwap](./sidebar-rail-swap.md)。

## 导入

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## 带、宽度与插槽

三个插槽填满面板：`header`（正文之上的一条固定带）、`default`（滚动的正文）和 `footer`（它之下的一条固定带）。它们任何一个都可以省略；正文永远占据实际存在的那些带之间的空间。

`width` 是全宽时的布局宽度（默认 `280px`），`collapsedWidth` 是图标轨道宽度（默认 `56px`）。面板停靠时，宿主的内联宽度和面板自身的宽度都会被写成内联样式，所以面板在宿主给它的任意一列里自行定尺寸，而折叠动画的是宽度，而不是重新挂载整个布局。轨道宽度还会喂给样式表的 `--hk-sidebar-rail-w` 令牌，它据此计算正文的内联内边距，好让仅含图标的行无论你选多宽都保持精确的正方形。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## 可折叠的轨道

`collapsible` 是可选加入的轨道能力。不开它，面板就是一个普通的静态侧栏：`collapsed` 只是切换到一套 56px 的展示性轨道装束，没有开关也没有窥视。开启之后会发生四件事：

- 面板内部挂载一个 [SidebarRailToggle](./sidebar-rail-toggle.md)，骑在面板朝向内容的那条边框上，直到该区域被悬停或聚焦才显现；
- 折叠状态下，指针在轨道上停留 `peekDelay` 毫秒（默认 400）就会以**窥视**形式打开面板——一个滑出到内容之上的浮层，而布局盒仍保持轨道宽度，因此内容列从不挪动；
- 离开该区域会先等 `peekGrace`（默认 150）再关闭窥视，在这段时间内重新进入则取消关闭，所以斜向移动指针不会闪烁；Escape 会立即关闭已打开的窥视；
- `collapsed` 变成一条 **v-model 通道**：开关翻转内部状态并发出 `update:collapsed`。外部变更到来时，这个 prop 会把那份状态同步过来，所以保存这个标志的宿主可以一直把它传回去。

正文插槽是带作用域的：它接收 `{ collapsed, peeking, closePeek }`。`collapsed` 是当前这一代内容所属的密度——为真时渲染仅含图标的行，为假时渲染完整行——而 `closePeek` 让点击某一行就能收起窥视，就像外壳自己的导航处理器那样。

`peekDelay` 与 `peekGrace` 是两个计时旋钮。零或负值会被状态机钳制：`peekDelay` 为 0 时抽屉没有停留就直接打开，`peekGrace` 为 0 时指针一离开就立刻关闭。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## 滚动与移动端抽屉

正文是唯一的滚动区域：页头与页脚保持自然高度，正文拿到一个挂在带上的浮层滚动条，所以轨道翻转或窥视会把同一个手柄重新挂上，而不是在正在溶解的副本上留下一条轨道。正文被替换时会保存滚动位置，并在进入的那一代内容上恢复，这就是折叠或窥视不再把长导航弹回顶部的原因。正文末尾还有一段滚动尾巴（默认 24px，`--hk-sidebar-scroll-tail`），所以滚动到底的列表会明显地停在上边缘之上，而不是贴着它。

`mobile` 把面板换成带自身背景遮罩、固定且铺满视口的抽屉；此时组件完全不写内联宽度，而点击遮罩本身（`event.target === event.currentTarget`）会发出 `close`。移动端形态从不以折叠状态布局——抽屉就是移动端形态，轨道能力在这里被整体忽略，而不是半套应用。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## 无障碍

- 面板是一个包含 `<nav>` 的 `<aside>`；组件不给两者任何可访问名，所以导航地标是无名的。页面上不止一个导航时，宿主应当为这个区域命名。
- 轨道开关是真正的按钮，名字为 "Collapse sidebar" / "Expand sidebar" 并带 `aria-expanded`；它由 `:focus-within` 显现，所以 Tab 进入 aside 就把它画出来，再按一次 Tab 就到达它。框架把焦点移出正在关闭的窥视时，会交给这个开关，而不是让焦点掉到 `<body>` 上。
- Escape 关闭已打开的窥视，且面板会截住该事件，好让外层看不到它。这个绑定只在 `collapsible` 开启且布局不是移动端时存在。
- 滚动的正文默认不可聚焦：键盘用户通过行到达它的内容，但除非宿主让那条带可聚焦，否则无法滚动正文本身。浮层滚动条是视觉外壳，不增加停靠点。
- 移动端抽屉不困住焦点，也不给身后的页面设 `aria-hidden`；它是一个铺满视口的浮层，由宿主负责关闭。在宿主关闭它之前，下面的页面一直留在无障碍树里。
- 不开 `collapsible` 的 `collapsed` 只是展示性的：没有任何东西播报轨道状态，标签就是宿主在正文里渲染的内容。

## 相关组件

- [NavItem](./nav-item.md)——正文通常由它填满，含图标与完整两种密度。
- [NavSidebar](./nav-sidebar.md)——现成的行带，在 Vue 里就挂载在这个面板内部。
- [SidebarRailToggle](./sidebar-rail-toggle.md)——设置 `collapsible` 时本面板挂载的圆形开关。
- [SidebarRailSwap](./sidebar-rail-swap.md)——面板内部自行编排的轨道／全宽内容交接。
- [Breadcrumb](./breadcrumb.md)——面板所停靠的内容列之上的路径。
