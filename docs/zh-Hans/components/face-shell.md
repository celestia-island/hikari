---
title: 面部外壳
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell 面部外壳

`HkFaceShell` 是每个应用面挂自己装饰的那一个外框：一条页头带、一行带可选侧边栏（或移动抽屉）的主体、一个要么在带内边距的视口里滚动（**document** 模式）、要么整块交给它自己管理（**stage** 模式）的内容区、一条固定页脚带，以及最后渲染的浮层插槽。`HkAdminShell` 就是把这个外壳钉成 document 模式；自己拥有动作栏的控制台或自己管理内容生命周期的画布直接消费这个组件。

- 当这个面是舞台时——一块二维画板、一个三维场景——或者当这个面自带动作栏、不应继承管理包裹那条通道时，直接消费它。
- 当页面是普通的成文控制台时消费 [AdminShell](./admin-shell.md)：同样的外框，外加动作栏接线，以及刻意没有舞台模式。
- 外框在两种语言里都**不自带样式表**：它渲染宿主的 admin 工具类与几个 `hk-` 布局钩子，所以不发布那套装饰样式表的宿主拿到结构，拿不到衣服。

## 导入

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` 与它的插槽载荷类型（`HkFaceShellSlots`、`HkFaceShellHeaderSlot`、`HkFaceShellSidebarSlot`、`HkFaceShellUserPanelSlot`、`HkFaceShellFooterSlot`）都在 Vue barrel 里，所以宿主包裹可以据此给自己的 `slots` 对象定型，并得到逐插槽的参数检查。Rust 侧 `FaceShell` 是 **crate 根**组件、它的 props 在 prelude 里；模式枚举是 `FaceShellContentMode`，侧轨样式枚举是 `FaceShellRailStyle`，两者也都在 crate 根。

## document 模式与 stage 模式

`content_mode` 选的是内容*周围*的宿主，不是内容本身：document 模式里内容舞台被包在一个带内边距包裹里的滚动视口（`overflow: auto`）中，所以这个面替你滚动页面；stage 模式里舞台是裸渲染的，滚动、画布与浮动层都归这个面。舞台本身两种模式一样——带 `content_key` 时它跑家族交叉淡入，所以页面切换是溶解，不带时插槽直接渲染。

`content_padding` 仅 document 模式有，且施加在视口内部，所以卡片阴影永远不会在边缘被切掉。`content_bleed_on_mobile` 是逐页的画布选项：断点以下丢掉内边距的水平那一半，而垂直留白保留；扫掠器无法安全重写的内边距值回退到原样值。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

document 卡片就是普通控制台页面：带内边距、可滚动，并以 key 标记，好让路由变化交叉淡入。Vue 里插槽是接收密度载荷的函数；镜像里插槽是一个元素，所以宿主从自己的 props 读密度。

## 浮层插槽，以及 stage 模式为何存在

stage 模式就是这个组件存在的理由所在。画板、画布或三维场景必须填满装饰下方的区域，不带内边距包裹、也没有外框自己的滚动视口——场景自己管理两者，因为绘制表面上的滚轮应当缩放，而不是滚动页面。传 `contentMode: FaceShellContentMode::Stage`（Vue：`contentMode="stage"`）会去掉两个包裹，把内容舞台直接渲染在 main 元素里。

`overlays` 渲染在页脚带之后、外壳根内部，所以面自己拥有的浮动层——一个工具面板、一张小地图、一叠提示——坐在外框自己的带之上，而不必传送到别处。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

那个围栏里有两个名字要看住：`content_mode` 是镜像对 Vue `contentMode` 的拼法，枚举变体是 `FaceShellContentMode::Stage`。浮层插槽是 `Option<Element>`，所以要 `Some(…)`。

## 侧边栏、抽屉与侧轨

侧边栏可选，有两种生活。桌面上它以 `sidebar_width`（默认 `224px`）渲染为 `<aside>`，在设了 `sidebar_collapsed` 时完全隐藏；移动端（低于 `mobile_breakpoint`，默认 `1024`）它移进一个 `Drawer`，由宿主通过 `mobile_open` 打开、通过 `on_mobile_open_change` 听到回音。`nav_title` 给抽屉命名，`drawer_panel_class` 给它的面板加一个作用域钩子，而 `user_panel` 是抽屉的页脚。

`sidebar_collapsible` 选择加入图标侧轨能力：一个 `aside.hk-sidebar-rail-host`，携带侧轨面板、交叉淡入的代际与开关，以 `sidebar_collapsed_width`（默认 `56px`）为侧轨宽度。Vue 用 `useSidebarRail` 驱动那套几何（悬停停留、宽限、Escape、钉住）；镜像镜像几何，并把状态机的输入以 props 与回调浮现——`rail_style`、`peeking`、`pinning`，以及指针/键盘边沿。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

Vue 卡片从插槽载荷读它的密度（`collapsed`、`peeking`、`inDrawer`）；Rust 卡片在自己的那一侧有同样的值（`rail_style`、`peeking`，以及它喂进去的宽度），因为镜像的插槽是元素，无法携带参数。

## 状态、视口与成文的差异

`viewport_width` 是镜像对 Vue 实时测量的回答：`0.0` 意为"尚未测量"并按桌面读，所以首帧永远不会闪出移动抽屉，之后由宿主喂入测量到的宽度。Vue 则测量活的窗口，把首帧闸成桌面好让 SSR 与客户端一致，并用 `data-shell-booting` 标记挂载前的窗口，好让被挤压的侧边栏能靠 CSS 挡在手机屏幕之外。

**[D]** 其余差异，按镜像自己的文件头所述：侧轨状态机归宿主（停留、宽限、Escape、钉住是受控 props 加回调）；侧轨替换与开关由兄弟镜像组合，替换把代际当作普通 `Element`，所以作用域的 `{ rail }` 参数没了；作用域插槽变成受控状态（`sidebar` / `user_panel` 是元素，密度来自 props）；`contentKey` 在 Vue 里接受数字，这里只接受 `String`（由宿主格式化，取值只是身份）；移动抽屉没有传送（面板在它的样式表里是 `position: fixed`）；而 `transitions` 的 `onTransitionend` 钩子没有可移植的对应物，所以钉住面板的宿主自己结束钉住窗口。

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

一个 390px 视口加设了 `mobile_open` 就是手机形状：桌面侧边栏没了，抽屉（标题 "Navigation"）携带导航。标志是受控的，所以抽屉内一次想关闭它的按下会以 `on_mobile_open_change(false)` 回来。

## 响应式内容边距

不传 `contentPadding` 的壳渲染自己的响应式几何：上下留白 `1.5rem`，左右内容边距跟随视口——`clamp(16px, 4vw, 128px)`，从手机的 16px 下限增长到大屏的 128px。每条内容边缘还带一根拖拽轨：拖动任意一根即为一台设备设定同一个手动宽度——左右两条内容边距一起变动并保持相等——实时钳制在 `[16px, min(128px, 10vw)]`（宽屏上保存的值随视口变窄而收缩），以这个单一值持久化进主题存储，双击任意轨道、或在轨道聚焦时按 Delete/Backspace 即恢复公式默认。轨道是真正的 separator：方向键移动它（Shift 步进更大），共享的当前宽度就是 separator 的值。轨道按侧命名以便辅助技术读取，separator 的值带 px 单位，聚焦轨道按 Delete/Backspace 即复位这条共享边距。

悬停、键盘聚焦（focus-visible）或拖动任一侧轨道，会同时点亮镜像成对的两侧：两条轨道的把手与两侧共享的 [EdgeGlow](./edge-glow.md) 画师一起亮起，在两侧内容边缘内侧晕出淡淡的内发光（不会只亮单侧），拖动时两条内容边缘同步移动。轨道与发光只存在于桌面文档布局：手机保留公式的 16px 下限、不带任何 chrome；舞台（stage）面完全自有几何；传了显式 `contentPadding` 的壳按字面采纳、永不渲染轨道——显式 padding 是宿主的裁决。`contentPaddingAdjustable`（默认开）供想要响应式 padding 但不要拖拽 chrome 的宿主关闭。Delta [D]：Rust 镜像渲染同一响应式 padding 公式，但拖拽轨、手动宽度与内发光是 Vue 运行时 chrome，镜像不复现。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**属性** — `FaceShell`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## 无障碍

- 外框渲染真正的 `header`、`main` 与 `footer` 元素，所以当外框是页面的顶层布局时，这些带成为 `banner` / `main` / `contentinfo` 地标；把它嵌进 article 或 section 会给它们划定作用域。
- 侧边栏是 `<aside>`——只有在被命名时才是 `complementary` 地标——所以里面的导航应带一个标题，或者 nav 应带标签。侧轨宿主保留同样的 `aside` 元素。
- 移动抽屉是镜像的 `Drawer`：它拥有面板的模态行为，而这个外框只拥有何时挂载它。因为 `mobile_open` 是受控的，忘了把标志写回去会让抽屉留在内容上方开着。
- 汉堡按钮不由外框绘制；`header` 插槽接收 `showHamburger` / `onHamburger`，宿主在那里渲染的控件拥有它的无障碍名称（Vue：`Header` 的开关有自己的标签）。
- 页脚带固定在工具栏 z-index。预留它的高度——填上 `footer` 插槽，或显式给 `footer_height`——才是让最后几行内容在它上方够得到的东西。
- 外框不带自己的焦点管理：焦点顺序跟随 DOM（页头、侧边栏/抽屉、内容、页脚），而抽屉自己的陷阱是唯一存在的模态行为。

## 相关组件

- [AdminShell](./admin-shell.md) — 钉成 document 模式的这个外框，带管理动作栏通道、没有舞台模式。
