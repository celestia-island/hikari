---
title: FilterTrigger 篩選觸發器
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger 篩選觸發器

`HkFilterTrigger` 是頁首篩選可負擔性：外觀動作階梯上的一顆 ghost 圖示按鈕（寬螢幕 ghost/32，窄版 ghost/28），在桌機把 [FilterPanel](./filter-panel.md) 錨在彈出層、在行動端錨在底部底板，並在任何條件帶值時戴一顆綠色右下圓點。它是 [FilterBar](./filter-bar.md) 的收合手足：同一個面板、同一份狀態，但頁面只顯示一顆有標記的按鈕，直到有人問。

- 當篩選不該佔用頁面一條帶時用它——頁首動作列，搜尋可負擔性旁邊。當欄位是頁面主要互動時，請用 [FilterBar](./filter-bar.md)。
- 它的對偶是 [SearchTrigger](./search-trigger.md)：同樣的外觀階、同樣的角落圓點、同樣的單面板互動，只差一個字形。頁面通常兩者都帶，並排在頁首動作列裡，篩選在搜尋之前。
- Apply 語意是刻意的：**桌機沒有確認按鈕**（編輯即時提交，點外面就關掉面板）；**行動端正好一顆確認按鈕**，關閉底板。沒有取消，而清除條件意味著重開面板並清空它的值。

## 匯入

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

Rust 形態是 `FilterTrigger(FilterTriggerProps { … })`。它取面板的 props（`fields`、`model_value`、`disabled`、`label`）加上自己的（`placement`、`narrow`、`open`），並把面板的三對受控狀態直接透傳（`add_menu_open` / `add_highlight` / `open_row` 與它們的處理器）。在 `rsx!` 裡每個 prop 都可以省略，除了兩個面板輸入（預設為空）。

## 作用中圓點、外觀階梯與面板

圓點正好在至少一個條件帶非空值時亮——包括頁面已不再宣告的欄位上的條件，所以過期狀態仍讀作「這個頁面有篩選」。它是標記，不是動詞：它住在角標的圓點形（`success` 語氣、右下、1px 偏移），`aria-hidden`，什麼都不攔。

按鈕的階是共用的外觀階梯（寬版 `ghost/32`、窄版 `ghost/28`——與搜尋、設定按鈕同階），所以頁首簇讀成一列。那個階，而且只有它，是 Rust 的 `narrow` prop 在自己那一側所改變的東西：鏡像把 `narrow` 花在外觀階**與**行動端確認頁腳上，而 Vue 從 `useBreakpoint()` 推導。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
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
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

兩張卡片都顯示關閉的觸發器、圓點亮著。TSX 卡片點擊開真正的彈出層；Rust 卡片只渲染它的 `open` prop 所說的——彈出層／面板在這裡是狀態，不是互動。

## 一個受控 `open`，兩種佔位

Vue 把 `open` 放在本機 ref 並把同一個布林交給它的彈出層。Rust 形態把 `open` 當 prop 取並發出 `on_open_change`，所以宿主把一個布林接到觸發器與該層；面板自己的受控狀態原樣隨行（`on_value_change` 是狀態寫入，而且它即時觸發，與桌機完全相同）。

`open` 框架依形態不同：窄佔位上該層帶一個只有單一主要「Apply」按鈕的頁腳，而 Apply 關閉底板——編輯早已提交。寬佔位上完全沒有頁腳。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

兩個 Rust 觸發器是同一面板在各自佔位上的開啟：左邊是寬版（無頁腳），右邊是 `narrow`（ghost/28 按鈕加 Apply 頁腳），並放在錨點上方好讓開啟的面板留在框架內。TSX 卡片起始關閉：按漏斗看寬版開啟框架。只有 Vue 執行環境知道佔位何時變窄，所以行動端頁腳在那裡不靠 prop 就出現——那是 TSX 卡片在桌機預覽裡唯一無法展示的形狀。

`aboveChrome` 是僅限 Vue 的 prop（`isNative()` 宿主轉發它）：它把面板抬到視窗字幕帶之上。Rust 層是經由 `filter_popup_layer_style` 相對觸發器自己的 `position: relative` 定位的絕對定位內容體，所以它沒有字幕帶感知，也不取這樣的 prop。

## 停用、定位與宿主擁有什麼

`disabled` 到達觸發按鈕、Apply 頁腳按鈕，以及面板裡的每個控制項（面板本身也是 `disabled`）。若狀態仍作用中，觸發器保留它的圓點——已篩選頁面上的停用篩選按鈕，仍應該說這個頁面有篩選。

`placement` 是錨定關係（兩側預設都是 `bottom-end`）。Rust 層是行內幾何：沒有量測、沒有自動翻轉、沒有視窗區夾限、沒有外部點擊關閉——關閉歸宿主（點外面、Escape、路由變更），而當觸發器坐在底部帶時傳 `Top*` 定位。Vue 從它的彈出層執行環境得到所有這些。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

一顆停用的觸發器：按鈕帶 `disabled`、裡面的面板無作用，而作用中狀態仍點亮圓點——Rust 卡片展示的正是這樣（停用、圓點亮著）。TSX 卡片是停用且尚無作用中的東西。在 TSX 卡片裡按它什麼都不開；那就是停用契約的全部。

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
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**屬性** — `FilterTrigger`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## 無障礙

- 觸發器是以 `label`（「Filters」）標示的真按鈕，帶 `aria-haspopup="dialog"` 與即時 `aria-expanded`。頁面有超過一個篩選表面時，請傳說明它篩什麼的名稱。
- 作用中圓點是 `aria-hidden` 的裝飾。除非你的頁面在別處說了，無障礙樹裡沒有任何東西說「篩選作用中」——觸發器標籤裡的作用中計數提示，或清單自己的「showing N of M」行。
- 頁首動作列維持固定順序——建立動作、然後篩選按鈕、然後搜尋可負擔性——所以兩個進入點永遠不會在頁面之間換位。那個順序屬於頁面外觀，不屬於這個元件。
- 桌機上點外面就關掉面板並即時提交；沒有確認按鈕要播報。行動端單一的 Apply 按鈕就是關閉動詞。不要加取消按鈕——它的缺席就是設計。
- 面板本身是 [FilterPanel](./filter-panel.md)，承載那頁的無障礙契約（具名運算子群組、按下狀態、選擇器的選單模式）。
- Rust 層沒有焦點管理：宿主必須在開啟時把焦點移進面板、關閉時還給觸發器，並在 Escape 時關閉它。

## 相關元件

- [SearchTrigger](./search-trigger.md) —— 對偶可負擔性：同樣的外觀階、同樣的圓點，關鍵字面板而不是條件。
- [FilterPanel](./filter-panel.md) —— 這個觸發器所顯示的條件列。
- [FilterBar](./filter-bar.md) —— 總是可見的條，當篩選值得自己一列時。
- [FilterChip](./filter-chip.md) —— 單一面向的晶片觸發器，用於頁首動作旁的面向條。
