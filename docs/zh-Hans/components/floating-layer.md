---
title: FloatingLayer 浮动层
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer 浮动层

`HkFloatingLayer` 是比窗口栈活得更久的、固定在视口上的控件：屏幕的一个角落（一块快捷操作垫、一个脱离的日期转盘），当 modal 或抽屉在页面上打开时它仍然可达。它自己不做任何交互——它是一条定位好、指针透明的分带——里面的一切都是宿主的插槽。

- 用它做**属于页面而不属于某个窗口的控件**：外壳的快捷操作垫、某个 modal 脱离出来的转盘、任何必须熬过「有人打开了对话框」的东西。对话框自己的页脚动作属于对话框；工具条里的图标按钮是 [IconButton](./icon-button.md)。
- 它是本波次栈的底： [Popover](./popover.md) 与 [Tooltip](./tooltip.md) 是需要触发器的锚定表面，而这一层什么都不需要，只要一个角落。它们都不是建在它之上的——共享的词汇是*分带*这个概念（见下面一节），不是继承。
- 在 Vue 一侧 [Fab](./fab.md) 直接消费它：`layer="top"` 把按钮包进一个 `HkFloatingLayer`，并把角落 / 偏移 prop 交过去。Rust 的 `Fab` 还没有这个变体。

## 导入

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

Rust 形态是 `FloatingLayer(FloatingLayerProps { … })`。它的内容是 `children: Element` 字段——默认插槽的镜像。在 `rsx!` 里每个 prop 都可以省略：`open` 默认 **`true`**（这个表面是控件，除非宿主把它藏起来，否则就显示），`corner` 默认右下，两个偏移与 `z_index` 默认「不写」，`aria_label` 默认 `""`。

## 几何：角落的数学归样式表

角落就是 `div.hk-floating-layer` 上的一个 `data-corner` 属性，外加可选的 `--hk-float-offset-x` / `--hk-float-offset-y` 自定义属性。内嵌量本身（`max(var(--space-14), env(safe-area-inset-*))` 加上宿主偏移）住在样式表里——两个运行时编译的都是**同一份**内置的 `HkFloatingLayer.scss`，所以同一个角落解析结果完全相同。Rust 辅助函数 `floating_layer_geometry(corner)` 只陈述这份契约、不重新推导：每个轴钉在视口哪条边上，以及它的内嵌量要对着哪个安全区变量取最大值。

层本身对指针手势是透明的（样式表上 `pointer-events: none`）；里面的控件捕捉自己的指针。样式表里 `> .hk-fab { position: static }` 这条规则意味着一个浮动 fab 把它的视口锚定交给这一层，`HkFab layer="top"` 依赖的正是这一点。

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

两张卡片声明同一层；它*落在哪*因构造而不同。TSX 卡片把它传送到 `<body>` 并钉在实时视口上，所以它完全逃出那个虚线舞台。Rust 卡片保持精确的 DOM 契约——`div.hk-floating-layer[data-corner="bottom-right"]` 带 `role="group"` 与 `aria-label="Page tools"`，行内带 `--hk-float-offset-x:12px;--hk-float-offset-y:12px`——但它**就地**渲染，所以在快照里是虚线舞台自己的盒子在裁剪它。

> **Rust 缺口——没有 Teleport。** Vue 传送到 `document.body`，所以任何带 transform 或 `contain` 的祖先都无法给这个固定层重新锚定或裁剪。Rust 形态没有 Teleport 接缝：它就地渲染，让样式表的 `position: fixed` 去抬升。请让它远离带 transform 的祖先（`Modal` 与 `Drawer` 镜像记录的是同一处差异）。

## 分带：z、让位与四个角落

在 Vue 里，这一层的 `z-index` 来自实时的 popup manager：它注册成 `"tooltip"` 类——非阻塞、无标题、无滚动锁、无外部关闭通道——所以分带是从注册表推导出来的，而不是一个魔法常数，同一个角落的两层按打开顺序叠放。那条分带之内，后来注册的文字提示会画在本控件之上；本库不会用一个魔法 z 去「修好」它，代码里也是这么说的。

