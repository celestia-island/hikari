---
title: 标签页（Rust 版）
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs 标签页（Rust 版）

`Tabs` 是 Rust crate 里较早的标签容器：一个 `.hk-tabs` 盒子，它的 `.hk-tabs-nav` 装着触发器与一根墨条，`.hk-tabs-content` 装着各个面板。`TabPane` 是提供一行触发器和一个面板的子组件。本页记录的是一个**Rust crate 原生组件（镜像之前的原件）**——它让既有的 Rust 页面继续构建；新表面应当使用 Vue 的标签条 [HkTabs](./tabs.md)。

`TabPane` 没有自己的页面：它连同驱动它的容器一起记录在这里。

- 同名的陷阱。 [HkTabs](./tabs.md) 与它的 Rust 镜像 `SegmentedTabs` 才是当前的一对（`tablist` / `tabpanel` 语义、滑动的药丸指示器、方向键导航）。这里的 `Tabs` 是一个无关的、更早的 Rust 组件，而 **Vue 里没有任何东西镜像它**：没有哪个 `HkTabs` 变体渲染这种形态。
- 声明了却空转的 `TabPosition` 变体（`Right` / `Bottom` / `Left`）只改变一个类名，而 `on_change` 永远不会被调用——这个表面是静态容器，不是能用的切换器。在依赖这二者之前，请先读第二、第三节。
- 在迁移一个已经在渲染这种形态的 Rust 页面时用它；新的一对是 Vue 一侧的 [HkTabs](./tabs.md)，它的 Rust 镜像 `SegmentedTabs` 只覆盖 segmented 变体。

## 导入

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

两者都是普通函数：`Tabs(TabsProps { … })` 与 `TabPane(TabPaneProps { … })`。`TabsProps` 与 `TabPaneProps` 在 prelude 里；`TabPosition` 不在。在 `rsx!` 里每个 prop 都可以省略：`default_active` 默认 `""`，`tab_position` 默认 `TabPosition::Top`，`animated` 默认 `true`，`class` / `children` 默认空字符串 / 空 vnode。两个元素插槽实际是必填的——`Tabs` 的 `children` 没有 `#[default]`，所以要给它一个 `rsx!` 子块，**裸写**（`children: rsx! { … }`），不要套 `Some(…)`。

**这个组件的 Rust 示例无法通过文档门禁。** `Tabs` 会把 `props.children` 渲染**两遍**（一次在 `.hk-tabs-nav-list` 里，一次在 `.hk-tabs-content` 里），而每个 `TabPane` 从 `Tabs` 提供的 context 里读自己的活动标志。一段围栏会被包进一个组件体，后面只跟一次 `render_to_html()`，而围栏里构造的那个 `TabPane` 在 `Tabs` 提供 context 之前就已经构造完成——`#[component]` 在 VNode 构造时就执行函数体——所以它会 panic：

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
报告里的 `:134:54` 是 rustc 自己的输出：该列指向 `expect(` 调用的起点，而不是消息字符串。


两半各自都能渲染——空的 child 的 `Tabs`，以及配着 `provide_context(Signal::new(…))` 的 `TabPane`——但围栏要把两者嵌套，只能在子节点构造之前手工先 seed 那个 signal——而组件自身的调用流程从不产生这种形态。因此本页**不带**这个 crate 原生组件的围栏：调用形态与产出的标记都在下面的正文与行内代码里描述。

## 容器渲染了什么

`Tabs` 在根节点上写一份类列表——`hk-tabs`、位置类（`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`）、`animated` 为真时的 `hk-tabs-animated`，然后是 `class`——除此之外没有任何东西从 prop 推导出来。

里面是固定顺序的两个子节点：

- `.hk-tabs-nav` 装着 `.hk-tabs-nav-list[role="tablist"]`（它的子节点又**是** `props.children`）和 `.hk-tabs-ink-bar`。墨条带一个字面量 `transform: translateX(...)`——那个占位字符串被原样传下去，所以它不摆任何东西；Rust 里没有测量那一趟。
- `.hk-tabs-content` 带 `role="tabpanel"`，并再放一次 `props.children`。

因为内容区与导航区是同一份子节点列表，一个面板是 `TabPane` 的 `Tabs`，会让每个面板的触发器对和每个面板的正文在**两个区域**里都出现。容器内部没有逐面板的可见性规则：决定一个面板开合状态的只有 `TabPane` 自己的 `aria-hidden` / 活动类，而内容区有什么就渲染什么——渲染的是 `children` 产出的一切。如果需要恰好一个面板可见，请自己给这两个区域做布局。

## `TabPane`，以及它需要的 context

