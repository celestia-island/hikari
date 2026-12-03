---
title: DraggableGrid 可拖拽网格
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid 可拖拽网格

`HkDraggableGrid` 是一个可重排网格：一排排单元格，每个单元格由一个抓手加一块表体组成，按下并移动会把单元格放进一个真实单元格位、某一行的追加插槽，或最后一个之后的一个幻影行。与它的列表兄弟一样，它拥有手势与标记，数组归宿主所有——`reorder(from, to)` 上报的是地址，从不是一张被改动过的网格。

- 当对象落在一块用户可以重新排列的马赛克里时用它——仪表盘的瓷贴、画廊的画框、钉住的看板。单列的情形用列表 [DraggableList](./draggable-list.md)；从不重排的网格，用 [Masonry](./masonry.md) 或 [Table](./table.md)。
- 各排是参差的：`rows` 是 `GridItem[][]`，每一排可以带不同的数量。一个单元格是 `{ key, … }`，`key` 既是 patch 里的单元格身份，也是拖拽载荷里的身份。
- **追加插槽是契约的一部分。** 一次落下可以落在某排最后一个单元格之后一格（该排追加），也可以落进最后一个真实排之后的幻影行（新的一排出现在宿主选择放置的位置）。

## 导入

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

Rust 形态是 `DraggableGrid(DraggableGridProps { … })`，由 `DraggableGridItem::new(key, content)` 构造成 `Vec<Vec<…>>` 来喂养。在 `rsx!` 里只有两个拖拽 prop 是可选的标志——`rows`、`locked_keys` 与 `class` 同样可以省略。

## 单元格、地址与落点空间

一个地址是 `{ row, col }`。**真实单元格**是 `col < row_len`；某一排的**追加插槽**是 `col == row_len`；**幻影行**是 `row == len(rows) && col == 0`。前两者是指针能产生的，第三个只在满排重定向占位符之后出现——一排达到容量（`MAX_COLS = 3`）且不持有源时，会把占位符推到下一排的第一个位置。

标记：源单元格变为 `data-dragging="true"`，同时根节点带 `data-dragging=""`；占位单元格画它的左边缘（`data-placeholder="before"`），它落在其后的那一排画右边缘（`data-placeholder-row="after"`），幻影则渲染为 `.hk-draggable-grid-row-phantom`，带一个目标单元格。每一排带 `data-cols` 与 `--hk-grid-cols` 自定义属性（至少为 1，好让空排仍然可读）。

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**快照里跑不了拖拽。** 用鼠标移动一个 TSX 单元格：占位符跟着指针走，一排末尾的追加插槽可以够到，落下会到达 `reorder`。Rust 卡片把同样的网格渲染为静止态；它的 prop 反而描述一帧拖拽中的画面（见下一节），`rsx!` 里没有任何东西会启动手势。

## Rust 形态：键给出地址，prop 给出状态

镜像的拖拽是 `dragging_key`（一个单元格键，被解析成它按行优先的第一个地址）加上 `placeholder`（一个 `DraggableGridAddress`）。不设 `placeholder` 时保持源地址，也就是 Vue 在按下时刻的值。`on_drag_start` 从单元格的按下发出，上报 `DraggableGridDrag { from, key }`；`on_drag_over` 上报指针进入的单元格；`on_drop` 上报 `DraggableGridDrop { from, to }`——与 Vue 的 `reorder` 发出的同一对——而 `on_drag_end` 结束手势。

Vue 测量的一切在这里都是算术：`draggable_grid_row_for` 遍历排中线，`draggable_grid_col_for` 遍历一排的单元格中线并回退到追加插槽（`cell_mids.len()`），`draggable_grid_full_row_redirect` 移植容量规则，`draggable_grid_address_in_bounds` 在宿主给的占位符成为落点之前对它把关。幽灵、指针捕获、缩放除法与帧调度都归宿主——镜像渲染 `div.hk-draggable-grid-ghost` 的样式规则，但不渲染那个节点。

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

第二个 Rust 网格是幻影行打开时的状态：占位符位于 `(2, 0)`——越过两个真实排——所以 `.hk-draggable-grid-row-phantom` 渲染在网格下方。没有任何 TSX prop 能要求那一帧；TSX 卡片只有拖到最后一排之后才能到达它。

## 填充、追加插槽与几何辅助函数

各排按单元格数填充：一排三个、两个、一个——参差的形状由你构建，样式表的 `--hk-grid-cols` 让每一排的拉伸保持一致。追加插槽是合法的落点但**不是单元格**，所以要把网格摊平给线性 API 的宿主应当使用 `draggable_grid_linear_index`（对插槽返回 `None`）与 `draggable_grid_address_at`（它在同样参差的排上的逆运算），而不是去猜步长。

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

空排仍然占一列（`draggable_grid_col_count`），好让它的插入标记与 `flex-basis` 让这一排保持可读；空排也不拥有线性索引，所以 `draggable_grid_address_at(&[[], [a]], 0)` 是 `(1, 0)`。`handle` 插槽替换每个单元格上的抓手，而 `class` 追加到根节点。这里没有轴的选择——网格有两个。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**属性** — `DraggableGrid`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## 无障碍

- 网格是**纯视觉布局**：没有 `role`、没有 `aria-label`，单元格是普通的 `div`，以一幅画作抓手。屏幕阅读器只按 DOM 顺序看到单元格内容，别的什么也没有，所以如果单元格顺序承载意义，请在你自己的标记里镜像它（嵌套列表，或带标签的控件），而不是依赖本组件。
- 抓手是没有角色、没有 tabindex 的装饰，重排手势仅限指针。当重排是一项要求而不仅是便利时，请在单元格内容里提供键盘路径——上 / 左 / 右 / 下按钮、一个「移动」菜单，或一个按顺序选择的控件。
- 被锁定的单元格（`lockedKeys`）只标以 `data-locked` 与隐藏的抓手；该状态不会到达辅助技术。请在单元格自己的内容里说明，或者把该单元格的键盘移动控件也禁用。
- 拖拽不产生任何播报——变暗、边缘与幻影都是视觉的。如果重排是某项任务的一部分，请在一个实时区域里播报落下，并让焦点留在被移动单元格内的某个控件上。
- 把排容量固定在三是布局惯例，不是语义惯例：一排若容纳的单元格超过 `MAX_COLS`，就根本无法被留给下一排的追加，幻影重定向对它也从不触发。

## 相关组件

- [DraggableList](./draggable-list.md)——单列的兄弟组件，带一个锁标记，列表把它变成一个收拢的抓手通道。
- [Masonry](./masonry.md)——瓷贴永不移动时的静态马赛克。
- [Table](./table.md)——表格数据的行容器。
- [FilterBar](./filter-bar.md)——看板或名册上方的那条带。
