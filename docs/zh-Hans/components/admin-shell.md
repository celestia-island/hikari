---
title: 管理外壳
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell 管理外壳

`HkAdminShell` 是本库广义外壳的管理面：一个满高外框，带页头带、可选的桌面侧边栏（或移动抽屉）、带自身内边距的滚动内容区，以及给状态条留的固定页脚带。它是 `HkFaceShell` 在 **document** 模式下的一层薄包裹——结构性的东西全在内层外壳里，而这个组件只额外加了一样：它的页头插槽所读取的动作栏通道。

- 控制台页面需要整套成文的外框时用它：顶部装饰、侧面导航、一块滚动内容区、底部状态带。
- 自己拥有动作栏的面，或者自己管理内容生命周期的画布 / 三维舞台，直接消费 `FaceShell`——这就是这里没有舞台模式 prop 的原因。
- 外框里的那些带都是普通组件：`header` 插槽通常放 `AdminHeader`，`footer` 插槽通常放 `StatusBar`，侧边栏放控制台使用的任何导航。

## 导入

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` 与 `HkFaceShell` 都在 Vue barrel 里，连同宿主包裹可以据此给自己定型的插槽载荷类型（`HkFaceShellSlots`、`HkFaceShellHeaderSlot`……）。Rust 侧 `AdminShell` 是 **crate 根**组件，它的 props 在 prelude 里，所以 `rsx!` 块拼法可用。它的模块还重新导出内层外壳（`FaceShell`、`FaceShellProps`、`FaceShellContentMode`、`FaceShellRailStyle`）与内边距扫掠辅助函数，与 Vue 模块从同一处导出的东西对应。

## 外框、插槽与包裹额外加的那一样

外框是内层外壳的：一条页头带、一行装着侧边栏与滚动主区的主体行，以及一条由宿主填充的固定页脚带。它的插槽是 `header`、`sidebar`、`user_panel`（抽屉页脚）、`content`、`footer` 与 `overlays`。在 Vue 里每个插槽是作用域函数——`header` 接收 `isDesktop`、`showHamburger`、`compact`、`onHamburger`、`onOpenDrawer` 以及（经由这层包裹）`actions`；`sidebar` 接收 `collapsed` / `onNavigate`，而在抽屉那份拷贝上还有 `inDrawer`。在镜像里插槽是 `Element`，所以宿主从自己的 props 读密度，并通过 `on_mobile_open_change(false)` 关掉抽屉，而不是靠注入的 `onNavigate`。

Vue 包裹加的是动作栏：它调用 `provideActionBar()`，并把已注册的动作按插槽顺序当作一列平铺 vnode 交给页头插槽。**[D]** 那条通道无法镜像——在这个 tairitsu 版本里 provide/inject 存储是渲染作用域的钩子——所以镜像的 `header` 插槽收不到 `actions` 参数，Rust 宿主得把自己的动作簇直接放进自己的页头元素。中央区是同一件事的另一面：Vue 外壳读取它上方提供的栏并转发 `center`，而镜像只是让 `AdminHeader` 接受 `center`。

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

两张卡片描述的是同一个外框。Vue 卡片把页头交给 `HkAdminHeader`、页脚交给 `HkStatusBar`，因为那两个带就是给这两个组件用的；Rust 卡片用朴素标记保持同样的插槽边界，因为镜像里每个插槽只是一个元素。

## 受控状态契约

Vue 外壳把移动抽屉标志与它的侧轨机制（探出停留、宽限、钉住）留在组件内部。镜像做不到——在这个 tairitsu 版本里实例级信号每次渲染都会重新分配——所以内层外壳过去存储的一切在这里都是**受控 prop**：`mobile_open` 配 `on_mobile_open_change`、`sidebar_rail_style` 配 `on_sidebar_rail_style_change`、`peeking`、`pinning`，以及由宿主喂入的 `viewport_width`。侧轨的指针与键盘边沿以 `on_rail_pointer_enter` / `_leave` / `_move` 与 `on_rail_keydown` 浮现，所以想要悬停探出行为的宿主实现这台状态机，而不是去分叉外框。

有两个尺寸 prop 对每个宿主都重要：`viewport_width`（默认 `0.0`，意为"尚未测量"，按桌面读，好让首帧永不闪出一个抽屉）与 `mobile_breakpoint`（默认 `1024`）。内层外壳用这一对决定桌面还是抽屉，而 Vue 侧改为测量活的窗口并把首帧闸成桌面，好让 SSR 与水合一致。

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

侧轨样式与抽屉标志是宿主写回去的东西；外框里没有任何东西持久化它们，所以要在刷新后记住折叠状态的控制台得自己存这个值。Vue 卡片把 `sidebarRailStyle` 绑成单向 prop。那条通道由内层外壳声明并发出，不是这层包裹，所以写在 `HkAdminShell` 上的监听器过不了类型检查（vue-tsc 在那里拒绝 `onUpdate:sidebarRailStyle`，报 "does not exist on type …"）。需要这个翻转被听到的宿主去用内层外壳和它的通道，或者保留包裹并把 prop 当作自己设置的状态；镜像把同样的切分写成 prop 加 `on_sidebar_rail_style_change`。

## 内容模式、内边距与这个面的差异

包裹声明了一个 `contentMode` prop，尽管管理面按定义就是 document 模式：这个声明的存在，是为了让一个游离的 `content-mode="stage"` 属性无法落穿到内层外壳（在那里它*确实*是 prop）并悄悄翻转外框。镜像里根本没有这个 prop——投影把 `content_mode` 钉成 document——那是用更强路线得到的同一个保证。

`contentPadding` 施加在内部包裹上，而不是滚动容器上，所以卡片阴影永远不会在视口边缘被切掉。`contentBleedOnMobile` 是画布页面的逐页按需选项：断点以下丢掉内边距的水平那一半，而垂直留白保留，而扫掠器无法安全重写的内边距字符串（孤立的 CSS 全局关键字、注释、反斜杠转义、`!important`、不成对的函数或引号）回退到原样值，而不是冒险产出一条浏览器会整条丢弃的声明。`contentKey` 把内容过一遍家族交叉淡入，好让页面切换是溶解而不是硬切。

**[D]** 成文的差异，简述：`sidebarPeekDelay` 与 `sidebarPeekGrace` 随探出机制一并退役（转发的毫秒值配置不了任何东西，因为停留定时器住在 `useSidebarRail` 里，而它没有被镜像）；动作栏通道如上所述没了；`onSidebarRailStyleChange` 经由包裹保持其含义；而 `contentMode` 不是 prop，因为这个面*就是* document 模式。外框还带外壳自己的 `data-*` 钩子——`data-shell-booting` 在 Vue 里为挂载前的断点闸门而存在，在镜像里没有意义，因为那里的宽度从首帧起就是 prop。

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

这张卡片把一个偏画布的页面选择加入手机留白，并显式预留页脚带的高度，这正是那个 prop 所服务的"宿主把自己固定的条钉在外框之外"的情形。没有页脚插槽也没有这个 prop 时，什么都不预留。

不传 `contentPadding` 时，几何交给内层壳的响应式内容边距——左右边距跟随视口、每条内容边缘各带一根拖拽轨；见 [FaceShell](./face-shell.md)。显式 `contentPadding` 仍是宿主的字面裁决、不带任何 chrome；上文各段描述的是显式形态。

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**属性** — `AdminShell`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## 无障碍

- 外框在它组合的区域周围渲染真正的 `header`、`main` 与 `footer` 元素，所以当外壳是页面的顶层布局时，这些带成为 `banner` / `main` / `contentinfo` 地标；把它嵌进 article 里会给它们划定作用域。
- 侧边栏是 `<aside>`（或者包着它的侧轨宿主包裹）——只有在被命名时才是 `complementary` 地标，所以里面的导航应以一个标题开头，或者 nav 本身应带标签。
- 移动抽屉是真正的 `Drawer`，有自己的焦点与关闭行为；外框只决定何时挂载它。`mobile_open` 由宿主控制，所以忘了把标志写回去的宿主会让抽屉留在遮罩后面开着。
- 页头插槽渲染的汉堡按钮来自插槽自己的控件（`showHamburger`）——外框不画它，所以那个开关的无障碍名称是页头的责任（`AdminHeader` 为自己的按钮提供了一个）。
- 页脚带是 `position: fixed` 并带工具栏 z-index，所以滚到它下面的内容在视觉上被盖住；预留带高（填上 `footer` 插槽，或显式给 `footer_height`）才是让最后几行够得到的东西。

## 相关组件

- [AdminHeader](./admin-header.md) — 进这个外壳 `header` 插槽的三区顶栏，带移动汉堡按钮与用户下拉。