`TabPane` 不能自理。它调用 `use_context::<Signal<String>>()`，没有任何东西提供它时就**panic**：

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

只有 `Tabs` 提供那个 context，而且只在 `Tabs` 自己渲染期间——所以预期的调用形态是让 `TabPane` 作为正在渲染的 `Tabs` 的直接子节点，绝不是单独的 `TabPane`，也绝不是先于容器自身渲染就被求值的 `TabPane`。`Tabs` 从 `default_active` 灌入这个信号，之后不再写它，所以活动面板是一个**挂载时的常量**：无法从外部改变可见标签，也没有事件汇报变化。

一个面板把两个节点渲染进一个片段：

- 一个 `div.hk-tabs-tab[role="tab"]`，`data-key` = `item_key`，`aria-selected` = 活动状态，`aria-disabled` = `disabled`，按情况带 `hk-tab-active` / `hk-tab-disabled` 类，内部是一个包住 `icon` 的可选 `span.hk-tabs-tab-icon`，和一个装着 `tab` 的 `span.hk-tabs-tab-label`；
- 一个 `div.hk-tabs-tabpane[role="tabpanel"]`，带 `data-key`、不活动时的 `aria-hidden` = `"true"`、`hk-tabpane-active` / `hk-tabpane-inactive` 类，而它的 `children` **只在活动时**渲染（不活动面板的正文是元素里的空 vnode）。

`item_key` 与容器的 `default_active` 按普通字符串比较——它也是面板唯一的身份：两个面板共用同一个键，就会同时都处于活动状态。

预期的调用形态是：容器带上它的 prop（`default_active`、`tab_position`、`animated`、`class`、`on_change`）和一个**裸写**的 `children` 块装各个面板，每个面板带 `item_key`、`tab`、`disabled`、`icon`、一个裸写的 `children` 块以及 `class`。

## 动不了的 prop

`TabPosition::Right` / `Bottom` / `Left` 只改变根节点的位置类。导航区就是样式表对位置类所做的处理，墨条永远是空的，内容区也总是跟在导航区后面——所以三个变体的差别在类名，而不在布局。

`animated` 同样只是加上或去掉 `hk-tabs-animated`；这里的 Rust 代码不读墨条，也不测量面板。`on_change` 声明了却从未被调用：两个组件都没把它接到任何东西上，何况选中状态本来就无法改变（见上）。

`TabPane::icon` 是一个自由形态的 `Element`，按给定内容包进约 16px 的图标格；请按你想要的尺寸渲染字形。`disabled` 只到达 `aria-disabled` 和一个类，达不到真正的 `disabled` 属性——触发器是 `div`，所以它仍可聚焦、看起来仍可点击，没有任何东西拦截按下。

<!-- api:start -->
## API

### Rust

**属性** — `Tabs`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**属性** — `TabPane`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 这一对角色是这个表面最好的部分：导航区带 `role="tablist"`，每个 `TabPane` 贡献一个带 `data-key` 与 `aria-selected` 的 `role="tab"`，它的正文是不活动时带 `aria-hidden` 的 `role="tabpanel"`。所以屏幕阅读器拿到的是这套模式，即便视觉状态并不是由容器驱动的。
- **名字是缺的。** tablist 没有 `aria-label`，每个 tab 没有 `id` / `aria-controls`；面板没有 `aria-labelledby`。两侧都没有把标签与它的面板连起来，所以辅助技术无法把模式的两半对上，而一个页面上有多条标签条时就会出现多个无名的 `tablist`。
- **禁用没有被禁用。** `disabled` 在 `div[role="tab"]` 上写 `aria-disabled`；没有原生 `disabled`、没有 `tabindex` 管理、也没有处理器，所以这个状态会被播报，却没有被真正约束。
- **没有任何键盘操作能力。** 带角色的 `div` 不带原生激活；没有方向键遍历、没有游走 `tabindex`、没有焦点管理。除非宿主补上行为，这条标签条是惰性的，而宿主没有一套能用的选中模型就补不上行为——这个组件正是没有。
- **内容重复。** 因为同一份子节点在两个区域里都画，按设计使用这个容器时，面板会在文档里出现两次。发布一个基于它的页面之前，请数一数 DOM 里的标签与面板。

## 相关组件

- [HkTabs](./tabs.md)——当前的标签条，Vue 一侧，以及它针对 segmented 变体的 Rust 镜像 `SegmentedTabs`。
- [Menu 菜单（Rust 版）](./menu-rust.md)——同族的姊妹 crate 原生容器：同时代，同样偏离了它在 Vue 中的同名物。
- [AdaptiveTabs](./adaptive-tabs.md)——标签栏在窄屏上仍要让选项可达时，当前的答案。
