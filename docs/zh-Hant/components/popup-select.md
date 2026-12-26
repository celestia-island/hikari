---
title: 彈出選擇器
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect 彈出選擇器

`HkPopupSelect` 是受控選擇器：一個欄位形狀的觸發器加上錨定清單彈出層，手機上是底部底板。它存在是為了那些當原生 `<select>` 會讀起來過大的密集列——篩選條件的值、工具列的單位、表格格的擁有者——而它是這個群組裡最小的、*完整的控制項*而不是表面。

- 當原生 `<select>` 承載不了列的解剖（第二行描述、勾選標記、滾動上限），而周圍那一列已經命名該欄位（`hideLabel`）時用它。單純表單欄位請用 [Select](./select.md)；內容不是值清單的面板請用 [Popover](./popover.md)。
- **它消費了這個群組其餘部分。** 在 Vue 裡它為該層渲染 `HkPopover`（`placement="bottom"`、`offset: 4`、`backdrop: false`、`sheetOnMobile`、以欄位標籤作底板標題），並為捲動視窗區渲染 `HkScrollContainer`。在 Rust 裡它以完全那些 props 掛載鏡像 `Popover`——錨定幾何經由那個鏡像來自 `feedback::popover::popover_position_style`——所以本頁的表面行為是 [Popover](./popover.md) 的，而欄位行為是它自己的。
- 清單列帶與 [SelectPanel](./select-panel.md) 相同的 `data-highlighted` / `data-select-index` / `data-checked` 文法；兩個元件是手足，不是彼此的層。

## 匯入

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

Rust 形態是 `PopupSelect(PopupSelectProps { … })`。Vue 取 `HkPopupSelectOption` 的預設插槽以及 `options` prop；Rust 鏡像只渲染 `options`。該插槽裡的自訂行每次渲染都會收到一個 `HkPopupSelectSlot` 作用域——`select(value)` 發射並關閉、`close()` 僅關閉、`highlight(i)` 與 `active(i)` 移動並繪製鍵盤游標——與內建行所接的線路相同。錨點是 `PopoverAnchorRect`（Vue 量自己的 `triggerRef`），並轉發給重用的 `Popover`。方向鍵上下按 `options.length` 循環游標，所以插槽裡超出 `options` 的行只能用指標到達；捲動定位以行的 `data-select-index` 為鍵。

## 觸發器：它說什麼，以及如何步進

模型為空時觸發器文字是佔位，否則匹配選項的標籤，否則原始值——`popup_select_display_label` 是那個回落鏈的匯出陳述，而 `popup_select_trigger_value` 加上最後一道守衛（空的解析標籤再回落到佔位）。雪佛龍在 `md` 是 16px、`sm` 是 14px，而 `data-state` 回報 `open` / `closed`。

鍵，改述為純函式 `popup_select_key_action(key, open)`：

- `Enter` / Space —— 切換。
- **關閉**時的 `ArrowDown` / `ArrowUp` —— 開啟（Vue 接著經由 watcher 從模型重新種下游標；`popup_select_open_highlight` 就是那個種子）。
- **開啟**時的 `ArrowDown` / `ArrowUp` —— 步進游標，並繞回。
- 開啟時的 `Escape` —— 關閉**並消費**，好讓託管這個選擇器的表面保有自己的 Escape；關閉時 —— 安靜的空操作，繼續冒泡。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

兩張卡片都展示**關閉**的控制項：`div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]`，內含讀作「Inbox」的 `span.hk-popup-select-value` 與雪佛龍。那不是 Rust 範例的限制——那是誠實的預設，因為在有人開啟之前兩側的 `open` 都是 `false`。TSX 卡片是活的：按它、用方向鍵步進、選一列；Rust 卡片渲染它 props 所描述的框架，並經由 `on_value_change` 回報所選值。

> **來源缺口（Rust）。** 重用的 `Popover` 沒有 Teleport，所以該層以從 `anchor` 推導的行內 `position: fixed` 幾何就地繪製。請給 Rust `PopupSelect` 明確的 `anchor`（如下方第二個範例），否則氣泡回落到樣式表的預設盒——而在靜態渲染裡 `data-hk-outside` 盾屬性缺席（沒有頁面可監聽），那是預期而不是壞掉。

## 開啟框架與列解剖

帶 `description` 的選項長出兩行內容體（`span.hk-popup-select-item-body` → `-label` + `-desc`）；沒有描述的選項維持**完全**的庫存列——純標籤 span，沒有包裝，沒有視覺偏移。那個不對稱在上游是刻意的（R2 契約）：有描述的解剖不得漏進沒有東西可描述的列。

在 Rust 一側 `open`、`highlighted_index` 與 `anchor` 是受控的（`on_open_change` / `on_highlight_change` 寫入器），因為 crate 什麼都不存；Vue 把三者都放在本機，並經由模組層級 `activePopupId` 單例協調實例，所以同一時間只有一個彈出層開著。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

