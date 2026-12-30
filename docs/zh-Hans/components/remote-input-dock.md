---
title: 远程输入拨号盘
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock

`HkRemoteInputDock` 是遥控拨号盘：一枚钉在角落、浮在远程会话表面之上的浮动按钮，展开后成为远程输入控制卡——一个指针模式开关（直接触摸或虚拟鼠标）、一组左 / 中 / 右键按住按钮、滚轮上 / 下轻触，以及一个留给宿主自己的视图控件的插槽。

它是手机与桌面针对同一个交互给出的答案：一根拇指按住拨号盘上的按钮，另一只手去操作画布。拨号盘不拥有任何指针状态，也不拥有任何传输——它把按钮位与滚轮格数报告进宿主提供的 `actions` 对象，由宿主决定它们的含义。

- 只要拨号盘底下的表面是由会话驱动的远程屏幕，就用它：远程桌面、节点控制台、带指针的媒体面板。
- 拨号盘是控制面，不是会话本身：这里没有任何东西会打开连接或渲染画面。
- 本组件**仅 Vue**——Rust crate 没有远程输入表面。
- 同一个组件还穿第二种形态——Dock 栏：传入 `items`，浮动拨号盘就变成底部的一排图标座位，每个座位打开一个锚定弹出层，内容是具名插槽。传入 `collapsed`，任一种形态都会收成宿主底边的细把手——远控接管后的状态。

## 导入

`HkRemoteInputDock` 接受八个 prop 和三个 v-model：

- `mode`（`"direct"` 或 `"virtual"`，默认 `"direct"`）是 `v-model:mode`——组件发出 `update:mode`，自己从不改它；
- `actions`（`RemoteButtonActions | null`，默认 `null`）是宿主的传输闭包。它缺席时拨号盘渲染成**禁用**；
- `hidden`（默认 `false`）隐藏整个拨号盘，例如没有活动会话时。
- `items`（`HkRemoteDockItem[]`，默认 `[]`）是 Dock 栏座位清单。空清单保持拨号盘形态，所以既有调用方不受影响；
- `collapsed`（默认 `false`）是 `v-model:collapsed`——收起状态。从把手展开会发出 `false`；Escape 或外部 pointerdown 会发出 `true`；
- `sheetOnMobile`（默认 `false`）会转发给每个座位的 `HkPopover`：在移动端宽度（<768px）下，打开的座位面板会停靠为底部面板——可点击遮罩、`aria-modal` 面板、带关闭按钮的标题栏——而不是锚定弹出层。桌面宽度与 v1 拨号盘卡片保持不变。
- `open`（默认 `undefined`）是 `v-model:open`——由宿主拥有的打开座位键。省略时 Dock 保持内部单开座位状态；传入时（包括 `null`）Dock 跟随该 prop，用户操作会发出 `update:open` 而不是直接修改状态，因此宿主可以在连接时自动打开键盘之类的座位；
- `popPadding`（默认 `undefined`）向每个座位的 `HkPopover`（`padding`）转发共享容器内边距档位。不设置时精确保持弹出层自己的内边距；任意 `HkPad` 档位（`"none"`、`"xs"`、`"sm"`、`"md"`、`"lg"`）就给面板主体该标准内容边距，无需宿主 CSS 覆盖。

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

默认插槽是宿主自己的视图控件（适宽 / 填充、锁定横屏），渲染成卡片里拨号盘下方的一行——在 Dock 栏形态里则渲染成横条的前导座位。

## 传输契约

`RemoteButtonActions` 恰好有两个方法，两者都刻意做得很朴素：

- `setButtons(padHeldMask)` 在每次状态变化时接收**拨号盘自己按住的位**——即拨号盘此刻按住了什么的绝对掩码。它*不是*全局的按下集合。宿主必须在发出线路帧之前把它与每一个其他持有者（虚拟指针自己的按下状态、另一个表面的按住）求并集；原样转发会释放掉共处一地的其他持有者的位。
- `wheel(units)` 在宿主当前的指针位置接收垂直格数；正值向上滚，即远离操作者。

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

