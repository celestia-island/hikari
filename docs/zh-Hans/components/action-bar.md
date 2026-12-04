---
title: ActionBar 动作栏
icon: bolt
component:
  layer: layer3
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar 动作栏

`HkActionBar` 是本库最小的组件，也是自身主张最少的那个：它渲染**一个** `div.hk-action-bar`，带一个内联 `gap` 与默认插槽，别的什么也不做。它存在的意义，是让一排动作有一个稳定的类钩子和一条共用的槽间距，而不必每个宿主都去重新发明一个 flex 容器——里面的按钮是你的，它们之间的间距是这个组件唯一的 prop。

整个 Vue 组件只有十五行，整个 Rust 镜像只有一个 `rsx!` 节点；没有状态、没有 emit、没有变体、没有样式表。这正是重点：这条栏没有样式表、也不加任何 CSS，`hk-action-bar` 是给宿主样式用的类钩子，而这个组件做出的唯一视觉陈述就是 `gap`。

- 在行上**悬停才出现**的一排按钮是 `HoverRevealAction`；住在卡片头部里的那排是 `SectionCard` 的 `actions` 插槽。
- 带插槽、排位与渲染器的页面级动作簇是 `useActionBar` 加 `ActionBarRenderer`——一套由组合式函数驱动的系统，不是这个容器。
- 画布上方单个浮动停靠是 `DockBar`；一排状态灯的页脚是 [ConnectionStatus](./connection-status.md)。

## 导入

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

Vue 一侧从 barrel 以两个拼写导出这个组件——`HkActionBar` 与旧别名 `HActionBar`——所以哪个名字都能通过类型检查。Rust 一侧才别扭：`ActionBar` 住在 `theme::` 下，并且**没有**在 crate 根重新导出，所以光靠 `use hikari_components::*` 拿不到组件块那个名字。在 `rsx!` 块里，修法就是在调用前写一行块级 `use`，与本页每个示例的 Rust 围栏里写的一模一样：

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` **确实**在 prelude 里，所以只有函数躲在 `theme::` 后面。这个不对称值得在它害你编译失败之前就知道：`use hikari_components::theme::ActionBar;` 能解析出组件，而 `ActionBarProps` 仍然来自 prelude。（在本 worktree 上验证过：上面那种围栏写法能在 `docs_fences.py check-rust` 下编译；而把 `theme::ActionBar { … }` 写成组件块不行——`rsx!` 的标签只接受裸标识符。）

## 这条栏与它的 gap

`gap` 两边都是 `String`，默认值相同，即 `"0.5rem"`，并且**原样**写进元素的内联样式——`gap:{gap}`，不校验、不做单位强制。所以 `gap: "1.5rem"`、`gap: "12px"` 与 `gap: "var(--space-8)"` 都能用（CSS 自定义属性是合法的 gap 值），而浏览器看不懂的值会被浏览器丢掉，与手写的 style 属性一模一样。

这条栏**不**自己设置 `display`——组件的内联样式只有 `gap`、别无他物，而 Vue 树与 vendored 镜像里都不存在 `hk-action-bar` 规则。所以这个元素是一个普通块，直到*有人*给它加样式：里面放两个按钮，它们在默认块布局下会垂直堆叠，只有一条宿主规则（或者把这条栏裹进自己外壳里的消费方）才能产出成行。别单凭组件就假定「bar」意味着「一行」；需要时请自己加上类。

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

TSX 卡片用的是库里真正的按钮；Rust 卡片用的是裸 `<button>` 元素，因为本页讲的是容器，而镜像自己的示例标记也停留在容器这个层面。要紧的是共用的那部分：两张卡片都是一个带内联 `gap:0.75rem` 的 `.hk-action-bar`，里面两个子节点。

## 一个 prop，以及透传规则

`gap` 是两边唯一声明的 prop，而 Rust 的 `children: Element` 没有默认值——省略 `children` 会以 `` `children` is required but was not provided `` 恐慌，而不是渲染一条空栏。Vue 一侧默认插槽是可选的，空插槽渲染出一个仍带 gap 的空 `.hk-action-bar` div，那是一行无害的零高度。

因为组件不声明别的任何东西，**其余每个属性都透传**：`class`、`id`、`role`、`aria-label`、`data-*` 与事件监听器都原封不动落在根 div 上。这是本组件既定的逃生口——这条栏刻意不带样式表，所以主题与命名是宿主的活，而透传是唯一的通道。

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** 第一张卡片的 `aria-label` 仅限 Vue。Vue 通过它正常的透传把未声明的 `aria-label` 写到根上，所以这条栏可以被命名——但 `role` 在类型意义上**不是**未声明的：`vue-tsc` 会以 `TS2322 ... Property 'role' does not exist on type ... HkActionBar` 拒绝 `<HkActionBar role="group">`，因为 JSX 组件类型只接纳声明过的 prop。运行时这个属性仍然到得了 DOM；只是类型检查不让你在 TSX 里这么写。所以，一个具名的分组在两边都需要在组件之外（用一个外层 `div`）施加 `role`。镜像只声明 `gap` / `children`、别无其他——没有 `class`、没有 `style`、没有属性袋——所以 Rust 宿主没法通过组件给这条栏命名或挂类。Rust 页面若需要那个分组地标，请把栏包进一个带 `role` 与 `aria-label` 的 `div`；里面的栏本身不变。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**Props** — `ActionBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 这条栏是一个普通 `<div>`：没有角色、没有地标、没有 Tab 停靠点，也没有自己的名字。焦点顺序恰好是里面按钮的顺序，所以一栏四个动作就是四个停靠点、别无其他。
- 给它命名是宿主该做的事，而 `role` 在 TSX 里没法设在组件上（见「一个 prop，以及透传规则」）：把栏包进 `div role="group" aria-label="Dialog actions"`，或者只传 `aria-label`、接受它有名字但不是分组。Rust 一侧根本没有透传——外层包裹是唯一的路线。
- 组件里没有任何东西被视觉隐藏、是装饰、或被播报；没有图标、没有文字、也没有活动区域。焦点进入这条栏时屏幕阅读器说什么，都由子节点决定。
- 键盘可达完全靠子节点：这条栏不困住焦点、不加方向键导航、也不管理游走 tabindex。想要单一 Tab 停靠点与方向键的工具栏，得自己带上那套行为。
- `gap` 内联样式只是呈现，对辅助技术不承载任何语义。

## 相关组件

- [ConnectionStatus](./connection-status.md)——这一层上另一个 `theme::` 容器：一条组合出状态药丸的页脚色带，而不是一排动作。
