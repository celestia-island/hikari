---
title: ContextMenuProvider 右键菜单宿主
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider 右键菜单宿主

`HkContextMenuProvider` 是应用右键菜单的挂载一次宿主。把应用包进它，每一次无人认领的右键（或长按）都会在指针处变成一个菜单；这个 provider 渲染应用子树，外加恰好**一块**菜单表面，别的什么都不渲染。

- 在应用根附近用它一次。逐行菜单不是它的职责：应当有自己的菜单的元素会在本地绑定（Vue 的 `useContextMenuTrigger()`），provider 则保持为所有这些请求落到的同一块表面。
- 它是**宿主，不是菜单**：行、层级、级联子菜单与手机底部抽屉都属于它所承载的那个菜单。在 Vue 一侧那个菜单是 `HkMenu`（popup 变体）；在 Rust 一侧菜单语法是宿主的内容插槽，因为 `HkMenu` 没有 Rust 镜像。provider 自己的贡献只有三样——状态、指针几何，以及两条关闭路径。
- 与 [Popover](./popover.md)（挂在触发器上的面板）和 [SelectPanel](./select-panel.md)（选择字段的下拉）相比：本表面**没有自己的触发器**——它在指针所在处打开，所以它之外的一切都是「外面」。

## 导入

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

Rust 形态是 `ContextMenuProvider(ContextMenuProviderProps { … })`；应用子树是 `children: Element`（默认插槽），菜单是 `menu: Option<Element>`。在 `rsx!` 里应用子树可以直接写成组件的子节点。关闭时——或者打开但没有 `menu`——provider 只渲染应用子树，别的什么都不渲染。

## 象限决定它朝哪边长

菜单**背离指针最近的那条边**打开：左上半区是 `bottom-start`，右上是 `bottom-end`，左下是 `top-start`，右下是 `top-end`。分区切的是*弹窗视口*——窗口减去宿主预留的应用控件带（Vue 里是 `popupViewportRect()`）——所以开在桌面外壳预留条之上的菜单会往可用空间里长，而不是钻到它下面。完全没有视口时（Vue 里没有 DOM；Rust 里没有 `viewport` prop），答案是 `bottom-start`。

面板几何就是把共享的 select-panel 几何套在**指针处一个零尺寸锚点**上（Vue 的 `pointAnchor`，Rust 里一个 `width: 0, height: 0` 的矩形），外加 Vue 的 `HkMenu` 默认 6px 锚点偏移。这就是为什么右键菜单恰好落在族里其他每个弹窗都会落的位置，而不是某个临时坐标。

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

两张卡片**不是**同一幅画面，而这正是诚实的对比。TSX 卡片是真家伙：Vue 一侧的 provider 在请求到达之前不渲染任何表面，所以它的静态状态就是光秃秃的应用子树——右键那张卡片，菜单就出现在指针处。Rust 卡片没有请求通道（没有 `provide`/`inject`，没有 `useContextMenu`），所以它的状态*就是*那些 prop：`open` + `x`/`y` + `viewport` + `menu` 静态地画出打开的菜单，这里是位于 (120, 96) 下方 6px 处的 `bottom-start` 菜单——`left:120px;top:102px`——行由宿主自己写（一个经 crate `Icon` 的字形，然后一个标签）。

> **快照注记。** Rust 表面是 `div.hk-select-popout-host[data-side][data-align]`（HkSelectPanel 的画布，由 `Select` 镜像编出来——本组件不拥有样式表），里面包 `div.hk-select-popout[aria-label]`，然后是宿主的 `menu`。Vue 通过 `HkMenu` + `HkSelectPanel` 渲染同一套语法。Rust 一侧这里没有任何东西被传送，所以表面就画在它被写下的地方。

## 受控请求，以及两条关闭路径

Vue 把 `open`、`request` 与一个 `menuEpoch` 放在 ref 里，并通过 `provide(CONTEXT_MENU_KEY)` 暴露 `open(request)` / `close()`。每次打开都会掀动 epoch，从而**重新挂载** `HkMenu` 实例——替换出来的菜单从干净的级联层、干净的后退防护、没有悬停中的子菜单开始，而不必让一次「先关闭再重开」的切换穿过调度器去抢跑。

Rust 镜像既没有实例级组件状态，也没有 provide/inject 通道，所以它完全**受控**：`open` 归宿主，触发器提供 `x`/`y`（外加可选的 `viewport`）、`title` 与 `menu` 内容，并通过 `on_close` 听到关闭请求。什么都不存。两条关闭通道是面板上的 Escape 与表面之外的一次点击；两者调用同一个写入者，每次打开恰好一次。

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

同一个 720×420 视口的下半部就是另外两个象限。Rust 卡片的指针在 (400, 320)，落在竖直中点以下，所以菜单**向上**长——`data-side="top" data-align="start"`——这是第一个示例展示不了的事。TSX 卡片走另一条路：`defaults` 装上全应用制度（一个 window 级 `contextmenu` 监听器，让位于元素级绑定、咨询已注册的贡献者——内置剪贴板菜单认领可编辑目标——并在其他所有地方压制平台菜单）。

