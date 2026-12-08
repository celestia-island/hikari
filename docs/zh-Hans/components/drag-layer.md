---
title: 拖拽图层
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer`（Vue）与 `DragLayer`（Rust）是同一个组件在 crate 边界两侧的两半：一个固定、铺满视口的浮层，只在拖拽进行中才绘制——一张以指针为中心的浮动预览卡片，外加一个可选的居中「Drop here」提示。两侧的 prop 面是同样的五个字段（`dragItem` / `drag_item`、`position`、`isDragging` / `is_dragging`、`showDropZones` / `show_drop_zones`、`class`），而且两半都不拥有手势：坐标与标记由宿主算好传进来，这一层只负责绘制它们。

- 就地绘制自己拖拽反馈的可重排列表是 [HkDraggableList](./draggable-list.md)——它拥有按下、阈值、幽灵与插入标记，所以不需要浮动卡片。
- 拖放会落在真实单元格槽位或追加行里的网格是 [HkDraggableGrid](./draggable-grid.md)；它的标记契约取代了这一层所要的那对坐标。
- 需要的若是摆放而不是拖拽视觉，[HkFloatingLayer](./floating-layer.md) 就是那条指针透明、固定在视口上的带——同一套分层思路，但没有预览卡片，也没有拖拽标记。

## 导入

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

Rust 形态是普通函数 `DragLayer(DragLayerProps { … })`，每个字段都有默认值，所以在 `rsx!` 里每个 prop 都可以省略。Vue 形态用 Vue 的拼写接收同样的字段：`dragItem`、`isDragging` 与 `showDropZones` 分别是 `drag_item`、`is_dragging` 与 `show_drop_zones` 的驼峰形式，而条目自身的字段是 `id`、`label` 与 `itemType`，对应 Rust 的 `id`、`label` 与 `item_type`。

## 预览卡片与位置

标记打开且提供了条目时，条目就变成一张卡片：`label` 在第一行、`itemType` 在它下方，两者都是纯文本，分别是 14px 与 12px。卡片由那对 `position` 摆放，以 `left: {x}px; top: {y}px` 写进节点，并自带一个 `translate(-50%, -50%)`，所以这对数值是卡片悬挂其上的那个指针点，而不是它的左上角。两半都原样写入坐标——这一层从不读取指针、从不测量行、从不做任何换算，所以算的是视口像素的宿主传进来的就是视口像素。

`id` 是宿主的记账字段；它随条目携带，但从不被绘制。卡片确实带一段淡入缩放的入场动画（150ms），下面的快照显示不出来，而真实手势每次拖拽开始都要付一次。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

这张卡是静止的一帧：快照挂载这一层时标记已经打开，所以坐标是固定的，没有任何东西跟着指针走。

## 落点提示

`showDropZones` 在同一个浮层里加上第二块：一个铺满内缩的区域容器，装着唯一的虚线「Drop here」盒子，由它自己的内联样式居中，带主色的虚线边框、一层浅色底与一条悬停规则。那个盒子是**在场提示，不是落点**——浮层根是 `pointer-events: none`，所以盒子对指针是惰性的，样式表自己的 `:hover` 规则也永远不会触发。需要真正落点的宿主得在这一层之外实现并接线。

提示文字是唯一一个不是 prop 的字符串，两半取它的方式不同：Vue 读目录键 `hikari::dragLayer.dropHere`，所以提示跟随页面的语言；Rust 写的是字面量 `"Drop here"`。如果 Rust 一侧必须一致，就通过你自己的文案传入一句译文；或者干脆关掉提示，由你自己播报有效目标。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## 开关与 class 钩子

整个组件是一个条件式，而且是两层：`isDragging` 管着浮层，`dragItem` / `showDropZones` 管着它内部的两块。因此页面可以无条件挂载这一层，在没有拖拽进行时不付出任何代价——Vue 返回 `null`，Rust 返回 `VNode::empty()`，两侧都不发出包装元素。`class` 追加到固定的根自身类名列表（`hk-drag-layer`）上，是宿主的钩子：Vue 那一半在空字符串时干脆不追加，Rust 那一半连那个尾随空格一起追加，两处差异都看不见。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## 脱离式预览与表面内反馈

取代了本组件多数调用点的那一对，把反馈画在源表面**内部**：变暗的行、插入边、幻影行，由行自身的 `data-dragging` 与 `data-placeholder` 属性驱动。那些组件量的是中点而不是像素，所以宿主交给它们的是一个索引，而不是一对坐标。

更新的那一对给不了页面的，是一张脱离列表的预览。如果某个页面确实需要，这就是为此提供的形态——卡片刻意做得很薄：两行文字、没有交互，因为手势里一切有意思的东西都留在宿主那里。接受镜像幽灵类（`hk-draggable-list-ghost` 或 `hk-draggable-grid-ghost`）的宿主自建浮层会用与 Vue 运行时相同的样式表规则绘制，那是另一种受支持的答案。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## 无障碍

- 这个浮层什么都不播报。它是一层固定摆放的普通 `div` 与文本，没有角色、没有实时区域、也没有焦点，所以屏幕阅读器用户在拖拽开始与结束时都得不到任何信息。
- 提示是一个 `pointer-events: none` 图层里的装饰文本：不是按钮、不可聚焦、也不会被作为目标播报。绝不要靠它来传达「可以落下」。
- 两半都无法用键盘到达，卡片上的两行只有在用户导航进这一层时才会被读出，而他们通常做不到这件事。
- 由于手势归宿主，无障碍路径也归宿主：在你自己的实时区域里播报拖拽开始与落下结果，并且在顺序重要时提供键盘替代（移动按钮、一个重排菜单）。
- 表面内的那一对也有同样的局限——它们的抓手是装饰，重排仅限指针——所以换到它们只是收窄了表面，本身并不给你一条键盘路径。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**属性** — `DragLayer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 相关组件

- [HkDraggableList](./draggable-list.md)——当前的可重排列表，带表面内拖拽反馈。
- [HkDraggableGrid](./draggable-grid.md)——当前的可重排网格，带追加插槽与幻影行。
- [HkFloatingLayer](./floating-layer.md)——指针透明、固定在视口上的外框，没有预览卡片。
- [HkDragDropTree](./drag-drop-tree.md)——Rust 的树重排表面，带真正的落点。
