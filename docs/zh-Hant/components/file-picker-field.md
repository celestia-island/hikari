---
title: FilePickerField 檔案路徑欄位
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# FilePickerField 檔案路徑欄位

`HkFilePickerField` 是 [HkFileField](./file-field.md) 的路徑值手足：一個資料夾徽標、一個可編輯文字輸入，以及釘在右緣、位於同一個帶框線盒子裡的 Browse 按鈕，上方有說明、下方有訊息行。檔案欄位交回條目，而這一個持有操作者也能手打的**路徑字串**。

- 當值是位置而不是負載時用它：工作區根、匯出目錄、設定檔路徑。
- 在 Vue 一側這個欄位本身從不開選擇器——它請你的後端開。三個後端可經由 `backend` 指定：`hook`（宿主解析一個路徑）、`remote`（在轉接器上使用內附的 [HkFileBrowserDialog](./file-browser-dialog.md)）與 `native`（瀏覽器的 FS Access 選擇器）。`auto` 是預設，依現有的 props 解析 hook → remote → native。
- 要真正的檔案選取與檔案物件，請用 [HkFileField](./file-field.md)；只要那個對話框，請用 [HkFileBrowserDialog](./file-browser-dialog.md)。

## 匯入

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `FilePickerField(FilePickerFieldProps { … })`。在 `rsx!` 裡每個 prop 都可以省略。`[D]` 鏡像把三個後端收合成一條請求通道：`backend` 完全沒有被鏡像，因為每個後端都需要這個宿主做不到的事（await 宿主 promise、掛載非同步轉接器、呼叫 FS Access API）。留下來的是同樣的 DOM——一次請宿主開它有的任何選擇器的按壓——而 `directory` 存活，因為它仍選出佔位文案並告訴宿主它要哪種目標。

## 目錄目標與手打路徑

`directory` 預設 `true`，而它決定兩件事：佔位文案（「Choose a folder…」對「Choose a file…」），以及 Vue 遠端後端裡對話框的 `pickDirectory`。input 本身是 `spellcheck="false"` 的自由文字；每次按鍵都發出整個值。`mono` 預設 `true`，只在盒子上發布標記（`.hk-file-picker-box[data-mono]`），共用樣式表用它選等寬字面——路徑是代碼，所以除非你關掉它，否則它是開的。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

Rust 卡片是靜止幀：兩個輸入都顯示它們的 `model_value`，第一個是資料夾文案，第二個的自訂佔位優先於文案。注意 Browse 按鈕：沒有接 `on_browse` 處理器時鏡像就把它停用，而這個圍欄裡兩個欄位都沒接，所以那裡兩個都渲染成停用。那就是已記載的閘門——宿主有東西可開時按鈕才上膛。

## 後端、Browse 閘門與對話框

在 Vue 裡瀏覽按壓會跑解析出的後端：`hook` await 你的 `pick()`，若結果為真就寫回解析後的字串；`remote` 開 [HkFileBrowserDialog](./file-browser-dialog.md) 並寫入確認條目的 `path`；`native` 呼叫 `showDirectoryPicker` / `showOpenFilePicker`，而只能讀手柄的葉名——對相對目標沒問題，對絕對目標沒用，那就是安裝程式用 hook 的原因。被取消的原生選擇器會被默默吞掉。

欄位停用時、**或**解析出的後端跑不了時（`canBrowse`），Browse 按鈕就停用：沒有 `pick` 的 hook、沒有 `adapter` 的遠端後端。鏡像用 `on_browse` 代替「有後端」，完全保留那道閘門。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

第一個 Rust 欄位是唯一 Browse 按鈕渲染成上膛的——它是唯一有 `on_browse` 的。另外兩個因為閘門的兩個不同理由而停用：缺通道，與欄位停用。

## 互動

打字與瀏覽都以同一個 prop 結束。Vue 卡片把路徑放在 `ref` 裡；下面的 `pick` 鉤子代替真實的宿主對話框，所以按 Browse 會直接把路徑寫進欄位，完全不經過元件自己的對話框。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

Rust 通道是同樣兩次寫入：`oninput` 帶欄位的完整文字，`on_browse` 回報按壓，而宿主開它的選擇器並經由 `model_value` 把答案寫回。鏡像裡沒有任何東西持有路徑。

## 無障礙

- 說明是真正的 `<label>`，指向 input：省略 `id` 時 Vue 用 `useId()` 生成。`[D]` 鏡像只在你傳 `id` 時寫 `for`，所以每當說明必須程式化綁定就請傳一個。
- 資料夾徽標是 `aria-hidden="true"` 的裝飾——它重複了說明與佔位已經說過的話，而欄位的名稱仍來自標籤。
- Browse 按鈕是 crate 的標準按鈕（ghost、小），渲染 i18n 文案 `hikari::filePicker.browse`（「Browse…」），所以它是 Tab 順序裡緊接 input 的可用鍵盤到達的控制項；它的停用狀態告訴螢幕閱讀器使用者沒有可用的選擇器。
- `error` 與 `hint` 共用一個段落類別；錯誤變體才是帶 `data-error` 的那個。兩者都不是即時區域——若訊息必須在變更時被播報，請接你自己的 `aria-describedby`。
- input 保持 `spellcheck="false"`，那阻止瀏覽器把不是詞的路徑畫紅線。

## 相關元件

- [HkFileField](./file-field.md) —— 條目值手足：檔案物件而不是路徑字串。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— `remote` 後端所掛載的遠端瀏覽表面。
- [File Upload (legacy)](./file-upload.md) —— 原生檔案輸入外面的舊版 Rust 虛線拖放區。
- [HkInput](./input.md) —— 不需要徽標或 Browse 按鈕時的純文字欄位。
- [HkSliderField](./slider-field.md) —— 內含活控制項的裝框列，用於值是數字而不是路徑時。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**屬性** — `FilePickerField`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) —— 欄位家族裡帶同樣雙面表面的手足頁。
