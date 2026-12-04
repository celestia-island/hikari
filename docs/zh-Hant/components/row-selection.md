---
title: RowSelection 行選擇
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection 列選擇

`RowSelection` 是一個舊版遷移表面：Rust crate 單一列的選擇控制項——一個樣式表原本會藏在手繪控制項下的 input（它的類別今天沒有樣式表規則——見「無障礙」），由宿主的 `selected_keys` 勾選，並在按壓時回報列 key。它是選擇欄的逐列一半；畫出每列與全選列的欄是 [Selection](./selection.md)。

新程式碼應該用 `HkTable` 的 `selectable` 欄，它為每列渲染一個核取方塊加上它的全選表頭，並經由 `v-model:selectedRows` 回報所選列。完全與列無關的獨立核取方塊是 `HkCheckbox`。

- 遷移畫自己列標記、又需要在列首放控制項的 Rust 頁面時用 `RowSelection`；新表格請用 `HkTable` 的 `selectable`。
- 它能畫的兩種形狀是帶勾選字形的核取方塊與帶實心圓點的單選鈕，由 `selection_type` 選。
- 擁有每列的欄是 [Selection](./selection.md)；它旁邊的資料格是 [Cell](./cell.md)。

## 匯入

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection` 是普通函式 `RowSelection(RowSelectionProps { … })`。在 `rsx!` 裡 `row_key` 可以省略（空字串），即使它是唯一沒有預設值的欄位——巨集會填它——所以每個 prop 都有值；`selected_keys` 預設空、`selection_type` 預設 `SelectionType::Checkbox`、`class` 預設 `""`、`on_select` 預設 `None`。`RowSelectionProps` 在 prelude 裡而 `SelectionType` 不在（指名它時請從 `hikari_components` 取）。

## 一個核取方塊

控制項是 `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input`（若有樣式表覆蓋它的類別，那個 input 原本會藏在視線外——見「無障礙」）→ `span.hk-row-selection-custom`，而 `row_key` 在 `selected_keys` 裡時後者得到 `hk-row-selection-checked`。已勾選的核取方塊在那個 span 裡加上勾選 SVG；未勾選的留空。

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## 單選形狀

`selection_type: SelectionType::Radio` 把繪出的控制項換成圓點：已勾選的單選鈕渲染 `span.hk-row-selection-radio-dot` 而不是勾選，而每個實例共用 `name="hk-selection-radio-group"`，好讓瀏覽器讓它們互斥。

input 的屬性名寫成原始識別字（`r#type`），所以不論什麼模式，`type` 屬性都不會到達 DOM。可見形狀與共用的 `name` 來自 `selection_type`；「type」不跟隨它——見「無障礙」。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## 在一列裡，以及宿主類別

元件不取列內容：它就是控制項，而宿主把它放在列自己的標記旁邊（上面的樣本在 flex 列裡把 `span` 放在它旁邊）。`class` 在 `hk-row-selection` 之後落在外部 `div`，所以那是宿主重新為某一列控制項設定外觀的方式；沒有 `style` prop。

`on_select` 是 `EventHandler<String>`，在 input 變更時以 `row_key` 觸發。元件不保持自己的狀態——`selected_keys` 是全部真相，所以不把新清單餵回去的宿主，會看到勾選停在原處。快照永不執行處理器。

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `RowSelection`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 無障礙

- **input 不是原生核取方塊。** 鏡像把屬性寫成原始識別字（`r#type`），rsx 原樣發出：標記是 `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`。沒有任何 `type` 屬性到達 DOM，所以什麼都不被宣告為核取方塊——而原本會藏起盒子的類別（`hk-row-selection-input`）在任何樣式表裡都沒有規則，所以那個無型別的 input 也渲染成可見、未定位的欄位。已藉渲染元件驗證。
- 按繪出的盒子仍會切換那一列，因為 `<label>` 同時包住 input 與 span；狀態本身是對的，只有它揭露的角色不對。
- input **沒有無障礙名稱**：沒有 `<label for>`、label 裡沒有文字、也沒有 `aria-label`。它的名稱是空的，所以列的意義必須由列的文字提供——在控制項之外，如樣本所示。
- 繪出的 span 是裝飾（勾選字形或圓點），但它是沒有 `aria-hidden` 的裸 `<span>`；沒有東西標示它是裝飾。
- 因為完全沒有活的 `type` 屬性，單選形狀的列也不被宣告為單選鈕。「從這些挑一個」的意義要緊時，請託管 `HkRadioGroup`——`Selection` 的單選模式帶著同樣缺漏的屬性，也無法代替。
- 沒有任何東西在列上寫 `aria-selected` 或 `aria-current`；選擇狀態只活在 input 裡。

## 相關元件

- [Selection](./selection.md) —— 整個選擇欄，包含全選列。
- `HkTable` —— 其 `selectable` 欄是這個控制項內建替代品的 Vue 表格。
- `HkCheckbox` —— 帶標籤的獨立核取方塊，當選擇不是表格列時。
- [Cell](./cell.md) —— 一列所搭配的資料格。
- [Table](./table.md) —— 這個控制項所為而寫的 Rust 表格之元件頁。
