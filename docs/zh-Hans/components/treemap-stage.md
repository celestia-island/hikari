---
title: TreemapStage 矩形树图舞台
icon: scaling
component:
  layer: layer3
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage 矩形树图舞台

`HkTreemapStage` 是你可以**点进去缩放**的矩形树图。点一个分组格子就钻进它——它的子节点在整个画布上重新布局，于是原本细如发丝的格子忽然有了放标签、元数据与嵌套结构的空间——同时出现一条面包屑与一个浮动返回控件，好让你爬回来。点叶子则发出一次选择，而不是钻取。

这个舞台不是第二个渲染器：它原样复用 `HkTreemap` 的纯布局（squarify、主题砖缝）与格子外壳，并且总是 `HkTreemapStage` 导入 `HkTreemap`、反过来从不成立。这个方向是有意且少见的：本库的组合部件通常*由*它们的父级挂载，而这里**舞台依赖图表**，因为舞台就是图表加一台相机和一条钻取路径。两页谁也不在对方身上设 `parent`——见第一节末尾的说明。

- 没有钻取、没有相机、也没有可键盘激活格子的静态图表是 [Treemap](./treemap.md)。当这个构图是用来读的、不是用来操作的时，用它。
- 想要带可展开行的树、而不是面积编码的层级是 `Tree` / `DragDropTree`。
- Rust 形态 `TreemapStage` 保持同样的布局与格子外壳；相机与钻取路径变成受控 prop，缩略图与缩放条没有对应物。

