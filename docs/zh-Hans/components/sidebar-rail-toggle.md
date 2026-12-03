---
title: SidebarRailToggle 侧栏轨道开关
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle 侧栏轨道开关

`HkSidebarRailToggle` 是把侧边栏折叠成图标轨道、又能放回来的那个小圆形按钮。它骑着面板朝向内容的那条边框——圆心落在边框线上，于是一半悬在内容之上——并且在侧边栏区域被悬停或聚焦之前，它是看不见也点不到的。几何形状、显现和淡出都住在轨道样式表里，不在这个组件的标记里。

- 这个控件属于一个支持轨道的面板。在 Vue 里，[Sidebar](./sidebar.md) 的 `collapsible` prop 会替你挂载它并把点击接到轨道状态机；本页记录的是宿主自己摆放它时得到的那个按钮。
- 轨道与全宽两种密度之间的内容交接是 `SidebarRailSwap`；这个组件只负责请求翻转。面板与状态机在 [Sidebar](./sidebar.md)。
- 这是外壳控件，不是导航行：面板里的行请用 [NavItem](./nav-item.md) 或 [NavSidebar](./nav-sidebar.md)。

## 导入

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 一侧是普通函数 `SidebarRailToggle(SidebarRailToggleProps { … })`。在 `rsx!` 里每个 prop 都可以省略，省略的 `expanded` 是 `true`——与 Vue 的默认值相同。

## 状态，与字形的朝向

`expanded` 描述的是*侧边栏*，不是按钮：`true`（默认）表示面板处于全宽，按下会把它折叠；`false` 表示它是图标轨道，按下会展开它。按下时发出不带负载的 `toggle`；组件自己不翻转任何东西，所以状态归宿主所有，宿主再把新值传回去。

字形跟随那个朝向——而且是*动作*的朝向，不是面板的朝向。全宽时按钮显示两个相向的尖角（›‹，"把侧边栏收进去"）；在轨道上显示两个相离的尖角（‹›，"让它出来"）。这一对是镜像对称的，所以从右到左的布局无需翻转字形；尖角不画竖杆，于是读起来是「夹紧」而不是指向某个目的地的箭头。

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

Vue 示例是活的：按下会发出 `toggle`，宿主翻转自己的标志，于是字形和标签随之反转。Rust 快照是静止的——它不运行任何处理器——所以并排展示两种状态；活的宿主以同样的方式保存 `expanded`，并通过 `on_toggle` 收到翻转。

## 它必须坐在哪里：显现与命中测试

在其祖先区域被触发之前，按钮是 `opacity: 0; pointer-events: none`。显现选择器锚定在带 `hk-sidebar-rail-host` 的祖先上：

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

所以在不带这个类的宿主上，控件会渲染成不可见且不可达——标记里有它，却既看不见也点不到。[Sidebar](./sidebar.md) 设置 `collapsible` 时会自己盖上这个类；定制宿主必须自己加上。同一个类还声明圆心定位所读取的几何令牌（`--hk-sidebar-rail-toggle-size: 24px`、`--hk-sidebar-rail-border-width: 1px`），所以重新调参必须落在宿主上，或落在宿主与开关之间，绝不能落在它上面的祖先上。

因为圆心正坐在轨道自己的悬停表面上，指针停在按钮上本来会触发面板的悬停窥视，在光标下方把抽屉打开。宿主避免这一点的办法，是把一个几何包含测试喂给状态机：`isPointerOverRailToggle(host, x, y)` 在宿主内部查找 `.hk-sidebar-rail-toggle`，并报告该点是否落在它的盒子两像素之内。用几何而不是 `event.target` 是有意的——显现之前按钮是 `pointer-events: none`，指针的目标是它下面的元素，对目标做包含测试只会得到「不在开关上」。

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

上面的宿主带着自己的类名只为演示（它并不设置 `hk-sidebar-rail-host`），所以这里按钮是由文档自己的样式画出来的；值得读的是命中测试——它与 [Sidebar](./sidebar.md) 在每次指针移动和进入时所做的调用是同一个。

## 可访问名与状态

这个圆是标准图标按钮：24px、ghost 变体、内含 14px 的一对尖角。它的可访问名取自翻译表并跟随状态——全宽时是 `hikari::sidebar.collapse`（"Collapse sidebar"），在轨道上是 `hikari::sidebar.expand`（"Expand sidebar"）——所以按钮永远描述它将要执行的动作。`aria-expanded` 总是渲染成字面量 `"true"` / `"false"`，而包裹元素的 `data-expanded` 属性只在全宽时存在；状态标记是给样式表看的，ARIA 状态是给辅助技术看的。

名字靠查表解析，所以两种形态下的字符串一致；Rust 镜像读自己的包键（`components.hk.sidebarRailToggle.*`），以同样的英文作兜底，两套键族必须由发布语言条目的人手动保持一致。

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `toggle` | — |

### Rust

**属性** — `SidebarRailToggle`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## 无障碍

- 这是一个真正的 `<button type="button">`，所以能被 Tab 到达、用 Enter 或空格按下，并且永远不会提交表单。
- 它的名字始终说明当前状态下的动作（"Collapse sidebar" / "Expand sidebar"），这正是屏幕阅读器用户按下之前需要的信息；尖角本身是 `aria-hidden`。
- `aria-expanded` 在两侧都镜像该状态。注意方向：它报告的是*侧边栏*是否展开，所以全宽时那个播报 "Collapse sidebar" 的按钮同时也是 `aria-expanded="true"`——这与披露控件一致，但名字和状态指向相反的方向——这个对立是「标签写动作、状态报面板」两件事的直接结果（by construction），不是缺陷。
- 键盘到达按钮的路径要经过该区域的 `:focus-within` 显现：Tab 进入侧边栏让圆显形，再按 Tab 按文档顺序到达它（它是面板的最后一个子元素，在裁剪层之后）。定制宿主如果把开关渲染在可聚焦区域之外，就失去了这份便利。
- 悬停窥视抽屉打开时按 Escape 会关闭窥视；这个绑定属于 [Sidebar](./sidebar.md) 里的状态机，而不属于按钮。
- 圆的盒子是 24px，低于 44px 的触摸目标指引。它的焦点环由样式表用一层极细阴影画出，悬停与聚焦时的墨色变化来自图标按钮家族，所以在这个尺寸下依然清晰——但在仅触摸的布局上，宿主应当把它放进更大的命中区。

## 相关组件

- [Sidebar](./sidebar.md)——挂载这个按钮、让它显现并持有折叠状态的支持轨道的面板。
- [SidebarRailSwap](./sidebar-rail-swap.md)——一次翻转所驱动的轨道／全宽内容交接。
- [NavItem](./nav-item.md)——面板里的行，含图标与完整两种密度。
- [NavSidebar](./nav-sidebar.md)——这些行现成串成的一条带。
