---
title: 折叠面板
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse`（Vue）与 `Collapse`（Rust）是同一个组件的两半：一个披露控件，把一块宿主内容折起来藏在可点击的标题后面。一次调用渲染出 `div.hk-collapse` → 一个 `div.hk-collapse-header`（一个文字折叠箭头加上内容）→ 一个 `div.hk-collapse-content`，后者的 `max-height` 与 `opacity` 在 `0` / `1000px` 与 `0` / `1` 之间做动画。两半围绕同样的子内容接收同样五字段的表面（`expanded`、`duration`、`animated`、`class`、`onExpand` / `on_expand`），而且两半都拿它做同样两件出人意料的事——children 被渲染两遍，打开标记是私有的。它是一面旧件对齐的镜子：存在是为了让 Rust 页面与 Vue 页面能画出同一个折叠，而不是为了让新表面选它。

- 新表面应当去拿的披露控件是 [HkExpansionPanel](./expansion-panel.md)：一个真正的按钮标题，带 `aria-expanded`、受控或播种过的打开状态，以及一段从不裁切的 `grid-template-rows` 动画。
- 折起一份 JSON 载荷用 [HkJsonTree](./json-tree.md)，它逐行掌管自己的展开/收起，而不是交给你一整块折起来的东西。
- 行各自打开的一棵树是 [TreeNode](./tree-node.md)——同一时代的行级披露控件，带自己的箭头。


## 导入

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## 标题、折叠箭头与打开标记

Vue 里标题是一个 `div`，它的内联样式让它看起来可点击（`cursor: pointer`、flex 行、8px 间距），按下会翻转内部的打开信号，然后通过 `onExpand` 上报**新**值。Rust 里折叠是**原生**的：组件渲染 `<details class="hk-collapse" open?>`，标题落在 `<summary class="hk-collapse-header">` 上（W289，与 JSON 树同一裁决），所以任何内嵌静态 `render_to_html()` 输出的宿主——文档页也在内——无需运行时即可折叠，含键盘。`summary` 自带的 `onclick` 与原生折叠并存、从不阻止它：运行时宿主仍收到 `on_expand(!expanded)` 并重渲染它的受控帧，而静态内嵌直接丢掉处理器、让浏览器去折。折叠箭头是 `span.hk-collapse-arrow` 里的字面文字 `"›"`，关闭时旋转 `0deg`、打开时旋转 `90deg`（Vue：`duration` 上的内联 transform；Rust：样式表的 `details[open]` 规则）。

打开标记在 Vue 里是私有的（`ref(props.expanded)`，播种一次、从不读回），在 Rust 里是原生的（`expanded` 播种 `open` 属性；用户的按下由浏览器翻转它，之后同样没有任何东西把这个 prop 读回来）。因此宿主可以设定初始状态，却无法从外部关闭一个分组、无法在回调之外知道用户做了什么，也无法让多个分组保持同步。想要手风琴的父层自己拥有状态，不用这个组件。

`animated: false` 去掉的是过渡字符串，而**不是**开合差异：高度与不透明度仍然切换，只是切换得很干脆。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

两个分组都是静止的一帧：`expanded: true` 播种了打开状态，而快照里不会有任何按下发生。Rust 快照因为是原生 `<details>`，读者按下它的 summary 时在浏览器里*确实*会折叠，而且是**双向**的、从任一初始状态都成立：展开的组会关上，默认闭合的组会打开并露出内容（闭合外观放在 sheet 里而不是冻结的内联 style 里，所以浏览器自己的 toggle 就够了）——在读者碰它之前，这一帧始终是一帧。

## 同一份 children，渲染两遍

`children`——Vue 里是默认插槽——被渲染在标题插槽（`span.hk-collapse-header-content`）**和**主体（`div.hk-collapse-inner`）两处。只有一段文字子节点时这碰巧还能读：同样的字先作为标题出现，再作为主体出现。只要有结构化内容，整块就被复制了——每个控件两份、每个标题两份、两套 id——而且标题会随主体一起变大变小，于是一个关闭的分组把自己的主体文字当作标题展示。

两半都没有单独的标题 prop，所以宿主无法做到「这里放标题，那里放内容」。镜子刻意保留这个形状：改了它，`HkCollapse` 就成了与 `Collapse` 不同的组件，而这个表面的要点正是对齐。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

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

这张卡把重复显示得很清楚：那两行组成的块先是作为标题出现一次，然后作为主体又出现一次。

## 时序、钳制与两张样式表

`max-height` 是动画通道，而且在打开时被写死为 `1000px`，两半都一样。比这更高的内容会被裁切，而比这矮得多的内容在过渡的大部分时间里是不可见的，因为高度要在整个 `1000px` 上做动画，真正让它看得见的是不透明度的渐变。`duration` 同时推进高度过渡、不透明度过渡与折叠箭头的旋转；没有缓动 prop，两半都写死 `ease-in-out`。

两半编译的是同一张表：Rust 的 `styles()` 消费 `HkCollapse.scss` 的内嵌镜像——正是 Vue 半边导入的那张表——所以标题内边距、箭头大小和其余所有数值都按构造保持一致。旧有的静态表 `styles/components/collapse.scss` 曾画出第三份、数值不同（`8px 12px` 内边距、一层悬停与按下底色、一个 16px 的箭头）的拷贝；它已随这次接线退役。两张表都没有针对 collapsed 类的规则——关闭的外观完全来自共享的 `.hk-collapse-content { opacity: 0 }` 基础规则加上内联的 `max-height: 0`，所以两个状态类并不对称，只有打开那个改变了任何东西。

`class` 落在最外层 `hk-collapse` 根上：Vue 在非空时追加它，Rust 即使为空也会带一个字面空格把它格式化进去，所以宿主的皮肤在两侧都仍然必须用后代选择器伸进去。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` 与 `duration: 0` 在静止帧里看起来一样，在浏览器里行为不同：前者整个去掉过渡，后者走一段零长度的过渡。

