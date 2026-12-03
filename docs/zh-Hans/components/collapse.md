---
title: Collapse 折叠面板
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  rust: Collapse
---

# Collapse 折叠面板

`Collapse` 是一个旧件的迁移表面：仅 Rust 的披露控件，把一块宿主内容折起来藏在可点击的标题后面。一次调用渲染出 `div.hk-collapse` → 一个 `div.hk-collapse-header`（一个文字折叠箭头和一个标题插槽）→ 一个 `div.hk-collapse-content`，后者的 `max-height` 与 `opacity` 在 `0` 与 `1000px` / `0` 与 `1` 之间做动画。`packages/vue/src` 里没有叫这个名字的东西。

- **内容会出现两次。** `children` 元素被渲染在标题**和**主体两处——源码就是这么做的，这也是不要在这个组件上构建新界面的主要原因。用之前请先读下面的「同一份 children，渲染两遍」。
- 新界面请用 [JsonTree](./json-tree.md) 自己的折叠（JSON 载荷）、[TreeNode](./tree-node.md) 的打开行，或宿主里一个普通的 `v-if` / `if`；Vue 库则用宿主自己写的 `<Transition>` 来折叠。
- 一个面板里的一串可折叠分组，在这里是宿主模式而不是组件：这里只有一个分组，没有手风琴协同、没有图标，也没有 `aria-expanded`。

## 导入

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode
```

`Collapse` 是一个普通函数，`Collapse(CollapseProps { … })`。除 `children` 之外每个 prop 都有默认值，所以在 `rsx!` 里 children 是唯一必须传的东西：`expanded` 默认 `false`，`duration` 默认 `200`（毫秒），`animated` 默认 `true`，`class` 默认 `""`，`on_expand` 默认 `None`。`CollapseProps` 在 prelude 里；`CollapseComponent`（样式表句柄）不在，而页面几乎永远用不到它。

## 标题、折叠箭头与打开标记

标题是一个 `div`，带一段写死的行内样式让它看起来可点击（`cursor: pointer`、flex 行、8px 间距），并带一个 `onclick`，它翻转内部的打开信号，然后通过 `on_expand: Option<EventHandler<bool>>` 上报**新**值。折叠箭头是 `span.hk-collapse-arrow` 里的字面文字 `"›"`，关闭时用行内 `transform` 旋转 `0deg`、打开时旋转 `90deg`，旋转时长取自 `duration`。

打开标记是私有的：`expanded` 只是给一个信号播种（`use_signal(() => props.expanded)`），没有任何东西读回它。因此宿主可以设置**初始**状态，却无法从外部关闭一个分组，除 `on_expand` 之外无法知道用户做了什么，也无法让多个分组保持同步。

`animated: false` 去掉的是过渡字符串，而**不是**开合差异：高度与不透明度仍然切换，只是切换得很干脆。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

快照是静止的一帧：`expanded: true` 画出打开状态，按下处理器从不运行。

## 同一份 children，渲染两遍

`props.children` 被克隆进标题插槽（`span.hk-collapse-header-content`）**也**克隆进主体（`div.hk-collapse-inner`）。若 children 只有一段文字，这碰巧读起来还能接受——同样的字先作为标题、再作为主体出现——但只要有结构化内容，整块就被复制了：每个控件两份、每个标题两份、两套 id。组件没有单独的标题 prop，所以宿主无法做到「这里放标题，那里放内容」。

和折叠行为合起来看，这还意味着标题会随主体一起变大变小——一个关闭的分组把自己的内容当作标题显示。如果你接手了某个用到 `Collapse` 的页面，请预期用一个宿主级的标题加一个普通的条件主体把它替换掉，而不是在它周围打补丁。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

## 尺寸、时序与样式表

`max-height` 是动画通道，而它在打开时**写死为 `1000px`**——比这更高的内容会被裁切，而比这矮得多的内容在过渡的大部分时间里是不可见的，因为高度要在整个 `1000px` 上做动画，真正让人看得见的是不透明度的渐变。`duration` 同时控制高度与不透明度的过渡以及折叠箭头的旋转；没有缓动 prop（行内样式用的是 `ease-in-out`）。

存在两张样式表，而且它们的数值不一致：组件自带的 `CollapseComponent::styles()` 写的是 0.5rem 的行内边距和一个带 `0.2s` 旋转的小箭头，而 crate 实际导入的注册表样式表（`styles/components/collapse.scss`，经 `styles/index.scss`）写的是 `8px 12px` 内边距、一个带悬停底色的 16px 箭头，以及同样的 `0.2s`。类名列表说的比样式表用到的多：组件在关闭状态发出 `hk-collapse-collapsed`、在打开状态发出 `hk-collapse-expanded`，但**两张样式表都没有针对 collapsed 类的规则**——关闭的外观完全来自共享的 `.hk-collapse-content { max-height: 0; opacity: 0 }` 基础规则，所以这两个状态类并不对称，只有打开那个改变了任何东西。`class` 只被追加到外层的 `hk-collapse` 上（渲染成 `hk-collapse <class>`，即使为空也带一个字面空格），所以宿主的皮肤只能通过后代选择器伸进去。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, duration: 0, "Instant fold" }
        Collapse { expanded: true, animated: false, duration: 200, "No transition" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Collapse`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 无障碍

- **标题是一个 `div`**，不是 `<button>`，也不是 `<summary>`：它不可聚焦、没有角色，也完全无法用键盘操作。折起一个分组的唯一方式是用指针按一下。
- 没有任何东西播报打开状态。没有 `aria-expanded`、没有 `aria-controls`，折叠箭头是普通 span 里的文字 `›`、没有标签，所以屏幕阅读器用户浏览页面时无法分辨哪些分组是打开的，而那个旋转过的字形会被读成一个多余的标点符号。
- 关闭时内容在无障碍树里**并没有被隐藏**——CSS 只给了它 `max-height: 0` 和 `opacity: 0`，两者都让它留在 DOM 里，因而也留在阅读顺序里。一个关闭分组的内容仍然会被播报（而且是按上面的重复播报两遍），它里面任何可聚焦控件即使不可见也仍能被 Tab 到达。这是实打实的缺陷，不是取舍。
- 因为 children 也渲染在标题里，一个关闭的分组会把它的主体文字当作标题标签播报出来。
- `duration: 0` 或 `animated: false` 的分组仍然只能指针操作：缺键盘路径不是时序问题。

## 相关组件

- [TreeNode](./tree-node.md)——带自己箭头的旧件节点；同一套披露思路，作用在行上。
- [JsonTree](./json-tree.md)——受支持的折叠查看器，有真正的 `role="tree"` 根。
- [Tree](./tree.md)——受支持的树，无需单独的披露组件即可自行掌管开合。
- [DragDropTree](./drag-drop-tree.md)——本组里另一个旧件树形表面。
