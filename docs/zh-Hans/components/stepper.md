---
title: Stepper 步骤条
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper 步骤条

`Stepper` 是仅 Rust 一侧的步骤条：`total` 个由连接线串起的编号圆圈，每一步的状态由 `current` 推导——它之前的步骤读作已完成，落在 `current` 上的读作活动，其余仍待到来。它是一个计数而不是一份列表：这条步骤条自己不渲染任何标签、描述或按钮。

本页记录的是一处**旧件迁移面**。`Stepper` 在组件页面出现之前就落在 Rust crate 里，而 `packages/vue/src` 不提供 `HkStepper`——最接近的 Vue 组件是 `HkStepFlow`，它掌管完整的向导（一份步骤列表加上会动画的正文互换），而不是一条裸步骤条。`Stepper` 的形态请视为冻结；只需要一个进度指示的新表面应当自己画一行编号，或者需要向导时改用 Vue 的步骤流。

- 它已废弃的同胞 `Steps` 也在本页记录：它是一个薄薄的别名，把 `current`、`steps` 列表的长度和方向转发给 `Stepper`，其余一切丢弃；它记录在下面的「Steps，已废弃的别名」一节。
- `Steps` 是进度读数；每一步的内容由宿主自己的标记提供，通常是步骤条旁的一块 `Section` 或卡片。
- 带填充轨道的比值用 `ProgressBar`；单一步骤的状态若不是序列中的位置，应当放进 `Badge`。

## 导入

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Steps` 是普通函数 `Steps(StepsProps { … })`。在 `rsx!` 里每个 prop 都可以省略：`current` 默认 `0`，`total` 默认 `5`，`direction` 默认 `StepperDirection::Horizontal`，`class` 默认 `""`。`StepperProps` 在 prelude 里；`StepperDirection` 不在，所以要点名该枚举的宿主得从 `hikari_components` 取它——不过在 `rsx!` 里写的枚举值本身完全不需要导入。别名也适用同样的划分：`StepsProps` 在 prelude 里，`StepData` / `StepStatus` / `StepsDirection` 不在。

## 横向步骤条

默认方向把步骤摆成 flex 行；每一步带一个 `div.hk-step-number`，里面是它从 1 开始的序号，而除最后一步之外，每一步之后都画一条连接线。`current: 0` 加默认 `total` 时，第一个圆圈是活动，其余四个是待进行。

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## 当前步骤与状态命名

`current` 是 `total` 步中从零开始的索引。这个组件的类名与屏幕上的读法相反：在 `current` 之前的步骤得到 `hk-step-pending`，落在 `current` 上的得到 `hk-step-active`，在它之后的步骤得到 `hk-step-finished`。活动圆圈在两套构建里都被强调：构建器包的 `stepper.scss` 给它一个带描边的主色圆，编译出的样式注册表 `stepper.rs` 给它一个填充的主色圆。另外两种色调更安静，所以类名是唯一说明某个圆落在当前步骤哪一侧的东西。

等于或超过 `total` 的索引匹配不到任何步骤，所以五步里写 `current: 9` 的条看起来和 `current: 5` 一样——没有活动项，每个圆都处于之后状态；请在传入之前钳制这个值。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## 纵向步骤条与宿主类

`direction: StepperDirection::Vertical` 把步骤条切成列。每一步占一整行，连接线不再画在相邻两圆之间，而是作为定位线从上一个圆向下延伸。`class` 追加在组件自身类之后，所以宿主可以只改一个实例而不必分叉样式表；这里没有 `style` prop。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps，已废弃的别名

`Steps` 曾经是另一套独立的步骤条实现，有自己的逐步数据（`StepData`）、自己的方向枚举（`StepsDirection`）和自己的 `StepStatus`。它现在只是一个薄别名：它构建一个 `Stepper`，把 `current`、`total: steps.len()`、方向和 `class` 传过去，而**忽略基于计数的步骤条无法表达的一切**——每个条目的 `title`、`description`、`icon` 和 `status`，以及 `StepsProps` 自己的 `style` 与 `on_change`。因此用 `Steps` 画出的条与用该列表长度画出的 `Stepper` 是同一幅画；页面想要的标签应当放在步骤条旁边。

别名和它的两个类型都带 `#[deprecated]` 注记。`#[component]` 宏只重新发出函数签名，所以写在 `Steps` 自身上的注记永远到不了 rustc——使用者看到的警告来自已废弃的 `StepsProps` / `StepData` / `StepsDirection` 类型，而每次调用都得构建它们。源码里写下的移除条件是：一旦没有引用，这四项就去掉。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Stepper`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**属性** — `Steps`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 步骤条是一串普通 `div`：没有列表，没有分组角色，没有名字。屏幕阅读器把步骤序号当作散落的文字读出来（"1"、"2"……），不指明哪个是当前项，所以位置必须写在宿主自己的文字里——步骤条旁一行 "Step 2 of 5: Review" 这样的说明是可移植的修法。
- 步骤条里没有任何可聚焦或可点击的东西，所以它不给 Tab 顺序增加停靠点，也不提供用键盘到某一步的路径。步骤之间的切换是宿主的内容，也是宿主该操心的事。
- 状态只由 `hk-step-*` 类名和圆的色调承载；没有图标，也没有视觉隐藏的标签来区分已完成与待到来，所以颜色是唯一通道——请让配套文字明确说清，而不要依赖色调。
- `Steps` 渲染的正是 `Stepper` 渲染的那条步骤条，所以它继承上述每一点；它接受的逐步 `title` / `status` 从不会显示，因此也无法承载含义。

## 相关组件

- `HkStepFlow`——Vue 的向导：步骤列表加上在步骤间互换的正文。
- `ProgressBar`——只剩一条填充轨道就足以说明时，用它的比值读数。
- `Section`——通常把某一步的内容放在步骤条旁边的那块区域。
- [Layout](./layout.md)——步骤条在表单页顶时的旧页面框架。
