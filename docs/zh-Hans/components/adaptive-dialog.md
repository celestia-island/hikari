---
title: 自适应对话框
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog 自适应对话框

`HkAdaptiveDialog` 是一份对话框契约、两副外壳：768px 以上它渲染 [HkModal](./modal.md)——居中框架——以下渲染停靠在底边的 [HkDrawer](./drawer.md)，即手机抽屉。调用方传一个 `modelValue`、一个标题、一个页脚和一个内容区，表面自己适配形态；遮罩、z 分带、内容区滚动锁定、焦点处理与 Escape 都来自当时挂载的那个内层组件，包装层从不重新实现。

- 当同一张表单或同一份概览必须在笔记本与手机上都能用时用它，且手机上的答案确实是抽屉而不是整页。
- 包装层是**外壳选择器加四处接缝**，不是第三个对话框：modal 的宽度预设链、拖拽抓手、自动跟随的内容区与窗口栈，全都仍归内层组件管。
- 如果设计要的是侧面板，直接用 [Drawer](./drawer.md)；如果表面永远是居中框架，用 [HkModal](./modal.md)——手机布局与桌面确实不同时，才值得为那个断点付代价。

## 导入

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

Rust 形态是普通函数 `AdaptiveDialog(AdaptiveDialogProps { … })`。在 `rsx!` 里每个 prop 都可以省略，关闭的对话框什么都不渲染。唯一 Vue 没有的 prop 是 `viewport_width`——它是镜像对 Vue 那种实况断点读取的替代品（见第三节）。

## 一份契约，两副外壳

分界是 `useBreakpoint().isMobile`，即 `width < 768`：正好 768px 已经算桌面 modal。包装层统一处理的四件事是：

- **内容区**——默认插槽喂给 modal 的内容区或抽屉的内容区；
- **头部**——在 modal 上是标题栏下方的副标题带；在抽屉上外壳自己组合 `title + slot`，因为 HkDrawer 的 header 插槽会*替换*它的标题 span；
- **页脚**——两副外壳里 `footer` 插槽都优先于 `footerActions`，与 HkModal 自己施加的优先级相同；HkDrawer 没有 `footerActions` prop，所以包装层在抽屉的页脚带里渲染等价的一行小按钮；
- **关闭通道**——`update:modelValue` 与 `afterLeave` 都从当时挂载的那副外壳转发。

`mobileSize` 是抽屉沿停靠轴的长度，默认 `70vh`——这同时也是 HkDrawer 对底部面板的上限，所以更高的抽屉需要带自己 `max-height` 的 `panelClass`。`panelClass` 只作用于手机面板；桌面 modal 没有对应的钩子（attrs 也到不了被传送的面板）。

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```
```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

TSX 预览显示与当前阅读视口匹配的外壳，且是实况选择的。Rust 围栏没有传 `viewport_width`，于是取该 prop 的默认值 `1280.0`，上面那张卡片画的是 **modal** 外壳——`div.hk-modal-root`，带着内层 `Modal` 渲染的页脚动作行——不管终端窗口实际上是什么尺寸。这正是下一节的全部要点；再下一个示例则明确要求抽屉。

`footerActions` 在两副外壳里都会渲染。在 Vue 里它们是当时挂载的那条页脚带里的 `HButton`。在 Rust 里它们是 crate 自己的 `Button`，而且按压是惰性的（见下面「较小的差异」）。

## 断点在 Rust 一侧是一个 prop

**[D]** Vue 实况读取视口：组件订阅 `useBreakpoint()`，窗口一跨过 768px 就重新渲染成另一副外壳。Rust 形态改收 `viewport_width: f64`，通过纯函数 `adaptive_dialog_mode` 解析——`>= 768.0` 是 modal，其余一切（包括负数和 `NaN`）都是抽屉。没有 resize 监听：对话框打开期间窗口跨过断点时**不会**换壳——宿主自己测量、用新宽度重新渲染，下一次绘制才换另一副外壳。默认值 `1280.0` 刻意取的是桌面宽度，所以忘了传这个 prop 的宿主拿到的是框架，而不是一个意外的抽屉。

