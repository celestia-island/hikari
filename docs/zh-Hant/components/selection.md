---
title: Selection 選擇欄
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection 選擇欄

`Selection` 是一個舊版遷移表面：Rust crate 的選擇欄——由 key 清單建出的核取方塊形（或單選形）列堆疊——繪出的形狀是真的，原生控制項不是；見「無障礙」，另加一列由宿主自己的全部可選 key 清單驅動的「全選」。它只渲染欄：沒有表格、沒有表頭、沒有資料列。

新程式碼不應該把它掛在表格旁邊。`HkTable` 自帶選擇：`selectable` 自己加上前導核取方塊欄與它的全選表頭，而所選列經由 `v-model:selectedRows` 回報。網格磚而不是列的選擇是 `HkSelectionGrid` / `HkSelectionWaterfall`。

- 遷移在格的旁邊渲染這個欄的 Rust 頁面時用 `Selection`；新表格請用 `HkTable` 的 `selectable`。
- 它的逐列手足是 [RowSelection](./row-selection.md)——一列一個自繪核取方塊，而 `Selection` 自己為每列畫 input——依賴之前請先讀「無障礙」下的 input 缺陷。
- 帶標籤的獨立核取方塊是 `HkCheckbox`；篩選值晶片是 [FilterChip](./filter-chip.md)。

## 匯入

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection` 是普通函式 `Selection(SelectionProps { … })`。在 `rsx!` 裡每個欄位都可以省略：`row_keys` 與 `available_keys` 預設空清單、`selection_type` 預設 `SelectionType::Checkbox`、`fixed_column` 預設 `false`、`class` 預設 `""`、`on_change` 預設 `None`——但 `total_rows` 也有手寫預設 `0`，元件從不讀它，所以列數只來自 `available_keys`。`SelectionProps` 在 prelude 裡；`SelectionType` 不在，所以指名該列舉的宿主從 `hikari_components` 取它（寫在 `rsx!` 裡的列舉值不需要匯入）。

## 核取方塊與全選列

外層 `<div>` 是 `hk-row-selection hk-selection-column`，`fixed_column` 開時加上 `hk-selection-fixed`；內層 `<div>` 重複 `hk-selection-column`（與 `hk-selection-fixed`）並持有列。每個 key 變成一個 `div.hk-selection-row` → `label.hk-selection-item` → `input.hk-selection-checkbox`，以 key 作為它的文字。

核取方塊型別在 key 列**之後**再附加一列：`div.hk-selection-header` → `label.hk-selection-all` → 沒有文字也沒有自己標籤的 input。它的 `checked` 跟隨元件從 `available_keys` 推導的「全選」signal——不是從 `total_rows`。

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## 單選、預選 key 與固定欄

`selection_type: SelectionType::Radio` 交換 input 型別並給每個 input 共用的 `name="hk-selection-radio-group"`，所以瀏覽器把它們當一組——而全選列消失。`row_keys` 是宿主的當前選取：它種下已勾選的 input，也是元件在使用者按壓時所保持的值。`fixed_column` 只是類別（`hk-selection-fixed`）；樣式表為固定變體設定樣式，定位歸表格。

`class` 在調色板類別之後接在外層 `<div>` 上，是這個欄唯一的樣式鉤子——沒有 `style` prop。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## 按壓做什麼

`on_change` 是 `EventHandler<Vec<String>>`；它在按壓之後以新 key 清單觸發——已選的按壓 key 被移除，未選的加入，而單選時清單清空成只有那個 key。全選列在全部已選時寫空清單，否則寫整個 `available_keys` 清單，並呼叫同一個處理器。

快照是宣告式的，不執行處理器，所以範例只展示 `row_keys` 所產生的狀態。另注意單選欄的按壓**把 key 附加到清單**；「只有一個」的視覺來自共用的 `name`，不是元件強制單鍵。

<!-- api:start -->
## API

### Rust

**屬性** — `Selection`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## 無障礙

- **input 永不成為原生控制項。** 鏡像把屬性名寫成原始識別字（`r#type`），rsx 原樣發出，所以渲染出的標記是 `<input name="" r#type="checkbox" class="hk-selection-checkbox">`——`type` 屬性永不出現，瀏覽器把元素當純文字 input。已藉渲染元件驗證：三列產生三個這樣的元素。在原始碼寫出字面 `"type"` 鍵之前，不要把它們描述成核取方塊或單選鈕，而任何真表單請改由宿主繪製控制項。
- 正因如此，key 文字只能經由鏡像也發出的 `<label>` 包裝被點擊——點擊仍切換列狀態，但輔助技術播報的是無型別 input，不是核取方塊。
- 全選 input **完全沒有無障礙名稱**：它坐在沒有文字、沒有 `aria-label`、沒有 `title` 的 `label` 裡。螢幕閱讀器使用者聽到一個什麼都沒附的無名欄位；請給這個欄一個帶文字的真表頭格（或表格的說明），好讓意義可得。
- 全選 input 沒有 `aria-checked="mixed"`：元件追蹤「不確定」signal 但永不寫到 DOM，所以部分選取不被播報。
- 沒有東西得到群組角色或名稱，而列是純 `div`：欄不被宣告為清單，而它各列的名稱只被逐一讀出。
- 列不帶 `aria-selected` / `aria-current`；當這個欄坐在表格裡時，列語意來自表格，不是這個元件。

## 相關元件

- `HkTable` —— 內建選擇欄（`selectable` + `v-model:selectedRows`）的 Vue 表格；手放 `Selection` 的替代品。
- [RowSelection](./row-selection.md) —— 自繪的單列核取方塊。
- [Cell](./cell.md) —— 坐在這個欄旁的資料格。
- `HkSelectionGrid` —— 磚而不是表格列的選擇。
- [Table](./table.md) —— 這個欄所為而寫的 Rust 表格之元件頁。
