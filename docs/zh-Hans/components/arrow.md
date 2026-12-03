---
title: Arrow 箭头
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow 箭头

`Arrow` 是仅 Rust 一侧的方向指示器：一个字形——MDI 的箭头记号——装在一个被方向 class 旋转的 span 里，所以「收起」的箭头、「展开」的箭头和「前往」的记号是同一个组件在四个 `transform` 取值下的样子。它不带状态、不带事件；它是那个字形，不是展开控件本身。

本页记录的是一处**旧件迁移面（legacy migration surface）**。`Arrow` 属于在组件文档体系出现之前就落在 Rust crate 里的那一批组件，设计系统中并没有它的 Vue 对应物——`packages/vue/src` 里没有 `HkArrow`，Vue barrel 也就不导出任何同名项，其他页面所描述的共享样式镜像在这里没有对应物。把它写进文档，是为了让 Rust 宿主可以继续使用它，也让将来的替代者有一份明确的契约可以迁移；请把它的形态视为冻结，而不是新指示器 UI 的家族范式。

- 最接近的替代是宿主自己旋转的图标字形：用 `Icon` 画 `MdiIcon::ArrowRight`（或 `MdiIcon::ChevronRight`），外层包一个 `style` 里带旋转的容器。
- 四个方向画的是同一个箭头字形：`Direction` 从不更换字形，只更换套在外层 span 上的旋转——`Right` 是 `0deg`，`Down` 是 `90deg`，`Up` 是 `-90deg`，`Left` 是 `180deg`。所以在旧件里，箭头记号与箭头状字形不是两种外观。
- 展开 / 收起树节点的那种折叠箭头属于那棵树，不属于这个原子：它没有展开状态，也没有点击处理。

## 导入

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow` 是普通函数 `Arrow(ArrowProps { … })`；在 `rsx!` 里元素写法是 `Arrow { … }`，每个 prop 都可以省略。它没有子节点：作为子节点传入的内容不会被渲染。

## 方向

`direction` 取 `Right`（默认）、`Down`、`Up`、`Left` 之一，由一个旋转 class 落在外层 span 上。基础字形指向右，所以 `Right` 是不旋转的那一种，另外三个是同一字形分别转了四分之一圈、负四分之一圈和半圈。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## 尺寸

`size` 是 `u32`，默认 `16`。只有 `14`、`16`、`20` 三个值有独立的尺寸 class；**别的数字仍然会改变字形大小**（图标按该像素数绘制），但外层 span 拿不到宽高 class，于是它占的盒子会和记号本身对不上。尽量只传这三档，必须传别的值时请检查布局。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## 装饰性与应急出口

这个记号是装饰，样式表正好为这种情形准备了工具类：`hk-hidden` 设置 `display: none`，宿主用它把箭头藏起来而不必卸载整块。`class` 追加在组件自带的方向与尺寸 class 之后，所以同特异性的宿主规则可以覆盖旋转。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Arrow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 记号是装饰性的：字形是 span 里的一个图标，而组件不设置 `aria-hidden`、不设置 `role`、也不提供名称。当箭头是唯一说明「接下来会发生什么」的东西（折叠箭头、「下一步」提示）时，请把含义写进旁边的文字，或者把箭头藏起来并给控件本身加标签。
- span 不可交互也不可聚焦，所以它不增加 Tab 停靠点，也不是点击目标；负责切换的控件是宿主的按钮，箭头只是它的装饰。
- 旋转是 CSS `transform`。样式表里没有为它写 transition（原本写好的那条被刻意注释掉了，免得围绕记号的 glow 效果把它带动起来），所以方向切换是瞬时的——`prefers-reduced-motion` 下没有需要额外照顾的动效。
- 尺寸直接传给字形，远小于 `14` 的 `size` 会把记号缩到任何舒适目标以下；如果箭头承载信息，请保持在三个具名档位之一。

## 相关组件

- [HkQuote](./quote.md) —— 引用文字块；它的强调竖线是系统里另一种行内方向标记。
- [Typography](./typography.md) —— 文本原子，用于箭头与一行正文并排的场景。
- [HkKbd](./kbd.md) —— 键帽原子，用于和箭头配对的快捷键。
