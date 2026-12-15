---
title: 光晕
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow 光晕

`Glow` 是 Rust crate 的聚光包装：一个 `div.hk-glow-wrapper`，在子节点背后与四周画一圈径向聚光，跟随自身内部的指针，并在悬停、按下与聚焦时提高强度。在浏览器里它由一套按目标驱动的交互状态机驱动；在浏览器之外，它只渲染包装，别的什么都不画。

本页记录的是一个 **Rust crate 原生组件（镜像之前的原件）**。`Glow` 在组件页面存在之前就已落在 Rust crate 里，今天仍被活组件内部组合：活的 `Menu` 用它包住条目与子菜单标题，活的 `Sidebar` 用它画分区与条目的头部。设计系统没有它的 Vue 孪生体——`packages/vue/src` 不发布 `HkGlow`，所以 Vue 的 barrel 里没有任何东西导出它，这一层其他页面所描述的共享样式表镜像在这里也没有对应物。记录它，是为了让这些调用方与已经在用它包住按钮和输入框的 Rust 宿主继续工作；请把它的形态当作已冻结，新表面也不要把它当成新强调的家族范式。

- 新工作请用直接掌管状态与颜色的组件来表达强调：一个 `Button` 变体、一个 `Badge`、一条 `Card` 边框。跟随指针的光晕是**叠在**一个控件之上的装饰，那个控件本身必须在没有它时就读得出来。
- 包装不是按钮：它包住一个按钮。键盘与指针语义仍然完全属于子节点，而本组件在悬停时添加的视觉反馈，除了下面那个聚焦状态之外，自己没有键盘等价物。
- 自己跑起来的光晕（一个「实时」或「注意」标记）才是 `preset` 的用途；一个从不动画的静态强调，根本不需要这个组件。

