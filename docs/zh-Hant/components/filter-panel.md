---
title: FilterPanel 篩選面板
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel 篩選面板

`HkFilterPanel` 是篩選可負擔性裡的條件列清單，也是函式庫定義**篩選條件模型**的唯一地方。一個條件是 `{ key, op, value }`——哪個欄位、哪個運算子、什麼文字——而一個欄位是 `{ key, label, kind, options?, operators?, placeholder? }`。面板每個條件顯示一列（`[field label | operator toggles | value control | remove]`）與一個增長動詞「Add condition」，它開啟已宣告欄位的選擇器。

- 這是 [FilterBar](./filter-bar.md) 的彈出層與 [FilterTrigger](./filter-trigger.md) 的頁首按鈕的配對另一半：那些元件擁有*表面*，這一個擁有*條件*。把它放進某條列的欄位插槽、或放在觸發器後面，就是整個組合。
- 替代項事先已知的單一面向（一份提供者清單、一個狀態集合）完全不需要列——那是 [FilterChip](./filter-chip.md)。關鍵字是 [SearchTrigger](./search-trigger.md)。
- 這些語意也以純函式匯出（`hkFieldMatches`、`hkConditionMatches`、`sanitizeNumberInput`）：頁面可以用面板所描述的同一個規則篩自己的列，而伺服器可以被要求符合同一個規則，不必重新發明它。

## 匯入

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

Rust 形態是 `FilterPanel(FilterPanelProps { … })`；狀態型別在兩側都是 `FilterState = Vec<FilterCondition>`。在 `rsx!` 裡只有 `fields` 與 `model_value` 要緊——`disabled`、`label`、三個受控狀態 props 與三個處理器都預設為「關閉／無」。

## 條件模型：逐種類的運算子，以及如何結合

每個欄位種類提供固定的運算子集：`text` → `approx` / `napprox`（包含／不包含），`number` → `lt` / `lte` / `eq` / `gte` / `gt`，`select` → `eq` / `ne`，`date` → `gte` / `lte`。欄位上的 `operators` 覆寫該集合——而 `[]` 的覆寫保持為空（`??` 只在 `undefined` 時才往下落），所以欄位可以不提供任何運算子。

同一個欄位可以帶**多個**條件：狀態是有序陣列，不是映射。它們分兩類結合——*符合*類（`approx`；`select` 另加 `eq`）以 OR 結合，所以 `≈banana` 與 `≈apple` 符合包含任一個的列；其他每個條件都必須各自成立（AND），所以 `≥10` 與 `≤50` 形成一個帶，而 `≉draft` 排除。空值整個略過；空清單符合一切。

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

兩張卡片顯示同樣四列；TSX 卡片另外為每個欄位印出一個樣本列的 `field_matches`（「Apple juice」命中文字類，「24」落在帶內）。在 TSX 卡片裡編輯值是活的——那些控制項是真的——而 Rust 列畫出給定的狀態。

## 釘住列、選擇器與未宣告的 key

面板帶**兩個條件類**。以 `pinned` 宣告的欄位在頂端渲染成永久列：每個欄位一列、永遠可見、永不可移除——它值控制項自己的「All」條目就是清除。釘住的欄位從不出現在選擇器裡。其他每個欄位都按需留在「Add condition」後面，它的選單列出可加入的欄位；重選面板已持有、且帶相同空條件的欄位不會加任何東西。

key 已不再對上已宣告欄位的狀態條目（頁面在活狀態下改了欄位名）仍會渲染——一列以原始 key 命名的裸列，可移除但不可編輯——所以舊狀態永遠不會默默消失。

> **Rust 缺口。** `FilterFieldDef` 沒有 `pinned` 欄位，而 Rust 面板把每個狀態條目都渲染成普通可移除列。釘住帶是僅限 Vue 的形狀；在 Rust 一側，請用它的「All」條目同樣的方式表達常駐欄位——一個空值的 select 條件，在被選取之前什麼都不篩。

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