> **Rust 缺口——没有默认制度。** Rust 一侧没有 `defaults` prop，也没有 `registerContextMenuDefault(...)` 的对应物：镜像只渲染宿主交给它的东西，从不在 window 上监听。想要「右键永远归我们」的 Rust 应用自己接一个 `contextmenu` 监听器，再把请求传进来。

`[D]` **没有 epoch，没有实例状态。** Vue 的 `menuEpoch` 重挂载是为了让新菜单从干净状态开始；Rust 镜像根本不渲染菜单的实例状态（层级 / 行是宿主的内容），所以没有什么需要重置——也没有任何东西*会*在两次打开之间重置宿主的级联菜单。实现级联的 Rust 宿主必须在重开时自己清空它们。

`[D]` 一个**没有内容**的打开请求在 Rust 里什么都不画（`context_menu_surface_shown(open, has_menu)` 就是那道闸，导出给想直接问的宿主）。Vue 关闭的 `HkMenu` 也不挂载表面，但 Vue 那个 `items` 数组为空的*打开*请求仍会画出一个空层级的盒子。如果两边必须在某种退化请求下看起来完全一样，就由宿主在往下传之前过滤掉那个请求。

> **源码缺陷（Rust）。** `title` 成为面板的 `aria-label`（`aria-label={title}`，为空时丢弃），但面板**没有 `role="menu"`**——那个角色、以及里面的行，都是宿主的 `menu` 元素。忘了角色的 Rust 宿主交付的是一个没有标签、里面却装着可聚焦按钮的弹窗；Vue 一侧从 `HkMenu` 拿到角色。上面示例里那行 `role="menu"` 不是可选的装饰。

> **源码缺陷（Vue）。** `close(announce)` 被记录为「每次打开恰好触发一次」`onClose`，而 `justSelected` 这个一次性标志的存在，是为了阻止一次选择尾随的 `update:open(false)` 二次触发它。那个标志是**整个 provider 共享的一个布尔值**，而 `onSelect` 设它的同时也把 `request` 置空；select 处理器在这期间打开的菜单会继承那个过时的标志，于是它自己的关闭被生生吞掉、一个钩子都不会有。Rust 镜像只有一个关闭写入者（Escape 与外部点击都调 `on_close`），所以它复现不了这个双调或漏调——这正是为什么一个会从 `onSelect` 或 `onClose` 里打开菜单的 Vue 应用，不该把这个钩子当作可靠的「未选择即关闭」信号。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**属性** — `ContextMenuProvider`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 表面由 `title`（`aria-label`）命名，而**菜单角色归宿主**：在层级上放 `role="menu"`，在行上放 `role="menuitem"`。Rust 一侧没有任何东西从 provider 往下传那个角色；Vue 一侧它来自 `HkMenu`。
- Escape 是**从面板**关闭菜单的，所以面板必须持有焦点，那个键才到得了它。Vue 的 `HkSelectPanel` 打开即聚焦；Rust 镜像不这样——宿主必须在菜单打开时把焦点移进去，并在关闭时还给打开它的元素。
- 两边都在外部 `click` 上关闭（Vue 的 `HkMenu` 装一个捕获阶段的 `document` `click` 监听器；Rust 护盾监听页面的点击）。因此一次在菜单内按下、在菜单外松开的按压，在两边都**不会**关掉它。
- 右键并非每个用户都能用。右键菜单提供的任何东西，也必须能从某个可见入口抵达（某行末尾的菜单按钮、工具条）。右键菜单是加速器，永远不是唯一路径。
- 键盘用户通过 Shift+F10 / 菜单键到达右键菜单，这会在聚焦元素上触发 `contextmenu`——Vue 的默认制度（`defaults`）已经转了这条路；Rust 宿主必须自己处理这个键。
- `[D]` Vue 的 `HkMenu` 在 768px 以下打开一个全宽底部抽屉并带后退防护。Rust provider **没有抽屉**：弹窗在任何宽度都照常渲染。想要抽屉语法的宿主自己挂一个。
- `[D]` Rust 镜像没有自动翻转、没有级联、没有键盘行导航——它们是 `HkSelectPanel` / `HkMenu` 的运行时契约（实测盒子、逐级面板、document 监听器）。象限在两边都只是*偏好*：在 Vue 里，如果选中的一侧装不下，面板之后仍会翻转；在 Rust 里什么都不翻。

## 相关组件

- [Popover](./popover.md)——用于挂在触发器上的内容的锚定表面。
- [SelectPanel](./select-panel.md)——本表面所借用的下拉画布（`hk-select-popout*`），以及它钉在指针处的面板几何。
- [PopupSelect](./popup-select.md)——字段形状的选择器，当这个「菜单」是在选一个值而不是执行一个动词时。
- [FloatingLayer](./floating-layer.md)——必须比窗口活得久的控件；本页没有任何东西浮在 modal 之上。
