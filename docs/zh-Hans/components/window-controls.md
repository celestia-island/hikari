---
title: 窗口控制
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls 窗口控制

`HkWindowControls` 是给已经拥有自己窗口外壳的宿主用的最小化 / 最大化 / 关闭一簇。它在一个 `.hk-window-controls` div 里渲染三个无边框的图标按钮，向外壳请求执行动作，并重新读取外壳的最大化状态，好让中间那个字形跟随真实窗口而不是本地猜测。

模式的表达是**刻意显式的**：`variant` 是必填 prop、没有默认值，而且恰好是两个取值之一。`standard` 是三个 ghost 按钮、取页头外壳的尺寸档，用于内容高度的页头——规范右缘内缩由宿主自己保。`flush` 是贴边的方块、填满宿主高度，用于真正的窄标题带、其关闭按钮应当触到窗口框。省略 variant 就什么都不渲染。

- 带标题、副标题、把这些按钮串在一条上的**标题带**是 [TitleBar](./title-bar.md)；两者是兄弟，谁也不挂载谁。
- 这一簇假定存在桌面外壳。`resolveWindowApi()` 找的是 Tauri 的 `__TAURI__` 窗口 API 或它的 `__TAURI_INTERNALS__` IPC 表面；没有外壳、在 Apple 平台、或 variant 非法时，组件渲染 `null`。
- Rust 形态 `WindowControls` 把三道闸中的两道保留为 prop，并明确写出差异——见「差异」。

