---
title: SearchTrigger 搜尋觸發器
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger 搜尋觸發器

`HkSearchTrigger` 是頁首的**搜尋**可負擔性——[FilterTrigger](./filter-trigger.md) 的精確外觀雙胞胎：外觀動作階上的 ghost 圖示按鈕（寬處 ghost/32、窄處 ghost/28），帶 Search 字形，錨定一個單欄位關鍵字面板，並在關鍵字作用中時戴同樣的綠色右下圓點。所以「這一頁被篩選」與「這一頁被搜尋」一眼讀起來一樣，而兩顆按鈕坐在同一個頁首列。

- 當頁面以一個關鍵字搜尋文字命名空間（名冊、目錄）時用它。永遠可見的搜尋欄位請直接用 [SearchInput](./search-input.md)；結構化條件請用 [FilterTrigger](./filter-trigger.md) 或 [FilterPanel](./filter-panel.md)。
- 什麼符合關鍵字是**宿主的事**——每一頁把它對映到自己的欄。這個元件擁有一個觸發器、一個面板與一個關鍵字。
- 關鍵字有一等清除：空的草稿立即提交 `""`，清除永不需要另一個動詞。

## 匯入

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

Rust 形態是 `SearchTrigger(SearchTriggerProps { … })`。它取關鍵字（`model_value`）加上 `placeholder`、`label`、`debounce`、`min_length`、`placement`、`narrow`，以及它自己的三個受控 props（`open`、`draft`）與它們的寫入器。在 `rsx!` 裡什麼都可以省略：沒有關鍵字、沒有佔位，`debounce` 300、`min_length` 1、`bottom-end`。

## 提交模型：草稿、去抖、最小長度

面板持有**本機草稿**，它在三個邊緣提交到 `modelValue`：打字時去抖（預設 300 ms；計時器住在 `HkSearchInput` 裡）、Enter 時立即、以及草稿變空時立即。最後一個要緊——去抖的清除會讓欄位看起來空了之後作用中圓點仍殘留。非空但短於 `minLength`（地板 1）的草稿不提交，所以面板編輯在可提交之前都免費；空草稿永遠通過，因為清除是動詞，不是查詢。等於作用中關鍵字的草稿是空操作。

關閉面板會沖刷草稿（`commit(draft)`），所以去抖視窗內的一次按鍵仍到達宿主——彈出層拆掉，而那次拆卸殺掉 input 的計時器。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

兩張卡片都以作用中關鍵字（「atlas」）與亮起的圓點開始。打開 TSX 觸發器並打字：關鍵字去抖更新，Enter 立即提交，而清空欄位立刻清掉圓點。Rust 卡片是關閉觸發器的快照——面板與打字在那裡永不執行。

## 一個狀態、兩種形態：Vue 留在 refs、Rust 取作 props 的東西

Vue 把三樣東西留在元件內：`open`、`draft`，以及（經由彈出層的）焦點。Rust 形態把 `open` 與 `draft` 當 props 接收，並經由 `on_open_change`、`on_draft_change` 與 `on_value_change` 回報；**開啟邊緣的種子**（面板開啟時 `draft := model_value`）與 input 的**搶焦點**歸宿主，因為鏡像沒有 watcher 也沒有元素手柄。提交閘門匯出為純函式 `search_trigger_commit_value(value, min_length, model_value, disabled)`，而每個寫入器——input 的 search 事件、立即清除、Apply 沖刷——都經由它。

**去抖在 Rust 也歸宿主**：鏡像的 `SearchInput` 記載，在這個執行期上沒有渲染作用域的計時器能活過重新渲染，所以 `debounce` 在那裡被接受但無作用，而 `onsearch` 只在 Enter 觸發。想要 300 ms 視窗的 Rust 宿主自己排程，並在到期時呼叫提交閘門。

`narrow` 框架加上唯一那顆確認按鈕（「Apply」），它**先沖刷草稿再關閉**——與 Vue 關閉處理器相同的順序。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

兩個 Rust 觸發器是兩種佔位上開啟的面板——寬處帶裸 input，窄處帶 Apply 頁腳——而兩者都坐在錨點上方，好讓面板留在框架內。Rust 形態只靠 `open: true` 開面板；快照不能點擊。

## 兩種閱讀狀態

觸發器正好有兩個讀者必須分辨的面容：沒有關鍵字，與已提交的關鍵字。關鍵字的*內容*在外觀上什麼都不顯示——圓點是唯一訊號，所以狀態就是要緊的，而快照兩者都能畫。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

一張卡片若無人打字就無法展示關鍵字提交，所以 Rust 那一欄並排帶兩個狀態：裸觸發器，以及已提交「atlas」且圓點亮起的觸發器。TSX 卡片展示裸的那個；打開它、打字、按 Enter 到達同樣的第二帧。

## 停用、定位與頁面的另一個可負擔性

`disabled` 停用觸發器與 input，並停用提交路徑（Rust 閘門對停用元件回傳 `None`，所以連清除都不能觸發）。`placement` 兩側都預設 `bottom-end`。Rust 層是對觸發器 `position: relative` 的行內幾何：沒有量測、沒有自動翻轉、沒有視窗區夾限，也**沒有外部點擊關閉**——宿主關它，而關它時必須先跑 `search_trigger_commit_value(draft, …)`，以得到 Vue 拆卸所執行同樣的最後按鍵沖刷。窄佔位上，宿主也必須決定手機底部底板呈現怎麼辦，那是 Vue 從它的彈出層執行期得到的。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

Rust 卡片是停用觸發器配作用中關鍵字——圓點仍亮，因為頁面仍被搜尋；按它已不能再開或提交。TSX 卡片是停用且沒有關鍵字。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**屬性** — `SearchTrigger`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## 無障礙

- 觸發器是由 `label`（「Search」）命名的真按鈕，帶 `aria-haspopup="dialog"` 與即時 `aria-expanded`。預設名稱與圖示同一個詞，那就是重點：圖示與無障礙名稱一致。
- 作用中圓點是 `aria-hidden` 裝飾。若關鍵字的存在對螢幕閱讀器使用者要緊，請在別處陳述——結果計數行，或頁面上具名的「清除搜尋」控制。
- 面板內的 input 由 `SearchInput` 自己的契約命名：本地化的「Search…」佔位，以及帶自己 `aria-label` 的清除按鈕（預設「Clear search」；`clearAriaLabel` / `clear_aria_label` 覆寫它）。佔位不是名稱，所以當面板是頁面唯一的搜尋欄位時，請為它命名——可見說明，或經由宿主自己的包裝在欄位上放 `aria-label`。
- 按 Enter 提交在這裡不被元件播報——搜尋結果清單應該帶禮貌即時區域（「12 results for atlas」），好讓鍵盤使用者不離開欄位就知道發生了什麼。
- 清除依設計是立即的；刪掉最後一個字元的使用者不必確認步驟就拿回未篩選的頁面。請在頁面的空狀態這麼說，而不是加確認對話框。
- Rust 層沒有焦點管理：`open` 變成 true 時由宿主聚焦 input，關閉時把焦點還給觸發器。

## 相關元件

- [FilterTrigger](./filter-trigger.md) —— 雙胞胎可負擔性：同樣的外觀階、同樣的圓點，條件列而不是關鍵字。
- [FilterBar](./filter-bar.md) —— 標準篩選條，當頁面同時帶兩種表面時。
- [FilterChip](./filter-chip.md) —— 面向晶片，用於篩選一個已知選項集。
- [SearchInput](./search-input.md) —— 裸欄位，當搜尋框應該永遠可見時。
