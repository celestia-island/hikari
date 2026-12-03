---
title: PaneHolder 面板保持器
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder 面板保持器

`HkPaneHolder` 是**保持挂载**的面板槽：每个面板都留在树里，保持器切换的是可达性，而不是交换内容。非活动面板是 `display: none`——脱离布局、惰性、辅助技术读不到——但它的组件实例、它的状态和它的侦听器全都活着；活动的那一个回到流里，并带一次性的透明度显现。

- 用它来处理键控溶解原语服务不了的内容：**草稿存储**，其未保存的编辑器状态住在组件里；一块重建代价太高的画布或 WebGL 舞台；一个绝不能断开的套接字。[Crossfade](./crossfade.md) 与 [TransitionContainer](./transition-container.md) 靠换键来交换，所以交替完成时离场的那一代**会卸载**——对上述任何一种来说都恰好是错的。
- `active` 是**布尔值，不是键**：一个保持器就是一个面板。一个标签页表面为每个持久面板渲染一个保持器，与它已有的普通面板插槽并排。
- 显现是 `--duration-normal` 上的纯透明度，与溶解语言一致——从不位移——而且**没有离场动画**：出场面板只是隐藏起来，因为它通常正被一块进场的普通面板盖住，而那块的溶解才是可见的交替。

## 导入

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` 是普通函数 `PaneHolder(PaneHolderProps { … })`；在 `rsx!` 里每个 prop 都可以省略——`active` 默认 `false`，所以一个没有 prop 的保持器渲染一个隐藏面板，这正是给非活动面板的保持器应有的样子。Vue 的 `active` 没有默认值：它是必填的 Boolean，所以不带它的 `<HkPaneHolder>` 是一个类型错误，而不是一个隐藏面板。`PaneHolderTag` 在 `hikari_components` 里，不在 prelude 里。

## 活动、非活动，以及什么保持存活

组件在插槽周围渲染 `<Tag class="hk-pane-holder" data-active={active || undefined}>`。这个属性是**存在性**标记，不是布尔旗标：活动时它被写出来（`data-active`——镜像里是 `"true"`，Vue 里是裸属性），非活动时它根本不写，因为样式表的规则以 `[data-active]` 为键，而一个 `data-active="false"` 会命中它们并把面板显示出来。

其余由样式表完成：`.hk-pane-holder` 是 `display: none`，`[data-active]` 把它切到 `display: block` 并加上一次性的 `hk-pane-holder-in` 透明度动画。两个分支上都没有东西被卸载——镜像明确表示自己**不**持有任何状态（没有本地信号、没有注册表、不写 DOM），因为保活不变量完全由宿主的树加上样式表那两条规则构成。

`tag` 选取宿主元素。Vue 自己的类型允许 `"div"` 与 `"section"`（默认 `div`）；镜像把它做成封闭枚举 `PaneHolderTag::Div` / `::Section`，所以任意的元素名永远不可能被意外渲染出来。

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**快照显示了两个分支，而这就是全部契约。** 第一个保持器带着 `data-active`，读作可见；第二个没有 `data-active`，是 `display: none`——但它的标记、它的内容、因而它已挂载的实例，都还在那里。透明度显现是快照唯一承载不了的部分：它是样式表挂在活动保持器上的动画，由运行时在属性落地时驱动，而静止的一帧就是它落定后的状态。

## 切换，以及样式表的两个退出

显现是**声明在样式表里的动画**，不是内联时长——所以与 [TransitionContainer](./transition-container.md) 的形变不同，媒体查询与全局开关都能到达它，两者都不需要组件里有任何代码：

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` 完全移除动画；
- `prefers-reduced-motion: reduce` 把它缩短到 `--duration-fast`（0.15s）。

因此镜像完全没有携带减少动效的 prop：两种形态下样式表都是同一个文件，只要宿主文档上同样的两个事实相同，行为就完全相同。

两处更小的不对称，在 Rust 里都是新增的：`class` 是一个显式 prop，追加在 `.hk-pane-holder` 之后（Vue 通过属性透传合并它，结果顺序相同），而两种形态下都没有 `style` prop。标签枚举取代了 Vue 的字符串断言，所以 `PaneHolderTag::from_name` 返回 `Option`，从配置里读标签的宿主必须处理 `None`，而不能信任那个字符串。

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

`class` 落在组件自己的类**之后**（`hk-pane-holder draft-pane`），所以宿主规则可以只改指向一个实例而不必分叉样式表；在 Rust 里那是显式的 `class` prop，在 Vue 里是透传到根上的普通属性。

## 这不是什么

- **不是惰性挂载。** 两种语言里两个分支都会被渲染：一个非活动的保持器仍会构建它插槽的元素树。构造上昂贵（不只是排版上昂贵）的面板，应当由宿主惰性挂载，然后交给保持器一次。
- **不是滚动容器。** 保持器自己既不滚动，也不保留滚动位置；`display: none` 会丢掉它内部任何东西的滚动偏移，所以必须记住读者位置的面板得自己存取它。
- **不是展开组件。** 没有触发器、没有展开状态、也没有与控件的关联——宿主的标签条（例如关掉 `renderPanels` 的 [Tabs](./tabs.md)，或它自己的按钮）掌握这个选择并设置 `active`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**属性** — `PaneHolder`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 非活动面板**不在无障碍树里**——`display: none` 把它从盒树、因而从 a11y 树里移除——而它的状态存活。这正是溶解原语给不了你的那个组合：对读者隐藏，对应用存活。
- 面板变为活动时什么都不播报：没有实时区域、没有 `aria-selected`、没有屏幕阅读器会念出来的状态属性。切换它的标签条或按钮负责这件事，面板自己的标题应当说明读者现在看的是什么。
- 焦点**不被**移动，也**不被**困住：变为非活动的面板内部的焦点会随隐藏的子树一起丢失，所以从面板内部触发切换的宿主应当先把焦点移出去——与溶解家族要求同样的谨慎，原因也相同。
- 传给宿主的 `class` 或其他属性落在那个可见的容器上；宿主不应当给它打算稍后激活的保持器加 `aria-hidden`，因为样式表的 `display: none` 已经把它移除了，而显式的 `aria-hidden="false"` 也撤销不了这一点。
- 减少动效与全局动画开关完全在样式表里处理（显现是一个 `@keyframes` 动画，不是内联时长），所以对选择退出的读者，保持器在两种语言里都不会动。

## 相关组件

- [Crossfade](./crossfade.md)——键控溶解，用于那些离台时*应当*卸载的面板。
- [TransitionContainer](./transition-container.md)——测量过的形变，用于交换改变容器盒子的场合。
- [DirectionalSwap](./directional-swap.md)——带方向的面板位移，同样键控、因而同样会卸载。
- [Tabs](./tabs.md)——通常决定哪个保持器处于活动的那条带。
- [ListTransition](./list-transition.md)——许多键控行，而不是几个持久面板。
