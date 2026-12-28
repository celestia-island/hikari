---
title: 对话框
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal 对话框

`HkModal` 是本库的窗口框架：一个居中对话框，压在被压暗并模糊的背景之上，带标题栏、可滚动的内容区、可选的页脚带，以及它身后的整套窗口层机制——焦点陷阱、Escape 与遮罩关闭、后退手势会消费掉的那条浏览历史、相对其他表面的 z 分带，以及随内容驱动的高度形变。本库里除了轻提示之外，每一个对话框都建立在它之上。

- 只要某个任务必须先完成、页面才说得通——一张表单、一个设置面板、一次破坏性选择——就用它。凡是页面保持可用时也能读的东西，都属于气泡，不属于这里。
- 在手机上同一个框架会停靠为底部抽屉（低于 768px），所以一个组件覆盖两种形态；[Drawer](./drawer.md) 是刻意选择的侧面板，而 [AdaptiveDialog](./adaptive-dialog.md) 是按视口宽度在本框架与抽屉之间二选一的包装层。
- Rust 一侧的 `Modal` 是两层契约——遮罩加框架——但它**就地**渲染而非传送，也没有那套窗口栈、焦点或动效机制。第三节会逐条列出它留给宿主的事情。

## 导入

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust 形态是普通函数 `Modal(ModalProps { … })`。在 `rsx!` 里每个 prop 都可以省略，默认的关闭状态什么都不渲染。`HkPad` 是唯一不在 crate glob 里的 prop 类型——它在 `hikari_components::utils`，不在 prelude 里，所以设 `padding: Some(HkPad::Lg)` 的宿主需要那第三行导入。

## 受控打开，以及「关闭」意味着什么

`modelValue` 是唯一的状态。组件从不自己关闭：✕（`closable` 为 false 时隐藏）、按遮罩与 Escape 键都会带着 `false` 发出 `update:modelValue`，对话框留在屏上，直到调用方把 prop 写回去。不管是哪个表面发起的，唯一的通道都是 `update:modelValue`——没有单独的 `close` 事件。

框架内部的按压永远到不了遮罩（框架阻止冒泡），所以点一个表单字段不算关闭。Escape 在根上读取，已经消费掉这个键的嵌套控件（`event.defaultPrevented`）保留它：对话框里的选择器可以拥有 Escape，而底下的窗口不会跟着关掉。

`surfaceTitle` 是对话框的无障碍名称（`aria-label`），优先于 `title`；没有标题栏的窗口——灯箱、图表——也要传它，好让表面仍然有名字。`title` 同时填进可见的 `h2`。`[D]` 两个名字在效果上并不等同：在 Vue 里 `surfaceTitle` 还给 modal 栈的面包屑所列出、由 popup-manager 管理的那一层命名；Rust 形态没有栈，所以它在那里只到得了 `aria-label`。

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```
```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

两张卡片都静态地画出打开的框架——快照从不执行关闭路径，所以 ✕ 在那里只是画出来。TSX 卡片在快照渲染时没有东西响应按压；把 `onUpdate:modelValue` 接到 `ref` 上（见下面的交互示例），✕、遮罩与 Escape 就都能关掉它。

## 宽度、内边距与页脚带

`width` 接受命名预设——`xs` 20rem、`sm` 32rem（默认）、`md` 40rem、`lg` 56rem、`xl` 72rem——或任意 CSS `max-width` 值（`"560px"`、`"50%"`）。两种写法都先解析预设，再把结果封顶在 `min(<值>, calc(100% - 2 * var(--viewport-gutter, 16px)))`，所以框架永远不会贴到边；≤767px 的抽屉规则会把这层封顶覆盖成全宽，那是有意的手机布局。既不是预设也不是长度的值（一个写错的 `"wide"`）会原样传下去——浏览器把它丢掉，框架就撑满视口；Vue 在开发构建里会为此警告一次，Rust 形态保持沉默。

