---
title: 环境标注层
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer 环境标注层

`HkAmbientLayer` 是常驻可见**标注**的共享宿主，这些标注必须画在每个弹窗之上——包括 modal 背景。它是本组里最小的组件，也是对自己的职责最严格的：一个铺满视口的包裹层、一条固定的 document 分带、指针事件默认关闭，而一切可见的东西都是宿主的插槽。

- 当某样东西必须在*窗口开着的时候*仍可读时用它：板子上的一串屏幕识别号、一个录制标记、一个 kiosk 读数。那是标注，不是交互。
- 不要默认用它承载可点击的东西，也不要用它承载任何归窗口所有的东西。必须熬过对话框的交互式控件是 [FloatingLayer](./floating-layer.md)；菜单或锚定面板是 [Popover](./popover.md) 或 [SelectPanel](./select-panel.md)。
- 这个组件因为一处具体缺陷而存在（Vue，2026-11-05）：屏幕识别卡片被传送到 `<body>` 并手写了 `z-index: 5000`，于是 modal 树把它埋掉，卡片透过遮罩显示成一片压暗的背景。层的选择是一个**库级**决定——一个 HUD 根、一条分带——不是一个逐消费者的数字。

## 导入

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

Rust 形态是 `AmbientLayer(AmbientLayerProps { … })`。它的内容是 `children: Element`——默认插槽——而且与本组其他层不同，指针事件是*有类型的*：`pointer_events: AmbientLayerPointerEvents`（`None` / `Auto`），映射到样式表的 `data-pointer-events` token。

## 分带，用数字说清楚

两个运行时都发布同一条 document 分带，Vue 模块把它记成一张表（数值来自 `overlay/hudRoot.ts`）：

| z-index | 表面 |
| --- | --- |
| 90000 | `#hk-overlay-root`——每个弹窗，包括 modal 背景 |
| 90050 | `#hk-hud-root`——环境 HUD（本层） |
| 95000 | 错误落地页 |
| 96000 | 紧急告警接管 |
| 100001 | 外壳的窗口标题栏 |
| 100002 | `#hk-top-root`——字幕带附件，以及当其居中页头为字幕带时的模态栈横带 |

这条分带是一个自定义属性（`--hk-z-hud`，回落 `90050`），所以一张按主题定制的标尺样式表可以搬动它而不用碰组件代码。`AMBIENT_LAYER_DOCUMENT_Z` 是承载同一个回落值的 Rust 常量。

Vue 把这一层传送到 `#hk-hud-root`，只给包裹层*局部*顺序——`style={{ zIndex: String(props.zIndex) }}`，默认 `1`——因为那个根已经坐在 document 分带上了。HUD 根之所以存在也正是这个原因：`#hk-overlay-root` 是每个*交互式*浮动层被围起来的家，而一个 HUD 在 popup manager 的 z 算术里没有位置。

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

两张卡片建出同样的两个元素：`div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]`，里面装着标注。不同的是*分带从哪来*。TSX 卡片只写一个裸的局部顺序，靠 `#hk-hud-root` 给它 90050 的座位。Rust 卡片没有 HUD 根可传送进去，所以包裹层自己算：默认座位是 `z-index:calc(var(--hk-z-hud, 90050) + 0)`——也就是 `band + z_index - 1`，所以 `z_index: 1` 是这条分带的地板，数字越大越靠近用户。

> **Rust 缺口——没有 HUD 根。** 没有 `<Teleport>`，也没有 `#hk-hud-root`：这一层就地渲染，样式表的 `position: fixed` 加上行内 `z-index` 计算把它放到了 Vue HUD 根所占据的同一条 document 分带上。宿主必须让它远离带 transform 或 `contain` 的祖先——[FloatingLayer](./floating-layer.md) 与 `Modal` / `Drawer` 镜像记录的是同一处差异。

## 指针事件：选择加入只作用于子节点

包裹层铺满视口，因此它是一个幽灵：默认 `pointer-events: none`，而 `pointerEvents="auto"` 只在**插槽子节点**上恢复指针事件。在包裹层本身上重新开启，会吞掉「交互式」HUD 身后的每一次点击——Vue 库里的 R2 S2 修复。让交互式 HUD 的占地保持很小，好让它永远不盖住它所标注的东西。

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

TSX 卡片是一个带真实动词的标注芯片——选择加入正是为这一种情况存在的。Rust 卡片用有类型的枚举说同一件事：包裹层上的 `data-pointer-events="auto"`，它自己的命中区域保持透明，里面的按钮接收按压。`z_index: 2` 把它放在第一个示例座位之上一步，而这是本组件唯一懂的排序——它从不与窗口比较。

`[D]` **空标签与其他层里的 `aria_label` 并不对称。** Vue 无条件绑定 `aria-label={props.label}`，只在标签非空时加 `role="region"`，所以 `label: ""` 与「没有标签」是不同的：空字符串仍会发出 `aria-label=""`。Rust 镜像精确复现了这一点——`Option<String>` = `None` 两个属性都丢，`Some("")` 发出 `aria-label=""` 但没有 role——而 `ambient_layer_landmark(label)` 就是决定 role 的那个导出谓词。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**属性** — `AmbientLayer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- `label` 是这一层的地标名称：非空值给出 `role="region"` **和** `aria-label`。给承载信息的标注命名（「Screen 12」「Recording」）；纯装饰的宿主完全不应带标签。
- **不要**重复播报。里面的卡片通常自带状态角色（屏幕识别卡片在两边都是 `role="status"`），而这个包裹层在它周围加了一个地标；在这里再加一个活动区域会造成双重播报。
- 使用 `pointerEvents="auto"` 时交互内容可聚焦，但它所在的包裹层仍是一个视口大小的幽灵：把 HUD 内的 Tab 停靠点数量控制在一两个，并且永远不要嵌套一个自认为拥有键盘的容器。
- 一直可见的标注也就一直在无障碍树里。长到需要按需阅读的东西应当放在气泡后面，不在这里。
- `[D]` Vue 的根是 `#hk-hud-root`（`pointer-events: none`、`isolation: isolate`）；Rust 镜像没有根，把分带放在包裹层上。两个根都刻意不是 `aria-hidden`：Vue 2026-11-10 的评审（#1206）移除了一个整体隐藏的 overlay 根，因为它把每个弹窗都从辅助技术那里埋掉了。取代它的规则在两边都成立——装饰性的*层*自己标 `aria-hidden`，共享的*根*永远不标。

## 相关组件

- [FloatingLayer](./floating-layer.md)——另一条常开分带：控件本身，构造上就是指针透明的，用于页面工具而不是标注。
- [Modal](./modal.md)——本层必须画在它背景之上的那个窗口。
- `HkScreenIdentifyCard` / `ScreenIdentify`——那张 2026-11-05 缺陷所涉的状态卡片，本层存在的意义就是防止它再发生；它承载 `role="status"` 播报，而这个包裹层刻意不加。
- [Popover](./popover.md)——用于属于触发器、且可被关闭的内容。