Rust 形态没有 manager。由此有三条后果，每一条都是有意的差异：

- `z_index` 是分带覆盖。不设则保持样式表回落值 `var(--hk-overlay-z-popup, 200)`；设了则写成 `--hk-float-z`。
- `yield_to_windows` 读一个**宿主持有**的标志：Vue 问 manager `hasLiveWindow`，镜像从宿主拿 `windows_open`，并通过纯函数 `floating_layer_visible(open, yield_to_windows, windows_open)`——`open && !(yield && windows_open)`——设闸。
- 被隐藏或已让位的层**什么都不渲染**（`empty_vnode()`），正是 Vue 的 `return null`。

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

两张卡片是同样的两个角落。Rust 卡片传 `z_index: Some(1200)`，因为没有 popup manager 的宿主就是决定分带的那一方；TSX 卡片把它交给注册表。只有 Vue 运行时知道是否存在打开的窗口，所以 `yieldToWindows` 在两张静态卡片里都展示不了：TSX 卡片一开始可见，modal 一打开就让位；Rust 卡片会传 `yield_to_windows: true, windows_open: true` 去画*什么都没有*——一个快照没法让它有意义的状态，所以它没有成为示例之一。

`[D]` Vue 把这一层注册进 popup manager 时用的是 **`"tooltip"` 类**，也就是悬停泡泡占用的同一条分带。它还会把该层放进 `readHkRuntime("popupManager")`。Rust 镜像哪里都不注册——分带归宿主（`z_index`），任何调试列表都必须自己枚举这一层。

> **源码注记（Rust）。** `FloatingLayerProps::children` 是一个没有默认值的必填字段，所以每个 Rust 调用点都必须写明 `children:`（上面两个示例都写了）。这没有藏起什么——`Popover` 与 `Tooltip` 也以同样的方式声明它们的字段。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**属性** — `FloatingLayer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- `ariaLabel` 是这一层全部的无障碍身份：非空值会在包裹 div 上发出 `role="group"` **和** `aria-label`；空值（默认）两者都不发。装不止一个控件的层永远要命名；纯装饰的层应当保持无名。
- 包裹层是 `pointer-events: none`，所以它从不拦截瞄向它身后页面的点击。这也意味着里面的控件只能经由它自己的命中区域抵达——不要指望它周围的走廊。
- **modal 打开期间，这些控件保持指针可达，但键盘不可达**（Vue）：modal 的焦点陷阱占据 Tab。这是浮动控件的长期取舍，而焦点中继在 Vue 源码里被明确划出范围。如果页面需要那个转盘在 modal 之下仍可操作，那得由 modal、而不是由这一层来暴露它。Rust 层完全没有焦点管理，所以不管怎样 Tab 顺序都归宿主。
- 打开 `yieldToWindows` 时，一个在窗口打开期间消失的层会把它的控件一起带出 Tab 序列。凡是因此变得不可达的动作，也必须能从窗口内部抵达——请在窗口自己的界面里说明，而不是在这一层里。
- `[D]` Vue 把这一层作为*文字提示分带*的条目注册进 popup manager，这也会把它放进 `readHkRuntime("popupManager")`。Rust 镜像哪里都不注册；为调试而列出打开表面的宿主必须自己列出这一层。
- `[D]` Vue 的层在让位期间**保留**它的分带槽位，只在 `open: false` 时释放；`hasLiveWindow` 在渲染时被查询。Rust 镜像没有槽位可留——`floating_layer_visible(open, yield_to_windows, windows_open)` 是一个纯谓词，宿主可以在任何地方调用它、包括组件之外，去问同一个问题。

## 相关组件

- [Fab](./fab.md)——在 Vue 一侧通过 `layer="top"` 消费这一层的按钮。
- [Modal](./modal.md)——这一层生来就该比它活得久的那个窗口。
- [Drawer](./drawer.md)——侧边上的同一个问题；它不会浮到栈之上。
- [Popover](./popover.md)——锚定表面，用于属于触发器而不是属于页面的内容。