## 导入

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` 是它所在模块的默认导出，也从 barrel 导出，随行的还有 `isApplePlatform`（渲染据以设闸的 Apple 判断）与 `WindowControlsVariant` 类型别名。Rust 形态是普通函数 `WindowControls(WindowControlsProps { … })`，而 `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` 是 crate 根名字、**不在** prelude 里——请从 `hikari_components::*` 导入。

## 两种模式

`standard` 渲染三个 `button.hk-window-controls__btn`，配 16px Lucide 字形（还原字形小一些，14px）、舒适的间距，以及关闭按钮悬停时一小片圆角红底。`flush` 加上 `hk-window-controls--flush` 修饰，去掉圆角、把每个按钮拉伸到宿主高度、并把字形缩到 14 / 12 / 14px。只有 `flush` 会产出修饰类——不存在 `--standard`。同一套退出红洗也是宿主自有标题栏可用的标准修饰类：在 `HkIconButton` 上与共用的 `hk-window-close` 并列写 `hk-window-close--exit`，即从本簇与标题栏关闭钮共读的同一对 `--hk-window-close-exit-*` 令牌取出红底与白色字形。

根上带 `data-tauri-drag-region="false"`，正是它让这一簇自己的点击不被周围的标题带当成窗口拖拽吞掉。

**这一簇被字幕带的窗口遮罩豁免**（2026-12-24，仅 Vue 形态）。只要有窗口打开——模态框、抽屉、以阻塞底部弹层停靠的下拉——挂着 hikari `.hk-chrome-band`（原生外壳的页头对 titlebar 层的声明）的带子就会在整个表面上蒙一层半透明遮罩变模糊、不再接受点击，但仍可拖动：遮罩板就是带子自己的 `::before` 盒子，按压解析到带子本身，深层拖拽区域照样命中。Vue 的根元素带 `.hk-chrome-band-free`，把它放在与遮罩板同一梯队、树序更靠后的位置——绘制在遮罩之上并保留命中区域，因为窗口必须始终可以最小化、可以关闭。**[D]** Rust 镜像既没有这个类也没有遮罩：标志位来自 Vue 的弹层管理器。宿主为此什么都不用做；想让带子上更多部分保持可用，就给那一簇挂同一个类；想完全不要遮罩，就在带子上用 `data-hk-band-mask="off"` 退出（遮罩板与豁免簇规则一起失效）。被标记的簇到带子之间的祖先链必须干净——中间任何带 `z-index`、`isolation` 或 `transform` 的包装都会以自己的层级把簇压到遮罩之下——而簇自己的 `position` 声明始终优先：豁免默认值是一条 (0,0,0) 的 `:where()` 规则。

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

这是本页唯一一张没有可见 Rust 孪生的卡片，而原因是一个事实而不是遗漏：**Vue 组件在浏览器标签页里渲染不出来。** 它的渲染闸是 `isApplePlatform()` → `resolveWindowApi()` → variant 检查，而在普通页面里 `resolveWindowApi()` 什么都不返回，所以 TSX 示例会挂载出 `null`。Rust 镜像没有这种探测——宿主描述什么它就渲染什么——所以它的卡片展示了全部三种情形：standard、一个最大化的 flush 簇，以及显式的 `variant: None`，后者什么都不画（框里那个空的第三格）。

这个不对称是本页最重要的一件事：**Vue 组件是一次外壳集成，Rust 组件是外壳状态的一次渲染。** 在浏览器里预览页面的宿主，从 Vue 那里拿不到任何控件，从 Rust 那里拿到完整一簇。

## 最大化状态与接线

`maximized` 是两个实现分道扬镳的地方。Vue 自己拥有它：一个本地 `ref` 由 `watchMaximizedState(win, …)` 喂——那是共用的运行时辅助函数，读一次外壳，每次 resize 事件重读，只有当外壳从不发布事件时才回落到一个有界的轮询。那个 watcher 是唯一的读取路径，而 `toggleMaximize` 在调用之后重读 `isMaximized()`，所以即便外壳发出了一个过期的 resize，字形也不会说谎。镜像把 `maximized` 当 prop 收，并通过 `on_minimize` / `on_toggle_maximize` / `on_close` 汇报三个意图，因为 tairitsu 没有窗口 API、也没有信号状态。

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

把两个 Rust 簇读作「禁用推导规则」的可视化（通过渲染它们验证过：截获的标记恰好在第一个簇的关闭按钮上、以及第二个簇的最小化加最大化上带 `disabled=""`）。**[D]** 对于回调是 `None` 的按钮，镜像把它禁用——第一个簇有生效的最小化与生效的最大化，以及一个**禁用的关闭**；第二个簇有生效的关闭，以及禁用的最小化 + 最大化。这是镜像唯一一处行为增补，它存在是因为 Vue 自己的源码说，一次被拒绝的外壳调用「绝不能看起来像一个能用的按钮」：没有接线的字形保持它的形状，但绝不能读作活着。相反，Vue 总是声明三个生效的处理器，并在 `ignore(pending)` 里吞掉拒绝——一次被拒绝的外壳调用让按钮保持启用，字形也保持原样。

完全接好线的簇在两边逐字节相同：三个回调都在时，镜像根本不输出 `disabled` 属性，字形尺寸、`aria-label` 与类对也都是同样的 Lucide 标记。

上面那张 TSX 卡片是最短的诚实形态——一个 flush 簇，放进一个它终究会渲染进去的外壳里。

## 差异

- **[D] 禁用推导**（见上）是唯一的行为差异。
- **[D] 标签从 i18n 读取。** Vue 写死英文字面量 `Minimize` / `Maximize` / `Restore` / `Close`；镜像解析 `components.hk.windowControls.{minimize,maximize,restore,close}`，并以同样的英文词作回落，所以英文 DOM 完全一致，而带上这四个键的包能让这一簇本地化。
- **[D] `class`** 由镜像追加在最后；Vue 自己合并透传的类。
- 三条宿主事实——Apple 平台、非法 variant、没有外壳——在镜像里收拢成一个 prop：`variant: Option<WindowControlsVariant>`，其中 `None` 返回空节点。在 macOS 上（红绿灯归系统管）以及任何无外壳的预览里，传 `None`。
- 镜像暴露了宿主可能想要镜像的纯决策函数：`window_controls_button_disabled`、`window_controls_label`、`window_controls_buttons` 与 `window_controls_root_classes`。Vue 一侧把同样的知识留在渲染函数里，唯独 `isApplePlatform()` 是导出的。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**属性** — `WindowControls`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## 无障碍

- 每个控件都是带 `aria-label` 的 `<button type="button">`——"Minimize"、"Maximize" / "Restore"、"Close"——里面的字形是 `aria-hidden="true"`，所以名字就是标签、只有标签。在带区域包的运行时里，镜像的名字是那个包的译文，而不是英文。
- 中间按钮的名字随受控状态变化：最大化窗口播报 "Restore"，而不是 "Maximize"。两个实现都把这一点钉在同一个 prop 上，所以忘了翻转 `maximized` 的宿主也会留下错误的标签——标签是对 prop 所说内容的诚实报告。
- `disabled` 的控件（镜像的推导状态）被 Tab 顺序跳过，并被播报为不可用的 `button`；它保住自己的名字，所以屏幕阅读器用户听到的是「关闭存在但不可用」，而不是什么都找不到。
- 没有字形被暴露：这一簇对无障碍树只贡献三个名字，别无其他。根上没有分组角色、也没有 `aria-label`，所以三个按钮不会被播报为一组——让它们读作窗口外壳的，是周围标题带的上下文。
- 焦点顺序按渲染顺序从左到右（最小化、最大化/还原、关闭），这把关闭放在最后——操作系统的惯例。组件不加游走 tabindex，也不加键盘陷阱。
- 根带 `data-tauri-drag-region="false"`，所以按在按钮上的任何位置都是一次按压、绝不是窗口拖拽；这对触摸、以及对那些点击窗口框最边缘的用户都很重要。

## 相关组件

- [TitleBar](./title-bar.md)——自己画三个按钮与一个标题的标题带，用于宿主还没有标题行的场合。
