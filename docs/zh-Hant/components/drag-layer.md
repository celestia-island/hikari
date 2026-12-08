---
title: 拖拽圖層
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer`（Vue）與 `DragLayer`（Rust）是 crate 邊界兩側的同一個元件：一個固定的滿視窗區覆蓋層，只在拖曳進行中才繪製——一張置中於指標的浮動預覽卡，加上選填的置中「Drop here」提示。兩半的 prop 表面是同樣五個欄位（`dragItem` / `drag_item`、`position`、`isDragging` / `is_dragging`、`showDropZones` / `show_drop_zones`、`class`），而兩半都不擁有手勢：座標與旗標由宿主算好傳進來，這一層負責把它們畫出來。

- 就地繪製自己拖曳回饋的可重排清單是 [HkDraggableList](./draggable-list.md)——它擁有按壓、閾值、鬼影與插入標記，所以不需要浮動卡片。
- 放置會落在真實格位或附加列的網格是 [HkDraggableGrid](./draggable-grid.md)；它的標記契約取代了這一層所要求的座標。
- 當你要的是定位而不是拖曳視覺時，[HkFloatingLayer](./floating-layer.md) 是那個對指標透明、固定在視窗區的帶狀層——同樣的分層想法，但沒有預覽卡，也沒有拖曳旗標。

## 匯入

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

Rust 形態是普通函式 `DragLayer(DragLayerProps { … })`，每個欄位都有預設值，所以在 `rsx!` 裡每個 prop 都可以省略。Vue 形態取同樣的欄位，只是用 Vue 的拼法：`dragItem`、`isDragging` 與 `showDropZones` 是 `drag_item`、`is_dragging` 與 `show_drop_zones` 的駝峰形式，而項目自己的欄位是 `id`、`label` 與 `itemType`，對應 Rust 的 `id`、`label` 與 `item_type`。

## 預覽卡與位置

旗標開著且提供了項目時，該項目會變成一張卡：第一行是 `label`，其下是 `itemType`，兩者都是純文字，字級分別為 14px 與 12px。卡片由 `position` 這一對定位，以 `left: {x}px; top: {y}px` 寫進節點，並自帶 `translate(-50%, -50%)`，所以這一對是卡片所懸掛的指標點，而不是它的左上角。兩半都逐字寫入座標——這一層從不讀指標、從不量測列、也從不轉換任何東西，所以算視窗區像素的宿主，傳進來的就是視窗區像素。

`id` 是宿主的記帳欄位；它被帶在項目裡，從不被繪製。卡片確實帶一個淡入縮放的進場動畫（150ms），那是下面的快照顯示不出來的，而真實手勢每次拖曳開始付一次。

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

卡片是靜止幀：快照在旗標已開著的狀態下掛載這一層，所以座標是固定的，沒有任何東西跟著指標。

## 放置提示

`showDropZones` 在同一個覆蓋層裡加上第二個區塊：一個滿內縮的區容器，裝著一個虛線的「Drop here」盒，由它自己的行內樣式置中，帶主色的虛線邊框、淡色調與一條懸停規則。那個盒是**存在提示，不是放置目標**——覆蓋根的 `pointer-events: none`，所以那個盒對指標是無作用的，樣式表自己的 `:hover` 規則也永遠不會觸發。需要真正放置目標的宿主，請在這一層之外實作與接線。

提示的文字是唯一不是 prop 的字串，而兩半填充它的方式不同：Vue 讀目錄鍵 `hikari::dragLayer.dropHere`，所以提示跟著頁面的語言；Rust 寫的是字面 `"Drop here"`。若 Rust 那一半必須一致，請透過你自己的文案傳一句翻譯；或者關掉提示，由你自己播報有效目標。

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

## 開關與類別鉤子

整個元件是一個條件，而且疊了兩層：`isDragging` 把關覆蓋層，`dragItem` / `showDropZones` 把關它裡面的兩個區塊。所以頁面可以無條件掛載這一層，而沒有拖曳在跑時不付任何代價——Vue 回傳 `null`，Rust 回傳 `VNode::empty()`，兩者都不發出包裝節點。`class` 接在固定根自己的類別清單（`hk-drag-layer`）上，是宿主的鉤子：Vue 那一半在空字串時不接，Rust 那一半連尾隨空格一起接上，而兩個差別都看不出來。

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

## 脫離的預覽與表面內回饋

取代這個元件大部分呼叫點的那一對，把回饋畫在來源表面**裡面**：變暗的列、插入邊、幻影列，由列本身的 `data-dragging` 與 `data-placeholder` 屬性驅動。那些元件量的是中點而不是像素，所以宿主交給它們的是一個索引，不是一對座標。

較新的一對沒有給頁面的，是脫離清單的預覽。若某個頁面真的需要一個，這就是它出貨的形狀——而卡片刻意很薄：兩行文字、沒有互動性，因為手勢所有有趣的部分都留在宿主身上。選擇啟用鏡像鬼影類別（`hk-draggable-list-ghost` 或 `hk-draggable-grid-ghost`）的宿主自建覆蓋層，會以與 Vue 執行環境相同的樣式表規則繪製，那是另一個受支援的答案。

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

## 無障礙

- 覆蓋層什麼都不播報。它是純 `div` 與文字的固定層，沒有角色、沒有即時區域、也沒有焦點，所以螢幕閱讀器使用者在拖曳開始時學不到東西，結束時也學不到。
- 提示是 `pointer-events: none` 層裡的裝飾文字：不是按鈕、不可聚焦、也不會被播報成目標。永遠不要靠它來傳達某個放置是有效的。
- 兩半都無法用鍵盤到達，而卡片那兩行只有在使用者導覽進這一層時才會被讀到，而他們通常做不到。
- 因為手勢歸宿主，可及路徑也歸宿主：在你自己的即時區域裡播報拖曳開始與放置結果，並在順序要緊的地方提供鍵盤替代方案（移動按鈕、重排選單）。
- 同樣的限制也適用於表面內那一對——它們的把手是裝飾，重排是純指標的——所以改用它們縮小了表面，卻本身沒有給你鍵盤路徑。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**屬性** — `DragLayer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 相關元件

- [HkDraggableList](./draggable-list.md) —— 當前的可重排清單，帶表面內的拖曳回饋。
- [HkDraggableGrid](./draggable-grid.md) —— 當前的可重排網格，帶附加插槽與幻影列。
- [HkFloatingLayer](./floating-layer.md) —— 對指標透明、固定在視窗區的介面層，沒有預覽卡。
- [HkDragDropTree](./drag-drop-tree.md) —— Rust 的樹重排表面，帶真正的放置目標。
