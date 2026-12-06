---
title: Drawer 抽屉
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer 抽屉

`HkDrawer` 是停靠窗口：一块从四条边之一滑入、压在被压暗并模糊的背景之上的面板。它带着与 [HkModal](./modal.md) 相同的窗口语法——带 ✕ 的标题栏、可滚动的内容区、可选的页脚带、焦点陷阱、Escape 与遮罩关闭、后退手势的历史记录——但它的几何来自它所停靠的那条边，而不是一个居中框架。

- 当表面是一条**侧轨**（导航、筛选、列表旁的详情窗格），或一块刻意不像 modal 的**抽屉**——一个设置面板、一条评论串、一组筛选——时用它。
- 当任务应当让人感到是一次打断时用 [Modal](./modal.md)；当底部抽屉是居中对话框的*手机*答案、而不是每个宽度下都想要的形态时，用 [AdaptiveDialog](./adaptive-dialog.md)。
- `side="bottom"` 是这一族的手机抽屉形态：它停靠在共享的抽屉间距上，封顶到该族的视口公式，并把 home-bar 安全区叠进它的页脚。侧边停靠（`left` / `right`）在手机上保持它们的桌面几何。

## 导入

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust 形态是普通函数 `Drawer(DrawerProps { … })`。在 `rsx!` 里每个 prop 都可以省略，关闭的抽屉什么都不渲染。`HkPad` 是唯一不在 crate glob 里的 prop 类型——它在 `hikari_components::utils`，不在 prelude 里。

## 边、尺寸与遮罩

`side` 取 `left` / `right`（默认）/ `top` / `bottom`。`size` 是面板沿**停靠轴**的长度：在竖直边上它成为 `width` 并带 `max-width: 85vw`，在水平边上成为 `height` 并带 `max-height: 70vh`。所以 `size="480px"` 在 `right` 上是 480px 宽的侧轨，在 `top` 上是 480px 高的横条，并夹到 70vh 的上限。契约就是 CSS 长度字符串——已退役的旧抽屉那套命名 `small` / `medium` / `large` 预设已经没有了。

`overlay` 画那层压暗的背景，同时也喂给 `aria-modal`；关掉它会让面板独自待在页面上，这对常驻侧轨是对的，对任何模态化的东西都是错的。遮罩按压在 `closable` **且** `overlay` 都开着时才关闭。Vue 没有单独控制这道闸的开关；Rust 形态在其上加了 `mask_closable`（默认 `true`，所以默认行为与 Vue 一致），一次按压需要 `closable && overlay && mask_closable`。

`padding` 通过共享的 `--hk-pad` token（`none` / `xs` / `sm` / `md` / `lg`）重调内容区；不设时保持样式表 1rem 的内容区内边距。Rust 宿主写 `Some(HkPad::Sm)`，并从 `hikari_components::utils` 导入该类型；下面的围栏把该 prop 省掉了，好让它留在 prelude 之内。`panelClass` 是被传送面板的逃生阀——attrs 会落到组件根上，落不到遮罩根里的面板上——它被追加在边修饰符之后，宿主正是这样给自己的内容区与页脚内边距覆盖定作用域。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```
```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

两张卡片是同一块静态画出的打开面板：`hk-drawer-panel hk-drawer-left`，288px 宽，封顶 85vw。Rust 一侧的 `drawer_panel_style(side, size)` 与 `drawer_panel_classes(side, panel_class)` 是 Vue 的 `panelStyle` 与类名列表的纯孪生，宿主若想不渲染就推导几何，可以用它们。

## 头部、内容区与页脚带

头部在存在 `title` **或** `header` 插槽时渲染。该插槽**替换**标题 span 而不是与之并存——这正是 [AdaptiveDialog](./adaptive-dialog.md) 为手机外壳自己组合 `title + slot` 块的原因。只要 `closable` 为真，✕ 就坐在那条带的行尾；当 `closable: false` 时，这条带没有关闭入口，Escape 与遮罩也不再关闭抽屉。

内容区就是滚动体（`.hk-drawer-body-wrap` 负责定位，`.hk-drawer-body` 是滚动区域），而页脚带只在传入 `footer` 插槽时才存在——这里没有 `footerActions` prop，所以想要一行动作的调用方得自己写进插槽。

**[D]** Rust 形态里可见的差异：

