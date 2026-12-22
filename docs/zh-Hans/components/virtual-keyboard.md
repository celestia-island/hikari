---
title: 虚拟键盘
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` 是远程会话的屏幕键盘：三套布局共用一个按键契约，自身不持有传输。宿主把它渲染在会话表面之下，并把 `key` 事件转发给把事件送到机器的通道——组件从不拥有连接、会话，也不解释修饰键的含义。

- 当操作者的设备无法用其他方式向机器输入时使用它：手机、平板、信息亭。
- 它是按键**来源**，不是键盘模拟器：每个键报告一对 DOM `KeyboardEvent.code` 的按下/抬起，远端如何处理由宿主决定。
- 该组件**仅 Vue 版**——Rust crate 没有远程输入表面。

## 导入

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` 接受两个 prop 和一个事件：

- `layout`（`"native"`、`"ergonomic"` 或 `"gaming"`，默认 `"native"`）选择键盘形态；
- `disabled`（默认 `false`）静音所有按键；
- `key` 以 DOM `code` 名称报告 `(code: string, down: boolean)`——`KeyW`、`ShiftLeft`、`Digit1`、`Numpad7` 等。
- `native` 布局会附加第三个参数——隐藏输入框上报的 `KeyboardEvent.key`：系统软键盘的 Shift/Caps 与所有非美式布局都只体现在 `key` 里，从不在 `code` 里；因此把可打印文本翻译出去的宿主（X11 keysym 车道、文本框）必须优先用它，并在按钮布局回退到 `code`（按钮布局只发两个参数）。

## 三种布局

**native** 只有一行：一个按钮聚焦隐藏的 `<input>`——这是每个移动浏览器在显示系统键盘之前都需要的——并在 Virtual Keyboard API 存在时调用 `navigator.virtualKeyboard.show()`。在该输入框中键入的击键会像其他按压一样通过 `key` 上报，因此无论哪种布局，宿主都消费同一条流。

**ergonomic** 把实体 104 键键盘拆成五个分区：功能键区、左手键区、右手键区、导航键区与数字小键盘。每个分区可独立折叠；导航键区与数字小键盘默认折叠，只开三个主分区时仍能放进手机弹出层。Shift、ctrl、alt、meta 是锁定式修饰键，锁存状态可见（`aria-pressed`）：第一次轻点发出一次 `down`，第二次发出 `up`。本文的键盘渲染这块 104 键键盘中的 98 个键；其中六个（ContextMenu、MetaRight、NumpadEnter、Pause、PrintScreen、ScrollLock）没有独立按键；导航键区与数字小键盘默认折叠，所以初始渲染 72 个。

**gaming** 是游戏需要的按键板：左手下的 WASD、拇指下的宽空格、旁边的 Shift 与 Ctrl，以及上方的数字 1–6。它的修饰键在按住时**保持**，而不是锁存，因为游戏消费的是按住的 shift——松开按键即松开修饰键。

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## 按键契约

每个键都是真正的 `<button>`：可聚焦、以自己的名称被朗读，键盘用户也能激活。瞬时键（字母、数字、空格、方向键）在 `pointerdown` 按下，在 `pointerup`、`pointerleave` 与 `pointercancel` 上松开，所以从键上拖开会松开它而不是把它卡住。同一个键在按住期间重复按压不会上报任何东西——按下/抬起是配对的。

锁定式修饰键是例外：它根本没有按住路径。一次轻点发出一次 `down` 并可见地锁存；第二次轻点发出 `up`。`aria-pressed` 携带锁存状态，因此辅助技术把它读作切换开关。

`disabled` 使键盘静音：所有键都被拒绝，组件不再发出任何 `key` 事件，而分区标题仍可折叠（折叠分区不发出任何事件）。把 `disabled` 打开、切换 `layout` 或卸载组件，都会松开所有被按住或锁存的内容——包括原生输入中按住、能跨聚焦移动继续跟踪的按键——因为被移除的键盘绝不能让远端的修饰键卡在按下状态。


宿主负责翻译这些事件。RDP 类宿主把 `code` 直接映射为扫描码并忽略字形。控制台通道（X11 keysym）的宿主优先使用 native 布局附加的字形——已经是上档、布局正确的字符——只在按钮布局（不带字形，按钮只是物理位置）才自行映射可打印 `code`。仅当字形恰好是一个可打印字符时才把它当文本：native 输入还会报告 `Dead`、`Unidentified`、`Process` 以及 `Enter` 这类多字符值，宿主不得翻译它们。native 布局会转发系统键盘报告的一切，包括固定研究之外的 code；宿主应忽略不认识的 code。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## 无障碍

- 整个键盘是一个有标签的 `group`（“Virtual keyboard”）；每个分区是其中另一个带标签的 `group`，每个分区的标题是带 `aria-expanded` 的 `<button>`。
- 按键都是带可访问名称的按钮：单字符键使用键帽字符，具名键使用本地化名称（`Escape`、`Page Up`、`Num Lock` 等）。
- 锁定式修饰键暴露 `aria-pressed`；被按住的键不暴露，因为按住不是切换。
- native 布局的隐藏输入是唯一会唤起系统键盘的目标；它在视觉上隐藏并移出 Tab 顺序（`tabindex="-1"`，仍可由唤起按钮以程序方式聚焦）。屏幕阅读器与键盘用户得到的是有标签的唤起按钮，而不是输入框本身。
- 诚实的限制：ergonomic 与 gaming 形态中没有死键、没有组合序列、也没有国际布局——键盘发送纯 DOM code，由远端自己的布局决定它们输出什么。

## 相关组件

- [RemoteInputDock](./remote-input-dock.md) —— 通常在弹出层中承载这个键盘的 Dock 栏。
- [VirtualMousePad](./virtual-mouse-pad.md) —— 同一远程控制表面的指针部分。
