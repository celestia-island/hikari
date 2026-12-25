---
title: 模态面包屑
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb 模态面包屑

`HkModalBreadcrumb` 是已打开**窗口**的面包屑，而不是页面的：它是一条居中悬在应用页头上方的横带，列出层堆叠——每一个模态与抽屉，外加当前正像窗口一样挡住页面的下拉类表面——并让用户从中往回退出。堆叠不足两层时它什么都不渲染，因为只有一扇窗口时本就无路可循。

- 横带的层来自弹层堆叠，不来自路由器：沿路由走一条路径请用普通链接式面包屑，而要堆叠的那些表面请见 `HkModal`、`HkDrawer` 与 `HkPopover`。
- 每个面包屑只显示一层的名字（被裁到标签预算之内）；完整的堆叠——最上层在前、名字完整——在「…」菜单里——这条横带是导航辅助，不是完整清单。
- 这条横带是外壳，不是对话框：它自己不打开任何窗口，而请求关掉某一选择之上的层只是请求——如果某个层的主人没有注册关闭通道，它就原地不动。

## 导入

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

Rust 一侧是普通函数 `ModalBreadcrumb(ModalBreadcrumbProps { … })`。在 `rsx!` 里每个 prop 都可以省略；省略的 `layers` 是空堆叠，什么都不渲染——与 Vue 的 `visible` 闸门一致。

## 堆叠与它的面包屑

横带按 `z_index` 给它收到的层排序——那是堆叠的绘制顺序，所以最上层的窗口是最后一个面包屑——并且无条件保留窗口类层（`modal`、`drawer`），其他类层只在 `blocking` 时保留。阻塞标志正是某个下拉类表面以底部抽屉的形式停靠时携带的东西；锚定在桌面上的菜单是非阻塞的附属物，从不出现在这里。每一层保留下来的层变成一个面包屑，而当前（最上层）那个取得强调类，让视线落在用户真正所在的位置；面包屑之间用箭头分隔。

没有名字的层不会被留在无名状态：它会回退到一个本地化的兜底名称——窗口类用 "Window"，下拉类表面用 "Menu"——所以一个无名窗口依然读起来像窗口，而不是赤裸的 "Layer 3"。*空*标题也走同样的兜底，因为 Vue 的 `title || fallback` 是真值判断，而不是空值检查。

`max_label_units` 是标签可以渲染的最长长度，以全角字形为单位（一个 CJK 表意字算 1，一个拉丁字形算 0.5），省略号也计入这份预算。放得下的标签原样渲染；放不下的会被裁切，变成可点击的面包屑，点开即显出完整名字（见最后一节）。

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

这一对的两半并不对称，原因在于堆叠的来源。Vue 根本没有 `layers` prop：它读取应用的弹层注册表，所以想让这条横带有东西可显示，唯一的办法是真的打开窗口，而文档页面不能留下这样的窗口。因此 TSX 那一半渲染的是没有堆叠的组件，而这*也*正是它默认状态的如实描述——什么都没有。Rust 那一半把堆叠作为 prop，是一条完整、自带内容的三个层横带。

## 折叠、触发器与菜单

当堆叠比横带更宽时，**前导**的层会折到「…」触发器之后；尾部照常继续渲染，而触发器在它的菜单打开时始终留着。折叠哪一段前缀，在 Vue 里由实测宽度决定，在 Rust 里由纯算式决定，但两边答案相同：能看见的最长尾部胜出，而且最后一层永远不会被折走——即使只剩当前层也溢出了，它仍保有自己的位置和自己的省略号。

