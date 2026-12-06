---
title: 配色方案對話框
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog 配色方案對話框

`HColorSchemeDialog` 是「編輯方案」對話框：一個薄包裝，只擁有視窗外觀——標題、Decline / Save 頁腳，以及開啟 → 重新種子 → 儲存的生命週期——圍著 [ColorSchemeEditor](./color-scheme-editor.md)，而後者才是 token 表單本身。它屬於主題切換複合元件，因為面板是從它的自訂入口開啟它。

確認時以 `HCustomTheme`（結構上即 `CustomThemePreset`）發出 `confirm`；呼叫方用 `useTheme().addCustomTheme()` 保存它，並用 `setTheme()` 套用它。對話框本身從不套用主題。

### 何時使用

- [ThemePanelContent](./theme-panel-content.md) 裡的自訂入口是正常的進入方式；只在宿主有自己的「新方案」可負擔性時才直接掛載它。
- 想在自己的抽屜或標籤頁裡放這份表單的宿主，跳過這個包裝，直接掛載 [ColorSchemeEditor](./color-scheme-editor.md)。
- 視窗背後的框架是函式庫共用的對話框——[Modal](./modal.md)——所以焦點陷阱、Escape 處理與視窗堆疊是它的契約，不是本頁的。

## 匯入

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

Rust 元件是 `ColorSchemeDialog(ColorSchemeDialogProps { … })`，宣告在 `hikari_components::theme`。crate 根只再匯出主題提供者的名字，而 prelude 只再匯出 props 型別，所以在 `rsx!` 裡區塊層級的 `use` 又是唯一能編譯的拼法：裸標籤會報 `error[E0425]: cannot find function, tuple struct or tuple variant`，而 `theme::ColorSchemeDialog { … }` 與 `hikari_components::theme::ColorSchemeDialog { … }` 都是 `error: unexpected token`，因為元件標籤必須是裸識別字。`ColorSchemeDialogProps` 在 prelude 裡，而負載型別 `CustomTheme` 由這個對話框再匯出，正如 Vue 從它再匯出 `HCustomTheme`。

## 生命週期：開啟、重新種子、儲存

開啟由 `modelValue` 控制（Vue 一側必填）。每次它從關閉變成開啟，Vue 都會呼叫編輯器的 `reset()`，所以表單反映當前的有效模式與當前預填——`initialDark`、`initialLight` 與 `initialGroups`，各自預設為內建預設預設集的方案與註冊表的群組預設。關閉**不**重設；下一次開啟才重設。

儲存向編輯器要它的草稿（`getDraft()`），把它作為 `confirm` 發出，然後自己關閉（`update:modelValue(false)`），順序就是這樣。若編輯器的 ref 不在，`handleConfirm` 直接返回，不發出也不關閉——只有編輯器掛載失敗時才是真正的邊界情形。

`[D]` Rust 鏡像從頭到尾都是受控的：沒有內部草稿可讀，所以儲存負載是 `draft` **prop**——宿主從編輯器變更流所拼出的快照——而編輯器的每個意圖（`on_token_change`、`on_mode_change`、`on_name_change`、`on_picker_open_change`）都原樣轉發。開啟時重新種子的 watch 歸宿主；純的一半是 `color_scheme_editor::scheme_editor_reset`，而 id 拼法輔助項是 `color_scheme_editor::custom_theme_id`。

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## 框架、標題與頁腳

視窗使用共用對話框框架，標題「Edit scheme」，寬度 `36rem`；在手機上這個框架與其他對話框一樣停靠成底部底板。頁腳正好兩個動作——**Decline**（次要）與 **Save**（主要），順序如此。在 Vue 裡兩者都從 i18n key `hikari::protocol.decline` 與 `hikari::theme.save` 行內建出；在 Rust 鏡像裡這一對來自純函式 `color_scheme_dialog_footer_spec`，好讓測試能釘住順序與變體而不必伸進渲染樹。

`[D]` 兩個改名遵循同樣的模式：Vue 的 prop 是 `modelValue`，Rust 取 `open`；而關閉在 Rust 一側是單一通道——`on_open_change(bool)`——Decline、Save、✕、遮罩按壓與 Escape 全都匯進去，而 Vue 從所有這些再加上一個獨立的 `confirm` 發出 `update:modelValue`。

Rust 框架就地渲染而不是 teleport，所以把它掛在裁切容器裡的宿主會裁掉這個視窗；Vue teleport 到 body。這與 [Modal](./modal.md) 所記載的是同一個差異。

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## 預填與草稿所帶的東西

預填是純 token 表（Vue 是 `ThemeSchemeTokens`，Rust 是 `SchemeTokens`）加上擴充群組的映射。兩類插槽刻意是選填的，兩側也如此對待：實色上的內容色（`onSolidText`、`onSolidIcon`）與逐語氣墨色（`onDanger`、`onSuccess`、`onWarning`、`onInfo`）。省略它們的預填會重設為白（內容）或回到填充自己的判斷（墨色），而不是留下編輯器裡的舊值。

一次儲存產生的草稿帶 `id`、`name`、選填的逐語言 `nameI18n` 映射、深色與淺色 token 表，以及——只在註冊了擴充群組時——帶每個群組各插槽的 `groups` 表。Vue 的編輯器把 id 鑄成 `custom-theme-${Date.now()}`；需要穩定 id 的宿主應該在確認之後覆寫它。

`[D]` 那些 `initial*` props 在 Rust 沒有對應物：鏡像改取**活的** `dark`、`light` 與 `theme_name`，外加 `show_name` 與展開的選擇器。想要 Vue「每次開啟都是空白畫布」的宿主，在翻 `open` 時傳新的 props。

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**屬性** — `ColorSchemeDialog`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## 無障礙

- 對話框是 `role="dialog"` 且 `aria-modal="true"`，名稱是 **「Edit scheme」**，取自標題——所以螢幕閱讀器使用者不必讀表單就知道自己落在哪個表面。
- 焦點陷阱、Escape 鍵與關閉時的焦點回復是共用對話框框架的契約（見 [Modal](./modal.md)）；Rust 框架提供屬性與 `tabindex="-1"`，但**沒有陷阱也沒有焦點管理**，所以純 Rust 宿主自己放置與回復焦點。
- 兩個頁腳動作都是帶可見文字的按鈕（「Decline」、「Save」），所以都不依賴圖示名稱；Save 是主要變體，那同時也是視覺順序提示。
- 內容體是框架內的可滾動區；很長的擴充群組表單仍在視窗內滾動，而不是長到超出視窗區。Rust 鏡像共用框架，所以同樣成立，但那裡編輯器內的展開控制是宿主自己的。
- 裡面的顏色小工具是有標籤的選擇器——每個色塊帶結合 token 名與其值的 `aria-label`（例如「Primary #000000」），而模式條是具名的 `radiogroup`（「Editing palette」）。逐控制項的事實見 [ColorSchemeEditor](./color-scheme-editor.md)。

## 相關元件

- [ColorSchemeEditor](./color-scheme-editor.md) —— 這個對話框所框住的 token 表單，也是宿主自己擁有視窗時該掛載的元件。
