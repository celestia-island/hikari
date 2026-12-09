---
title: Markdown 編輯器
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor Markdown 編輯器

`HkMarkdownEditor` 是家族標準的雙窗格 markdown 編輯器。左邊是 textarea；它上方是工具列，每一個動作都是對當前選取的純字串轉換；右邊是該原始碼經由 [MarkdownRenderer](./markdown-renderer.md) 的即時渲染。工具列右端的分段控制選哪些窗格顯示——只有原始碼、兩者，或只有渲染。

編輯器刻意不擁有文件模型、不擁有保存、也沒有上傳路徑。圖片拖放與貼上是*被回報*（每個檔案一個 `imageDrop` 事件），永不嵌入或上傳：上傳歸宿主，並插入自己的標記。

這是一個**複合元件**。它的四個子元件各有頁面：

- [MarkdownRenderer](./markdown-renderer.md) —— 畫出預覽窗格的渲染器。
- [MermaidDiagram](./mermaid-diagram.md) —— 宿主註冊引擎時，` ```mermaid ` 圍欄所變成的圖表表面。
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) —— 同名的較舊僅限 Rust 編輯器，沒有共用程式碼。
- [RichTextEditor](./rich-text-editor.md) —— 僅限 Rust 的工具列外殼，另一個沒有 Vue 一側的元件。

### 何時使用

- 當使用者寫 markdown 並想不離開欄位就看到結果時用它；模板編輯器、訊息編輯器、報告內容。
- 唯讀渲染是單獨的 [MarkdownRenderer](./markdown-renderer.md)——這個元件是編輯的那一半。
- 三窗格行為不是使用者能在資料模型裡選的模式：`view` 是 prop 而控制項發出 `update:view`，所以是否記住選擇由宿主決定。

## 匯入

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

兩側都傳單純的 props。`[D]` 兩個名字描述的是**不同元件**，不是同一個元件的兩種拼法：Vue 匯出的是 `HkMarkdownEditor`（而它是複合元件的主頁），而 crate 根的 `MarkdownEditor` 是較舊的 Rust crate 原生編輯器（鏡像之前的原件），記載為 [MarkdownEditor (Rust)](./markdown-editor-rust.md)。`HkMarkdownEditor` 沒有 Rust 鏡像；本頁範例的 Rust 匯流排就是那個原件，而每一處差異都在下方標出。

這個模組匯出的兩個純輔助項——`applyWrap` 與 `applyLinePrefix`——可由想在自家工具列上使用同樣選取語意的宿主單獨使用。

## 兩個窗格與三種檢視

`view` 是 `"text"`、`"both"`（預設）或 `"preview"` 之一。原始碼窗格保持**掛載**，在預覽檢視中只是隱藏，因為卸載 textarea 會在每次往返時丟掉它的復原歷史、插入點與捲動位置；預覽窗格是無狀態的，只在顯示時掛載。

幾何在這裡是契約：根是 `overflow: hidden`，而每個窗格包裝都是 `min-height: 0` 的 flex 項目。界定根的宿主——一條 `flex: 1` + `min-height: 0` 鏈，或明確高度——得到兩個在屋規格覆蓋軌道下自行捲動的窗格，所以很長的渲染永不會把編輯器撐過宿主。讓根依內容定尺寸的宿主得到 12 rem 地板，而編輯器可能隨渲染長大。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## 工具列與純選取轉換

每個格式化動作都是 `(source, selectionStart, selectionEnd)` 的純函式，回傳改寫後的原始碼與要還原的選取：`applyWrap` 處理粗體 `**`、斜體 `*`、刪除線 `~~` 與行內代碼，`applyLinePrefix` 處理項目、有序、標題與引用行。有序清單的行從 1 往上編號。**連結**動作是唯一把插入點移出被包文字的 wrap：選取成為連結文字，而插入點永遠停在空的 URL 槽。

原始碼窗格隱藏時動作停用，因為沒有可見選取的格式化動作會讀成空操作。動作之後 textarea 取得焦點與還原的選取，晚一個補丁，所以按下的下一個鍵落在使用者預期的地方。

`[D]` Rust 一側的工具列（鏡像之前的原件的）是另一種東西：它的動作包住**整個當前值**而不是選取——在 `abc` 上按粗體產生 `**abc**`，而不是在一段被選取的文字兩側放標記——而且它沒有連結／URL 插入點規則。Vue 工具列的選取語意是家族標準；原件那個原樣保留。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## 檢視控制、圖片與停用狀態

檢視控制是家族的單選藥丸條：選擇器顯示三顆藥丸之一，按壓替換選取並發出 `update:view`。提交過期綁定（已退役的 `view="split"`）會在開發環境讓 prop 驗證器失敗，而不是默默渲染出沒有作用中藥丸。

`imageDrop`（預設開）經由每個檔案一個 `imageDrop` 事件回報被拖放與被貼上的圖片檔。元件永不嵌入或上傳：它只認領圖片負載、讓其他一切落回瀏覽器預設，並在拖曳位於原始碼窗格上方時標記它。宿主監聽、上傳，並插入自己的標記。

`disabled` 一起傳遞給 textarea、格式化動作與檢視藥丸，所以整個編輯器讀起來像無作用，而不是一個帶著活工具列的欄位。`placeholder` 交給 textarea，而 textarea 帶自己的無障礙名稱而不是依賴佔位。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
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
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- textarea 帶明確的無障礙名稱（「Message body」），沒有 `<label>` 但仍對螢幕閱讀器有效的命名，而 `placeholder` 只是提示。
- 預覽窗格是名為「Preview」的 `role="region"`，所以螢幕閱讀器使用者能跳進渲染結果，而不是把它當散落文字一路 Tab 過去。
- 格式化動作是帶無障礙名稱的圖示按鈕（「Bold」、「Italic」、「Strikethrough」、「Inline code」、「Link」、「Heading」、「Bullet list」、「Ordered list」、「Quote」）；它們的圖示是 `aria-hidden`，所以名稱是唯一的播報。
- 檢視藥丸是帶 `aria-pressed` 的 `role="group"` 藥丸；作用中的藥丸是唯一按下的，所以當前檢視是被陳述的，而不是由位置暗示。
- 停用是集體的：textarea 原生 `disabled`，而按鈕與藥丸帶停用屬性，所以欄位無作用時工具列沒有任何東西仍可達。
- 拖放高亮是屬性，不是純顏色線索，而拖下的圖片產生宿主層級事件，對編輯器自己的 DOM 沒有變更——所以沒有「明眼使用者看得到、螢幕閱讀器使用者錯過」的靜默狀態變更。
- `[D]` Rust 的 crate 原生編輯器渲染沒有標籤的 `<button>`，其 `title` 是唯一名稱（「Bold」、「Italic」、…），而它的模式按鈕（「Edit」、「Preview」、「Split」）沒有 `aria-pressed`；它的 textarea 有佔位但沒有無障礙名稱。純 Rust 宿主必須自己提供名稱。

## 相關元件

- [MarkdownRenderer](./markdown-renderer.md) —— 這個編輯器所掛載的預覽渲染器，也是內容唯讀時該用的元件。