`adaptive_dialog_shell_class(mode)` 返回每个分支所绘制的带（`hk-modal-content` / `hk-drawer-panel`），`AdaptiveDialogMode::token()` 返回 `"modal"` / `"sheet"` 的拼写——两者都是纯函数，宿主可以拿来给自己的分支判断用，不必重新推导规则。

`[D]` 在抽屉分支上，Rust 这一行把 Vue 的五个动作变体直接映射到 `ButtonVariant`，`outline` 也在内。内层的 `Modal` 镜像却在自己的页脚行里把 `outline` 折成 `secondary`；包装层不这么做，所以同一个 `ModalAction` 会因绘制它的外壳不同而看起来不一样。

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```
```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

Rust 卡片在一段以手机宽度打开的对话框旁边打印出两次解析结果，所以它画的是抽屉——`div.hk-drawer-panel.hk-drawer-bottom`——而 TSX 卡片画的是它的视口解析出的那副外壳。

## 值得了解的较小差异

`closable`、`footerActions` 与内容区原样透传。**不**透传的部分值得列出来，因为一个悄悄吞掉 prop 的包装层正是经典的对话框 bug：

- `draggable` 在桌面上会传到 modal，在手机上被忽略（HkDrawer 不支持拖拽）；Rust 形态完全不镜像它——`Modal` 镜像没有拖拽抓手。
- Vue 的 `width` 只是 modal 的事：抽屉在停靠轴上永远取 `mobileSize`，侧面板带 `max-width: 85vw`，底部面板带 `max-height: 70vh`。
- **`afterLeave` 有一个包装层自己写在文档里的 Vue 注意事项**：如果在离开过渡进行中视口跨过断点，内层过渡会卸载而不触发它的离开钩子，于是那一次关闭既不会转发 `afterLeave`，也不会转发 modal 的焦点恢复。资源层面是干净的（popup 句柄与滚动锁在卸载时释放），但依赖 `afterLeave` 交接焦点的调用方，在实况换壳期间不能指望它。Rust 形态根本没有 `afterLeave`——两副外壳镜像都没有离开边沿。
- `footerActions` 在 Rust 一侧是数据（`label` / `variant` / `loading` / `disabled`）；按压是惰性的。页脚必须能起作用的 Rust 对话框请传 `footer` 插槽，它在两副外壳里都优先于 `footer_actions`，与 Vue 完全一样。

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```
```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**属性** — `AdaptiveDialog`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## 无障碍

- 无障碍契约属于当时挂载的那副外壳。桌面分支是 modal 的 `role="dialog"` + `aria-modal="true"` + 来自标题的 `aria-label`；手机分支是抽屉的面板，`role="dialog"`，`aria-modal` 跟随 `overlay`，`aria-label` 来自标题。因为包装层从不设置 `overlay` prop，抽屉总是以 `overlay: true` 创建，所以手机对话框总是被播报为模态。没有 `title` 的对话框在两副外壳里都是**无名**表面——请传一个。
- Escape、✕、遮罩与 Tab 循环都取决于内层组件做什么：modal 把 Tab 困在内部并在关闭时恢复焦点，抽屉把 Tab 困在它的面板里。包装层不加自己的按键处理。
- **[D]** 包装层不向任何一副外壳传独立于 `panelClass` 的内容区内边距、`padding` 钩子或 `surfaceTitle`：唯一的命名通道是 `title`，因此 modal 的 `aria-label` / 栈标注永远等于那个可见标题。
- 交互进行中换壳会把整棵子树搬走；因为包装层把焦点工作交给外壳，上面那个仅关离开的注意事项正是焦点可能被跳过的地方。视口随时可能变化时，不要把无障碍流程（把焦点交给某个字段、一次播报）建在 `afterLeave` 之上。
- 在 Rust 一侧两副外壳都不带焦点陷阱，所以宿主必须自己放置并恢复焦点——包装层原样继承了这处缺口。

## 相关组件

- [Modal](./modal.md)——桌面外壳，也是表面不需要自适应时该用的组件。
- [Drawer](./drawer.md)——手机外壳，也是面板就该停在侧边时该用的组件。
- [ConfirmDialog](./confirm-dialog.md)——一段简短确认，在任何宽度都保持紧凑框架。
- [ProgressDialog](./progress-dialog.md)——同一个框架上的不可关闭进度窗口。
- [Popover](./popover.md)——已经会自己切到手机抽屉的锚定层。