掩码约定就是节点控制台画布已经在说的那套 UI 掩码：位 0 左键、位 1 **中键**、位 2 右键——导出为 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`。它刻意*不是* VNC 掩码（那里位 1 是右键）；跑在 VNC 形态传输上的宿主在自己的边界上重映射。

## 按住语义：拨号盘、滚轮与关闭

三个拨号盘按钮只认指针：`pointerdown` 按下，而 `pointerup`、`pointerleave` 与 `pointercancel` 都会释放。每一次变化都通过 `setButtons` 发送拨号盘当前按住的掩码，所以把指针拖出按钮就会释放它——远端永远不会因为指针离开了元素而卡住一个按键。

按住拨号盘会让卡片保持打开：只要有任何一个拨号盘位被按住，外部 `pointerdown` 的关闭就**让位**。这就是那个旗舰级手机流程——一根拇指按住、另一只手操作画布——也正是这个关闭不是因为一个简单的 `click`-outside 处理器来实现的原因。

每条收尾路径都强制释放：Escape、卡片打开时 `hidden` 翻为真、以及卸载，都会把按住的位清零并发送 `setButtons(0)`。因此一个被移除的按钮永远不会让远端卡住。`actions` 对象在手势中途消失（会话掉了）也会释放，因为否则被禁用的拨号盘会吞掉结束这次按住的那个 `pointerup`。

滚轮按钮是普通点击：`↑` 发送 `wheel(1)`，`↓` 发送 `wheel(-1)`。

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

## 模式、隐藏的拨号盘与宿主插槽

模式开关是一个真正的 `radiogroup`：两个带 `role="radio"` 的按钮、`aria-checked`、游走 tabindex（只有活动的那一个是 Tab 停靠点）以及方向键处理——Left 与 Right 在两个模式之间切换并调用 `update:mode`。组件从不存储这个选择，所以宿主的 `v-model` 才是真相。

`hidden` 什么都不渲染（组件返回 `null`），而卡片打开时把它翻为真会先关闭卡片——释放每一个按住的位并让文档监听器让位，于是一个看不见的拨号盘不可能继续替整个应用吞掉 Escape。

`Escape` 与外部 `pointerdown` 的监听器挂在 **capture** 阶段的 `document` 上，这正是拨号盘能在祖先对话框反应之前关闭的原因；拨号盘打开且未隐藏时，Escape 会调用 `preventDefault` 与 `stopPropagation`。

默认插槽渲染在卡片自己的那一行里、拨号盘下方——这是放适宽 / 填充、锁定横屏，或所属表面添加的任何其他视图控件的地方。

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

## Dock 栏（`items`）与收起把手（`collapsed`）

Dock 栏的座位是宿主的词汇——Dock 知道如何成为 Dock，却不知道座位做什么：

- `key`——座位的稳定标识；
- `icon`——一个组件（lucide-vue-next 提供整套）；
- `label`——座位的可访问名称与弹出层标题（由宿主本地化）；
- `disabled`——可选；座位无法打开弹出层；
- `popover`——Dock 在该座位弹出层里渲染的**插槽名**。
- `active`——可选；持久选中高亮（打开的座位也算激活）；
- `badge`——可选角标计数 `{ count, max?, label? }`，由 `HkCornerBadge` 渲染；除非宿主提供 `label`，否则为装饰性。

Dock 为每个座位渲染一个 `HkPopover`，锚定在按钮上方（`placement="top"`），并且同时只开一个。组件不带任何面板：模式选择器、剪贴板历史、文件浏览器——每个面板都是宿主内容，而这些弹出层里模式选择器的标准做法是 `HkTabs variant="segmented"`（分段单选组），绝不要新造控件。
每个座位都是包在标准 `HkTooltip` 里的 `HkIconButton`，tooltip 文本就是座位的 `label`；v1 拨号盘也带同一个 tooltip 作为无障碍名称。打开的面板内容在 popover 内部受限（`max-height: min(60dvh, 32rem)`、`overflow-y: auto`、`overscroll-behavior: contain`），因此高面板——开了额外键区的虚拟键盘、一条很长的历史——会在内部滚动，而不会盖住整个屏幕；`HkPopover` 自己的面板对其它使用方保持不变。

`collapsed` 会把任一种形态收成宿主底边约 6px 的细条，整宽，标签为 “Show remote tools”。按压细条（鼠标、触笔、手指皆可）会展开 Dock 并发出 `update:collapsed(false)`；悬停只会让细条变亮（远端机器的任务栏占用同一条底边，悬停展开会盖住画面）；Escape 或外部 pointerdown 会把这次抓取重新收起并发出 `update:collapsed(true)`。收起的 Dock 绝不会因为无关交互而展开——底边把手才是打开它的入口；把键盘焦点放到把手上是文档记录的第二条打开路径，并把焦点移到第一个控件。只有按键瞄准 Dock 或它打开的座位面板时，Dock 才会吞下 Escape；焦点在别处时按键继续传递，所以抓取不会偷走远端的 Esc。

下面的示例就是新形态的端到端用法：两个座位各自带插槽面板，以及一个可由读者手动展开的收起把手。

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## 座位状态：active、badge 与受控 open

`active` 把座位标为持续选中，主按钮变体会跟随该标记或打开的弹出层——座位面板打开时即算激活，面板关闭后仍保留高亮（宿主给 `active` 时）。激活的座位渲染 `data-active="true"` 与 `aria-current="true"`，因为座位打开的是面板，用当前目的地语义正合适。

`badge` 通过 `HkCornerBadge` 基元渲染标准角标计数：超过 `max` 时显示“9+”，为零时隐藏。除非宿主提供 `label` 为计数提供无障碍名称，否则角标保持装饰性（aria-hidden）。

`open` 是 `v-model:open`：不传时 Dock 保持内部单开座位状态，绑定 `open` 后则跟随该 prop，按压座位、Escape 与外部关闭会发出 `update:open`（关闭发出 `null`）。`popPadding` 向每个座位弹出层转发共享容器内边距档位（`none`、`xs`、`sm`、`md` 或 `lg`），而在手机宽度（<768px）下 Dock 栏保持单行、32px 紧凑座位、横向滚动与隐藏滚动条。

## 无障碍

- 拨号盘是一个 `<button>`，带 `aria-expanded`，无障碍名称是 "Remote input"。模式按钮只携带 `aria-checked`（`role="radio"` 契约），所以被选模式的名称是经由 radiogroup（"Pointer mode"）到达辅助技术的，而不是经由一行单独的状态。
- 模式 radiogroup 宣称有 Left / Right 方向键行为，但并不实现 Home / End，除了互换之外也没有环绕键处理；这两个键都只是翻转当前模式。
- 拨号盘按钮**只认指针**：它们响应 `pointerdown` / `pointerup`，而不是 `click` 或键盘按压。键盘用户可以聚焦它们（它们是真正的按钮），但激活什么也不会发生，这是对一种按住手势的坦诚限制，而不是疏忽。相比之下，滚轮按钮是普通的 `onClick` 处理器，从键盘确实能用。
- 拨号盘与模式组是卡片里两个带标签的 `group`，所以卡片会播报 "Remote input controls" 以及它那两个各自带名字的组。
- `actions` 缺席时拨号盘按钮是 `disabled`，这会把它们从 Tab 顺序里移除并播报为不可用——拨号盘不是仅仅看起来没反应。
- 每个仅图标的座位与拨号盘都包在标准 `HkTooltip` 里（`HkIconButtonGroup` 的做法），所以座位的无障碍 `label` 同时也是悬停提示；座位自身的 `aria-label` 仍是无障碍名称。
- Escape 关闭卡片，并在背景监听器武装期间调用 `preventDefault` + `stopPropagation`；隐藏的拨号盘什么都不吞。焦点路径是浏览器的默认行为：没有困住，也没有恢复。
- 拨号盘是 `position: absolute`、z-index 为 3，位于会话表面之上、虚拟光标之上——它是压在表面上的外观，所以会接走那些本来会驱动它下方区域的指针事件。

## 相关组件

- [DockBar](./dock-bar.md)——会话表面通用的浮动工具条，当控件不是远程输入拨号盘时用它。
- [VirtualKeyboard](./virtual-keyboard.md)——Dock 座位通常在其弹出层里打开屏幕键盘。
- [VirtualMousePad](./virtual-mouse-pad.md)——其 planar 按钮座位放在这个 Dock 栏里的指针面板。
- [Fab](./fab.md)——本拨号盘的拨号盘所遵循的浮动动作按钮语法。
