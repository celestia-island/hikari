---
title: 主題切換
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle 主題切換

`HkThemeToggle` 是頁首的主題控制：一顆開啟主題選單的調色板按鈕。選單內容體是共用的 [ThemePanelContent](./theme-panel-content.md)——宿主在自己的設定表面行內渲染的同一個元件——而本頁只擁有觸發器與它周圍的彈出層外觀。

這個切換器是**複合元件**。它的五個子元件各有自己的頁面：

- [ThemePanelContent](./theme-panel-content.md) —— 選單內容體：色彩模式條、主題列與自訂入口。
- [ColorSchemeDialog](./color-scheme-dialog.md) —— 面板所開啟的「新自訂配色」模態。
- [ColorSchemeEditor](./color-scheme-editor.md) —— 那個模態裡的 token 表單。
- [SolarLocationSetting](./solar-location-setting.md) —— 自動模式的日光位置卡片。
- [SolarLocationEditor](./solar-location-editor.md) —— 卡片與面板自動選項所開啟的策略模態。

### 何時使用

- 當頁面需要一顆按鈕觸及每個主題決定時用它：淺色／深色／自動模式、預設與自訂主題，以及建立新配色。
- 已擁有設定頁的宿主直接用 [ThemePanelContent](./theme-panel-content.md) 並略過這層外觀；面板在兩處是同一個元件，所以彈出層與行內掛載永不漂移。
- 沒有主題清單的單一淺色／深色翻轉不是這個元件——它背後帶著整個主題引擎。

## 匯入

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

Rust 元件是普通函式 `ThemeToggle(ThemeToggleProps { … })`，而它的 props 型別 `ThemeToggleProps`**確實**在 prelude。到不了的是元件本身：`ThemeToggle` 宣告在 `hikari_components::theme`，而 crate 根只再匯出主題*提供者*名字（`ThemeProvider`、`use_theme`、…）——不是主題元件。crate glob 與 prelude 都不把它帶進作用域。那裡有兩種拼法行不通，而兩者都是錯誤不是警告：

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

引擎自己的匯入下的純 `ThemeToggle { … }`，以及

```text
error: unexpected token
```

`hikari_components::theme::ThemeToggle { … }` 與 `theme::ThemeToggle { … }`——`rsx!` 巨集接受裸識別字作為元件標籤，永不是路徑。唯一編譯得過的拼法是**圍欄裡的區塊層級 `use`**，那也是下面每個 Rust 範例所帶的。

## 一個觸發器，以及它開什麼

觸發器是標準 ghost 圖示按鈕（`HkIconButton`，尺寸取外觀階），帶調色板字形；它唯一的工作是開選單——模式切換住在選單裡。它帶 `aria-haspopup="menu"`、反映選單狀態的 `aria-expanded`、取 i18n key `hikari::theme.themes`（「Themes」）的無障礙名稱，以及同一個字串作為原生 `title`。類別 `s-theme-toggle-btn` 是穩定消費者／測試鉤子，自己不帶 CSS。

選單是錨在觸發器上的 `HPopover`：`popoverPlacement` 預設 `bottom-end`，而 `sheetOnMobile` 在手機斷點以下把它變成帶同樣標題的底部底板。裡面坐著 `HkThemePanelContent`，`externalCustomize` 與 `itemActions` 轉發，而面板的 `mode-extra`、`item-leading`、`item-name-suffix`、`item-trailing` 與 `menu-extra` 插槽直接透傳——切換器自己不渲染任何主題列。

`[D]` 兩側在開啟狀態住哪裡上不同。Vue 保留私有的 `menuOpen` ref 並暴露 `closeMenu()`；Rust 鏡像是**受控**的：`open` 是 prop，而每個意圖——觸發器按壓、彈出層自己的背景／Escape 關閉，以及面板的 `request-close`（已套用主題，或按了 Customize）——都匯入 `on_open_change(bool)`。Rust 那九個也從觸發器丟掉 `aria-haspopup` / `aria-expanded` / `title`，因為鏡像 `IconButton` 沒有屬性直通；只有它的 `aria-label` 存活。那是對 Vue 無障礙契約的缺陷而不是設計選擇，並在「無障礙」下再次列出。

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## 受控選單與宿主的通道