- **没有动效；过渡类名一直挂着。** Vue 的表面机制为一次过渡施加一对 `-from` 再 `-to`，并让打开的面板**不带**任何附加类。镜像没有过渡驱动，所以打开的面板在整个生命周期里都带着 `-enter-active`，遮罩带着它自己的那个。没有东西淡入（没有 `-from` 帧就没有可插值的起始状态），也没有东西淡出（关闭时面板立刻移除——根本不发出离开类）。一个可见的副作用：`-enter-active` 规则（只有 transform）**替换**了 `.hk-drawer-panel` 上声明的 `width` / `height` 过渡，所以面板打开期间，想给 `size` 变化做动画的宿主会丢掉那次形变。这是保真度损失，不是功能——镜像自己从不做尺寸形变。
- **没有 z 分带。** Vue 从 popup manager 写入遮罩与面板的 `z-index`（面板 = 遮罩 + 1）。镜像什么都不写：由 DOM 顺序——先遮罩、后面板——与宿主的层叠上下文决定。需要分带的宿主通过 `panel_class` 或自己的 token 划定作用域。
- **没有 `<Teleport>`。** 与 `Modal` 镜像一样，抽屉就地渲染；样式表已经把两层都设成 `position: fixed`。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```
```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## 四种停靠，以及各自用在什么场合

`bottom` 是唯一**手机**几何与桌面几何不同的停靠：在 767px 及以下它不再是一条普通的 fixed 横条，而是加入抽屉一族——停靠在共享的 `--hk-sheet-bottom-gap` 钩子上，用 `!important` 封顶到该族的公式（`100vh`/`100dvh` 减去顶部内嵌区域），让 `size` 写下的行内 `max-height` 失效，取该族 12px 的圆角，并把 home-bar 安全区叠进它的页脚内边距。侧边停靠在任何宽度都保持自己的几何，包括它们的页脚契约。

`top` 是下拉横条（工具条、通知条），与 `bottom` 共享水平几何规则，但不带抽屉一族的手机处理。`left` / `right` 是侧轨：面板只在内边圆角、内边有边框，以及同样的 85vw 封顶。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```
```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## 交互

交互卡片把 `modelValue` 放在 `ref` 里：✕、遮罩按压与 Escape 都发出 `false`，宿主写回它。Vue 还会在打开时压入一条 `backGuard` 历史记录（默认开，受 `closable` 约束），好让系统后退手势关闭抽屉而不是让页面后退，并在离开之后把焦点还给打开者。Rust 形态两者都没有——它的 `on_close` 是唯一的关闭通道，而快照从不执行它。 在触屏上，左右停靠的抽屉还会跟随水平拖动：拖过面板宽度的 35%，或一次快速轻拂，即关闭；较短的拖动则弹回。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**属性** — `Drawer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## 无障碍

- 面板就是对话框：`role="dialog"`，`aria-modal` 绑定到 `overlay`（所以关掉背景的面板会被播报为非模态），`aria-label` 来自 `title`，并有 `tabindex="-1"` 以便接收焦点。没有标题时 Vue 会整个丢掉 `aria-label` 属性，所以无标题抽屉是无名的——而标题来自 `header` 插槽的抽屉得另想办法给自己命名（在你自己的内容上写 `aria-labelledby`，或给一个 title）。
- Vue 把 Tab 困在面板内，在打开阶段落定时聚焦第一个可聚焦元素，并在离开之后把焦点还给打开者；✕ 是一个真按钮，由 i18n 键 `hikari::drawer.close`（「Close」）命名。Escape 只在 `closable` 时关闭，并且让位给已经消费掉这个键的嵌套控件。
- 遮罩是一个只用于指针关闭的表面，没有 role，也不在 Tab 序列里；同一结果的键盘路径是 Escape。遮罩按压受 `closable`（以及 `overlay`）约束，所以不可关闭的侧轨不会被误触关掉。
- 在手机上，底部停靠是一块抽屉，不是整屏页面：它保持在顶部内嵌区域之下封顶，好让上方的窗口栈控件仍然可见，它的页脚也避开 home-bar 安全区。
- **[D]** Rust 面板*无条件*写 `aria-label`——抽屉没有标题时就是 `aria-label=""`——因为 rsx 属性无法有条件地省略。宿主也够不到这个属性去补一个；只有 header 插槽的抽屉请从它的内容内部命名。辅助技术会忽略空标签，所以实际结果是「无名对话框」而不是「标签写错的对话框」。
- Rust 面板不带 Tab 陷阱，也不恢复焦点，Escape 只在焦点位于面板内时才到得了它——纯 Rust 页面必须在打开后自己把焦点移进抽屉（面板通过 `tabindex="-1"` 可以聚焦）。
- 在触屏设备上，左右停靠的面板还是一个拖拽关闭面（面板宽度的 35%，或一次快速轻拂）。与遮罩一样它只响应指针：键盘关闭路径仍是 Escape，且该手势受 `closable` 约束。

## 相关组件

- [Modal](./modal.md)——拥有同一套窗口语法的居中框架。
- [AdaptiveDialog](./adaptive-dialog.md)——把这个抽屉的底部停靠当作手机外壳的对话框。
- [ConfirmDialog](./confirm-dialog.md)——决策就是两个按钮时用的紧凑确认。
- [ProgressDialog](./progress-dialog.md)——不可关闭的进度窗口。
- [MenuPanel](./menu-panel.md)——通常填满侧轨内容区的行容器。
