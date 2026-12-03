---
title: TouchHintBar 触摸提示条
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar 触摸提示条

`TouchHintBar` 是本库触摸提示故事里仅 Rust 的那一半：一条停靠在视口顶部居中的提示条，远离手指，显示在某个元素上长按意味着什么。手指没法悬停，所以鼠标能得到锚定泡泡的地方，触摸用户得到的是这条提示条——它从不盖住它所解释的那个元素，也不追着一个发抖的接触点跑。

**这一侧没有 Vue 组件。** Vue 库里同一条提示条是**运行时 API**，不是组件：`installHkTouchHintBridge()` 在 `[title]` 元素上装一个 document 级的触摸 / 手写笔长按识别器，`showHkTouchHintBar(text)` 以命令方式呈现提示条，`armTouchHint(el, text, opts)` 为一个已知元素装配识别器（即 `HkTooltip` 所做的那次交接）。三者都自己创建提示条的 DOM，而随包发布的 `.hk-touch-hint-bar` 标记与样式表就在 `runtime/touchHint.ts` / `runtime/touchHint.scss` 里。这就是本页只记录 Rust 组件的原因——没有 `HkTouchHintBar` 可导入，上面那行 Vue 会是个凭空捏造的名字。

- 在已经知道哪次按压是长按、提示说什么的宿主里用这个 Rust 组件：它是**受控呈现器**（`visible` + `text`），不是识别器。
- 识别器的计时以常量和一条纯谓词导出，所以自己掌管手势的宿主能精确复现 Vue 的手感：`TOUCH_HINT_HOLD_MS`（450）、`TOUCH_HINT_SLOP_PX`（10.0）、`TOUCH_HINT_LINGER_MS`（2200）与 `touch_hint_move_cancels(origin, point, slop)`。
- 锚定的悬停泡泡是另一个组件（[Tooltip](./tooltip.md)）；本页是手指那条路。

## 导入

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

Rust 形态是 `TouchHintBar(TouchHintBarProps { … })`；在 `rsx!` 里每个 prop——`text`、`visible`、`class`——都可以省略，省略 `text` 会渲染一条空提示条。

## 显示与隐藏

提示条是一个 `div`，带 `role="status"` 与 `aria-live="polite"`，只以文本节点装着提示文本（提示永远不是标记）。`visible` 是显示状态：它加上 `is-on`，也就是样式表做动画、Vue 呈现器切换的那个类。隐藏的提示条仍在文档里——样式表的 `opacity: 0` 在视觉上藏起它，文本留在看起来空的活动区域里，直到宿主清空它。

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## 宿主欠提示条的那个手势

组件**没有识别器、也没有页面级监听器**：Vue 为 `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` 安装的 document 捕获监听器在交付的 wasm 产物里不可达，所以由宿主决定哪次按压算长按、再把文本交出来。三个常量加一条谓词让宿主诚实：

- 按压在 `TOUCH_HINT_HOLD_MS` 之后变成提示；任何超过 `TOUCH_HINT_SLOP_PX` 的位移都会取消它——比较是严格的，所以恰好走到容差上仍算按住。`touch_hint_move_cancels` 就是那段算术，而且它是欧氏距离，不是逐轴比较。
- 手指抬起后提示条再停留 `TOUCH_HINT_LINGER_MS`；一次新的按压、一次滚动、Escape 或窗口失焦都会立刻隐藏它。这些是宿主必须绑定的监听器。
- Vue 还会在按住期间守住锚点的行内 `user-select` / `-webkit-touch-callout`，并恰好吞掉一次 Android 长按的 `contextmenu`。这两件事在这里是宿主侧的职责；组件从不给任何人的锚点写行内样式。

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class` 追加在基类与 `is-on` 之后，所以渲染出来是 `hk-touch-hint-bar is-on page-hint`——宿主自己的钩子，在最后，与 Vue 的透传属性合并完全一样。

## 与 Vue 运行时的差异

> **差异，源码里写明的。** Vue 在第一次显示时创建提示条；镜像从第一次绘制就渲染它，因为 Rust 组件无法从一条命令式的旁路挂载元素——在宿主提供文本之前什么都不播报，因为 `text` 默认 `""`，而空活动区域没有东西可读。Vue 把提示条注册进 popup manager 并行内写分带的 z；crate 没有 popup manager，所以样式表的 `--hk-overlay-z-tooltip` 回落值就是全部的层叠叙事。而宿主类以 `class` prop 的形式到达，而不是 Vue 的透传属性。

`touch_hint_bar_classes(visible, host_class)` 导出给自己拼类名字符串的宿主；它返回与组件发出的相同的三段顺序。

<!-- api:start -->
## API

### Rust

**属性** — `TouchHintBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## 无障碍

- 提示条是 `role="status"` + `aria-live="polite"`：它为自己播报一次、不打断，替触摸用户取代了一个读不出的原生提示。
- 它不锚在手指上，也不是弹层：不创建到锚点的 `aria-describedby` 关系，所以播报只是一句孤零零的话，屏幕阅读器用户必须自己把它和按下的那个元素连起来。让提示自成一体（说「Hold to archive」，不要说「This action…」）。
- 隐藏的提示条把文本留在 DOM 里；Vue 自己的呈现器也这样做。如果留在活动区域里的一句过时话会让人困惑，就在提示退休时清空 `text`。
- 提示条不可聚焦、也不接收键盘输入——Escape 由宿主自己的监听器处理，不是由组件处理。
- 只有文本：传一句话，永远不要传标记；也不要在实用提示里塞进还需要靠颜色或图标来解读的信息。

## 相关组件

- [Tooltip](./tooltip.md)——给能悬停的指针所用的锚定悬停泡泡。
- [Toast](./toast.md)——角落栈，用于应用主动发出的消息而不是手势。
- [PortalProvider](./portal-provider.md)——Rust 的 overlay 层宿主，如果这条提示条应当待在传送门根里而不是页面上。
