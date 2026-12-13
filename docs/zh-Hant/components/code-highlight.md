---
title: 代碼高亮
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight 代碼高亮

`CodeHighlight` 是一張代碼**卡片**：一個帶語言標籤與複製控制項的頁首、一道選填的行號槽，以及放在 `pre > code`、帶 `language-<lang>` 類別的原始碼，好讓外部高亮器去裝飾它。它是代碼區塊在 Rust 一側的渲染，在元件頁出現之前就誕生於文件與編輯器家族。

它同時是一個**維護中的配對件**，而不是退役件。使用者的裁決（2026-12-13，2026-12-14 複述）是兩側渲染器保持同一份契約：*兩邊要對等*。Vue 那一半 `HkCodeHighlight` 一旦落地，chest 報名精靈的代碼卡片就切過去（evernight 的內嵌介面隨後跟進）；而這個 Rust 半邊存在的理由，就是讓兩者在 Vue 對應件落地時仍是同一個元件。`lagrange`——那個過去把每張代碼卡片都渲染成本元件的文件站產生器——在 lagrange #262 裡帶了這張卡片**自己的副本**，已經不再依賴本 crate；這次恢復並不依賴那條遷移路徑。**本頁記載 Rust 一側。** Vue 對應件單獨一次變更交付，屆時本頁才長出它的 TSX 圍欄。下文沒有任何一處描述一個尚不存在的 Vue 元件。

- 一份 **diff** 不是這個元件：[DiffViewer](./diff-viewer.md) 會解析並折疊變更。
- 一個**互動式**工作階段是 [Terminal](./terminal.md)；這張卡片是靜態文字。
- **渲染文件內部**的圍欄代碼區塊歸 [MarkdownRenderer](./markdown-renderer.md) 管；這張卡片是宿主自己放置的獨立區塊。