## 导入

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow` 是普通函数 `Glow(GlowProps { … })`；在 `rsx!` 里每个 prop 都可以省略——`blur` 默认 `GlowBlur::Medium`、`color` 默认 `GlowColor::Ghost`、`intensity` 默认 `GlowIntensity::Soft`、`preset` 默认 `GlowPreset::None`、`transition_duration` 默认 `"100"`、`class` 默认 `""`。`GlowProps` 在 prelude 里；四个枚举不在，但在 `rsx!` 里写出的枚举值根本不需要导入。

crate 还为旧代码把本组件以三个别名重新导出：`Acrylic`（组件本身）、`AcrylicBlur`（`GlowBlur`）与 `AcrylicMode`（`GlowColor`）。它们是同一批条目，所以一页上可能看到两种拼写。

## 模糊、颜色与强度

三个类轴加一个内联颜色：

- `blur`——`None` / `Light` / `Medium` / `Heavy`，写作 `hk-glow-blur-none` … `hk-glow-blur-heavy`。`glow.scss` 里没有任何规则命中这四个类，所以它们目前不画任何东西；那种扩散感来自 intensity 类。
- `intensity`——`Dim` / `Soft` / `Bright`，写作 `hk-glow-dim` / `-soft` / `-bright`；它们设定基础不透明度与聚光扩散度（`0.15` / `0.30` / `0.50`，扩散度 `2.4` / `1.6` / `1.3`）。
- `color`——聚光的墨色，解析成一个自定义属性，以 CSS 变量引用的形式给出（`--hi-glow-button-primary` 等；`Ghost` 回退到 `--hi-ghost-glow`）。这个值由样式表作为 `--hi-glow-color` 消费，且**只**存在于浏览器构建里。

`block` 把包装从 inline-flex 形态切成 `hk-glow-wrapper-block`（一个全宽列，用于卡片与面板），`class` 以原始形式追加在调色板类之后，`transition_duration` 是原样渲染的字符串。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

这三个快照只在它们的类列表上不同；聚光本身在它们里全都看不见。包装通过一个 `::before` 伪元素画它的光晕，该元素的不透明度是 `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))`，而**样式表里没有任何规则给 `--glow-intensity-scale` 一个非零默认值**——包装声明的是 `0`，只有交互代码（或带着自己关键帧的 preset 类）才会把它抬起来。颜色、模糊与强度类都在这一帧里，但在有什么东西动起来之前，什么都不亮：在没有任何交互的无头 Chrome 里渲染，上面三个包装各显示一颗光秃秃的按钮（`Save`、`Publish`、`Delete`），一点聚光都没有。

## 仅浏览器的那一半：指针跟踪与预设

包装的渲染因构建而异。在浏览器里（`wasm32`）它写出初始内联样式——`--glow-x: 50%`、`--glow-y: 50%`、颜色、`--glow-intensity-scale: 0`、`--glow-spread-scale: 1.0`——并挂上五个鼠标处理器，把聚光移到指针位置并驱动强度：进入时 `0.5`、按下时 `1.0`、离开时 `0`，释放时从交互状态恢复。在其他任何目标上（服务端渲染、原生外壳、文档快照），它只渲染光秃秃的 `div.hk-glow-wrapper`，没有内联样式，也没有处理器。

`active_intensity` 声明在 props 结构体上，却**从未被组件读取**——状态机逐状态的目标值在浏览器构建里是写死的。需要不同活动强度的宿主，今天没有 prop 可用。

`preset` 以包装上的一个类添加一段连续动画：

- `Pulse`——在 `0.5` 与 `1.0` 强度之间 2 秒一次的心跳；
- `Breathe`——在 `0.3` 与 `1.0` 之间 4 秒一次的缓慢变化；
- `Shimmer`——一个 3 秒的光点在元素周围游走。

三者**在指针位于元素之上时全部暂停**（包装上的 `:has(:hover)` / `:has(:active)`），所以预设永远不会跟指针驱动的强度打架。`GlowPreset::None` 是默认值，根本不写类。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

预设类在类列表里（`pulse` / `shimmer`，由组件原始写出），关键帧在样式表里，所以这一帧静止就是动画冻结在它的第一帧——那个 `0%` 关键帧，此时 `pulse` 停在半强度、`breathe` 停在不到三分之一。这就是快照诚实的画面：类与关键帧都在，而关键帧之间的扫过不在其中。

## 为什么它保持 crate 原生，以及该改用什么

保持 crate 原生意味着什么，一张清单：

- **视觉被劈在一条仅 wasm 的代码路径上。** 聚光的颜色（一个内联的 `--hi-glow-color`）、它的指针位置与它的强度，全都由 `wasm32` 构建写出。其他任何目标只渲染包装的类列表，别的什么都不画，所以服务端渲染的页面、原生嵌入或文档快照得到的只是效果的壳，而不是效果本身。任何替代品都必须把强调留在 CSS 里。
- **状态是子节点的，不是包装的。** 强度由包装上的鼠标事件驱动。样式表曾经在光晕包装内部绕开子节点——移除按钮悬停时的 `translateY` 以及它的 `focus-visible` / `active` 盒阴影——但那些规则指向的是 `.hk-button`，这个前缀按钮早已不再发射（活的是 `hk-btn`），因此从未命中，已被删除。靠中和子节点自身反馈来实现的强调，应当放进子节点自己的变体里。
- **`transition_duration` 没有 CSS 对应物。** 它被携带在 props 结构体上，但样式表里没有任何东西消费它——样式表的过渡固定为 `100ms`；传一个更长值的宿主，得到的仍然是 `100ms`。
- **永久性的强调**用 `Button` 变体或卡片自己的表面。**实时标记**（一次进行中的同步、一个已连上的套接字）用状态组件自己的脉动圆点，而不是控件周围的一圈光晕，这样状态也在 DOM 里，辅助技术也能读到。

<!-- api:start -->
## API

### Rust

**属性** — `Glow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## 无障碍

- 光晕**只是装饰，仅此而已**：`::before` 带 `pointer-events: none`，没有文字、没有角色、没有状态属性、没有 `aria-*`。什么都不播报，也没有任何东西依赖它——看不见聚光的读者不会丢失任何信息。
- 焦点由**子节点**处理，不由包装处理：样式表从未压制过子按钮的 `focus-visible` 盒阴影——那条规则指向已退役的 `.hk-button` 前缀，从未命中——所以按钮保留自己的聚焦环。请核对你所包装的任何控件的焦点可见性；一条被光晕自己的 `overflow: visible` 恰好盖住的 `focus-visible` 轮廓，是实实在在的回归。
- 悬停与按下提高强度，而两者都没有键盘等价物——这套交互从构造上就只能指针操作。永远不要把「悬停在光晕上」做成揭示信息的唯一方式。
- 预设持续动画，且只在悬停 / 按下时暂停：**样式表里没有针对这些预设的 `prefers-reduced-motion` 规则**。在减少动效的环境里发布 `Pulse` / `Breathe` / `Shimmer` 的宿主，必须自己压制那个类。
- 三个预设都是围绕一个控件的包装上的持续动画；屏幕阅读器用户不受影响，但前庭敏感的读者会受影响，这正是上面那个退出选项重要的原因。

## 相关组件

- [Crossfade](./crossfade.md)——有 Rust 镜像的透明度交替，用于类似光晕的淡变其实是在交换内容的时候。
- [PaneHolder](./pane-holder.md)——一个实例持久存在的容器上，有镜像的显现动画。
- [ListTransition](./list-transition.md)——有镜像的列表编排，面向行而不是一个被高亮的控件。
