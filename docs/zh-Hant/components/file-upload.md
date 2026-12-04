---
title: FileUpload 檔案上傳（舊版）
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# FileUpload 檔案上傳（舊版）

`FileUpload` 是舊版 Rust 表面：一個虛線拖放盒包著透明的原生 `<input type="file">`，帶一個大的上傳字形、一行文案與選填的已選名稱清單。保留它是為了讓既有 Rust 頁面繼續建得起來——新程式碼應該用 [HkFileField](./file-field.md)，它有 Vue 對應件與完整的欄位外觀。

- 只在遷移已經畫出這種形狀的 Rust 頁面時用它。在新表面上請用 [HkFileField](./file-field.md)：說明、訊息行、清除按鈕與同樣的隱藏原生 input，而且兩側都有記載的行為。
- 它**沒有 Vue 對應件**：Vue barrel 裡沒有 `HkFileUpload`，所以本頁沒有即時 TSX 範例，也沒有 Vue 那一半可以拿來對照 Rust 元件。
- 可負擔性寫著「Click or drag file to upload」，但今天只有點擊那一半是真的——見下方拖放備註。
- 若要路徑字串而不是檔案，請用 [HkFilePickerField](./file-picker-field.md)。

## 匯入

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

元件是普通函式 `FileUpload(FileUploadProps { … })`，而在 `rsx!` 裡每個欄位都可以省略。它不取 `id`、不取 `label`，也沒有訊息行——盒內的文案是 `upload_text`，而唯一的回報通道是 `on_files` 與 `on_error`。

## 盒子、文案與預覽清單

盒子是 `.hk-file-upload`（2px 虛線框、2rem 內距、內容置中），包在取滿寬的 `.hk-file-upload-wrapper` 裡；`class` 與 `style` 接在那個包裝上，不是盒子上。內容是 32 號的 `Icon { MdiIcon::Upload }`、`upload_text` 那一行，以及——`show_preview` 開著且已記錄檔案時——每個名稱一列 `.hk-file-upload-file`。

`accept` 是原生 input 上的純字串（預設空，所以沒有篩選），`multiple` 轉發給 input，而 `max_size`（預設 10 MB）在 props 上宣告卻從不被讀：元件裡沒有任何東西比較大小。預覽裡的名稱正是 input 的 `change` 值所包含的內容，以逗號切開。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

卡片是靜止幀，所以預覽清單不存在：名稱是由變更處理器記錄的，而快照從不執行它。卡片展示的是文案所產生的標語。

## 狀態列舉與回報通道

`FileUploadStatus` 有五個變體——`Idle`（預設）、`Dragging`、`Uploading`、`Success`、`Error`——各自對映到盒子上的修飾類別（`.hk-file-upload-dragging`、`-uploading`、`-success`、`-error`）。元件自己只會到達其中一個：非空的變更設 `Success`。`Uploading`、`Error` 與資產的 `on_error` 是已宣告的表面，沒有任何程式路徑會寫它們，所以在有東西設定它們之前，請把它們當成到不了。

`[D]` **拖放那一半在這個宿主上被刻意移除。** 那個區以前綁 `dragover` / `dragleave` / `drop`，但瀏覽器膠水把每個 `drag*` 事件都路由到泛用通道，而它的負載只帶型別字串——有型別的處理器從未執行，而唯一提供被拖曳名稱的來源 `DataTransfer.files` 不在那條通道上。移除它是裁決：一個邀請它無法兌現的拖放的高亮，等於宣傳元件滿足不了的可負擔性，而瀏覽器預設（導覽到被拖下的檔案）至少是誠實的。這就是為什麼 `FileUploadStatus::Dragging` 與 `.hk-file-upload-dragging` 規則到不了，也是為什麼預設文案仍寫著「Click or drag file to upload」。

回報通道是一個 `ChangeEvent`：值以逗號切開、修剪並過濾，然後以 `Vec<String>` 交給 `on_files`，與儲存預覽清單同時發生。值為空的變更會提早返回——什麼都不記錄，什麼都不回報。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

`show_preview: false` 時盒子只留字形與那一行，那是你自己的清單住在元件之外時該用的形狀。

## 互動與替代品

本頁沒有可互動的東西可示範——元件**沒有** Vue 那一半，而 Rust 快照什麼都不執行，所以這裡的 TSX 圍欄沒有東西可對它編譯。該知道的行為是 `change` 路徑：操作者按下盒子（透明 input 蓋滿它），瀏覽器開它的選擇器，變更值以假路徑到達，而元件回報那些原始字串，不是葉名。`[D]` [HkFileField](./file-field.md) 更好地涵蓋同樣範圍：它從假路徑還原葉名（`picked_files_from_change_value`）、它畫說明與訊息行、它提供清除按鈕與選取摘要，而且它在 Vue 裡有鏡像。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

卡片裡第二個盒子是並排的替代品——同樣的隱藏原生 input，放在一個已記載的欄位下。

## 無障礙

- 原生 `<input type="file">` 是互動元素：它以 `opacity: 0` 絕對定位蓋住盒子，所以它能用 Tab、Enter 與 Space 到達，並帶瀏覽器自己的檔案選擇器語意。標記裡沒有 `label` 元素、沒有說明、沒有 `aria-label`——可見文案是 input 外面的 `<p>`，而輔助技術從它得不到名稱。
- 它蓋住的區域是 `pointer-events: none`，那讓點擊留在 input 上；因此字形與文字不是分開的目標。
- 上傳字形是沒有文字替代的 `Icon`，而預覽列是沒有清單語意的純 `div`。
- 文案承諾一個元件不處理的拖放，那既是行為問題也是措辭問題——若這個承諾要緊，請傳你自己的 `upload_text`。
- 沒有錯誤、提示或忙碌播報：`on_error`、`Uploading` 與 `Error` 都到不了，也沒有任何東西寫 `aria-live`。

## 相關元件

- [HkFileField](./file-field.md) —— 替代品：有鏡像、有說明、帶訊息行與清除按鈕。
- [HkFilePickerField](./file-picker-field.md) —— 當值是路徑而不是檔案時。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 當檔案住在遠端檔案系統上時。
- [HkInput](./input.md) —— 沒有東西在上傳時的純文字欄位。

<!-- api:start -->
## API

### Rust

**屬性** — `FileUpload`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