## 匯入

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` 是 crate 根上的普通函式 `CodeHighlight(CodeHighlightProps { … })`，而 `CodeHighlightProps` 在 prelude 裡。`CodePalette` 是 crate 根上的名字，**不在** prelude 裡——要指名它就從 `hikari_components::*` 匯入。本頁沒有 TSX 匯入，因為 Vue 那一半是單獨一次變更；等它落地，它的圍欄就放在這一道旁邊。

## 頁首與它的兩個叢集

頁首是選填的（`show_header`，預設 `true`）。渲染時，**左**叢集放標籤以及宿主掛在它後面的額外記號，**右**叢集先放宿主的 `actions`，再放卡片自己的複製控制項——這是本家族的頁首動作次序，卡片自己的控制項離角落最近。

標籤是 `label`（若有設定），否則就是原始的 `language` token。`language` 身兼兩職：它既是可見的 token，**又是** `code` 元素上的 `language-{lang}` 類別，後者正是外部高亮器（Prism、highlight.js）的接入點——元件自身不帶分詞器。`label_extra` 是標籤之後的槽位（徽章、`<kbd>` 提示、檔名小片）。

`show_header: false` 關掉**整個**頁首——`actions` 與複製控制項都屬於頁首，會一起消失——所以關掉它的宿主必須自己渲染仍然需要的每個動作。

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

這張單圍欄卡片就是元件的全部預設形狀。渲染出來的卡片帶 `data-framed="true"`、`data-palette="tokyonight"`、一個含 `rust` 標籤與 `Copy` 按鈕的 `.hk-code-highlight-header`、一道三行的槽，以及一個承載原始碼的 `pre.hk-code-highlight-code > code.language-rust`。

## 原始碼、行號與框架模式

`code` 是原始碼文字；行號槽把它從 1 編到 `line_count`，每行一個 `div.hk-code-highlight-line-number`，而 `line_numbers: false` 會整道跳過行號槽。`framed`（預設 `true`）保留卡片自己的邊框、圓角與陰影；內嵌的窗格傳 `false`，讓外層卡片擁有唯一的框架。`max_height` 給內容盒設上 `max-height` 與 `overflow-y: auto`，長檔案因此能留在對話框裡。

`code_html` 是給已經高亮過的宿主的逃生口：已高亮的**原始碼標記**勝過 `code`，並被當 HTML 注入。之所以有它，是因為伺服端高亮器（文件渲染器裡的 syntect 管線）沒辦法把純文字交給這張卡片而不丟掉自己的 span——卡片只管外殼，token 標記歸能產出它的人。只傳可信任標記：它是不轉義注入的。

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

第二張卡片一次展示全部頁首槽位：標籤是檔名 `src/main.rs`（它覆蓋 `rs` token），"readonly" 註記搭在 `label_extra` 裡，宿主的 "Raw" 按鈕在右叢集裡位於複製控制項**之前**，內容封頂 `12rem` 並自帶捲動，而 `palette: CodePalette::GithubLight` 把 `data-palette` 屬性切成 `github-light`。`language` 依然以 `language-rs` 抵達 `code` 元素，儘管可見標籤已不再顯示它——兩個角色相互獨立。

## 調色板、複製與誠實的回饋

`palette` 選六套自足的 token 集之一——`TokyoNight`（預設）、`Catppuccin`、`Gruvbox`、`Nord`、`OneDark`、`GithubLight`——每一套都以 `data-palette` 值發布，因此也就以一組明確的 CSS 變數發布。**渲染出來的**卡片根節點始終帶著預設那一套（元件總會發出 `data-palette`，而 token 規則正是以它為鍵），所以一個都不選也仍然畫出可讀的 token；這六套是當成內容出貨的，Rust 宿主因此不需要主題提供者。**卡片 sheet 裡的每一條規則都限定在 `.hk-code-highlight` 之下**，包括 Prism（`.token-*`）與 syntect（`.comment`、`.keyword` 等）兩套詞彙表的 token 對映：這張 sheet 會被 `register_all()` 裝進宿主的 bundle，裸 `.label` / `.tag` / `.number` 選擇器否則會重繪宿主自己的文件。一個從不渲染卡片的宿主，既拿不到規則，也拿不到 `:root` 自訂屬性。（Vue 一側那條不相干的圍欄代碼路徑 [MarkdownRenderer](./markdown-renderer.md) 走的是宿主提供的全域 `hljs`，兩者不共用調色板詞彙。）

`copyable`（預設 `true`）加上複製控制項；`copy_as_icon`（預設 `false`）把它渲染成本家族標準的 `IconButton` 而不是文字按鈕，`copy_icon_size` 選那個圖示的檔位。複製控制項自己的標籤讀 `components.hk.code.copy`，結果則讀 `components.hk.code.copyOk` / `components.hk.code.copyFailed`（crate 元件目錄裡的拼寫；宿主經由自己的 bundle 提供翻譯）。控制項的**面容是固定的**——它從不翻成「Copied」，也沒有重設計時器——而真正的寫入結果被推進 crate 自己的輕提示 store，key 為 `components.hk.code.copyOk` / `components.hk.code.copyFailed`：渲染本家族 `ToastComponent` 的宿主會看到「Copied」或「Copy failed」，沒有它的宿主什麼都聽不到。點擊是靜默的，按鈕從不說謊。

<!-- api:start -->
## API

### Rust

**屬性** — `CodeHighlight`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 無障礙

- 複製控制項是真的 `<button>`，`aria-label` 與 `title` 來自同一個 i18n key（`components.hk.code.copy`），所以提示與無障礙名稱一致，而可見的「Copy」字是按鈕的子節點而不是它唯一的名稱。圖示變體保留同樣的兩個屬性，並隱藏它的字形。
- 頁首標籤是普通的 `<div>`，不是標題：代碼卡片不增加大綱條目。需要這個區塊出現在大綱裡的頁面，用具名的 `SectionCard` 包起來。
- 行號是沒有角色的 `<div>`，數字是文字；螢幕閱讀器會把行號槽讀成與代碼交錯的數字，這就是為什麼在渲染文件裡、數字只是噪音時值得設 `line_numbers: false`。
- `code_html` 以受信任 HTML 注入，且**不**做消毒——宿主傳什麼就成為 DOM 的一部分，包括任何屬性。請傳你自己產出的標記，絕不要傳使用者輸入。
- 複製結果只經由輕提示 store 播報：沒有 `ToastComponent` 的宿主，無論複製成功或失敗都不會給螢幕閱讀器使用者任何回饋，固定的按鈕面容也不給任何視覺回饋。若這件事要緊，請自己推一條播報。
- 沒有鍵盤陷阱，也沒有焦點管理：唯一的停靠點是宿主的 `actions` 與複製控制項，依渲染順序。

## 相關元件

- [Terminal](./terminal.md) —— 那個活的、可輸入的表面；代碼區塊不再靜止時自然的去處。
- [MarkdownRenderer](./markdown-renderer.md) —— 渲染文件內部的圍欄代碼路徑。