`hidden_count` 是触发器背后藏着多少个前导层，它会被钳制，好让尾部至少保留当前层。触发器是真正的 `<button>`，带 `aria-haspopup="dialog"`，`aria-expanded` 跟随菜单；它打开的菜单列出每一层，最上层在前，名字完整，横带的裁切永远够不到那里。选中一行就是请宿主关掉堆叠在该层之上的一切。

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```

上面这条折叠的横带只存在于 Rust 形态；对应的 TSX 就是上一对里那个同样的空 `<HkModalBreadcrumb />`，在没有注册表堆叠时什么都不渲染。

## 两种形态的差异

Vue 测量活的 DOM：每个面包屑的离屏克隆就是横带的尺子，应用页头给它中心线，`ResizeObserver` 在网页字体切换挪动盒子时重新判定折叠，一次慢速 tick 重新推导顶端位置。横带还会传送到浮层根——当它居中所依赖的页头是字幕带（`.hk-chrome-band`，位于所有遮罩之上的 titlebar 层声明）时，则传送到 titlebar 之上的根 `#hk-top-root`，让它绘制在带子之上而不是被压在下面（2026-12-24：以带子为宿主的横带曾经不可见，被自己的页头埋住）——并把顶部区间发布到 `<body>` 上供抽屉家族使用，还为它的两个弹层掌管 Escape。

**[D]** Rust 镜像**没有测量 API**：`hidden_count`、`strip_top_px` 与 `max_width_px` 都由宿主提供，`None` 时按兜底几何绘制（上方一道间隙加上横带 43px 高度的一半），而克隆仍会渲染，所以自己测量的宿主拿到的是同一把尺子。把测量换成这些值的算式以普通函数导出——`modal_breadcrumb_fold_count`、`modal_breadcrumb_content_budget`、`modal_breadcrumb_strip_top`、`modal_breadcrumb_sheet_band`。

**[D]** 没有传送、没有浮层根，也没有弹层注册表：横带就渲染在被放置的地方，层列表以 `layers` prop 到达，菜单因此无法像 Vue 的菜单那样丢掉自己注册的抽屉——如果宿主的菜单弹层会注册成阻塞层，必须自己把它从 `layers` 里去掉。**[D]** Escape 由镜像的 `Popover` 为自己的面板掌管；需要横带进入更长的 Escape 链的宿主就地挂载它。全部层的那几行是本组件渲染的 `HkMenuPanel` / `HkMenuActionItem` 的 DOM 钩子（`hk-menu-list`、`hk-menu-action-item`），而不是那些组件的实例。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**属性** — `ModalBreadcrumb`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

## 无障碍

- 横带是一个标着 "Window layers" 的 `<nav>`，带 `aria-live="polite"`：有层加入或离开时会作为区域更新被播报，而不是在用户眼皮底下悄悄变化。请让堆叠保持浅——深堆叠会让每次打开都变成一阵重复播报。
- 标签在 Vue 一侧是 `hikari::modal.stackLabel`，在 Rust 一侧是 `components.hk.modalBreadcrumb.stackLabel`——同一个英文字面量处在两个键命名空间下——所以只往一个词典里加翻译，会让两种形态说起不同的语言。
- 用于测量的克隆带 `aria-hidden="true"`，所以屏幕阅读器用户每层只听到一次而不是两次：那把尺子是每个面包屑按自然宽度的一份完整副本，没有这个属性它会让横带在无障碍树里翻倍。
- 被裁切的标签是 `<button>`，其可访问名是**完整**的层名，而不是裁掉后的字符串；未裁切的标签是纯文本，没有焦点停靠点。因此被裁切的面包屑可以用键盘到达，激活它会打开显现表面。
- 「…」触发器是 `<button>`，带 `aria-label` "All layers"、`aria-haspopup="dialog"` 与 `aria-expanded`，所以它的状态在菜单出现之前就被播报；菜单本身是 `role="menu"` 的列表，行是 `role="menuitem"`，当前层被标为选中。
- 从菜单、显现表面或抽屉退出，在 Rust 一侧由镜像的 `Popover` 负责；在 Vue 一侧，只要有任一表面打开，横带就会监听 Escape。

## 相关组件

- [DockBar](./dock-bar.md)——另一件浮在页面边缘之上的外壳；这一件横跨顶部。
- `HkModal`——面包屑所携带名字的窗口层。
- `HkDrawer`——与模态完全一样加入堆叠的侧边层。
- `HkPopover`——掌管菜单与显现表面共用的锚定／抽屉形态。
