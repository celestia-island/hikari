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

`HkDraggableList` 是可重排的清單：`role="list"` 的列直欄，每列行首邊一個把手、尾端一個動作車道，按下並移動會把新順序交給宿主，而不是自己為它做動畫。它擁有手勢（閾值、鬼影、佔位標記、點擊防護）與標記；列的順序仍是宿主的陣列。

- 當物件有個使用者能改的順序時用它——因素階梯、儲存檢視的欄順序、任務佇列。沒人重排的清單，用 [ListRow](./list-row.md) 或 [Table](./table.md) 更簡單；二維重排的圖磚網格，用 [DraggableGrid](./draggable-grid.md)。
- 元件**從不重排自己的 props**。`reorder(fromIndex, toIndex)` 是請求：宿主把它套到自己的陣列並把新的傳回去，所以每次重排都是一次可復原的寫入。
- 清單上方的篩選屬於 [FilterBar](./filter-bar.md) 或 [FilterTrigger](./filter-trigger.md)；本頁只涵蓋清單。

## 匯入

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

Rust 形態是普通函式 `DraggableList(DraggableListProps { … })`，由 `DraggableListItem::new(key, content)`（以及 `.with_actions(…)`）餵入。在 `rsx!` 裡 `items`、`locked_keys` 與 `class` 可以省略；兩個拖曳 props 是 `Option`，預設為「已安定」。

## 列、key 與拖曳生命週期

一個項目是 `{ key, locked?, … }`：`key` 是這一列的身分（它的補丁 key，也是事件處理器回報的東西），`locked` 被接受卻從不被讀——鎖定只用 `lockedKeys` 表達。列內容體與動作車道來自 `item` 與 `actions` 插槽（各收到 `{ item, index, locked }`）。列是 `role="list"` 裡的 `role="listitem"`，而清單的無障礙名稱是 `label`（`aria-label`）；沒有它，清單仍是清單，只是無名。

一次拖曳釘住三樣看得見的東西。**來源列**變 `data-dragging="true"`（變暗）；手勢進行中根帶 `data-dragging=""`；**佔位下方**的那一列，位在來源之上時帶 `data-placeholder="before"`，在之下時帶 `after`——那個邊就是這一列將要移進去的空隙。鎖住的列變 `data-locked="true"` 並隱藏把手（`data-hidden`），車道仍保留，所以內容欄保持對齊。當每一列都被鎖住，根帶 `data-all-locked="true"`，樣式表收合車道——不能重排的清單，不該顯示什麼都不做的把手。

順序只在宿主寫入時改變：`reorder(from, to)` 在放開時觸發，而且只在佔位移離來源列時才觸發。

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

**拖曳本身無法在 Rust 卡片裡展示。** 鏡像沒有指標引擎：拖 TSX 的列，清單會重排，因為宿主套用了 `reorder`；Rust 卡片是同一份清單的已安定快照，而它的 `rsx!` 從不執行手勢。Rust 一側從 props 畫拖曳的*狀態*（見下），所以靜態預覽就是它所能是的一切。

## Rust 形態：狀態鏡像，不是引擎

`DraggableList` 渲染與 `HkDraggableList` 拖曳中相同的 DOM，只是從 props 而不是從手勢來。`dragging_index` 是 Vue 的 `drag.fromIndex`，`placeholder_index` 是 `drag.placeholderIndex`，而略過 `placeholder_index` 會保留 Vue 自己的預設：佔位從來源列開始。Vue 用 DOM 量測所觀察的每一個點，在這裡要嘛是回呼、要嘛是純函式——`on_drag_start` 由列的按壓觸發，`on_drag_over` 由指標進入的列觸發（瀏覽器自己的命中測試），而 `draggable_list_placeholder_for` 從宿主提供的中點重跑 Vue 的中點走法。指標捕獲、複製的鬼影（`div.hk-draggable-list-ghost` 不被渲染——它的樣式表規則已註冊，所以選擇啟用該類別的宿主覆蓋層會畫得一模一樣）、5px 上膛遲滯（`draggable_list_armed`）與 300ms 點擊吞掉（`draggable_list_swallow_click`，連同宿主保留的時間戳）都歸宿主，因為它們沒有一個能活在什麼都不存的鏡像裡。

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

第二個 Rust 清單是 TSX 卡片只能靠拖曳到達的狀態：第 0 列是變暗的來源，第 2 列寫 `data-placeholder="after"`。兩張卡片都先展示**同一份已安定清單**；在 Rust 一側只能取得等價的快照，所以比較兩者的讀者應該拖第一份 TSX 清單，然後看第二份 Rust 清單。

## 鎖定、把手車道與宿主形狀的列

三件事決定一列能顯示什麼。`lockedKeys` 是唯一的鎖通道（依 key 比對），而它一次改變三個表面：該列的 `data-locked`、它隱藏的把手，以及全鎖的根標記。`handle` 插槽在每一列取代預設把手——傳它是為了畫不同字形，不是為了移動把手，因為把手的車道是固定的，好讓列保持對齊。`actions` 插槽渲染在內容旁邊的車道裡（絕不在裡面），所以一列不論帶幾顆按鈕都保有一個滿寬的內容體，而鎖住的列仍可帶動作。

`axis="horizontal"` 把列排成永不換行的一列，且只切換指標幾何——上膛讀的是 `|dx|` 而不是斜邊，鬼影兩個軸都跟，而佔位比較水平中點。角色、插槽、保留的車道與放開即提交的契約在兩個軸上都相同。`class` 接在元件自己的根類別之後；內容車道歸宿主設樣式。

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

尾端車道在 Rust 是逐項的（`DraggableListItem::actions`），而 Vue 的是單一元件層級插槽：每一項都填，DOM 就逐位元相同；一項都不填，就對上 Vue 的無插槽輸出；而那個混合情形——在 Vue 不可能——只在被給的地方渲染車道。`axis` 在 Rust 沒有對應；鏡像是垂直清單，而它的 `handle` 插槽是每一列的唯一把手。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**屬性** — `DraggableList`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 根是 `role="list"`，每一列是 `role="listitem"`；不論 `label` 是否為它命名，結構都會被播報，所以請傳 `label`（「Panel order」）並讓列自己的文字有意義。
- 把手是圖形，不是控制項：它不帶角色、不帶名稱、沒有 tabindex，是 `aria-hidden` 的裝飾。重排手勢是純指標的——鍵盤使用者在這個元件上沒有等價操作，所以當順序要緊時，請經由你自己的控制項揭露同樣的順序變更（`actions` 插槽裡的往上／往下按鈕，或別的元件裡的拖曳把手）。
- 鎖定狀態由 `data-locked` 與隱藏的把手表達，而不是 `aria-disabled`；若鎖必須到達輔助技術，請在列內容裡說明，或在該列自己控制項的 `aria-label` 裡說明。
- 拖曳的相關一切都不被播報：鬼影、佔位邊與來源變暗都是視覺狀態。重排會無聲完成，所以宿主應該播報結果（一個禮貌的即時區域，或讓焦點留在被移動列自己的控制項上）。

## 相關元件

- [DraggableGrid](./draggable-grid.md) —— 同一手勢用在格子列上，帶附加插槽與幻影列。
- [ListRow](./list-row.md) —— 靜態列，當沒有任何東西重排時。
- [Table](./table.md) —— 這些清單所餵入的表格容器。
- [FilterBar](./filter-bar.md) —— 可重排清單通常坐在其下的篩選列。
