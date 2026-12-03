---
title: InputWrapper 输入包装器
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper 输入包装器

`InputWrapper` 是迁移期的旧组件：一个带边框的字段外壳，把调用方自己的输入元素摆在左侧与右侧两组图标入口之间。它不持有值、标签或校验状态——它只画这个框、两侧的簇，以及跟随总线状态的高亮。这类旧组件是为已有页面保留的迁移表面；新代码请优先用 [Input](./input.md)，它的框、标签、提示、错误行与前后缀插槽用现行样式表覆盖同样的范围。

- 页面已经按这种方式组装字段、正在迁移时用它：包装器接受任意 `input` 元素，两侧可以放任意混合的图标按钮与纯图标。
- 今天要新建字段就用 [Input](./input.md)；数字字段用 [NumberInput](./number-input.md)，它自带同样的尾部步进列。
- 高亮是一套预设而不是状态机：`glow`、`glow_blur`、`glow_intensity` 与 `glow_color` 在渲染时就定死了。

## 导入

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

Rust 形式是一个普通函数 `InputWrapper(InputWrapperProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略的 prop 取默认值。下面的示例省略了本页刚展示过的导入。

## 尺寸与状态

`size` 决定框的档位（`InputWrapperSize::Small`、`Medium`——默认——与 `Large`），并顺带决定图标按钮的方框：24、32 与 40 像素。`disabled` 加上包装器的禁用标记、把它调暗，并禁用里面每一个图标按钮。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## 两侧的簇

`left` 与 `right` 是 `InputWrapperItem` 的列表。每一项是下列之一：

- `InputWrapperItem::icon(icon)`——纯图标展示，始终渲染成一个带默认高亮的禁用图标按钮。
- `InputWrapperItem::button(icon, on_click)`——可用的图标按钮；`button_with_color` 给它一种墨色，`button_disabled` 把它渲染成死端。
- `InputWrapperItem::custom(element)`——你自己的任意节点，比如文字前缀或徽标。

各项保持顺序，簇里有内容时才会渲染。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## 高亮

默认情况下框带宿主默认的高亮（`glow: true`）。把 `glow` 设成 `false` 就去掉它，只留素边框；否则由 `glow_blur`、`glow_intensity` 与 `glow_color` 选择预设。`class` 与 `style` 落在框本身，排在一组固定类名之后。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `InputWrapper`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## 注意事项

- 包装器是外壳不是字段：它不持有值、不发出变更、也不做校验。你的字段要显示的状态必须活在你作为 `input` 传进去的那个元素里。
- 每一项都渲染成图标按钮，`icon` 项也不例外；后者始终禁用，所以读起来只是展示用的图标。
- `disabled` 会向下传播：包装器给自己加标记，并禁用它渲染的每个图标按钮；传进去的 `input` 元素由你自己禁用。
- `custom` 项原样插入，不参与包装器的按钮语义与尺寸规则。
- 示例传入的是自己写的无样式 `<input>`：包装器不会给你递进去的元素加样式。

## 无障碍

- 包装器不添加任何语义；字段的无障碍名称必须来自你传入的元素，或来自包装器之外的标签。
- 图标按钮需要有名称：这个表面渲染的图标按钮没有 `aria-label`，所以依赖屏幕阅读器的宿主应把动作放进带显式标签的 `custom` 项，或者改用 [Input](./input.md) 的前后缀插槽。
- `icon` 项是禁用按钮——它们是带按钮角色的装饰，所以不要让它们承载语义：真正不可交互的图标用 `custom` 元素更好。
- 包装器上的 `disabled` 只把框调暗并抵达图标按钮；传进来的 `input` 保持自己的启用状态，除非你禁用它。

## 相关组件

- [Input](./input.md)——现行的文本字段：框、标签、提示、错误行与前后缀插槽。
- [NumberInput](./number-input.md)——带尾部步进列的数字字段。
- [SearchInput](./search-input.md)——裸搜索字段。
