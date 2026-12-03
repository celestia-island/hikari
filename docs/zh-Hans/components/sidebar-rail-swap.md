---
title: SidebarRailSwap 侧栏轨道切换
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap 侧栏轨道切换

`HkSidebarRailSwap` 是可折叠侧边栏的内容交接：把侧栏正文的两种密度——图标轨道与全宽列——交给它，它就让两者通过一次不透明度溶解互换，每一代都钉在自己那一侧的宽度上。它堵上一个每家手搓轨道都会犯的缺陷：面板的 `width` 在动画，密度却瞬间切换，于是单独挂载的一份正文在正在动画的宽度上被重新布局——展开时全宽的行挤进仍是 56px 的面板，折叠时又从仍是全宽的面板里滑出去。

- 这个切换是轨道能力中**内容**的那一半；驱动它的悬停开关是 [SidebarRailToggle](./sidebar-rail-toggle.md)，而切换必须待在的裁剪容器是轨道宿主的 `.hk-sidebar-rail-clip`（见下面的宿主契约）。设置 `collapsible` 时 [Sidebar](./sidebar.md) 会把两者都挂上，所以只有定制宿主才需要手动组装。
- 若只是两个视图原地对调、不涉及宽度，底层的溶解是 `HkCrossfade`——本组件组合它，而不是另造一套淡出。
- 若侧栏是各分区在一列内折叠成标题，那是手风琴，不是密度翻转；本组件只做一份正文与另一份正文之间的替换。

## 导入

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 一侧是普通函数 `SidebarRailSwap(SidebarRailSwapProps { … })`。在 `rsx!` 里每个 prop 都可以省略；省略的 `rail` 是 `false`，两个宽度分别默认 `56px` / `280px`，与 Vue 的默认值完全一致。Rust 形态的切换是**受控**的，不会自己跑：想要那次溶解的宿主把 `phase` / `previous` / `previous_key` 传给自己那套状态机（见最后一节）。

## 两代内容，一次溶解

`rail` 决定哪一代上台：`true` 是图标轨道（折叠密度），`false` 是全宽侧栏，窥视也算在内。这一代渲染在一个带键的条目里，其 `data-crossfade-key` 为 `"rail"` 或 `"full"`，并且轨道那一代——且只有轨道那一代——带 `data-rail="true"`。把你的密度装束作用域限定在这个包裹元素上，绝不要挂在切换的根上：宿主级的属性会随状态翻转，从而在溶解中途给那份冻结的离场副本重新上样式。

宽度是钉在这一代上的内联不透明 CSS 字符串。不设就用 `56px` / `280px`；`var()` 引用会原样透传，所以靠令牌重新调面板宽度的宿主只需把同一个令牌交进来即可。请给这个切换面板实际停驻时的宽度——样式表会把切换收窄到最宽那一代，这正是「原始内容宽度」保证是结构性的而不是逐帧的原因。

下面的 TSX 示例用复选框驱动 `rail`，好让互换被看到；Rust 示例是两个已静止状态的并排，因为快照永远不运行事件处理器。

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## 宿主契约

这个切换发出两个类，它们属于轨道家族的共享样式表，而不是它自己的：`hk-sidebar-rail-swap` 挂在溶解根上，`hk-sidebar-rail-generation` 包住正文。两者都没有在这里声明——Vue 组件为几何导入 `HkSidebarRail.scss`，并不自带样式表，Rust 镜像的 `styles()` 因同样的理由为空。由此得到两条规则，宿主必须同时守住：

- 这个切换必须是 `.hk-sidebar-rail-clip` 的**直接子元素**。样式表的尺寸规则是子代组合器；往深一层嵌套的切换拿不到 flex 轨道，会在裁剪列里塌成内容宽度。
- 裁剪层需要祖先 `.hk-sidebar-rail-host`，面板宽度和轨道令牌都由它携带。