Rust 卡片是**開啟**框架，寫成 props：`open: true`、游標在第 1 列、一個錨點矩形——因為快照無法按觸發器。它畫的是重用氣泡的層（`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`），裡面 `div.hk-popup-select-viewport` 與每個選項一個 `div.hk-popup-select-item`，第二個帶 `data-highlighted`、第一個帶 `data-checked`。TSX 卡片起始關閉——按它就能真的看到同一層，兩行列與庫存列並排。

`[D]` **沒有跨實例單例。** Vue 的 `activePopupId` 在一個開啟時關掉其他每個開著的彈出層。Rust 鏡像什麼都不存，所以想要「一次只開一個」的宿主在自己狀態裡保留共用的開啟 id，並把其餘渲染成關閉。

`[D]` **沒有 `scrollIntoView`。** Vue 查 `[data-select-index="…"]` 並把游標捲進視野；鏡像發出同樣的 `data-select-index` 鉤子好讓宿主能做，但游標自己只是移動。

`[D]` **沒有 `HkScrollContainer`。** 那個元件沒有 Rust 鏡像，所以 `.hk-popup-select-viewport` 直接渲染，容器的兩項工作行內寫出（`popup_select_viewport_style()`：flex 直欄、`--space-2` 間距與內縮，以及 `overflow-y: auto`，好讓面板自己的 240px 上限捲動而不是裁切）。覆蓋捲動條外觀因同樣規則缺席。

## 尺寸、標籤、錯誤與無說明變體

`size` 是密度級：`md` 是表單欄位庫存（2.5rem 觸發器），`sm` 是給密集列的緊湊版（2rem）——與 `DatePicker` 及 `Input` 相同的分割。`error` 為觸發器上色（`data-error` 原樣保留訊息字串）並在控制項下方渲染 `p.hk-popup-select-error` 行。`required` 在說明裡附加 `*` 標記。

`hideLabel` 壓下說明而讓 `label` 保持**語意**：觸發器把它當 `aria-label`，樣式表把它當自己的標題。那是 [FilterPanel](./filter-panel.md) 的 `[field | operator | value]` 網格所需的形狀——欄位在那一列裡已經被命名，所以控制項上方再一個說明讀起來像重複。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

兩張卡片都渲染無說明、帶錯誤的控制項：沒有 `label.hk-popup-select-label`，觸發器改帶 `aria-label="Scope"`，它上面也帶 `data-error="Pick a scope before saving."`，而訊息行在下方。注意 `hideLabel` 開著時 `required` 做什麼：`*` 住在說明裡，所以沒有說明可標記——在兩種形態的這個形狀裡，`required` 旗標**沒有可見效果**。若這個形狀必須說「必填」，請在佔位或錯誤文字裡說。

`[D]` **sm 級以下觸發器標記不同。** Vue 為 `md` 渲染 `class={["hk-popup-select-trigger", ""]}`（一個空陣列條目）；Rust 鏡像丟掉空級，所以類別清單永序列化出雙空格。外觀問題，但那意味著兩棵樹之間嚴格的 `class="…"` 字串比較，對每個 `md` 選擇器都會不同。

`[D]` **停用屬性序列化不同。** Vue 渲染裸布林 `disabled`；Rust 鏡像寫 `disabled=""`。兩者都是合法 HTML 且都配 `[disabled]`，但查詢或斷言確切屬性字串的宿主會看到不符。請用 `[disabled]` 測試，永不用 `[disabled="true"]`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**屬性** — `PopupSelect`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## 無障礙

- 觸發器是真正的 `button type="button"`；說明隱藏時它由 `aria-label={label}` 命名，所以 `hideLabel` 永不让控制項失去名稱。即使隱藏也請保持 `label` 有設。
- 彈出層是 [Popover](./popover.md) 的：由欄位標籤命名的 `role="dialog"` 面板，手機上停靠成帶抓取條與 ✕ 的阻擋式底板。列自己是帶 `data-*` 標記的純 div——這個控制項只在*外觀*上是 listbox，兩側都沒有發出 `role="listbox"` / `aria-activedescendant`。需要 listbox 語意的頁面，由宿主在這個控制項周圍提供。
- 方向鍵移動的是視覺游標而不是選取：只有按下列或按 `Enter` 時值才變，而 `Escape` 只關一層。
- `error` 以文字*以及*觸發器上的 `data-error` 渲染；訊息在兩側都沒有接到 `aria-describedby` 或 `aria-invalid`。若驗證失敗必須被播報，得由周圍的表單欄位承載。
- `required` 只是視覺的：觸發器上沒有 `aria-required`，而在 `hideLabel` 形狀裡標記根本不渲染。
- `disabled` 觸發器在點擊或任何鍵上都不開啟（`popup_select_key_action` 只在未停用時被諮詢）——但說明仍會渲染，所以停用欄位保有名稱。

## 相關元件

- [Popover](./popover.md) —— 這個控制項所掛載的層。
- [SelectPanel](./select-panel.md) —— 另一個下拉表面，用於自訂內容而不是值清單。
- [Select](./select.md) —— 庫存欄位，當長得像原生的控制項就夠時。
- [FilterPanel](./filter-panel.md) —— `hideLabel` 所為而設計的列網格。
