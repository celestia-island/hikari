---
title: 檔案上傳
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload`（Vue）與 `FileUpload`（Rust）是同一個元件：一個虛線盒包著透明的原生 `<input type="file">`，帶一個上傳字形、一行文案，以及選填的已選名稱清單。盒子是命中區，底下的 input 是控制項，而兩半唯一的行為就是變更路徑——按壓會打開瀏覽器的選擇器，回報的名稱以 input 的原始值傳回，用逗號切開。兩半取同樣九個欄位，而兩半都刻意**不**處理拖放（見「狀態，以及被移除的拖放」）。

- 當盒子需要表現得像一個欄位時——說明、訊息行、清除按鈕、從選擇器的假路徑還原葉名——請用 [HkFileField](./file-field.md)；它在兩半都用真正的欄位外觀蓋住同樣的 input。
- 當值是路徑字串而不是檔案時，請用 [HkFilePickerField](./file-picker-field.md)。
- 當檔案住在遠端檔案系統上時，請用 [HkFileBrowserDialog](./file-browser-dialog.md)。

## 匯入

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `FileUpload(FileUploadProps { … })`，在 `rsx!` 裡每個欄位都可以省略。它不取 `id`、不取 `label`，也沒有訊息行——盒內的文案是 `uploadText` / `upload_text`，而唯一的回報通道是 `onFiles` / `on_files` 與宣告了卻未使用的 `onError` / `on_error`。Vue 的拼法是 Rust 欄位的駝峰形式：`maxSize`、`showPreview`、`uploadText`、`onFiles`、`onError`。

## 盒子、包裝與文案

盒子是 `.hk-file-upload`（2px 虛線框、2rem 內距、內容置中），包在取滿寬的 `.hk-file-upload-wrapper` 裡。`class` 與 `style` 落在那個**包裝**上，不是虛線盒上，所以宿主的皮膚得經由後代選擇器才能碰到盒子。裡面是上傳字形、`uploadText` 那一行，以及——`showPreview` 開著且已記錄名稱時——每個名稱一列 `.hk-file-upload-file`。

`accept` 是直接傳給原生 input 的純字串（預設空，那意味著沒有篩選——兩半都沒有驗證），而 `multiple` 轉發給 input。`maxSize`（預設 10 MB）在兩半都宣告了，卻**從不被比較**：兩個元件裡都沒有任何東西量測檔案，所以需要上限的宿主得在自己的 `onFiles` 處理器裡檢查。

預設文案在兩邊都是 crate 自己的英文字面（`"Click or drag file to upload"`），不是目錄鍵——所以傳一句翻譯過的 `uploadText` 是呼叫方的事，而這句話該不該承諾拖放，也是呼叫方的判斷。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

卡片是靜止幀，所以預覽清單不存在：名稱是由變更處理器記錄的，而快照從不執行它。

## 變更路徑與預覽清單

透明的 input 蓋住盒子——絕對定位、`opacity: 0`、`cursor: pointer`——而底下看得見的區域是 `pointer-events: none`，所以盒子上任何位置的按壓都落在 input 上並打開選擇器。值到達時，兩半做的事一樣：以逗號切開、修剪每一段、丟掉空字串、儲存清單、經由 `onFiles` / `on_files` 回報，並把狀態設成 `Success`。空值會提早返回——什麼都不記錄，什麼都不回報。

回報的字串正是 input 的 `value` 所包含的內容：瀏覽器的假路徑（某些平台上是 `C:\fakepath\\…`，其他平台上是帶目錄的名稱），不是葉名。只需要名稱的宿主應該自己解析，那正是 [HkFileField](./file-field.md) 替你做的事。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

Rust 那一半是快照，所以處理器宣告了卻從不被呼叫；Vue 那一半是活的，讀數會在檔案被選取時變動。

## 狀態，以及被移除的拖放

`FileUploadStatus` 有五個變體——`Idle`（預設）、`Dragging`、`Uploading`、`Success` 與 `Error`——各自對映到盒子上的修飾類別（`.hk-file-upload-dragging`、`-uploading`、`-success`、`-error`）。兩個元件都只會寫其中一個：非空的變更設 `Success`。`Dragging`、`Uploading`、`Error` 與 `onError` / `on_error` 是宣告了卻**沒有任何程式路徑會寫**的表面——也沒有任何 prop 暴露這個狀態：旗標在兩半裡都是私有的，所以宿主根本無法透過宣告的表面驅動這些狀態。變體與修飾類別只是為保持穩定形狀而留著。在有東西設定它們之前，請把它們當成到不了。

拖放那一半在兩半都刻意缺席，而理由值得知道，因為文案仍承諾它。盒子以前會綁 `dragover` / `dragleave` / `drop`，但瀏覽器膠水把每個 `drag*` 事件都路由到一個泛用通道，而它的負載只帶型別字串：有型別的處理器從未執行，而唯一提供被放下名稱的來源 `DataTransfer.files` 根本不在那條通道上。只把高亮恢復也被否決了，因為一個邀請它無法兌現的拖放的區，等於宣傳元件滿足不了的可負擔性；而接受拖放則意味著要吞掉瀏覽器自己的預設行為（導覽到被放下的檔案），才能悄悄丟掉使用者的檔案。選取檔案仍然可行：input 的 `change` 事件是有型別的通道。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

`showPreview: false` 時盒子只留字形與那一行，那是清單住在元件之外時該用的形狀。

## 無障礙

- 原生 `<input type="file">` 是互動元素：它以 `opacity: 0` 蓋住盒子，所以它能用 Tab、Enter 與 Space 到達，並帶瀏覽器自己的檔案選擇器語意。
- 兩半的標記裡都沒有 `label` 元素、沒有說明、也沒有 `aria-label`。看得見的文案是 input 外面的 `<p>`，所以輔助技術得不到控制項的**名稱**——請用你自己的可見 `<label for>` 或 `aria-label` 搭配這個盒子。
- 被蓋住的區域是 `pointer-events: none`，那讓按壓留在 input 上；因此字形與文字不是分開的目標。
- 字形是裝飾：Vue 那一半把它標成 `aria-hidden="true"`，Rust 那一半把同樣的類別與尺寸交給 `Icon` 而不帶標籤。預覽列是沒有清單語意的純 `div`。
- 預設文案承諾一個元件不處理的拖放。那既是措辭問題也是行為問題：若這個承諾要緊，請傳你自己的 `uploadText`。
- 沒有錯誤、提示或忙碌播報：`onError`、`Uploading` 與 `Error` 變體都到不了，也沒有任何東西寫 `aria-live`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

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

## 相關元件

- [HkFileField](./file-field.md) —— 同樣的 input，帶說明、訊息行與清除按鈕。
- [HkFilePickerField](./file-picker-field.md) —— 當值是路徑而不是檔案時。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 當檔案住在遠端檔案系統上時。
- [HkInput](./input.md) —— 純文字欄位，當沒有東西在上傳時。
