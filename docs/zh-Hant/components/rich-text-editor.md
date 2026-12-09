---
title: 富文本編輯器
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor 富文字編輯器

`RichTextEditor` 是僅限 Rust 的樣式容器，看起來像富文字編輯器：一個帶框的框架，選填三顆按鈕（B / I / U）的工具列，以及顯示當前文字的內容區。它屬於 markdown 編輯器複合元件，是 Rust 編輯器的兄弟，也是那個群組裡最薄的元件。

元件的檔頭說得很直白：它是提供帶工具列介面的樣式容器的**基本實作**，而想要真正富文字編輯的宿主——`contenteditable`、`execCommand`、編輯模型——應該改整合 ProseMirror、Tiptap 或 Quill。按鈕不帶任何處理器。

### 何時使用

- 只有當 Rust 頁面已經掛載它、而視覺外殼就是那一頁所需要的全部時才用它；這裡沒有任何東西可編輯。
- 可用的編輯器是 [MarkdownEditor](./markdown-editor.md)（Vue，雙窗格）與它的 Rust crate 原生同名件 [MarkdownEditor (Rust)](./markdown-editor-rust.md)。
- 沒有 Vue 一側：`packages/vue/src/index.ts` 不匯出 `RichTextEditor`，也不存在 `HkRichTextEditor`。

## 匯入

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` 坐在 `hikari_components::production`，並在 crate 根再匯出。每個欄位都有預設值——`content` 與 `placeholder` 是空字串，`toolbar` 為開，而 `height`、`class`、`style` 為空——所以 `RichTextEditorProps::default()` 永遠渲染合法元件。

## 框架與工具列

根是 `.hk-rich-text-editor` 容器：帶框線、圓角，`:focus-within` 高亮。它是普通區塊，不是 flex 直欄，所以除非給 `height`，內容的自然高度決定盒子。

`toolbar`（預設開）渲染一列三顆標為 `B`、`I` 與 `U` 的按鈕。它們是無作用的：沒有 `onclick`、沒有狀態、對內容沒有影響。它們存在是為了讓外殼讀起來像編輯器，而元件的檔頭明確說這是樣式容器而不是可用編輯器。

`[D]` 那就是整個工具列。Vue 編輯器的動作是真的（選取的純轉換），Rust 的 crate 原生編輯器的動作也是真的（整值包裹）；這三顆是裝飾。

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## 內容、高度與樣式逃生口

`content` 在掛載時被複製進內部 signal 並印成編輯器內容體的文字。沒有變更通道、沒有 input 元素，也沒有編輯表面：內容體是文字即內容的 `div`，而用不同 `content` 重新渲染的宿主不會移動它，因為 signal 只種過一次。

`height` 以 `height: …;` 前置到根的內行樣式，而 `style` 原樣接在它之後，所以兩者可以組合：想要固定盒子加上自己內距的宿主同時傳兩者。`placeholder` 在 props 上宣告但**沒有任何程式路徑讀它**——經由 `attr(data-placeholder)` 顯示空狀態佔位的 CSS 規則需要一個元件永不寫的屬性，所以設定它什麼都不改。

因為 `style` 是寫進根 style 屬性的原始字串，這個元件是家族裡宿主 CSS 文字直接進標記的唯一地方；請把它當成宿主自己的責任。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## 類別、樣式，以及缺了什麼

`class` 接在容器類別之後，所以宿主可以瞄準框架而不必分叉它。編譯後的樣式表為容器、工具列、三顆按鈕（含會染成主色的懸停狀態）與內容體的段落邊距設定樣式。

編輯器外殼之外所需的一切都缺席：沒有插入點、沒有選取、沒有復原、沒有貼上處理、沒有格式狀態、沒有圖片處理、沒有唯讀模式，也沒有事件。段落規則（`.hk-rich-text-editor-editor p`）與空狀態佔位描述的是這個元件永不產生的 DOM——它寫文字，永不寫段落元素，也永不寫 `data-placeholder` 屬性——所以那些規則對任何消費者都是暗的。

`[D]` 真正需要編輯的 Rust 頁面，Rust crate 原生的 [MarkdownEditor (Rust)](./markdown-editor-rust.md) 才是擁有 textarea 與變更通道的元件；這一個兩者都沒有。

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `RichTextEditor`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## 無障礙

- 容器是**沒有角色、沒有名稱、沒有 tabindex** 的純 `div`：它不被宣告為編輯器、文字框或區域，而鍵盤使用者無法聚焦它。它顯示的任何文字都作為鬆散文字在文件順序裡被讀。
- 三顆工具列按鈕是真 `<button>`，但名稱只是可見的 `B` / `I` / `U`——沒有 `aria-label`、沒有 `title`、沒有 `aria-pressed`——所以螢幕閱讀器使用者聽到「B」、「I」、「U」，而沒有任何提示說它們若真的起作用會意味著粗體、斜體與底線。
- 它們也在 Tab 順序裡可達，儘管啟動它們什麼都不做，那是最糟的組合：承諾動作的焦點停靠點卻什麼都不交付。
- 沒有即時區域、沒有編輯欄位、沒有變更播報，因為沒有編輯：掛載後內容就是靜態文字。
- 需要無障礙編輯表面的宿主不該用這個元件；Rust 的 crate 原生編輯器至少有真正的 `<textarea>`，而 Vue 編輯器為它的 textarea 與預覽區域命名。

## 相關元件

- [MarkdownEditor (Rust)](./markdown-editor-rust.md) —— 帶真正 textarea 與變更通道的 Rust 編輯器，當 Rust 頁面真的需要輸入時。