因為 Rust 開啟狀態是 prop，快照雙向都誠實：`open: false` 時觸發器單獨渲染而選單內容體不在樹裡；`open: true` 時彈出層、面板與內建配色對話框全都渲染。`is_desktop` 選觸發器在外觀階的級（寬螢幕 `ghost/32`，以下 `ghost/28`）——crate 沒有活斷點，所以由宿主決定傳哪個值。

`anchor` 是觸發器的實測矩形，作為 `PopoverAnchorRect`。Vue 把活的元素 ref 交給 `HPopover`；鏡像做不到，因為鏡像 `IconButton` 不帶元素 id 通道，所以宿主自己量並經由 `feedback::popover::anchor_rect_from_element_id` 傳。沒有錨點彈出層無處可指。

每個面板意圖都以更平的名字再發出：`on_mode_change`、`on_select_theme`、`on_delete_theme`、`on_scheme_update`（Vue 的 `update:scheme`，在對話框自己的 Save 已要求關閉之後觸發）、`on_open_customize` 與四個對話框編輯器通道（`on_scheme_dialog_open_change`、`on_scheme_token_change`、`on_scheme_mode_change`、`on_scheme_name_change`、`on_scheme_picker_open_change`）。套用主題——Vue 的 `addCustomTheme` + `setTheme`——兩側都是宿主的步驟。

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

## 託管你自己的自訂表面

`externalCustomize` 是逃生口：設了它，「Customize」入口發出 `open-customize` 並關閉選單（依那個順序），而不是開啟內建 [ColorSchemeDialog](./color-scheme-dialog.md)，而內部對話框完全不渲染。Vue 元件另外暴露 `closeMenu()`，好讓住在選單*裡面*的宿主內容——一列開啟第二層視窗的可負擔性——能關掉選單所在的任何形態，桌機彈出層或手機底板。

三個逐列插槽維持宿主可自訂：`item-leading` 在每列的固定圖示格裡渲染好讓名稱對齊、`item-name-suffix` 在解析後名稱之後行內渲染，而 `item-trailing` 渲染安靜的尾端內容（徽章、標記）。列可負擔性自己住在標準動作泳道上；`itemActions` 是回呼 **prop** 而不是插槽，因為 Vue 會把插槽回傳正規化成 vnodes 並摧毀純動作物件。

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**屬性** — `ThemeToggle`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 觸發器從 `hikari::theme.themes`（「Themes」）取無障礙名稱，是真 `<button>`，所以它是一個 Tab 停靠點，用 Enter 與 Space 啟動。
- Vue 把觸發器標 `aria-haspopup="menu"`、讓 `aria-expanded` 與開啟狀態同步，並把名稱鏡像進原生 `title`。`[D]` Rust 鏡像把三者都丟掉——鏡像 `IconButton` 不暴露屬性直通，所以只有 `aria-label` 到達 DOM。Rust 一側選單被播報為一顆狀態永不改變的普通按鈕；`theme_toggle.rs` 的檔頭把這記為待 `IconButton` 長出屬性通道時重訪的差異。
- 選單內容體是面板自己的契約，不是切換器的：它的模式條是具名 radiogroup、它的主題列是帶作用中 `aria-current` 的 `role="listitem"` 元素，而它的動作泳道是具名工具列。見 [ThemePanelContent](./theme-panel-content.md)。
- 手機上彈出層變成帶同樣標題的底部底板，所以表面跨形態保持一個名稱；沒有另外的僅手機觸發器要命名。
- Vue 的 `closeMenu()` 是程式化可負擔性，不是被播報的控制項：從選單裡面關掉它的宿主自己移動焦點，因為切換器沒有接焦點回復。

## 相關元件

- [ThemePanelContent](./theme-panel-content.md) —— 這層外觀所包的選單內容體，也是宿主擁有自己設定表面時要行內掛載的元件。
