---
title: DragLayer 拖拽圖層（舊件）
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer 拖拽圖層（舊件）

`DragLayer` 是 Rust crate 較早的拖曳視覺化：一個固定的滿視窗區覆蓋層，在 `is_dragging` 為 true 時，於 `(x, y)` 位置渲染**浮動預覽卡**，加上選填的置中「Drop here」區。`DragItem` 是填充預覽的形狀。本頁記載的是一個**舊版遷移表面**——它讓既有的 Rust 頁面繼續建得起來；新表面應該用 [DraggableList](./draggable-list.md) 或 [DraggableGrid](./draggable-grid.md)，它們的拖曳狀態與標記契約才是當前的一對。

- **沒有 Vue 對應件，也沒有鏡像。** 沒有 `HkDragLayer`：這是鏡像前 crate 留下的僅限 Rust 元件，與 Vue barrel 裡的任何東西都不同名。
- 它**不擁有任何手勢**——不是按壓、不是命中測試、不是放置。宿主自己算出 `position` 與 `is_dragging` 傳進來；這一層把它們畫出來。
- 當前這一對把拖曳回饋畫在來源表面*裡面*（變暗的列、插入邊、幻影列）。除非某個頁面仍依賴自由浮動的預覽卡，否則請用那些。

## 匯入

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer` 是普通函式 `DragLayer(DragLayerProps { … })`。在 `rsx!` 裡每個 prop 都可以省略：`drag_item` 是 `None`，`position` 是 `(0, 0)`，兩個布林都是 `false`，`class` 是空字串。

## 預覽卡與位置

覆蓋層除非 `is_dragging` 為 true，否則什麼都不渲染——整個元件就是一個條件，所以頁面可以無條件掛載它，而沒有拖曳在跑時不付任何代價。旗標開著時，`drag_item`（一個 id、一個 `label` 與一個 `item_type`）變成一張卡片：標籤在第一行、類型在它下方，兩者都是純文字。卡片由 `position` 這一對定位，以 `left: {x}px; top: {y}px` 寫進節點——宿主轉換它的指標座標，這個元件從不讀指標。

`class` 由頁面自己的字串接在根的類別清單上，與調色板的拖曳層類別並列——那是仍在用這個元件的頁面所依賴的唯一宿主鉤子。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

舊版預覽的靜止幀：卡片在 (24, 24)。覆蓋層本身固定在視窗區並畫在所有東西之上，所以只在頁面上的預覽自然會顯示它在範例表面之上。

## 放置區覆蓋層

`show_drop_zones` 在同一個覆蓋層裡加第二個區塊：一個滿內縮的區容器，裝著一個虛線的「Drop here」盒，由它自己的行內樣式置中，帶主色的虛線邊框與淡色調。它是**存在提示，不是放置目標**——覆蓋根的 `pointer-events: none`，所以不論樣式表自己的 `:hover` 規則怎麼說，那個盒對指標都是無作用的，需要真正放置目標的宿主自己實作與接線。與卡片一樣，它只在 `is_dragging` 開著時渲染。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## 從它遷移出去

當前這一對以相反的順序取代這個元件的兩半：**拖曳回饋**現在由來源表面自己渲染——列或格上的 `data-dragging`、`data-placeholder` / `data-placeholder-row` 邊、網格裡的幻影列與宿主掛載的鬼影類別——而**位置**不再是 prop，而是宿主擁有的量測（`draggable_list_placeholder_for`、`draggable_grid_row_for` / `draggable_grid_col_for` 取的是中點，不是像素）。

較新的一對沒有給遷移頁面的，是脫離清單的自由浮動預覽。若頁面真的需要一個，選擇啟用鏡像鬼影類別（`hk-draggable-list-ghost` 或 `hk-draggable-grid-ghost`）的宿主覆蓋層，會以與 Vue 執行環境相同的樣式表規則繪製——那才是受支援的形狀；遷移進行中才保留 `DragLayer`。

<!-- api:start -->
## API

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

## 無障礙

- 覆蓋層在要緊的意義上對輔助技術是不可見的：它是純 `div` 與文字的固定層，沒有角色、沒有即時區域、沒有焦點。螢幕閱讀器使用者從它身上學不到東西——拖曳開始時不播報，結束時也不播報。
- 「Drop here」盒是 `pointer-events: none` 層裡的裝飾文字。它不是按鈕、不可聚焦、也無法教；不要靠它來傳達有效目標。
- 若使用者導覽進這一層，卡片的標籤與類型文字會依 DOM 順序被讀到，而他們通常不會——這一層不可聚焦。
- 因為手勢歸宿主，可及路徑也歸宿主：在你自己的即時區域裡播報拖曳開始與放置結果，並在順序要緊時提供鍵盤替代方案（移動按鈕、重排選單）。
- 當前這一對（[DraggableList](./draggable-list.md)、[DraggableGrid](./draggable-grid.md)）有同樣的限制——它們的把手是裝飾，重排是純指標的——所以遷移縮小了表面，卻本身沒有解決鍵盤路徑。

## 相關元件

- [DraggableList](./draggable-list.md) —— 當前的可重排清單，帶表面內的拖曳回饋。
- [DraggableGrid](./draggable-grid.md) —— 當前的可重排網格，帶附加插槽與幻影列。
- 當前這一對完全沒有浮動預覽：兩者都就地畫回饋，而宿主掛載的鬼影是這一層卡片最接近的替代品。
