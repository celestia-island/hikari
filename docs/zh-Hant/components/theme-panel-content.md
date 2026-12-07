---
title: 主題面板內容
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent 主題面板內容

`HkThemePanelContent` 是主題選單的內容體，從 [ThemeToggle](./theme-toggle.md) 的彈出層拆出：色彩模式條、預設與自訂主題列連同宿主的插槽、自訂入口，以及它之後的額外插槽。它屬於主題切換複合元件，因為切換器的彈出層與每個宿主設定表面都渲染這一個實作。

它在 Vue 自己與主題引擎對話——`useTheme()` 是單例——所以擁有表面只提供插槽並對兩個事件反應：`request-close`（已套用主題或按下自訂入口；彈出層宿主關閉它的層，行內宿主忽略它）與 `open-customize`（設了 `externalCustomize` 時按下）。

### 何時使用

- 當宿主擁有自己的設定頁、想把主題控制放在行內而不是按鈕後面時直接掛載它；一個頁首按鈕就夠時掛載 [ThemeToggle](./theme-toggle.md)。
- 它驅動的兩個模態有自己的頁面：[ColorSchemeDialog](./color-scheme-dialog.md)（裡面有 [ColorSchemeEditor](./color-scheme-editor.md)）與 [SolarLocationEditor](./solar-location-editor.md)。以前住在面板裡的日光卡片是 [SolarLocationSetting](./solar-location-setting.md)。
- 因為對話框會 teleport，把它託管在任何表面裡——抽屜、設定標籤、彈出層——都是安全的。

## 匯入

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

Rust 元件住在 `hikari_components::theme` 之下。crate 根只再匯出主題提供者名字，所以 crate glob 與 prelude 都不把元件或其值型別帶進作用域；只有 `ThemePanelContentProps` 在 prelude。上面的區塊層級 `use` 是 `rsx!` 裡**唯一**編譯得過的拼法：

- 引擎預設匯入下的純 `ThemePanelContent { … }` 是 `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`；
- `hikari_components::theme::ThemePanelContent { … }` 與 `theme::ThemePanelContent { … }` 都是 `error: unexpected token`，因為 `rsx!` 的元件標籤必須是裸識別字；
- 具名匯入可行，而且它也必須指名**值型別**：`use` 清單裡沒有 `ThemeMode` 的 `current_mode: ThemeMode` 是 `error[E0425]: ... not found in this scope`。

## 色彩模式條

模式群組是函式庫 `HkTabs` 的分段模式——「Auto」、「Light」與「Dark」的 `radiogroup`——而按其中一個會呼叫 `setMode`。**自動**模式裡 Light 與 Dark 兩半收合進群組的合併格：一條看起來被動的太陽高度條，顯示太陽或月亮字形與格式化成像 `+32.5°` 的當前高度。按那條條會落到手動，落在自動當前解析到的那一側（白天 → 淺色、夜晚 → 深色），所以永沒有另外的「解析」步。Light 與 Dark 選項在自動模式刻**意**保持啟用：在合併格渲染不了的降級路徑上，按壓必須仍能退出自動。

尾端讀數在 Rust 一側是純函式。`altitude_deg` 以 prop 到達，而 `format_solar_altitude` 做 ECMAScript `toFixed(1)` 的捨入——最近十分之一，平局往較大十分之一——那是明確**不是** Rust 自己的 `{:.1}`。60 秒重新滴答計時器與 700 ms 按壓去抖是宿主執行期關注；無狀態鏡像兩者都不擁有。

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```

## 主題列、自訂入口與額外項

每個主題是標準清單列（`role="listitem"`、`tabindex="0"`、作用中那個帶 `aria-current`），不是按鈕：選取是列的淡染加上它的點擊／Enter 契約。自訂列在標準動作泳道上帶內建刪除；`rows` 清單包在 `role="list"` 容器裡，好讓列解剖對輔助技術正確地讀。自訂入口是清單末尾的標準緊湊加入磚，而 `menu-extra` 在面板之後渲染。

三個作用域插槽自訂列的解剖：`item-leading` 在每列的固定圖示格裡渲染、`item-name-suffix` 在（目錄解析後的）名稱之後行內渲染，而 `item-trailing` 渲染安靜的尾端內容。顯示名稱先經主題自己的 `nameI18n` 對映解析，然後經 `t()`，那對不是訊息 key 的任何東西回落到原始字串。

`[D]` 插槽負載差一個欄位：Vue 的 `ThemeItemScope` 帶 `preset`（解析後的預設或自訂配色）；Rust 的 `ThemeItemScope` 只帶 `id` / `name` / `is_custom`，理由是每列每次渲染複製整套配色沒有消費者。`itemActions` 兩側都是回呼 prop 而不是插槽——插槽回傳會被正規化成 vnodes 而純動作物件會在傳輸中被摧毀。

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```

