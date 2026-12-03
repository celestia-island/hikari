---
title: DraggableList 可拖拽列表
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList 可拖拽列表

`HkDraggableList` 是一个可重排列表：`role="list"` 的行列，每行在首端有一个抓手，在末端有一条动作通道，按下并移动会把新顺序交给宿主，而不是自己去做动画。它拥有手势（阈值、幽灵、占位标记、点击守卫）与标记；行的顺序始终是宿主的数组。

- 当对象有一个用户可以改变的顺序时用它——因素阶梯、已保存视图的列顺序、任务队列。没人会重排的列表，用 [ListRow](./list-row.md) 或 [Table](./table.md) 更简单；在二维上重排的瓷贴网格，用 [DraggableGrid](./draggable-grid.md)。
- 组件**从不重排自己的 prop**。`reorder(fromIndex, toIndex)` 是一次请求：宿主把它施加到自己的数组上并把新数组传回来，所以每次重排都是一次可撤销的写入。
- 列表上方的筛选属于 [FilterBar](./filter-bar.md) 或 [FilterTrigger](./filter-trigger.md)；本页只讲列表。

## 导入

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

Rust 形态是普通函数 `DraggableList(DraggableListProps { … })`，由 `DraggableListItem::new(key, content)`（以及 `.with_actions(…)`）喂养。在 `rsx!` 里 `items`、`locked_keys` 与 `class` 可以省略；两个拖拽 prop 是 `Option`，默认表示「已静止」。

## 行、键与拖拽生命周期

一个条目是 `{ key, locked?, … }`：`key` 是行的身份（它的 patch key，也是事件处理器所上报的东西），`locked` 会被接受但从不读取——锁定只用 `lockedKeys` 表达。行体与动作通道来自 `item` 与 `actions` 插槽（各接收 `{ item, index, locked }`）。行是 `role="list"` 内的 `role="listitem"`，列表的可访问名是 `label`（`aria-label`）；没有它列表仍是列表，只是没有名字。

一次拖拽会固定三样可见的东西。**源行**变为 `data-dragging="true"`（变暗）；手势进行期间根节点带 `data-dragging=""`；**占位符下方**的那一行在位于源行之上时带 `data-placeholder="before"`，位于其下时带 `after`——那条边就是行即将移入的间隙。被锁定的行带 `data-locked="true"` 并隐藏抓手（`data-hidden`），同时保留通道，使内容列保持对齐。当所有行都被锁定时，根节点带 `data-all-locked="true"`，样式表收拢该通道——一个不能重排的列表不该显示什么也不做的抓手。

顺序只在宿主写入时改变：`reorder(from, to)` 在松开时发出，且只在占位符离开了源行时发出。

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**拖拽本身无法在 Rust 卡片里展示。** 镜像没有指针引擎：拖动 TSX 的行，列表会重排，因为宿主施加了 `reorder`；Rust 卡片是同一列表的静止快照，它的 `rsx!` 从不执行手势。Rust 一侧从 prop 绘制拖拽的*状态*（见下），所以静态预览是它唯一能做到的。

## Rust 形态：状态镜像，而不是引擎

`DraggableList` 渲染的 DOM 与 `HkDraggableList` 在拖拽中渲染的相同，但它来自 prop 而不是来自手势。`dragging_index` 是 Vue 的 `drag.fromIndex`，`placeholder_index` 是 `drag.placeholderIndex`，不设 `placeholder_index` 时保持 Vue 自己的默认：占位符从源行开始。Vue 用 DOM 测量观察的每一个点，在这里要么是回调、要么是纯函数——`on_drag_start` 从行的按下发出，`on_drag_over` 从指针进入的行发出（浏览器自己的命中测试），而 `draggable_list_placeholder_for` 用宿主提供的中线重新跑 Vue 的中线遍历。指针捕获、克隆的幽灵（`div.hk-draggable-list-ghost` 不会被渲染——它的样式规则已注册，所以选择该类的宿主浮层会画出完全一样的外观）、5px 的待命迟滞（`draggable_list_armed`）与 300ms 的点击吞掉（`draggable_list_swallow_click`，带宿主保存的时间戳）都归宿主，因为在不存任何东西的镜像里这些一个都住不下。

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

第二个 Rust 列表是 TSX 卡片只能靠拖拽到达的状态：0 号行是变暗的源，2 号行写出 `data-placeholder="after"`。两张卡片都先展示**同一个静止列表**；Rust 一侧能拿到的只有这样一份等价快照，所以对比两者的读者应当拖动第一个 TSX 列表，并观察第二个 Rust 列表。

## 锁定、抓手通道与宿主定形的行

有三样东西决定一行能展示什么。`lockedKeys` 是唯一的锁定通道（按键匹配），它一次改变三个表面：行的 `data-locked`、隐藏的抓手，以及全锁定的根标记。`handle` 插槽替换每一行的默认抓手——传它是为了换一个字形，而不是为了挪动抓手，抓手所在的通道是固定的，好让行保持对齐。`actions` 插槽渲染在内容旁边的通道里（绝不在内容内部），所以无论行带着多少按钮，都保留一块整宽的表体，而被锁定的行仍然可以带动作。

`axis="horizontal"` 把行排成一条永不换行的行，只切换指针几何——待命读取 `|dx|` 而不是斜边长度，幽灵沿两个轴跟随，占位符比较水平中线。角色、插槽、保留的通道以及松开才提交的契约在两个轴上完全相同。`class` 追加在组件自己的根类之后；内容通道由宿主自行造型。

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

尾部通道在 Rust 里是逐条目的（`DraggableListItem::actions`），而 Vue 的它是组件级的一个插槽：给每个条目都填，DOM 就是逐字节相同的；一个都不填，就与 Vue 的「无插槽」输出一致；而混合情形——在 Vue 里不可能——只会在给了它的地方渲染通道。`axis` 在 Rust 没有对应物；镜像是竖向列表，它的 `handle` 插槽是每一行共用的那一个抓手。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**属性** — `DraggableList`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## 无障碍

- 根节点是 `role="list"`，每一行是 `role="listitem"`；无论 `label` 是否给它命名，结构都会被播报，所以请传 `label`（「Panel order」）并让行自己的文字有意义。
- 抓手是一幅画，不是控件：它没有角色、没有名字、没有 tabindex，是 `aria-hidden` 的装饰。重排手势仅限指针——键盘用户在本组件上没有等价物，所以当顺序重要时，请通过你自己的控件暴露同样的顺序改变（`actions` 插槽里的上移 / 下移按钮，或别的部件里的拖拽手柄）。
- 锁定状态由 `data-locked` 与隐藏的抓手表达，而不是 `aria-disabled`；如果锁必须到达辅助技术，请在行的内容里或在行自身控件的 `aria-label` 里说明。
- 关于拖拽什么都不播报：幽灵、占位符的边与源的变暗都是视觉状态。重排静默完成，所以宿主应当播报结果（一个 polite 实时区域，或让焦点留在被移动行自己的控件上）。

## 相关组件

- [DraggableGrid](./draggable-grid.md)——同样的手势，作用于一排排单元格，带一个追加插槽与一个幻影行。
- [ListRow](./list-row.md)——没有任何东西会重排时的静态行。
- [Table](./table.md)——这些列表所喂养的表格容器。
- [FilterBar](./filter-bar.md)——可重排列表通常所在其下的筛选行。