下面就是这个结构的缩微版：裁剪层给了一个 120px 的窗口，里面每一代都钉在自己的宽度上（轨道 `56px`，全宽 `200px`），这样裁剪才有的可切。Rust 示例在同一个裁剪层里并排渲染两代内容——`rsx!` 无法在元素内部按宿主变量分支，`let` 也不能写在里面，所以两段正文都在 `rsx!` 之前构建。

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## 一次翻转的代价，以及两种形态的差异

每次翻转都会**把进入的那一代重新挂载**，和标签面板的互换一样：滚动过的正文在进入的副本里从顶部开始，插槽内部不受控的状态也不会延续。需要状态熬过翻转的宿主，把它提到切换之上（一个 provide/inject 存储），而不是留在插槽里的实例 ref 中。菜单自身的折叠状态是有记录的例外，不归本组件管——轨道外壳把它保持在切换之上。

焦点是另一份代价。溶解结束时离场的那一代带着 `inert` 与 `aria-hidden` 卸载，于是其中被聚焦的后代会被模糊；轨道套件自己的关闭路径会把焦点交给开关，但自己驱动关闭路径的定制宿主得自己负责那次交接。溶解进行期间，两代内容都在屏幕上，离场的那一代丢掉指针事件。

图标飞行层——图标从展开位置滑进轨道列——只在 Vue 一侧，通过 `useRailIconFlight` 提供；它不属于切换自身的 prop，而选择加入的图标必须带 `data-flip-icon="<row key>"`（由菜单盖上）才能参与。**[D]** Rust 镜像声明了飞行的词汇表与它的计时算式（`RAIL_FLIP_ICON_ATTR`、`rail_flight_window_ms`、`rail_flight_sweep_ms` 等），但不提供飞行：交付的产物没有 DOM 可供测量或克隆，所以在那里交接就是溶解本身。

**[D]** 溶解本身在 Rust 里是**受控**的而不是自有的：镜像的 `Crossfade` 没有过渡钩子，所以切换只转发 `phase` / `previous` / `previous_key`，而在默认的 `Idle` 下正好只挂载一代。**[D]** 默认插槽的 `{ rail }` 参数没有 tairitsu 对应物——`children` 按原样渲染，所以宿主自己按同一个 `rail` 值分支。**[D]** 空宽度在 Rust 里完全不渲染内联宽度（Vue 会发出一个空的 `style=""`）。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**属性** — `SidebarRailSwap`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## 无障碍

- 切换不添加自己的角色、名字或地标；那一代的包裹元素是普通 `<div>`，所以侧边栏自身的语义（`<nav>`、`aria-label`、链接列表）随着你渲染进去的正文一起走。
- 离场的那一代在溶解全程带 `inert` 与 `aria-hidden`，所以屏幕阅读器用户只会听到一份侧边栏，绝不会听到它的过时副本，Tab 也到达不了那份冻结的副本。
- 因为那份冻结会模糊离场副本里被聚焦的一切，折叠时要主动移动焦点：当被聚焦的节点原本在互换窗口内时，轨道套件把焦点交给它的开关——那正是用户接下来要用的控件。
- 减少动态效果时保留一次短暂的不透明度互换并杀掉宽度滑动，于是交接退化成一次快速下沉；它从不挤压内容，而把每一代钉在自己宽度上正是这个切换的全部要点。

## 相关组件

- [SidebarRailToggle](./sidebar-rail-toggle.md)——在轨道宿主上翻转 `rail` 的圆形悬停开关。
- [Sidebar](./sidebar.md)——可折叠时同时挂载开关和这个切换的面板。
- [DockBar](./dock-bar.md)——贴边的浮动外壳；这个切换则是留在文档流里的面板内容。
- [ScrollContainer](./scroll-container.md)——长侧栏正文通常被放进去的滚动区域。
- `HkCrossfade`——本组件所构建于其上的同位溶解原语。