## 导入

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` 是这个模块在 barrel 的默认导出（别名 `HTreemapStage`）；它收的 `HkTreemapNode` 形状与图表收的一样，这就是上面所述依赖在导入层面留下的记号。`TreemapStage` 是 crate 根上的普通函数 `TreemapStage(TreemapStageProps { … })`，`TreemapStageProps` 在 prelude 里，而 `TreemapNode` 不在。

## 钻取、预览与面包屑

每个格子都是一个可激活的控件：分组在点击时**钻取**，叶子**选择**（发出带叶子 id 的 `select`）。两条路径也都在键盘上——格子是带 `tabindex="0"` 的 `role="button"`，用 `preventDefault` 处理回车与空格，所以整套钻取交互都有键盘等价物。

大到足以再细分的分组，会把它自己的子节点**就地**画成非交互预览，所以操作者在决定钻进去之前先看到构图的一部分。阈值两边一致：分组从 120×90 缩放像素起画预览，低于 90×70 递归，深度 3 处停止，并强制 2px 的下限——而预览用的是与标签同一套随缩放而变的阶梯，所以在一个更高缩放的档上变大的分组，也会露出它的内部。

在根部**没有头部、也没有标题**。一旦钻进去，就会出现一个带 `nav` 面包屑的 `header`：一个以 `ariaLabel` 为标签的根按钮，然后每一跳一个 `span`，内含一个分隔符与指向那一跳的按钮，最后一跳上带 `data-last` 与 `aria-current="page"`。按任何一粒面包屑都把路径截断到那个深度。右下角簇里（缩略图旁边）那个浮动返回控件弹出一层。

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage nodes={nodes} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

两张卡片都停在**根**这一层，而这正是快照诚实的边界：Rust 形态是一张静图，所以除非宿主传一个钻进去的层级，它没法展示。它确实展示的是预览——`api` 分组格子已经在它自己内部把两个孩子画成 `data-depth="0"` 的 `hk-treemap-stage__nested-cell` 块——而那些预览恰恰就是让一个分组在你点它之前看起来可以钻进去的东西。在 TSX 卡片里，按 `api` 就移到那一层，面包屑随之出现。

## 相机：缩放、平移与缩略图

相机缩放并平移格子层。缩放条挂在右下角那块可折叠的缩略图上，在 50% 与 200% 之间按 10% 一档走；拖缩略图就是平移；滚轮以指针在画布上的局部点为中心缩放。更大的档会放大格子，从而把更多格子推过标签/元数据阶梯的地板值——「放大时才出现的细节」是布局的性质，不是另一个渲染器。

缩略图默认**折叠**成它那颗半透明的地图图标按钮（悬停变不透明），其缩放条里的最小化按钮把它折回去。`zoomPercent` 与 `minimapCollapsed` 都是可选受控：传它们就从外部驱动相机，省略它们则组件自己拥有状态，并且仍然发出 `update:zoomPercent` / `update:minimapCollapsed`。

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

这一对是前一对没能展示的钻取状态。Rust 卡片被交给 `drill_path: ["api"]`，于是它渲染钻进去的那一层：带面包屑的 `header`（先是 "Treemap" 根面包屑，然后是带 `aria-current="page"` 的 `api` 面包屑）、在整个画布上重排的两个子节点，以及浮动返回按钮。TSX 卡片保持同样的数据，但用一个**外部受控的缩放**来展示另一套协议——`v-model:zoomPercent` 把相机交给宿主，而 `onSelect` 汇报一次叶子激活。

**[D] 相机与钻取路径在 Rust 里是 prop、在 Vue 里是 ref。** Vue 在内部拥有 `drillPath`、`zoom` 与 `pan`，只发出缩放/折叠协议；镜像在整个 crate 里都没有信号状态，所以宿主拥有它们，组件暴露激活边：`on_drill`（一个分组被激活——把这个 id 追加到 `drill_path`）、`on_select`（一个叶子被激活）与 `on_pop`（一粒面包屑或返回按钮要求 `drill_path[..len]`）。纯辅助函数 `treemap_stage_resolve_drill`、`treemap_stage_rescale_pan`、`treemap_stage_step_zoom` 与 `treemap_stage_clamp_zoom` 让宿主能精确复现 Vue 的行为，包括那条「一次移除了某一跳的刷新会截断路径并重置相机」的规则——它在这里变成一个明确的宿主决定，而不是一个 watcher。

## 镜像留给宿主的东西

舞台有三块没有 Rust 对应物，每一块都是刻意的缺席而不是疏漏：

- **没有缩略图、也没有缩放条。** `HkMinimap` 在这一波没有镜像，而滚轮手势需要 `drawnScale` / 指针几何，crate 并不拥有它们。因此 `minimap_collapsed` 只驱动**返回按钮的逻辑内缩**（`12 + (30|160) + 8`），好让在那个角落挂自己控件簇的宿主拿到 Vue 的精确位置；各档以 `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM` 导出。
- **没有测量 API。** Vue 测量画布（`clientWidth` / `clientHeight`）；镜像把盒子当作 `width` / `height` prop 收（默认各 320）。请传真实渲染出来的宽度。
- **没有逐格提示条。** Vue 把每个格子包进 `HkTooltip`；镜像的 `Tooltip` 当不了那个绝对定位的格子框，所以格子在其 `aria-label` 旁边带一个原生 `title`——同样的文字，平台的呈现。

i18n 键遵循本层其余部分的同一套模式：Vue 读 `hikari::treemap.drillPath` / `hikari::treemap.back`，镜像读 `components.hk.treemap.*`，英文回落相同（"Drill path"、"Back"）。

**关于这一对页面的说明。** `HkTreemapStage` 导入 `HkTreemap`；反过来从不成立。因此这两页在导航里是**扁平的兄弟**——`order` 是 490 与 500，都不带 `parent`——而不是一个组合件与它的子页。一个组合分组会暗示舞台是图表的一部分，而依赖方向恰恰相反：图表是可复用的布局核心，舞台是建在它之上的表面。如果你在找格子所服从的布局规则，那些记在 [Treemap](./treemap.md) 上；如果你想操作这个构图，那你在对的页面上。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**Props** — `TreemapStage`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## 无障碍

- 画布是一个 `role="application"`，由 `ariaLabel` 命名（默认 "Treemap"）。这是个很强的角色——它告诉辅助技术交互模型归宿主所有——而它在这里是诚实的，因为舞台真的接管了方向键、回车与空格，而不是把它们留给浏览器的滚动与按钮语义。
- 每个格子都是带 `tabindex="0"` 的 `role="button"`，名字是格子的完整文本（`label: value · percent`），回车 / 空格以 `preventDefault` 激活它。分组钻取、叶子选择，而两者从外面分不出来——屏幕阅读器用户听到的是「api: 64 · 64%，按钮」，只有结果才揭示它是哪一种。
- 分组格子里的嵌套预览块两边都是 `aria-hidden="true"`，所以预览绝不会把你即将钻进去的那些子节点重复播报一遍。
- 面包屑是带 `aria-label` "Drill path" 的 `nav`；分隔符是 `aria-hidden`，当前层级的 crumbs 带 `aria-current="page"`。每一粒面包屑都是真按钮，所以爬出来是一条普通的 Tab 加回车路径，而返回控件只是额外的一条，不是唯一的一条。
- 返回控件是一个按钮，它唯一的名字是 `aria-label` "Back"；雪佛龙字形是装饰。
- 空状态是文本：完全没有数据时的 `.hk-treemap__empty`，以及钻进的某一层变空时（一次刷新后其子节点全都消失的分组）的舞台级 `.hk-treemap-stage__empty`。两者都作为普通文本被播报。
- 缩放与平移在两个实现里都没有键盘等价物——缩放条与缩略图是指针可供性，滚轮仅限指针。键盘用户可以钻取与返回，却改不了相机；如果某页依赖某个特定档才可读，请从宿主设置 `zoomPercent`，而不是要求用户去滚。

## 相关组件

- [Treemap](./treemap.md)——本舞台所建在其上的静态图表：同样的布局核心、同样的格子外壳，以及它继承的那段 aria 摘要。
