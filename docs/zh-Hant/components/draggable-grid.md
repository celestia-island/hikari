---
title: DraggableGrid 可拖拽網格
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid 可拖拽網格

`HkDraggableGrid` 是可重排的網格：一列列的格子，每格一個把手加一個內容體，按下並移動會把格子放到真實的格子槽、某一列的附加插槽，或最後一列之後的幻影列。像它的清單手足一樣，它擁有手勢與標記，而陣列歸宿主——`reorder(from, to)` 回報位址，從不回報被改動的網格。

- 當物件排在使用者能重新排列的馬賽克裡時用它——儀表板的圖磚、畫廊的畫框、釘住的板。單欄用清單 [DraggableList](./draggable-list.md)；從不重排的網格用 [Masonry](./masonry.md) 或 [Table](./table.md)。
- 各列參差：`rows` 是 `GridItem[][]`，每一列可以有不同數量。一格是 `{ key, … }`，而 `key` 是該格在補丁與拖曳負載裡的身分。
- **附加插槽是契約的一部分。** 放置可以落在某列最後一格之後一格（該列附加），或落在最後一列之後的幻影列（新的一列出現在宿主選擇放它的地方）。

## 匯入

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

Rust 形態是 `DraggableGrid(DraggableGridProps { … })`，由 `DraggableGridItem::new(key, content)` 建成 `Vec<Vec<…>>` 餵入。在 `rsx!` 裡只有兩個拖曳 props 是選填旗標——`rows`、`locked_keys` 與 `class` 也可以省略。

## 格子、位址與放置空間

一個位址是 `{ row, col }`。**真實格子**是 `col < row_len`；某一列的**附加插槽**是 `col == row_len`；**幻影列**是 `row == len(rows) && col == 0`。前兩者是指標能產生的，第三個只在滿列把佔位重導之後出現——已達容量（`MAX_COLS = 3`）且不持有來源的列，會把佔位推到下一列的第一個槽。

標記：來源格變 `data-dragging="true"`，而根帶 `data-dragging=""`；佔位格畫出它的左邊（`data-placeholder="before"`），它落在之後的那一列畫出右邊（`data-placeholder-row="after"`），而幻影渲染為 `.hk-draggable-grid-row-phantom`，帶單一目標格。每列帶 `data-cols` 與 `--hk-grid-cols` 自訂屬性（至少 1，好讓空列仍可辨識）。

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

**拖曳無法在快照裡執行。** 用滑鼠移動一格 TSX 格子：佔位跟著指標，列尾的附加插槽可達，而放置會到達 `reorder`。Rust 卡片渲染的是已安定的同一個網格；它的 props 改為描述拖曳中的一幀（下一節），而 `rsx!` 裡沒有任何東西會開始手勢。

## Rust 形態：位址來自 key，狀態來自 props

鏡像的拖曳是 `dragging_key`（一個格子 key，解析成它的第一個列優先位址）加上 `placeholder`（一個 `DraggableGridAddress`）。略過 `placeholder` 會保留來源位址，那是 Vue 在按壓時的值。`on_drag_start` 由某格的按壓觸發並回報 `DraggableGridDrag { from, key }`；`on_drag_over` 回報指標進入的格子；`on_drop` 回報 `DraggableGridDrop { from, to }`——Vue 的 `reorder` 所發出的同一對——而 `on_drag_end` 結束手勢。

Vue 所量測的一切在這裡都是算術：`draggable_grid_row_for` 走列中點，`draggable_grid_col_for` 走某列的格子中點並回落到附加插槽（`cell_mids.len()`），`draggable_grid_full_row_redirect` 移植容量規則，而 `draggable_grid_address_in_bounds` 在宿主提供的佔位成為放置目標之前把它閘控住。鬼影、指標捕獲、縮放除法與幀排程歸宿主——鏡像註冊了 `div.hk-draggable-grid-ghost` 的樣式表規則，但不渲染該節點。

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

第二個 Rust 網格是幻影列的開啟狀態：佔位在 `(2, 0)`——越過兩個真實列——所以 `.hk-draggable-grid-row-phantom` 渲染在網格下方。沒有任何 TSX prop 能要求那一幀；TSX 卡片只能靠拖過最後一列到達它。

## 填充、附加插槽與幾何輔助項

各列依格子數填充：一列三格、兩格、一格——參差形狀由你建，而樣式表的 `--hk-grid-cols` 讓每列的拉伸保持誠實。附加插槽是合法的放置目標，但**不是格子**，所以為線性 API 平坦化網格的宿主，應該用 `draggable_grid_linear_index`（對插槽回傳 `None`）與 `draggable_grid_address_at`（它在同樣參差列上的反函式），而不是猜一個跨距。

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

空列仍佔一欄（`draggable_grid_col_count`），好讓它的插入標記與 `flex-basis` 保持這一列可辨識；空列也沒有線性索引，所以 `draggable_grid_address_at(&[[], [a]], 0)` 是 `(1, 0)`。`handle` 插槽在每一格上取代把手，而 `class` 接在根上。這裡沒有軸的選擇——網格有兩個。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**屬性** — `DraggableGrid`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 網格是**純視覺版面**：沒有 `role`、沒有 `aria-label`，而格子是純 `div`、以一個圖形作為把手。螢幕閱讀器依 DOM 順序看到格子內容，別的沒有，所以若格子順序帶意義，請在你自己的標記裡鏡像它（巢狀清單，或具名控制項），而不是依賴這個元件。
- 把手是沒有角色、沒有 tabindex 的裝飾，而重排手勢是純指標的。當重排是需求而不是便利時，請在格子內容裡提供鍵盤路徑——上／左／右／下按鈕、一個「移動」選單，或依順序選取。
- 鎖住的格子（`lockedKeys`）只以 `data-locked` 與隱藏的把手標示；狀態沒有到達輔助技術。請在格子自己的內容裡說明，或也停用該格的鍵盤移動控制項。
- 拖曳不產生任何播報——變暗、邊與幻影都是視覺的。若重排是某個任務的一部分，請在即時區域裡播報放置，並讓焦點留在被移格子內的一個控制項上。
- 把列容量固定在三，是版面慣例而不是語意慣例：持有超過 `MAX_COLS` 格的列，就是無法被留下供下一列附加，而幻影重導對它永不觸發。

## 相關元件

- [DraggableList](./draggable-list.md) —— 單欄手足，帶一個清單會把它變成收合把手車道的鎖標記。
- [Masonry](./masonry.md) —— 靜態馬賽克，當圖磚從不移動時。
- [Table](./table.md) —— 表格資料的列容器。
- [FilterBar](./filter-bar.md) —— 板或名冊上方的條。
