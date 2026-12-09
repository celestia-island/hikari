---
title: Markdown 編輯器（Rust 版）
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor Markdown 編輯器（Rust 版）

`MarkdownEditor` 是一個Rust crate 原生元件（鏡像之前的原件）：Rust crate 較舊的 markdown 編輯器——一個帶選填工具列的帶框容器、一個模式切換（Edit / Preview / Split）與一個簡化渲染器。它讓既有 Rust 頁面繼續建得起來，而它只因為名字才屬於 markdown 編輯器複合元件。

它**不是** [MarkdownEditor](./markdown-editor.md) 的鏡像。Vue 的 `HkMarkdownEditor` 是解剖不同的另一個元件：雙窗格編輯器，工具列動作是當前選取的純轉換、經由 [MarkdownRenderer](./markdown-renderer.md) 的即時預覽、三向檢視控制，以及圖片拖放回報通道。這個檔案裡的任何東西都與它無關。

### 何時使用

- 遷移已經渲染這種形狀的 Rust 頁面時用它；新工作請用 Vue 的 [MarkdownEditor](./markdown-editor.md)。
- 沒有 Vue 一側：`packages/vue/src/index.ts` 不匯出 `MarkdownEditor`，只匯出 `HkMarkdownEditor`。
- 外殼相似的僅限 Rust 手足是 [RichTextEditor](./rich-text-editor.md)，它的行為更少。

## 匯入

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

元件坐在 `hikari_components::production`，並在 crate 根再匯出，所以普通的兩行就夠——這是難得沒有作用域問題的主題家族頁。每一個都是直接取 props 的普通函式：`MarkdownEditor(MarkdownEditorProps { … })`。每個欄位都有預設值，所以在 `rsx!` 裡每個 prop 都可以省略；手工建 `MarkdownEditorProps` 的宿主，應該像 crate 自己的測試一樣從 `hikari_components::production` 匯入它。

`mode` 與 `size` 在 props 宣告裡沒有 `#[default(...)]` 屬性，所以 `#[define_props]` 巨集從列舉自己的 `Default` 填它們——`Edit` 與 `Medium`——與確實帶屬性的欄位完全相同。因此結構的每個欄位都有預設值，而 `MarkdownEditorProps::default()` 永遠合法。

## 工具列與簡化渲染器

`toolbar: true`（預設）時元件渲染一列九顆格式按鈕，加上一條分隔線與三顆模式按鈕。格式按鈕是 Bold、Italic、Heading、Code Block、Link、Image、List、Numbered List 與 Quote；模式按鈕是 Edit、Preview 與 Split，而作用中的那顆帶額外類別。

`[D]` 每顆格式按鈕包住的都是**整個當前值**，不是當前選取：在 `abc` 上按 Bold 得到 `**abc**`，Link 得到 `[abc](url)`，Code Block 把整段文字包進圍欄區塊。Vue 編輯器的選取語意在這裡不適用，而這是對家族標準的缺陷而不是設計選擇——按鈕讀起來像選取動作，行為卻像整份文件動作。

預覽是 `render_markdown_simple`，一趟字串替換，不是 markdown 解析器：它轉義 `<`、`>` 與 `&`，把 `\n# ` 變成標題，把 `**` / `*` / `` ` `` 以盲目替換變成 `<strong>` / `<em>` / `<code>`，最後把每個換行變成 `<br>`。轉義先跑、替換後跑，所以發出的標籤存活，但結果對任何真實文件都是不平衡的標記——單一個 `**` 就產生孤兒 `<strong>`。請把預覽當成純示意。

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## 模式、尺寸與高度覆寫

`mode` 是初始模式，不是活的綁定：元件在掛載時把它複製進內部狀態，而工具列的模式按鈕改動那份內部狀態。以不同 `mode` 重新渲染的宿主不會移動編輯器——那是接線之前值得知道的 Rust 側受控／不受控不匹配。

`size` 寫三個帶最小高度類別之一——`150px`、`250px` 或 `400px`——而 `height` 在根的內行樣式前面加上生硬的 `height: …;` 宣告，它勝過最小值。`class` 接在容器類別之後，是想自己定尺寸的宿主的逃生口。

容器是 flex 直欄：工具列保持自然高度，而內容區取 `flex: 1`，所以根是設計來被宿主界定的。不受界定的話，它會長到內容的高度。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## 內容、變更回報，以及沒有對應物的東西

`value` 種下內容 signal；`on_change` 在每次輸入之後以**整個欄位值**觸發，永不是按鍵所插入的片段——所以想要 diff 的宿主必須自己保留前一個值。編輯發生在普通 textarea 裡，那意味著瀏覽器的復原堆疊、插入點與捲動行為都是瀏覽器的，不同於 Vue 編輯器由工具列驅動的選取還原。

`placeholder` 交給 textarea。沒有 `disabled`、沒有唯讀模式、沒有圖片拖放通道、沒有獨立於模式按鈕的檢視控制，也沒有連到家族其餘部分所用渲染器的連結。`line_numbers` 在 props 上宣告，但**沒有任何程式路徑讀它**——設定它什麼都不改。

`[D]` 整個表面是單向的：Rust crate 渲染標記並經由 `on_change` 回報；除了重新掛載，宿主沒有機制在掛載後移動編輯器的內部模式或內容。

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `MarkdownEditor`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 模式按鈕是帶可見文字（「Edit」、「Preview」、「Split」）的純 `<button>`，所以由標籤命名；作用中模式只由類別傳達，**沒有 `aria-pressed`**——螢幕閱讀器使用者無法分辨哪個模式是當前的。
- 九顆格式按鈕是沒有標籤的 `<button>`，唯一名稱是原生 `title`（「Bold」、「Italic」、「Heading」、「Code Block」、「Link」、「Image」、「List」、「Numbered List」、「Quote」）；其中三顆顯示文字字形（`H`、`Link`、`"`），六顆顯示圖示。實務上 `title` 就是無障礙名稱，也是瀏覽器的提示。
- textarea 帶 `placeholder` 但**沒有無障礙名稱**——沒有標籤、沒有 `aria-label`——所以需要名稱的宿主必須包住元件，或提供自己的文字。
- 預覽區是帶 `dangerous_inner_html` 的純 `div`：它的標題與強調以標記到達無障礙樹，但沒有區域角色、沒有名稱，也沒有內容變更時的即時播報。
- 焦點沒有被管理：模式切換與工具列按壓重新渲染子樹而不移動焦點，所以鍵盤使用者留在瀏覽器放下他們的地方，而不是被帶到 textarea。

## 相關元件

- [MarkdownEditor](./markdown-editor.md) —— 與這個元件同名的 Vue 雙窗格編輯器；新工作請偏好它。
