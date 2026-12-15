---
title: 篩選晶片
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip 篩選晶片

`HkFilterChip` 是篩選家族的面向成員：一顆晶片觸發器，開啟持有複選藥丸群組的彈出層（行動端是底部底板）——一個類別的所有替代項，全在一處。晶片自己的文字鏡像選取，所以頁面不必開啟任何東西就能讀出篩選狀態。

- 當頁面以少數**列舉**面向並排篩選——提供者、層級、區域——而每一個都是已知值的集合、集合內的選取以 OR 結合時，用它。自由格式條件請用 [FilterTrigger](./filter-trigger.md) 與 [FilterPanel](./filter-panel.md)；總是可見的一列請用 [FilterBar](./filter-bar.md)。
- 晶片不是 `toggle`：`toggle(value)` 回報**一個**選項被翻轉，而 `all()` 回報全選藥丸；由**宿主**決定「全部」意味著清除還是全選。選取的值從不由這裡改變——`selected` 是唯一真相來源。
- 藥丸群組本身是 [PillToggleGroup](./pill-toggle-group.md)；這個元件加上觸發器、標籤鏡像與彈出層。

## 匯入

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption`**不是**根 barrel 匯出——從套件根具名匯入會失敗（`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`），而上面的子路徑匯入才是解析得到的拼法。Rust 形態是 `FilterChip(FilterChipProps { … })`；它的選項型別是 `FilterChipOption`（`value`、`label`、`icon`、`trailing`）。在 `rsx!` 裡 `options`、`selected`、`hint`、三個字形接縫與各處理器都可以省略；`label` 與 `all_label` 是必填的。

## 標籤鏡像與全選藥丸

什麼都沒選時晶片文字是 `allLabel`，否則是被選的標籤**依選項的標準順序**（不是點擊順序），以逗號連接並封頂在三個，帶 ` +N` 尾巴——十二個選取的面向不能把條撐寬。`chipText` 為晶片說別的東西的宿主整個覆寫鏡像（一個範圍走廊讀作「VI – ★」）；無障礙名稱遵循同樣規則：沒有選取時只有 `label`，一旦有選取或覆寫生效就是 `label: chipText`，所以可見狀態永遠不會被單獨的類別名遮蓋。 `icon` 把觸發器換成**圖示錨**按鈕：收起的晶片渲染那顆字形——一個預先建構的 vnode（如 `h('svg', …)`）——而不是它的文字，樣式走幽靈工具列按鈕（家族裡 28px 的圖示檔位），選取狀態落在該變體自己的 `--on` 面上。`label` 仍是無障礙名稱，所以按鈕永遠不會被讀成一個沒有名字的字形；而選擇鏡像即使眼睛已看不見它，依然進到那個名稱裡。

前導的「全部」藥丸正好在什麼都沒選時戴著作用中色調——「全部」是狀態，不是動作。按下它發出 `all()`，本身什麼都不改。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

四個都被選了，所以兩張卡片都讀作 **DeepSeek, OpenAI, Anthropic +1**，而晶片戴著它的作用中面容。在 TSX 卡片裡按晶片開啟藥丸群組；Rust 卡片是關閉的快照——那裡不會開任何彈出層。

## 彈出層、提示與宿主的接縫

彈出層裡，每顆藥丸都是**沒有 `role`** 的按鈕，帶 `aria-pressed`（群組是由 `label` 命名的 `role="group"`），而每顆藥丸可以帶前置字形（`icon`）與尾端字形（逐選項的 `trailing`，全選藥丸用 `allTrailing`）。`hint` 在群組下方附加一行——面向的語意（「multi-select」、「clears the others」）是宿主的故事，不是元件的。`chipText` 如前所述覆寫鏡像。

宿主接縫存在，是為了那些不屬於這個元件的條層級關切：排序／方向箭頭（觸發器上的 `renderChipTrailing`，每顆藥丸上的 `renderPillTrailing(value)`）、彈出層的內容內縮（`padding`，預設 `lg`，因為彈出層持有內容而不是選單聲音），以及外部關閉（`closeOnBackdrop`），給自己擁有關閉方式的列。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

這裡晶片文字是明確覆寫 `This month`，而提示行在藥丸下方。兩張卡片都展示這個**開啟**的框架——TSX 卡片因為它的 `open` ref 起始為 true，Rust 卡片因為 `open: true` 是快照唯一能開啟它的方式。關閉 TSX 晶片，就能看到收合觸發器帶著同樣的覆寫文字。

## 單選面向、Rust 缺口與語氣

必須表現成**單選**的面向是宿主的規則，不是元件的：讀 `onToggle`，然後只用那一個值重建 `selected`（如上例）。藥丸群組依構造是多選的。

> **Rust 缺口。** 鏡像有四個——這裡是 Vue 獨有的屬性與接縫，而不是這一側漏掉的東西：`selected` 是 `Vec<String>` 而不是 `Set`（成員判斷是契約所需的全部，而 Vec 讓 prop 保持可比較）；`icon` 是 `Element` 插槽，而不是群組會解析的元件或名稱；也**沒有圖示錨模式**——觸發器永遠畫文字，這一側的 `icon` 指的是藥丸的前置字形（`FilterChipOption::icon`）；而且**沒有語氣通道**——Vue 的 `options[].tone` / `data-tone`（逐泳道的色相著色）沒有對應物，所以鏡像只發出 `data-active`。vendored 樣式表的語氣規則在 Rust 形態裡是無作用而不是錯的。

Rust 裡也沒有行動端底部底板分支：`sheetOnMobile` 是 Vue 從它的彈出層執行環境得到的呈現，而鏡像保留錨定層，由宿主決定形態。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
        }
    }
}
```