## 一面镜子，而不是新的披露控件

Vue 库曾经有一个 `HCollapse`，后来把它删掉了：它的样式表与 `max-height` 动画始终没达到标准，而 barrel 里至今留着那条说明这件事的墓碑注释——连同「旧拼写不会回来」的决定。所以 `HkCollapse` 不是那个组件的复活：它是 Rust `Collapse` 逐字段镜像出来的东西，一个**没有 `HCollapse` 别名**的旧件对齐表面。想要披露控件的页面应当打开 [HkExpansionPanel](./expansion-panel.md)：一个带 `aria-expanded` 的 `<button>` 标题、一个在网格轨道上而不是在猜出来的 `max-height` 上做动画的主体、一个尾部动作插槽，以及一行副标题。

这个示例把两者并排摆开。两者都是折起来的分组；只有第二个会被播报、能用键盘操作，并且对很高的内容也安全。

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## 无障碍

- **Vue 里标题是一个 `div`**，不是 `<button>`：不可聚焦、没有角色、完全无法用键盘操作——折起一个分组的唯一方式是用指针按一下。**Rust 里标题是原生 `<summary>`**：可聚焦、可用 Enter / Space 操作，浏览器从 `<details>` 元素自身的语义播报打开状态（镜像也在 summary 上带 `aria-expanded`，由 `expanded` 播种；静态内嵌在用户折叠时不会重新同步这个属性——原生 disclosure 的播报才是权威的）。
- Vue 里没有任何东西播报打开状态：没有 `aria-expanded`、没有 `aria-controls`。折叠箭头是普通 span 里的文字 `›`、没有标签，所以屏幕阅读器无法分辨哪些分组是打开的，而那个字形会被读成多余的标点符号。Rust 里关闭的 `<details>` 原生隐藏主体，所以下面「关闭分组仍被播报 / 不可见却可聚焦」的缺陷只在 Vue 一侧。
- Vue 里关闭的主体**并没有**从无障碍树里隐藏——只有 `max-height: 0` 与 `opacity: 0`——所以一个关闭分组的内容仍然会被播报（按上面的重复，是两遍），而它里面任何可聚焦控件即使不可见也仍能被 Tab 到达。那是缺陷，不是取舍。Rust 里关闭的 `<details>` 元素原生隐藏其内容，这个缺陷在那里不存在。
- 因为 children 也渲染在标题里，一个关闭的分组会把它的主体文字当作标题标签播报出来。
- `duration: 0` 与 `animated: false` 都改变不了这些：缺失的键盘路径不是时序问题。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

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

## 相关组件

- [HkExpansionPanel](./expansion-panel.md)——新表面应当使用的披露控件。
- [HkJsonTree](./json-tree.md)——受支持的折叠查看器，有真正的 `role="tree"` 根。
- [TreeNode](./tree-node.md)——带自己箭头的旧件行披露控件。
- [HkTree](./tree.md)——受支持的树，无需单独的披露组件即可自行掌管开合。
- [HkSectionCard](./section-card.md)——带标题、但不折叠的分区。