`padding` 只重调**内容区**：它写入共享的 `--hk-pad` token（`none` / `xs` / `sm` / `md` / `lg`），优先级高于样式表里 1.5rem 的内容区内边距。Rust 一侧这个 prop 是 `Some(HkPad::Sm)`，而该类型要单独导入（见上）；下面的示例把它省掉了，好让围栏保持在 prelude 之内。标题栏与页脚保留各自的主题 token，所以宿主不会因为收紧内容区而意外压扁标题栏。

`bodyFill` 改变内容区高度的含义。关闭（默认）时，内容区按内容定尺寸，超过 `max-height: 70vh` 就滚动。打开后，内容区的高度成了一份**由内容分摊的预算**：滚动容器与内层变成 flex 列，于是带 `flex: 1 1 auto; min-height: <floor>` 的子节点拿走内容区的全部可用空间，并在窗口变矮时把它还回去——只有当每个子节点都落到自己的下限时，内容区才会滚动。它面向的是内容为一块视口大小的表面（图片查看器、编辑器）、且表面还能收缩时不该滚动的窗口；其他所有窗口保留按内容定尺寸的内容区。 `windowed` 可与之组合——行包装层保留各自的高度，由内容区滚动。填充型内容区是一个 flex 列，外边距在其中从不折叠：裸堆叠的节奏（`> * + *` 外边距规则）仍然适用，而自行设置兄弟间外边距的消费者会看到它们叠加在其上（通常填充型内容区只有单一表面）。

页脚按优先级是四选一：`footer` 插槽原样渲染；否则 `footerActions` 按给定顺序渲染为小按钮；`footerLead` 插槽坐在这同一行的行首，动作固定在行尾；四者都没有就根本没有页脚带（而不是一条空的带边框横条）。页脚动作的 `variant` 默认 `secondary`，接受 `primary` / `danger` / `ghost` / `outline`，外加它自己的 `loading` 与 `disabled`。

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```
```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## 标题栏：会收缩的标题、它的元数据与动作

标题从不把任何东西挤出标题栏：它是一个带 `min-width: 0` 的 flex 项，所以长名字会收缩并以省略号收尾，而动作与 ✕ 仍钉在行尾。`headerMeta` 把限定标题的芯片——文件的类型与大小——停在标题紧后方，作为标题簇的行尾边缘，于是整簇读起来是一个整体（`title [image/png] [4.7 MiB] …… [actions] [✕]`）。`headerActions`（图标按钮、状态药丸）留在行尾、紧挨关闭按钮之前，`headerLead` 则坐在标题之前。标题栏只在有东西填充时才渲染：`title`、`closable`，或除 `headerActions` 之外的任何标题栏插槽（`headerActions` 只装饰一个已经显示的标题栏）。

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## 框架所携带的运行时，以及 Rust 子集

超出标记之外，Vue 框架跑着一整套窗口层机制：popup-manager 的 z 分带（遮罩在下、框架在上，表面叠加时两者都重新编号）、Tab 上的焦点陷阱（打开时聚焦第一个可聚焦元素，关闭时把焦点还给打开者）、一条 `backGuard` 历史记录好让浏览器的后退手势关掉窗口而不是离开页面、离开过渡期间的内容保持、随内容伸缩而不是猛跳的尺寸形变，以及离开动画结束后的 `afterLeave`。`backGuard` 默认为 true，且只有与 `closable` 同时成立才有意义：一个拒绝 Escape 的窗口也拒绝吞掉后退手势。

有两个内容选项是仅 Vue 的。`draggable` 把标题栏变成可拖动的抓手，用来移动桌面框架（手机抽屉永远不拖）；`windowed` + `overscanScreens` 只在可滚动内容区里渲染靠近视口的子节点，`autoFollow` 让流式内容区钉在底部——跟随期间显示本地化的「Auto」标记，用户滚走之后出现一个回到底部的 FAB。

