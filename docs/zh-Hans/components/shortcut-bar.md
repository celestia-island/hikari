---
title: 快捷键栏
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` 是远程会话中位于屏幕键盘上方的快捷键按钮条：一行可横向滚动的动作按钮，每个按钮显示一个标签和可选的 `HkKbd` 组合键。它不持有键盘状态，也不持有传输——按下按钮会发出 `action(item)`，由宿主把该项映射为按键序列或它命名的任何动作。

- 用于宿主在远程键盘上方的常用组合键条（“空格 / Ctrl+f / 方向键”行）：按一次，执行一个宿主动作。
- 按钮是**动作**按钮，不是筛选或切换 chip：没有任何按钮会保持选中。需要从一组值中挑选或切换筛选时，请用 [Tabs](./tabs.md) 或 [PillToggleGroup](./pill-toggle-group.md)。
- 该组件**仅 Vue 版**——没有 Rust 镜像。

## 导入

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar` 接收 `items`（必填）、`ariaLabel`（必填）和 `disabled`（默认 `false`），并发出 `action(item)`。

## 实际示例

按钮条会上报被按下的项，快捷键的含义留给宿主决定。这里的处理器只记录收到的标签与组合键。

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

禁用的项或禁用的按钮条都不会发出事件；示例保持 **Undo** 禁用，而其余三个按钮保持可用。

## 布局与行为

按钮条把按钮排成一行不换行的横向可滚动条；当整条比轨道更宽时横向滚动，滚动条隐藏，横向过度滚动被限制在内部。每个按钮都是 `flex: none`，因此长条会滚动而不会挤压标签。每一项渲染可选的装饰性图标、标签，以及在设置 `chord` 时的 `HkKbd` 键帽序列。

按钮条上的 `disabled` 会禁用所有按钮，而单项的 `disabled` 只停用该项。两种状态都会透传到原生 `disabled` 属性，且都不会发出 `action`。`icon` 字段接受组件或 Vue VNode，并始终以 `aria-hidden` 渲染。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## 无障碍

- 根节点是 `role="group"`，由必填的 `ariaLabel` 命名；该字符串由宿主本地化。
- 每一项都是原生 `<button type="button">`，以标签作为无障碍名称，因此 Tab 顺序、焦点和 Enter/空格激活都来自平台。
- 组合键通过 `HkKbd` 渲染，按契约其为 `aria-hidden`；需要被读屏播报的快捷键应放入项标签或宿主自己的描述。
- 按钮条从不暴露 `aria-pressed` 或选中状态：它的项是动作而非开关。禁用项使用原生 `disabled` 属性。

## 相关组件

- [VirtualKeyboard](./virtual-keyboard.md) — 该条通常位于其上的屏幕键盘。
- [RemoteInputDock](./remote-input-dock.md) — 承载键盘面板的 dock 栏。
- [ActionTileGrid](./action-tile-grid.md) — 用于一次性远程命令的动作磁贴网格。
