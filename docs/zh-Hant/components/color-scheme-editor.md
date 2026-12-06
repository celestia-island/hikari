---
title: 配色方案編輯器
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor 配色方案編輯器

`HkColorSchemeEditor` 是自訂配色方案表單的可編輯內容體：一個帶逐語言翻譯的名稱欄位、一條選擇正在編輯哪個調色板的 Dark / Light 條、七個強調色色塊，以及一個「Extended colors」區塊，放品牌實色上的內容色與應用註冊的任何擴充 token 群組。它屬於主題切換複合元件，是 [ColorSchemeDialog](./color-scheme-dialog.md) 裡面的表單。

編輯器逐模式編輯七個強調色 token（`primary`、`secondary`、`accent`、`success`、`error`、`warning`、`info`）；其他每個表面 token 都由它們**推導**。這個分割就是重點：方案是以一個調色板撰寫，而不是四十個獨立顏色。

### 何時使用

- 除了宿主自己擁有視窗的情況——設定標籤頁、抽屜、側面板——請把它掛在 [ColorSchemeDialog](./color-scheme-dialog.md) 裡；宿主自擁視窗時，這個元件就是整份表單。
- 視窗外觀、開啟 → 重新種子 → 儲存的生命週期與 `confirm` 負載屬於那個對話框，不屬於這裡。
- 色塊控制項本身是 [ColorPicker](./color-picker.md)；模式條是函式庫的分段 `HkTabs`。