TSX 卡片在兩個按需列上方顯示釘住帶；Rust 卡片重現同樣兩個條件列，把範圍當成普通列，其空值渲染成本地化的「All」條目。可見差異是釘住列缺了移除動詞、位置固定——一個僅限 Vue 的形狀。

## 受控狀態：Vue 放在 refs，Rust 當成 props

Vue 把三個瞬時狀態放在本機 refs：選擇器（`addMenuOpen`、`addHighlight`），以及每列自己的彈出層控制項（`open`）。Rust 鏡像把三者都當 props 接收——`add_menu_open`、`add_highlight: i32`（`-1` = 無）、`open_row: Option<u32>`——往外則是 `on_add_menu_change`、`on_open_row_change` 與 `on_value_change`。一套宿主接線驅動整個面板，而鏡像什麼都不存。Vue 的 `watch(fields)` 調和變成純函式 `add_menu_reconciled`（空選單時關閉選擇器、夾限超出範圍的高亮）；鍵盤模型是 `add_menu_key`（方向鍵移動高亮並繞回、Enter/Space 確認、Escape 關掉一層並停止冒泡）。

**快照無法執行彈出層。** Rust 選擇器渲染成面板的絕對定位*兄弟*——Vue 把它 teleport，兩者在靜態預覽裡都不執行——所以下面的範例傳 `add_menu_open: true` 與 `add_highlight: 1`，以靜態畫出開啟的選擇器。TSX 一側選擇器是真的彈出層：按「Add condition」看同樣的框架。

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

Rust 卡片畫出空面板、選擇器開著、第二個欄位高亮；TSX 卡片起始為空、選擇器關著，點擊才開。另一個僅限 Rust 的狀態是一次只開一個列彈出層：`open_row: Some(0)` 開啟第一列的值控制項，而 Vue 讓每列持有自己的 ref。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**屬性** — `FilterPanel`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## 無障礙

- 面板根由 `label`（`aria-label`）命名——「Ledger filters」——並帶樣式表所讀的 `data-active` / `data-empty` 標記；兩者都不被播報。
- 每列的運算子欄是名為「`<field label> — <panel label>`」的 `role="group"`，所以運算子字形與它們的欄位一起被讀。每個運算子都是真按鈕，被選的那個帶 `aria-pressed`，並帶 `aria-label` 與相符的 `title`；標籤是真正的操作（「contains」、「at least」），從不是字形名稱。
- `[D]` 在 Rust 一側，`select` 欄位的精確那一對畫成並命名為**等於／不等於**（= / ≠），而 Vue 換上模糊那一對的字形與措辭（≈「fuzzy match」）。tairitsu 形態才是與 `condition_matches` 一致的那一個；請把 Vue 的措辭當成偏差，不是參考。
- 移除動詞是帶 `aria-label` / `title`「Remove condition」的按鈕；若你在同一欄位上渲染好幾個條件，請把欄位名加進列 context（「Remove condition: Name, contains banana」）——預設標籤不區分兄弟。
- 增長動詞是 `aria-haspopup="menu"` 配即時 `aria-expanded` 與 `data-state`；它的選擇器是 `role="menuitem"` 按鈕組成的 `role="menu"`，名為「Choose a field to add」。焦點留在觸發器上，方向鍵移動高亮——若宿主自己渲染選擇器，必須鏡像這個漫遊模式。
- 釘住列不帶移除動詞，所以使用者無法丟掉那個欄位；該列的值控制項是唯一的動詞。若狀態不明顯，請在標籤或提示裡說明。
- 未宣告 key 的列是無作用的：它們的運算子按鈕與控制項都是 `disabled`，因為沒有已宣告的東西可對它編輯。它們仍可移除。

## 相關元件

- [FilterBar](./filter-bar.md) —— 行內或在彈出層裡承載這個面板的條。
- [FilterTrigger](./filter-trigger.md) —— 把它當對話框承載的頁首按鈕。
- [FilterChip](./filter-chip.md) —— 面向的替代方案，用於一個已知的選項集。
- [SearchTrigger](./search-trigger.md) —— 坐在篩選按鈕旁的關鍵字對偶。