什麼都沒選：晶片以它的靜止面容讀作「All tiers」，而裡面的全選藥丸會是著色的那顆。Rust 卡片不帶 `padding`——內縮是 Vue 彈出層的關切；鏡像的內容體是樣式表自己的盒子。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**屬性** — `FilterChip`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## 無障礙

- 觸發器是帶 `aria-haspopup="dialog"` 與即時 `aria-expanded` 的真按鈕；它的無障礙名稱（只有 `label`，或 `label: chipText`）在有選取生效之後永遠包含眼睛看到的文字，所以狀態不會被類別名遮蓋。`title` 帶裸類別，那是長晶片需要的提示。
- 觸發器**不畫›**：展開由 `aria-expanded` 宣告，那就是為什麼該屬性不是選填裝飾。不要把晶片樣式成只有視覺才看得出展開狀態。
- 藥丸群組是由 `label` 命名的 `role="group"`。每顆藥丸都是帶 `aria-pressed` 的切換按鈕；全選藥丸屬於同一個群組，所以它的按下狀態（「everything is shown」）以與各選取相同的詞彙被陳述。
- 提示行是群組下方的純文字——沒有角色。若面向的語意（多選、清除其他）是承重的，請在 `hint` 或群組的 context 裡說出來，好讓螢幕閱讀器使用者聽到。
- Rust 層沒有焦點管理，也沒有外部點擊關閉：宿主開啟它（寫 `open`）、聚焦第一顆藥丸、在 Escape 或外部點擊時關閉，並把焦點還給晶片。

## 相關元件

- [PillToggleGroup](./pill-toggle-group.md) —— 這個彈出層所包裝的複選。
- [FilterBar](./filter-bar.md) —— 這些晶片所坐的條。
- [FilterTrigger](./filter-trigger.md) —— 結構化條件的替代方案，用於不是已知選項集的篩選。
- [FilterPanel](./filter-panel.md) —— 觸發器後面的條件列，當一個面向不夠時。
- [SearchTrigger](./search-trigger.md) —— 與這些晶片共用頁首的關鍵字可負擔性。