**[D]** Rust 的 `Modal` 镜像了框架契约（同样的 `.hk-modal-*` 类、同样的由 `HkModal.scss` 编译来的样式表），但完全没有那套运行时。它带着 `position: fixed` 就地渲染，没有 `<Teleport>`，所以宿主必须让它远离带 transform 或 `contain` 的祖先；它不带 z 分带，所以画在最上层的是什么由 DOM 顺序和宿主的层叠上下文决定。Escape 绑在 `.hk-modal-root` 上，与 Vue 完全一样——但没有焦点陷阱，对话框只在内部有东西持有焦点时才收得到这个键，所以 Rust 宿主要么给框架本身焦点（`tabindex="-1"`），要么自己接 Escape。没有 `afterLeave`（没有离开驱动）、没有后退防护、没有拖拽、没有窗口化，也没有自动跟随。

Rust 一侧的 `footerActions` 是带可选 `on_click` 的数据：处理器接进了镜像的 `Button`，但快照不执行它。`on_close` 由 ✕、遮罩按压与 Escape 共用。

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

这次按压把信号置为 `false`；重开的框架渲染空 vnode，直到宿主把 `true` 写回去，这与 Vue 的 prop 是同一套调用方持有的契约。静态快照里什么都不运行，所以卡片画的是围着自己「Reopen」按钮的打开框架。

## 交互

交互示例把 `modelValue` 放在 `ref` 里：✕、遮罩与 Escape 都发出 `false`，宿主写回它，框架在离开之后卸载。这张卡片的 Rust 一侧就是上面的声明式形态；快照没有处理器可跑。

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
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
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**属性** — `Modal`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## 无障碍

- 框架是 `role="dialog"` 加 `aria-modal="true"`，它的 `aria-label` 先取 `surfaceTitle`、再取 `title`。两者都没有的对话框**没有无障碍名称**——两者里传一个，哪怕只是纯控件窗口。
- Vue 把 Tab 困在框架内，打开时把焦点移进去，关闭时把焦点还给之前聚焦的东西；那次恢复发生在终结边沿，也就是离开动画之后。Rust 框架带了 `role` / `aria-modal` / `aria-label` 属性与 `tabindex="-1"`，但没有陷阱、没有焦点管理：宿主必须自己放置并恢复焦点。
- Escape 只在 `closable` 时关闭。Vue 在根上读取这个键，处理时吞掉它（所以页面级的 Escape 监听看不到第二次动作），并让位给已经调用 `preventDefault` 的嵌套控件；Rust 框架在根上镜像了按压处理，但没有陷阱，它只在焦点位于对话框内时才看得到 Escape。
- ✕ 是一个真按钮，由 i18n 键 `hikari::modal.close`（「Close」）命名；Vue 另外接受 `closeLabel` 以给出更具体的措辞（「Dismiss message」）。Rust 形态永远用本地化的默认值。
- 遮罩是一个普通 `div`，不是可聚焦元素：它只是指针关闭通道，达成同一结果的键盘路径是 Escape。遮罩按压受 `closable` 约束，所以不可关闭的窗口不会被误触关掉。
- 打开期间 Vue 压入一条历史记录（`backGuard`），让系统后退手势关闭最上层的窗口；它在关闭时释放，对不可关闭的窗口跳过——后者不能吞掉一个自己兑现不了的手势。

## 相关组件

- [AdaptiveDialog](./adaptive-dialog.md)——同一份契约，但它在手机上渲染抽屉而不是这个框架。
- [ConfirmDialog](./confirm-dialog.md)——建立在本文框架上的 24rem 确认，关闭路径接到了取消。
- [Drawer](./drawer.md)——停靠在边缘的窗口，当表面应当从侧边而不是中央出现时。
- [ProgressDialog](./progress-dialog.md)——由单例服务驱动的不可关闭进度窗口。
- [MessageBox](./message-box.md)——给不渲染组件的调用点用的命令式确认 API。
- [Popover](./popover.md)——用于「页面在其后保持可用」的那些表面的锚定层。