## 它所驅動的兩個模態

`externalCustomize` 把自訂入口在內建 [ColorSchemeDialog](./color-scheme-dialog.md) 與宿主自己的表面之間翻轉：設了，入口發出 `request-close` 然後 `open-customize`，而內部對話框完全不渲染。清掉，按入口開啟對話框；確認它在 Vue 呼叫 `addCustomTheme` 與 `setTheme` 並發出 `update:scheme`（Rust：`on_scheme_update`）——套用主題仍歸宿主。

`solarEditor` 是太陽時鐘入口的電池內含形式：**自動**選項得到懸停顯現的「⋯」動作與一個右鍵選單項，兩者都開啟 [SolarLocationEditor](./solar-location-editor.md)，而面板在編輯器套用策略之後發出 `solar-applied`。自動模式之外入口直接隱藏而不是變灰——太陽時鐘只在自動裡驅動主題，所以永久死的可負擔性會比沒有更糟。

`[D]` Vue 把兩個開啟旗標都留在本機 refs（`schemeDialogOpen`、`solarEditorOpen`）並每次開啟都從引擎重新種草稿；鏡像受控，所以對話框的開啟狀態、它的草稿、被編輯的模式、深色與淺色 token 表、名稱與揭露的挑選器全以 `scheme_*` props 到達，並經由相符的 `on_scheme_*` 通道離開。因此重新種草稿屬於擁有那些 props 的宿主。

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**屬性** — `ThemePanelContent`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->

## 無障礙

- 模式群組是帶 `aria-checked` 的 `role="radio"` 觸發器 `radiogroup`；Rust 鏡像加上一個 Vue 省掉的無障礙名稱（**「Color mode」**），理由是無名 radiogroup 正是標籤契約要防止的。需要 Vue 逐位元 DOM 的宿主失去那個名稱。
- 條帶漫遊 tabindex：作用中觸發器是這一組唯一的 Tab 停靠點，其他是 `-1`，用方向鍵到達。合併的高度格是真 `<button>`，帶 `aria-label` 與 `title`（「Auto follows the sun altitude. Press to switch to manual」），所以它可達且自我描述，即使除了數字之外沒有可見標籤。
- 主題列是 `role="list"` 裡的 `role="listitem"`，已套用主題帶 `aria-current="true"`，每列一個 Tab 停靠點。它們**不是**按鈕：Enter/Space 對等住在 Vue 的清單列 keydown 處理器裡，而 `[D]` Rust 鏡像渲染可點擊 div 卻沒有那個鍵盤橋接，所以純 Rust 宿主必須自己接 Enter。
- 動作泳道是具名工具列（Vue：`hikari::theme.rowActionsLabel`；Rust：「Row actions」），每顆按鈕帶自己的 `aria-label` 與 `title`。泳道在懸停或 focus-within 時顯現；`[D]` Rust 鏡像沒有 `matchMedia`，所以 Vue 版本的觸控「⋯」選單沒有鏡像，而觸控外殼經由自己的焦點橋接顯現泳道。
- 自訂主題的刪除標以 `data-danger`；Rust 鏡像的宿主動作渲染成只有 title／aria 的按鈕，因為 crate 還沒有提示鏡像，而內建刪除按鈕在那一側渲染成空。
- 自訂入口是真 `<button>`（加入磚），其文字就是無障礙名稱，而它開啟的兩個模態都是具名對話框——見 [ColorSchemeDialog](./color-scheme-dialog.md) 與 [SolarLocationEditor](./solar-location-editor.md)。

## 相關元件

- [ThemeToggle](./theme-toggle.md) —— 預設掛載這個內容的頁首觸發器與彈出層外觀。