## 匯入

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` 宣告在 `hikari_components::theme`；crate 根只再匯出主題提供者的名字，而 prelude 只帶來 props 型別。在 `rsx!` 裡，區塊層級的 `use` 是唯一可行的拼法——裸標籤會報

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

而像 `theme::ColorSchemeEditor { … }` 這樣的路徑形式會報 `error: unexpected token`。值型別遵循同樣的規則：建 token 表的宿主需要在自己的 `use` 清單裡放 `SchemeTokens`、`SchemeRgb` 與 `SchemeMode`，因為它們沒有一個來自 prelude——沒匯入就寫 `mode: SchemeMode::Light` 是 `error[E0433]: cannot find type` `SchemeMode` `in this scope`。

## 名稱、語言翻譯與模式條

`showName`（預設 true）渲染內建的名稱輸入框，標籤「Theme name」，佔位「Custom theme」。在別處擁有名稱欄位的宿主——編輯器上方的一個「basic」標籤頁——傳 `showName: false` 並經由暴露的 `setThemeName()` 推值；草稿仍帶著它。

逐語言名稱映射是獨立欄位：它是使用者打字時提交的 `Record<locale, string>`，並由多語言輸入元件鏡像回來。基礎名稱仍是與語言無關的回落；映射只加翻譯，而空條目在草稿離開之前被修剪。語言清單預設為 hikari 自己的目錄（`HK_LOCALE_CATALOG`）；有應用層級語言切換器的宿主，傳它在別處所用的同一份清單。

模式條是 Dark / Light 的分段 `radiogroup`，它**不**切換應用的主題：它選的是這份表單所編輯的調色板。這一點寫在條下方的提示裡，因為這個混淆很容易被招來。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## 強調色 token 與推導表面

七個強調色色塊排在同一格裡。編輯任一個都會為當前模式重新推導表面 token：`background`、`surface`、`text`、`muted`、`border`、`focusedBorder`、`selectedBackground`、`selectedText` 與 `statusBarBackground`。推導是確定性的，且住在元件之外，所以同一個調色板永遠產生同一個方案。

兩個品牌實色上的內容色——`onSolidText`（品牌填充上的文字）與 `onSolidIcon`（圖示與形狀，例如開關的滑塊）——可由使用者選，且從不推導。它們渲染成「Extended colors」區塊的**第一個群組**，而不是強調色那一列，這是刻意的位置：它們是小眾、很少調的顏色，屬於其他擴充調色板。

逐語氣墨色（`onDanger`、`onSuccess`、`onWarning`、`onInfo`）遵循一條屋規格：預設白色，只有填充淺到需要時才用黑色，由 `solidInk` 一次決定，從不由「哪一側贏得 WCAG 比值」決定。儲存的墨色只要在它的填充上仍讀得出來就存活；一旦對比降到 4.5 以下，就由屋規格墨色取代，因為讀不了的標籤不是設計選擇。

`[D]` 顏色數學兩側不同。Vue 乘通道時不取整（`p.r * 0.27` 一路保持小數直到 cssvar 文字裡）；Rust 鏡像出於同樣理由保持 `f64` 通道，只在選擇器邊界、在 `SchemeRgb::as_rgb8` 取整。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## 擴充群組

當應用註冊了擴充 token 群組（`registerTokenGroup` / `registerTokenGroupConfig`），這個區塊為每個群組渲染一個展開面板——有子區段的群組則每段一個——插槽排在 2–3 欄的網格上。控制項依插槽的種類走：帶色相夾限、顯示完整本地化顏色名稱的顏色選擇器；數字插槽用帶單位的滑桿；列舉插槽用分段標籤條。註冊表是響應的，所以編輯器第一次渲染之後才註冊的群組，不必重新掛載就會出現。

`[D]` Rust 鏡像不渲染群組面板：數字滑桿、列舉條與展開外殼在那裡還沒有鏡像，所以宿主經由 `children` 插槽、在品牌實色格之後自己渲染它的擴充面板。Vue 在元件內計算的顏色數學輔助項在 Rust 一側被抽成純函式——`scheme_editor_reset` 供重新種子、`custom_theme_id` 供草稿 id——好讓宿主重用完全相同的推導，而不是寫第二份。

`[D]` 選擇器展開在 Rust 一側是單通道：`open_picker` 是 `Option<SchemeEditKey>`，按壓經由 `on_picker_open_change` 離開，所以一次只有一個面板開著。Vue 的選擇器每個實例擁有自己的開啟旗標，所以好幾個可以同時開著。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**屬性** — `ColorSchemeEditor`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## 無障礙

- 每個色塊都是帶標籤的按鈕：無障礙名稱結合 token 的本地化名稱與它的值（例如「Primary #000000」），而按鈕是 `aria-haspopup="dialog"`，`aria-expanded` 跟隨選擇器面板。自己渲染選擇器格的宿主（Rust 的 `children` 插槽）必須帶同樣的名稱。
- Dark / Light 條是 `radiogroup`，帶 `aria-checked` 的 `role="radio"` 觸發器與漫遊 tabindex——作用中的階是群組的 Tab 停靠點，其餘用方向鍵到達。Rust 鏡像把群組命名為 **「Editing palette」**；這個名稱說明這條條是編輯用的，它不切換應用。
- 名稱欄位是真的 `<label>` + `<input>` 配對，所以不需要額外的 `aria-label`。本地化名稱欄位同樣是帶逐語言晶片選單的具名輸入。
- 條下方的模式提示是可見的散文，不是提示，所以「這些標籤頁選的是你正在編輯哪個調色板」這句澄清每一個人都看得到，不只在懸停時。
- 擴充群組裡的數字與列舉插槽，在 Rust 一側由控制項外面的一層欄位包裝命名；Vue 的 `HSlider` 把插槽標籤作為它的 `ariaLabel`。兩者都不只靠可見的說明。
- Vue 的選擇器面板經由自己的處理在外部按壓與 Escape 時關閉；Rust 鏡像取 `open_picker` 作為 prop 並回報按壓，所以關閉是宿主要接的（與小地圖及常駐提示鏡像所記載的是同樣的降級）。

## 相關元件

- [ColorSchemeDialog](./color-scheme-dialog.md) —— 框住這份表單、擁有其儲存生命週期的「Edit scheme」視窗。
