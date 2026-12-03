---
title: NumberSteppers 数字步进器
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers 数字步进器

`NumberSteppers` 是 hikari 数字字段在尾部渲染的两键步进列：上箭头与下箭头叠成一列，尺寸与字段一致。它无状态——值由宿主掌管——唯一的输出是一次步进意图。

- 自己组装数字字段时挂上它，就能得到 crate 自家数字字段所用的同款入口。
- 两个按钮都不进 Tab 顺序（`tabindex="-1"`）：键盘用户走字段原生的方向键，这一列是给指针用的。
- 该组件的 Vue 源文件未包含在包 barrel 的公开导出中，因此本页只记录 Rust 形式。

## 导入

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形式是一个普通函数 `NumberSteppers(NumberSteppersProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略的 prop 取默认值。

## 尺寸

`size` 作为修饰类挂在栈根上，与数字字段自己的档位对应：`NumberInputSize::Small`、`Medium`（默认）与 `Large`。箭头始终按 14px 绘制；按钮的方框由样式表按档位决定。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## 边界

`can_up` 与 `can_down`（都默认为 `true`）说明某个方向是否还有余量。边界关闭的方向会把按钮渲染成禁用，按下它不发出任何东西；列上的 `disabled` 则让两个都变灰。每个方向只读属于自己的边界。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## 步进与按住节奏

`on_step` 每点击一次就以一个 `NumberStepperDirection`——`Up` 或 `Down`——触发一次。按住超过 300 ms 的起手延迟后，这一列每 50 ms 重复一次；进入重复阶段的按住会吞掉松开时的那次点击，因此按住一段与它跳过的次数相等，不会多一步。按住过程中某方向的边界一旦关闭，这次按住立刻结束。只有主键会起手按住，指针离开按钮也会取消。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `NumberSteppers`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## 注意事项

- 这一列是受控的：它从不持有值，也从不钳制值。由宿主保存数值、判断某个方向是否还有余量（`can_up` / `can_down` 就是这件事），然后重新渲染。
- 两个按钮在 Rust 镜像里自带名称（`aria-label="Increase"` / `"Decrease"`），图标本身保持 `aria-hidden`。这是对 Vue 形态的文档化改进：Vue 的两个按钮没有名称（lucide svg 是 `aria-hidden`），读屏器在那里会播报两个无名按钮。
- 同一时刻只有一次按住，因为指针一次只按一个按钮；而决定「还按不按得动」的边界闸门每一帧都会由最近渲染的那一列重新发布，所以页面上有多列步进器时，闸门是整页共享的——但每一步的发出去处由按下时捕获，路由仍然正确。
- 没有定时器能力的宿主只会得不到重复节奏——单次点击仍然走一步，所以入口退化成只能点击，而不会卡住。
- 值随时可能被外部改变，所以边界必须由宿主每次渲染时重新给出：一列停在某一端时，对应的箭头只有在下一次渲染把 `can_up` / `can_down` 翻掉之后才会禁用。
- 该组件的 Vue 源文件未包含在包 barrel 的公开导出中，所以本页没有 Vue 页签。

## 无障碍

- 按钮是 `<button type="button">` 并带显式无障碍名称，屏幕阅读器读出的是用途，而不是两个无名按钮。
- 两个按钮都带 `tabindex="-1"`：键盘路径是字段自己的上下方向键，每个宿主都让它保持真正的数字语义。
- 某个方向到达边界时渲染原生 `disabled` 属性，辅助技术因此能读到这个死端，而不是让按下被悄悄丢弃。

## 相关组件

- [NumberInput](./number-input.md)——带框的数字字段，步进列已经挂好。
- [Input](./input.md)——通用文本字段以及数字模式。
- [PasswordSurface](./password-surface.md)——另一个带尾部动作的字段表面。
