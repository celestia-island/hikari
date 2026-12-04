---
title: FilterBar 篩選列
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar 篩選列

`HkFilterBar` 是清單與表格頁的標準篩選條，有兩種標準化形狀：`inline` 是裸列——一個表面、預設插槽裡一列對齊的欄位，以及一個尾端動作欄，帶作用中篩選計數與 Reset 動詞；`popover` 是收合形——一顆觸發按鈕（圖示 + 標籤 + 計數）錨定同樣的欄位，外加 Apply/Reset 頁腳。這條列擁有外觀、計數與兩個動詞；**欄位是你的。**

- 本身*就是*頁面主要互動的篩選（密集的帳簿）用 `inline`；只是收窄頁面的篩選用 `popover`，那是預設姿態——篩選帶不該永久佔用頁面。
- 兩個鄰居持相反立場：[FilterTrigger](./filter-trigger.md) 把同一個面板放在頁首圖示按鈕後面，而 [SearchTrigger](./search-trigger.md) 為關鍵字做同樣的事。欄位總是可見、或只有一列深時用這條列；頁面只該顯示一個有標記的可負擔性時用觸發器。
- 這條列的面板若放進較窄的表面，所持有的條件列是 [FilterPanel](./filter-panel.md)；單一面向從晶片開啟的多選是 [FilterChip](./filter-chip.md)。

## 匯入

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust 形態是 `FilterBar(FilterBarProps { … })`；`mode` 是 `FilterBarMode::{Inline, Popover}`，`label` 是 `Option<String>`，`None` 回落到本地化的「Filters」，而欄位是 `children` 插槽。在 `rsx!` 裡什麼都可以省略；預設模式是 `Inline`，頁腳預設開啟。

## 行內：一列、一個計數與一個 Reset 動詞

行內形狀渲染 `role="search"`、`aria-label` 取 `label`、一個持有你的控制項的 `.hk-filter-bar-fields` 格，以及一個 `.hk-filter-bar-actions` 欄。計數晶片（`sm`、主色徽標）**只在有東西作用中時**渲染；Reset 按鈕是 ghost／小尺寸，而且**在零時停用**而不是隱藏——可負擔性留在原處。Reset 發出 `reset`，自己不改任何狀態：由你的欄位決定「清除」是什麼意思。

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

上面那兩個欄位是無作用的替身——本頁講的是這條列的外觀，而 Rust 卡片是靜態快照。它們畫出 TSX 卡片的起始框架：一個區域已選（EU）、空的擁有者，以及作用中計數 1。想要活的列，請換上真正的欄位元件。

## 彈出層：收合形狀與它的頁腳

收合形包著一顆次要／小按鈕，由 `label` 標示（內含篩選字形與計數晶片），開啟一個 `.hk-filter-bar-panel`，持有欄位以及（`showFooter` 開著時）Apply/Reset 頁腳。Apply 動詞關閉面板**然後**發出 `apply`——那個順序是刻意的（`open = false`，然後 `emit("apply")`），所以以 `apply` 重新抓取的宿主早已在關閉之後；頁腳裡的 Reset 發出與行內形狀相同的 `reset`。只有在欄位自己即時提交時，才把頁腳關掉。

彈出層自己的開啟狀態歸 Vue（它一開始關閉，由 Vue 的 `update:modelValue` 驅動）；Rust 形態把 `open` 當受控 prop 接收，`on_open_change` 往外。**快照無法開啟彈出層**，所以下面的 Rust 範例傳 `open: true` 以靜態渲染開啟的框架——那是狀態，不是互動。

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

第一個 Rust 列是收合的框架（`aria-expanded="false"`，DOM 裡沒有面板）；第二個是開啟的——面板、欄位與頁腳。TSX 卡片一開始收合：按觸發器看同樣的開啟框架，按 Apply 關閉。沒有辦法把「開啟」寫成 TSX prop，因為那個 ref 屬於 Vue。

**[D]** 在 Vue 上，觸發器的計數晶片與面板共用觸發器自己的彈出層；在 Rust 上完全沒有彈出層執行環境——面板經由 `filter_popup_layer_style` 絕對定位在列自己的 `position: relative` 根上，所以 Rust 列的 `placement` 取 `PopoverPlacement` 並行內定位該層，沒有量測、翻轉或視窗區夾限。Vue 的 `placement` 到達真正的 popper。畫面上位置相同（底端起始面板），機制不同——在捲動或裁切祖先裡錨定可能不同。

## 停用、計數契約與動詞順序

`disabled` 到達三個地方：reset 動詞（永遠）、頁腳裡的 Apply 動詞，以及彈出層觸發器。它從不停用你的欄位——那些是你的控制項，而這條列不可能知道「disabled」對它們意味著什麼。計數是**你提供的數字**（`activeCount`）；這條列不檢查欄位，所以顯示 `3` 的列是在告訴你三個條件是活的，而讓它誠實是你的工作。

計數規則在整個篩選家族裡共用：[FilterTrigger](./filter-trigger.md) 反而把非零計數變成角落圓點，[FilterPanel](./filter-panel.md) 計非空條件值，而 [FilterChip](./filter-chip.md) 計一個選取。每個頁面挑一種計數規則，好讓各標記一致。

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

零個作用中篩選時，行內 Reset 是停用（不是消失）、計數晶片完全不渲染，而彈出層觸發器帶 `disabled`；開啟的 Rust 列顯示同樣的觸發器狀態，頁腳兩個動詞停用。Rust 列的 `class` 接在根上；Vue 一側取普通穿透類別。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**屬性** — `FilterBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 行內形狀是**搜尋地標**：由 `label` 命名的 `role="search"`。請傳一個說明在篩什麼的標籤（「Ledger filters」），不要傳泛泛的「Filters」，這樣地標清單才可導覽。
- 彈出層觸發器是以 `label` 標示的真按鈕，帶 `aria-haspopup="dialog"` 與即時 `aria-expanded`，所以展開狀態永遠被陳述。在 Rust 形態裡同樣的屬性搭在按鈕上；兩側都沒有 `aria-controls`（面板沒有穩定 id）——若面板需要，請給它具名標題。
- 計數晶片是觸發器或動作欄裡的文字（`2`）；它沒有自己的標籤，所以若只有數字會含糊，請在按鈕的 `label` 裡寫「2 filters active」。
- Reset 動詞在零時是 `disabled` 而不是隱藏——會出現又消失的控制項比會變灰的更難找。若你自己手造動作欄，請保留這個行為。
- Apply/Reset 頁腳只屬於彈出層形狀；行內形狀沒有頁腳，所以即時提交的行內列不需要額外動詞。
- 列內的欄位歸你：為它們命名（函式庫輸入上的 `ariaLabel`），並讓欄位的 DOM 順序就是你想要的閱讀順序。

## 相關元件

- [FilterTrigger](./filter-trigger.md) —— 同一個面板放在頁首圖示按鈕後面，以角落圓點代替計數。
- [FilterPanel](./filter-panel.md) —— 行內列可在其欄位插槽持有的條件列。
- [FilterChip](./filter-chip.md) —— 單一面向的晶片觸發器，用於列旁的面向條。
- [SearchTrigger](./search-trigger.md) —— 觸發器的關鍵字對偶，用於也要搜尋的頁面。
- [Table](./table.md) —— 這條列所收窄的名冊。
