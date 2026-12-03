---
title: Label 标签文本
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label 标签文本

`HkLabel` 是统一的标签 / 文字外壳：一个 `span.hk-label.hk-label-{size}`，凡是带标签位控件的文案都画进它里面——复选框行、单选框行、开关行，以及登录表单下面那行协议文字。纯文本走 `text`；更丰富的内容（协议里的链接、图标、混排强调）走默认插槽。两者落进同一个外壳，所以朴素的「记住登录」和带可点链接的协议读起来是同一个字号、同一种颜色。

- 字段**上方**的标题是字段自己的 `label` prop——见 [HkInput](./input.md)；`HkLabel` 是「已经有盒子」的那个控件的文字。
- 给整个面板内容命名的标题是 heading，不是这个外壳。
- 可关闭的芯片是 [Tag](./tag.md)；外壳不带关闭入口。

## 导入

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

Rust 形式是普通函数 `Label(LabelProps { … })`。与 Vue 一样，既没有 `text` 也没有插槽内容时它什么都不渲染；两者都有时插槽优先。

两种形态都在 crate 根与 prelude 里，示例直接使用库自带的 glob import，不需要额外的 import 行。

## 尺寸

三档，由 `hk-label-sm` / `hk-label-md` / `hk-label-lg` 承载：`sm` 是样式表里的 extra-small 档，`md`（默认）是基础档，`lg` 是 medium 档。尺寸只改字号——行高与墨色仍来自基础规则，所以同一行里混排不同尺寸时基线是齐的。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## 文本还是插槽

`text` 是纯文本通道：它被转义后写进外壳，所以翻译字符串或用户名字可以直接传进来，不需要做标记解析。默认插槽是丰富通道：链接、图标、若干段不同强调的文字——两种情况外壳的排版完全一样，这正是「只有一个标签组件」的意义。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

第二块里的链接是唯一被认可的内联富元素：样式表把锚点染成 primary 强调色，并在 hover 与 focus 时加下划线，所以协议链接不需要宿主 CSS 就看得出可点。Rust 一侧，只有插槽而没有 `text` 的块也走同一个「两者都没有」的判断——有内容时外壳照常渲染。

## 空状态

既没有 `text` 也没有插槽内容时组件**什么都不渲染**：Vue 的渲染函数返回 `null`，Rust 镜像返回空 vnode。这是有意为之——由父级条件填充（`v-if` 风格）的标签插槽不会留下空盒子、多余外边距，也不会留下一个会被布局数进去的无名 `<span>`。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

空字符串在两侧都算「没有」（Vue 判断 `!!props.text`，镜像判断 `!text.is_empty()`），所以 `text=""` 与完全不传 `text` 行为相同。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**属性** — `Label`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## 无障碍

- 外壳是 `<span>`：它不是 label 元素，也不可聚焦。它不会让旁边的复选框或开关变得可点，也**不**与旁边的控件建立关联。必须由文字命名的控件需要一个真正的 `<label>`（或者你自己的 `aria-labelledby` 指向这个外壳）把它包起来或放在旁边——设计系统的控件在各自组件里承担这层接线。
- 让可见文字就是控件的名字：屏幕阅读器按文档顺序读外壳里的文字，所以协议里的链接可达、会被念成链接，句子其余部分照常读成文本。
- 不要用这个外壳充当标题或区域标题：它没有 heading 角色，只用 label 拼出来的页面没有大纲。用真正的 heading，让排版跟着页面走。
- 尺寸只影响视觉；三档各自可读，所以 `sm` 的标签仍然是一个完整的名字——但在触摸面上，`sm` 的行会给它命名的控件更小的点按目标。`sm` 请配足够高的行高，而不是配一个小控件。

## 相关组件

- [HkInput](./input.md)——标题是真正 `<label>` 的字段，也是本外壳「不做」之事的对照。
- [HkIcon](./icon.md)——嵌在标签插槽里的字形。
- [HkKbd](./kbd.md)——同一行末尾的快捷键提示。
- [Tag](./tag.md)——给 token 用的芯片，而不是标签文字。
