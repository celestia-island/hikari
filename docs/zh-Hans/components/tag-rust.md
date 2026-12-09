---
title: 标签（Rust 版）
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag 标签（Rust 版）

`Tag` 是Rust crate 原生组件（镜像之前的原件）：Rust crate 里最早的芯片，一个 `<span>`，类名来自调色板的 `TagClass` 工具类；开启 `closable` 时渲染一个内嵌 12px 关闭字形的裸 `<button>`。它让已有的 Rust 页面继续能构建；新代码应优先用 Vue 一侧的芯片 [HkTag](./tag.md)。

- 尽管同名，两者**互不镜像**。`HkTag` 是仅有 Vue 版本的组件，有自己的样式表，关闭按钮是标准的 16px 图标按钮；`Tag` 是这里的 Rust 组件，用 `hi-*` 派生类与一个自绘的关闭按钮。同一个名字在两种语言里指的是两个不同的组件。
- 迁移已有 Rust 页面、而它已经在渲染这种形状时用它；当那个页面长出 Vue 面之后，再切换到 Vue 芯片的语法。
- 永远不会被移除的静态标签用 [Badge](./badge.md)——同一套色调家族，但没有关闭入口。

## 导入

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

Rust 一侧是普通函数 `Tag(TagProps { … })`。在 `rsx!` 里，色调、关闭开关、类与样式都有默认值，且下面的示例在每枚芯片上都显式给出色调——组件自身的默认是 `TagVariant::Default`。

## 色调

六种色调：`Default`、`Primary`、`Success`、`Warning`、`Danger` 与 `Info`，映射到调色板的 `TagClass` 变体。类表还带上布局工具类——inline-flex、居中、小间距——所以芯片是一个单元素组合，宿主不必再补类。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## 前置字形与宿主类

芯片的内容就是默认插槽，所以字形只是另一个子节点——crate 自带的 `Icon` 以 12px 放在文字前。`class` 追加在组件自身类之后，`style` 落在同一个 `<span>` 上；两者都是宿主需要一次性底色或间距时、不必新造组件就能用的出口。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## 可关闭

`closable` 追加一个 `<button class="hk-tag-close hk-icon-button-16">`，里面是 crate 的 `MdiIcon::Close` 字形。字形自身不带尺寸：这是标准 16px 图标按钮档，盒子与字形都来自该族的尺寸阶梯（`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`，当前 12px），并随重设该变量的主题一起移动。该按钮没有文字也没有可访问名，而 `Tag` 没有提供能给它加名字的 prop——它渲染的关闭入口就是一枚裸字形按钮。按下时调用 `on_close`；芯片不会把自己移除，列表归宿主所有。

处理器在移进闭包之前先克隆，因为闭包是 `Fn`、而字段只在里面被借用——快照按不下这个按钮，所以示例只展示接线。

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Tag`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 注意事项

- 关闭字形由 crate 的 `Icon` 绘制，未标记 `aria-hidden`；它所在的那个按钮同样没有名字。实际上请把 × 当作仅供指针使用，并在周边给出通往同一动作的键盘路径。
- 芯片的类来自调色板的工具类构建器，而不是组件样式表，所以覆盖 `.hk-tag*` 规则的主题未必能像覆盖 Vue 芯片那样覆盖到它。
- `style` 原样写进 `<span>`，只在行内样式天然生效的地方压过类派生规则——需要改色的宿主写颜色属性，而不是写整条规则。
- 新表面优先用 Vue 芯片 [HkTag](./tag.md)：它自带标准图标按钮 ×、`closeLabel`，以及本组件没有的 `hk-tag-<size>` 档位。

## 无障碍

- 芯片是 `<span>`，不可聚焦；唯一可达的是关闭按钮，而它是真正的 `<button>`，Enter 与 Space 都能激活。
- 关闭按钮没有可访问名，会被朗读成无名按钮，屏幕阅读器用户分辨不出它属于哪一枚芯片；如果删除这件事重要，请在芯片之外提供入口。
- 色调只是视觉的——含义由文字承载。

## 相关组件

- [HkTag](./tag.md)——同名的 Vue 芯片；优先使用的写法，且与本组件不是镜像关系。
- [Badge](./badge.md)——静态的按色调编码标签。
- [HkCornerBadge](./corner-badge.md)——锚定在别的元素角落上的标记。
