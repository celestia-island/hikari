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
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` 接收五个 prop、两个事件，并暴露一个方法：

- `layout`（`"native"`、`"virtual"` 或 `"gaming"`，默认 `"native"`）选择键盘形态；
- `disabled`（默认 `false`）静音所有按键；
- `key` 以 DOM `code` 名称报告 `(code: string, down: boolean)`——`KeyW`、`ShiftLeft`、`Digit1`、`Numpad7` 等。
- `native` 布局会附加第三个参数——隐藏输入框上报的 `KeyboardEvent.key`：系统软键盘的 Shift/Caps 与所有非美式布局都只体现在 `key` 里，从不在 `code` 里；因此把可打印文本翻译出去的宿主（X11 keysym 车道、文本框）必须优先用它，并在按钮布局回退到 `code`（按钮布局只发两个参数）。
- `openSystemKeyboard()`（通过组件 ref 暴露）会聚焦隐藏的 `<input>`，并在 Virtual Keyboard API 存在时调用 `navigator.virtualKeyboard.show()`。`disabled` 时为空操作。组件本身不绘制唤起按钮：宿主在自己的底栏渲染触发按钮（`HkIconButton` 是标准控件），并在 `layout` 为 `native` 时调用此方法。

还有三个 prop 与一个事件配置平台与组合键输入：`platform` 选择修饰键键帽名称，`chordMode` 选择修饰键是锁存还是按住，`zones` 控制哪些附加键区打开（v-model:zones），`update:zones` 在键区切换时上报下一个键区列表。下文各节说明确切行为；原有 prop 与事件保持原义。

## 三种布局

**native** 只有一个视觉隐藏的 `<input>`——移动浏览器在显示系统键盘前都需要它。宿主自己的底栏按钮调用 `openSystemKeyboard()` 聚焦它。输入到该 input 的按键和其他按键一样通过 `key` 上报，所以无论哪种布局宿主都只消费一条事件流。

**virtual** 是标准的 ANSI 风格屏幕键盘。五条基础行（数字行、QWERTY 行、主行、Shift 行、底行）始终可见并遵循实体键盘排布；额外区域——功能键行（`Esc` + `F1`–`F12`）、导航键区（`Ins`/`Home`/`PgUp`、`Del`/`End`/`PgDn` 与方向键）和数字小键盘——由带标准 tooltip 的 `HkIconButtonGroup` 图标按钮组切换，默认关闭。功能键行渲染在基础行之上；导航键区和数字小键盘渲染在基础行之下，弹层够宽时并排、窄时上下堆叠。每一行和每个区块都是可收缩的 flex/grid 轨道，所以键盘能适配手机宽度的弹层而不会横向滚动。修饰键（`Shift`/`Ctrl`/`Alt`/`Meta`；`Caps Lock` 仍是一次性点按）遵循按住/锁存状态机：`pointerdown` 立即发出 `down` 并捕获指针（手指滑出按键也不会丢失按住）；`pointerup`/`pointercancel` 结束它；按住修饰键时点按另一键构成**组合键**，其它键的 `down`/`up` 跟在已发出的修饰键 `down` 之后，修饰键自己的 `up` 在其指针释放时发出且不会锁存；没有其它按键的短点按会**锁存**修饰键（`aria-pressed="true"`、`data-latched`），直到下一个非修饰键完成——该键的 `up` 先发出，随后所有已锁存修饰键按锁存逆序释放；再次点按同一修饰键解除锁存；`pointercancel` 和丢失捕获会取消按住且不锁存。

**gaming** 是游戏需要的按键板：左手下的 WASD、拇指下的宽空格、旁边的 Shift 与 Ctrl，以及上方的数字 1–6。它的修饰键在按住时**保持**，而不是锁存，因为游戏消费的是按住的 shift——松开按键即松开修饰键。 gaming 布局仅为兼容而保留。

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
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

每个键都是真正的 `<button>`：可聚焦、有按键自己的可访问名称，键盘用户也能激活。每个键显示实体键帽上的标识（`Shift`、`Ctrl`、`Esc`、`Space` 等），可访问名称则使用本地化键名。瞬时键（字母、数字、空格、方向键）在 `pointerdown` 按下、在 `pointerup`、`pointercancel` 和丢失指针捕获时释放；按下时会捕获指针，因此手指滑出按键仍保持按住直到释放。按住同一键时的重复按下不会重复上报——down/up 始终配对。

修饰键在该状态机生效时遵循 `virtual` 中的按住/锁存状态机：在锁存状态机下（`virtual` 布局的默认行为，或 `chordMode=true`），短点按锁存；按住它以与下一键构成组合键；再次点按解除锁存；下一个完成的非修饰键在该键 `up` 之后释放所有锁存；`chordMode=false` 时修饰键只按住而从不锁存。`aria-pressed` 表示锁存状态，便于辅助技术将锁存修饰键读作开关；按住中的修饰键不是开关，不会暴露该属性。

`disabled` 会静音整个键盘：所有按键被拒绝，组件不发出任何 `key` 事件，区域切换仍然可用——切换绝不发出 `key`，但会发出携带下一个列表的 `update:zones`（无论受控还是非受控模式，甚至在 `disabled` 期间）。打开 `disabled`、改变 `layout` 或卸载组件都会释放所有按住或锁存的状态——包括原生输入框中通过焦点移动追踪的按键——因为被移除的键盘绝不能让远端修饰键卡住。切换布局还会关闭额外区域：非受控列表静默重置为空，受控宿主会收到携带空列表的 `update:zones`。


宿主负责翻译这些事件。RDP 类宿主把 `code` 直接映射为扫描码并忽略字形。控制台通道（X11 keysym）的宿主优先使用 native 布局附加的字形——已经是上档、布局正确的字符——只在按钮布局（不带字形，按钮只是物理位置）才自行映射可打印 `code`。仅当字形恰好是一个可打印字符时才把它当文本：native 输入还会报告 `Dead`、`Unidentified`、`Process` 以及 `Enter` 这类多字符值，宿主不得翻译它们。native 布局会转发系统键盘报告的一切，包括固定研究之外的 code；宿主应忽略不认识的 code。

## 平台修饰键

`platform` 只改变修饰键键帽及其可访问名称："windows"（默认）显示 Ctrl / Alt / Win，"macos" 显示 Control / Option / Command，"linux" 显示 Ctrl / Alt / Super。发出的 DOM `code` 在所有平台上完全相同——ControlLeft、AltLeft、MetaLeft 等——所以宿主的按键映射永远不依赖所选平台。

## 组合键模式与键区

`chordMode` 选择修饰键状态机：未设置时保持布局默认（virtual 布局锁存、gaming 布局按住），`true` 让任意布局中的修饰键短按为组合键输入而锁存，`false` 让修饰键始终为按住语义——按下发 down、释放发 up，不锁存也不暴露 `aria-pressed`。在按住期间改变 `chordMode` 会像切换布局一样释放键盘当前持有的一切。

`zones` 把额外键区列表变成受控的 `v-model:zones` 值：宿主传入已打开的键区名称——`function`、`navigation` 与 `numpad`——并在工具栏变化时收到携带下一个列表的 `update:zones`。未设置 `zones` 时由组件自己持有列表并从全部关闭开始，因此现有宿主无需改动。切换 `layout` 会关闭额外键区：非受控列表重置为空且不发出 `update:zones`，受控宿主会收到携带空列表的 `update:zones`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## 无障碍

- 整个键盘是一个带标签的 `group`（"Virtual keyboard"）；额外区域是带标签的 `group`，区域切换组是 `HkIconButtonGroup`（multiple 模式），其图标按钮带有标准 tooltip 和 `aria-pressed`。
- 按键都是带可访问名称的按钮：单字符键使用键帽字符，具名键使用本地化名称（`Escape`、`Page Up`、`Num Lock` 等）。
- 锁存的修饰键暴露 `aria-pressed`；按住的按键或按住的修饰键不会暴露它，因为按住不是开关。
- native 布局的隐藏输入框是唤起系统键盘的唯一目标；它视觉隐藏且不在 Tab 顺序中（`tabindex="-1"`，仍可通过 `openSystemKeyboard()` 编程聚焦）。宿主自己的底栏按钮是可见控件；组件本身不渲染按钮。
- 诚实的限制：virtual 与 gaming 形态中没有死键、没有组合序列、也没有国际布局——键盘发送纯 DOM code，由远端自己的布局决定它们输出什么。

## 相关组件

- [RemoteInputDock](./remote-input-dock.md) —— 通常在弹出层中承载这个键盘的 Dock 栏。
- [VirtualMousePad](./virtual-mouse-pad.md) —— 同一远程控制表面的指针部分。
