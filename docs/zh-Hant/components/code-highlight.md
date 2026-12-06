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

`CodeHighlight` 是一張代碼**卡片**：一個帶語言標籤與複製控制項的頁首、選填的行號槽，以及放在 `pre > code`、帶 `language-<lang>` 類別（好讓外部高亮器能裝飾它）的原始碼。它是代碼區塊在 Rust 一側的渲染，在元件頁存在之前就誕生於文件與編輯器家族。

本頁記載的是一個**舊版遷移表面**。`packages/vue/src` 裡沒有 `HkCodeHighlight`，也完全沒有 Vue 對應件：Vue 的代碼渲染器是 `HkMarkdownRenderer` 的圍欄區塊（經由惰性 `useHighlight` 基礎設施高亮）與 `HkToolBlock`，兩者都沒有鏡像這張卡片的外觀。記載這個 Rust 元件，是為了讓 Rust 宿主能繼續使用它，也為了讓最終的替代品有一個明確的契約可以遷移；**請把它的形狀當成已凍結，而不是新代碼介面的既定樣式。**

- Tab 條替代品來的時候，方向是反過來的：[Terminal](./terminal.md) 與 markdown 渲染器擁有*活的*表面，而今天需要代碼卡片的宿主，是用 `SectionCard` 加 `MarkdownRenderer` 拼出來，而不是把這個元件運到新地方。
- 一份 **diff** 不是這個元件：[DiffViewer](./diff-viewer.md) 會解析並折疊變更。
- 一個**互動式**工作階段是 [Terminal](./terminal.md)；這張卡片是靜態文字。

## 匯入

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` 是 crate 根的普通函式 `CodeHighlight(CodeHighlightProps { … })`，而 `CodeHighlightProps` 在 prelude 裡。`CodePalette` 是 crate 根的名字，**不在** prelude——指名它時請從 `hikari_components::*` 匯入。本頁沒有 TSX 匯入，因為 Vue 一側沒有東西可匯入。

## 頁首與它的兩個叢集

頁首是選填的（`show_header`，預設 `true`）。渲染時，**左**叢集持有標籤與宿主接在它後面的任何額外標記，而**右**叢集先放宿主的 `actions`，然後是卡片自己的複製控制項——這是家族的表頭動作順序，卡片自己的控制項離角落最近。

標籤是 `label`（若有設定），否則就是原始的 `language` token。`language` 兼兩職：它是可見的 token，**也是** `code` 元素上的 `language-{lang}` 類別，那是外部高亮器（Prism、highlight.js）的整合點——元件本身不附詞法分析器。`label_extra` 是標籤之後的插槽（徽章、`<kbd>` 提示、檔名晶片）。

`show_header: false` 關掉的是**整個**頁首——`actions` 與複製控制項都是頁首作用域的，會跟著消失——所以關掉它的宿主必須自己渲染它仍需要的每個動作。

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

這張單圍欄卡片就是元件的整個預設形狀，而它刻意是單一圍欄：**沒有 Vue 對應件可以配對**，而寫一個假的 TSX 對應件，正是舊版頁面絕不能做的事。渲染後的卡片帶 `data-framed="true"`、`data-palette="tokyonight"`、一個帶 `rust` 標籤與 `Copy` 按鈕的 `.hk-code-highlight-header`、一個三行槽，以及裝著來源的 `pre.hk-code-highlight-code > code.language-rust`。

## 原始碼、行號與帶框模式

`code` 是來源文字；槽從 1 編號到 `line_count`，每行一個 `div.hk-code-highlight-line-number`，而 `line_numbers: false` 時整個槽跳過。`framed`（預設 `true`）保留卡片自己的邊框、圓角與陰影；嵌入式面板傳 `false`，好讓外層卡片擁有唯一的框。`max_height` 在內容盒上設定 `max-height` 加 `overflow-y: auto`，長檔案就是這樣留在對話框裡。

`code_html` 是給已經高亮過的宿主用的逃生口：已高亮的**來源標記**優先於 `code`，並以 HTML 注入。它存在，是因為伺服器端高亮器（文件渲染器裡的 syntect 管線）無法在不丟掉 span 的情況下把純文字交給這張卡片——卡片的工作是外觀，而 token 標記屬於能產生它的人。只限受信任的標記：它是不轉義注入的。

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

第二張卡片一次展示所有頁首插槽：標籤是檔名 `src/main.rs`（它覆寫 `rs` token），「readonly」備註搭在 `label_extra` 上，宿主的「Raw」按鈕在右叢集裡位於複製控制項**之前**，內容以 `12rem` 封頂並自帶滾動，而 `palette: CodePalette::GithubLight` 把 `data-palette` 屬性切到 `github-light`。`language` 仍以 `language-rs` 到達 `code` 元素，即使可見標籤不再顯示它——兩個角色彼此獨立。

## 調色板、複製與誠實的回饋

`palette` 選六套自足的 token 集之一——`TokyoNight`（預設）、`Catppuccin`、`Gruvbox`、`Nord`、`OneDark`、`GithubLight`——每一套都以 `data-palette` 值發布，因此也就以一組明確的 CSS 變數發布。一個都不選會讓 `data-palette` 停在預設，卡片也不會發明調色板 CSS，這是刻意的：不同於 Vue 一側的 `HkToolBlock`（它讀宿主主題的 `--code-*` 家族），這張卡片把調色板當成內容出貨，所以 Rust 宿主不需要主題提供者也能得到可讀的代碼區塊。

`copyable`（預設 `true`）加上複製控制項；`copy_as_icon`（預設 `false`）把它渲染成家族標準的 `IconButton` 而不是文字按鈕。兩者都讀同一個 `hikari.code.copy` key。控制項的**面容是固定的**——它從不翻成「Copied」，也沒有重設計時器——而真正的寫入結果被推進 crate 自己的輕提示 store：渲染家族 `ToastComponent` 的宿主會看到「Copied」或「Copy failed」，沒有渲染的宿主則什麼都聽不到。點擊是靜默的，按鈕從不說謊。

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

- 複製控制項是真的 `<button>`，`aria-label` 與 `title` 都來自同一個 i18n key（`hikari.code.copy`），所以提示與無障礙名稱一致，而可見的「Copy」字是按鈕的子節點而不是它唯一的名稱。圖示變體保留同樣的兩個屬性，並隱藏它的字形。
- 頁首標籤是普通的 `<div>`，不是標題：代碼卡片不增加大綱條目。需要這個區塊出現在大綱裡的頁面，請把它包進具名的 `SectionCard`。
- 行號是帶數字文字的 `<div>`，沒有角色；螢幕閱讀器會把槽讀成與代碼交錯的數字，這就是為什麼在渲染過的文件裡、數字只是噪音時，值得設 `line_numbers: false`。
- `code_html` 以受信任 HTML 注入，且**不**做消毒——宿主傳什麼就成為 DOM 的一部分，包括任何屬性。請傳你自己產生的標記，絕不要傳使用者輸入。
- 複製結果只經由輕提示 store 播報：沒有 `ToastComponent` 的宿主，對成功或失敗的複製都不會給螢幕閱讀器使用者任何回饋，而固定面容的按鈕也不會給任何視覺回饋。若這件事要緊，請推自己的播報。
- 沒有鍵盤陷阱，也沒有焦點管理：唯一的停靠點是宿主的 `actions` 與複製控制項，依渲染順序。

## 相關元件

- [Terminal](./terminal.md) —— 活的、可以打字的表面；代碼區塊不再靜態之後的自然目的地。
