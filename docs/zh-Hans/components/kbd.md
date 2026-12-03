---
title: Kbd 键盘按键
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd 键盘按键

`HkKbd` 渲染一个键盘快捷键：字符串 `Ctrl+K` 变成一个 `<kbd>`，里面每个按键一个 `<span>`，相邻之间是 `+` 分隔符，于是宿主可以分别给键帽和分隔符上样式。它是库里**唯一不带样式表**的组件——`.hk-kbd`、`.hk-kbd-{size}`、`.hk-kbd-sep`、`.hk-kbd-key` 都是语义钩子，外观（边框、圆角、底色、键帽阴影）归宿主。

- 命令行末尾的快捷键提示就是这个组件；那一行本身是导航 chrome，不是排版组件。
- 用单个字形代替某个按键的是 [HkIcon](./icon.md)，与本组件同样采用「不进无障碍树」的可见性模型。
- 命名 token 而不是按键的芯片是 [Tag](./tag.md)。

## 导入

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式是普通函数 `Kbd(KbdProps { … })`，渲染出同一棵树：`kbd.hk-kbd.hk-kbd-{size}` 带 `aria-hidden="true"`，每个按键一个 span，除第一个外每个按键前是 `span.hk-kbd-sep`，每个按键本身是 `span.hk-kbd-key`。与 Vue 一样它带的是空样式表，所以两侧都需要宿主的 CSS 才能有键帽外观。

两种形态都在 crate 根与 prelude 里，示例直接使用库自带的 glob import，不需要额外的 import 行。

## 尺寸

两档：`sm` 与 `md`（默认）。它们只是类名——`HkKbd` 没有样式表可挂尺寸，所以 `hk-kbd-sm` 与 `hk-kbd-md` 就是宿主写自己尺寸规则的两个钩子。

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## 拆分与分隔符

`keys` 按 `+` 拆分，每一段都会被 trim，所以 `"Ctrl+K"` 与 `"Ctrl + K"` 渲染结果完全相同（两个按键），而 `"Ctrl+Shift+K"` 是三个。空段会被保留：`"A++B"` 会在 `A` 与 `B` 之间渲染一个空键帽——快捷键字符串里多写的一个 `+` 是看得见的，而不是被静默吞掉。分隔符由组件绘制（`+`，在 `span.hk-kbd-sep` 里），永远不要写进 `keys`。

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

前两个块字节不同却渲染同一棵树——正是 trim 让来自配置文件或翻译目录的快捷键字符串可以原样传进来。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**属性** — `Kbd`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## 无障碍

- 整个 `<kbd>` 带 `aria-hidden="true"`。快捷键被当作**视觉**提示，它重复的是周围界面已经说过的事：一行无障碍名是命令本身的菜单项，或者正文里点明手势的提示气泡。不要指望 `HkKbd` 去念任何东西。
- 因为它对辅助技术是隐藏的，把某个必需按键的**唯一**说明放在这里就是错的。如果键盘操作是完成某件事的唯一途径，请用文字（或控件的可访问描述）说出来，而不是只在键帽里写。
- 里面没有可聚焦的东西：按键是 span，组件也不接受处理器。需要可操作的「请按这个键」是一个按钮，它的标签可以顺带提到快捷键。
- trim 是渲染上的便利，不是归一化：请把 `keys` 保持成一种规范顺序（`Ctrl+Shift+K`，修饰键在前），否则同一个手势的两种写法会在两个界面上长得不一样。

## 相关组件

- [HkIcon](./icon.md)——单个字形，同样对 `aria-hidden` 友好，同样默认无样式。
- [Label](./label.md)——快捷键所在那一行共用的文字外壳。
- [Tag](./tag.md)——给 token、过滤器或主题关键词用的芯片，而不是按键。
