---
title: 檔案瀏覽對話框
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# FileBrowserDialog 檔案瀏覽對話框

`HkFileBrowserDialog` 是檔案選擇家族的遠端一半：一個寬對話框，瀏覽 `RemoteFsAdapter` 背後的檔案系統——一條帶複製路徑按鈕的麵包屑路徑條、快速連結晶片、帶檔案管理操作的工具列、清單／格線版面切換、擴充型別篩選，以及 Cancel / Confirm 頁腳。轉接器是唯一的資料來源；裡面沒有任何東西是假的。

- 當值是**遠端**路徑——伺服器端目錄樹、物件儲存清單、另一台機器的分享——而操作者必須導覽到它而不是打字輸入時，用它。
- 它通常不是手動掛載的：[HkFileField](./file-field.md) 在遠端模式掛載它，而 [HkFilePickerField](./file-picker-field.md) 把它當 `remote` 後端掛載。當觸發器住在別處，或想要對話框的 `confirm` 負載而不想要外面一圈欄位時，才直接掛載它。
- 要真正的 `File` 物件的本機瀏覽器選擇器，請用 [HkFileField](./file-field.md)；對話框的 Rust 形態記載於下，且只是讀取並選取的表面。

## 匯入

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `FileBrowserDialog(FileBrowserDialogProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；關閉的預設什麼都不渲染。`[D]` 這個家族最大的差異在這裡：**轉接器沒有了**，由宿主提供清單。Vue 取 `RemoteFsAdapter` 並在自己的狀態裡 await `adapter.list(path)`；tairitsu 無法 await 宿主的 promise，所以清單以 `entries` 連同抓取狀態（`loading`、`load_error`）一起到達，而 Vue 的每一份內部狀態（`currentPath`、`selected`、`viewMode`、`filterExt`）都變成受控 prop，經由 `on_navigate`、`on_selection_change`、`on_view_mode_change` 與 `on_filter_change` 回報。所以 Vue 的開啟監看工作階段重設也變成宿主的事：鏡像從不重設 prop。

## 瀏覽：路徑條、快速連結、版面與選取本身

轉接器契約是一個必填方法 `list(path)`，回傳正規化後的 `path` 與它的 `entries`；`mkdir` / `rename` / `copy` / `move` 是選填的，而每個工具列操作在對應處理器存在之前維持停用，所以唯讀宿主得到唯讀瀏覽器。條目先排目錄再排名稱；目錄列會導覽進去，檔案列選取它（`multiple` 切換，單選時第二次點擊清除）。對檔案雙擊會單獨確認它並關閉，即使在多選模式也一樣。

`pickDirectory` 把整個對話框變成資料夾選擇器：列只導覽，而 Confirm 回傳當前列出的目錄，以它的葉名作為顯示名稱（`/` 維持 `/`）。`accept` 種下型別篩選——它的副檔名成為篩選選項，而檔案必須以所選那個結尾，目錄則永遠通過。`quickLinks` 是一鍵跳轉的書籤晶片，而路徑條的複製按鈕把當前路徑寫進剪貼板並顯示輕提示。

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

兩張卡片都是靜止圖。Vue 那張在渲染時真的經由它的轉接器列出；Rust 那張畫出你交給它的清單，`contract.pdf` 已選取，什麼都不執行——快照從不執行列處理器。Rust 快照裡的型別篩選是原生 `<select>`，帶 `All`、`.csv` 與 `.pdf`。

## Rust 子集：讀取並選取，宿主驅動

鏡像保留瀏覽表面——麵包屑、晶片、工具列、列或圖磚、轉圈、帶 Retry 的錯誤帶、空提示、頁腳——並丟掉檔案管理操作：剪下、複製、貼上與改名各需要一次非同步轉接器變更加上暫存狀態（剪貼板條目、行內改名提示與它的驗證），而條目區保持唯讀，只有永遠可用的 Refresh 操作。型別篩選在同樣的篩選盒裡退化為原生 `<select>`，因為鏡像的 `Select` 會需要再多兩個受控 props。複製路徑不再寫剪貼板：它經由 `on_copy_path` 回報路徑，由你的宿主（與它的輕提示）決定。

`formatModified` 也無法本地化——Vue 經由 `formatDateTime` 渲染 epoch 毫秒，鏡像把你的字串原樣傳過去，所以請交顯示字串。無輕提示的外觀關閉走鏡像的 [HkModal](./modal.md)：✕、遮罩與 Escape 都以 `on_close` 結束，而沒有接 `on_close` 時框架完全不可關閉。

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

這裡頁腳文案翻成資料夾措辭（「Choose this folder」），而 Confirm 按鈕在完全沒有選取時就已上膛，因為列出的資料夾就是答案。第一張卡片的 Confirm 則是由 `selected` prop 上膛。

## 互動

對話框在 Vue 裡也完全受控：`modelValue` 是唯一的開啟狀態，而 ✕、遮罩、Escape 與 Cancel 都經由同一個 `update:modelValue` 通道發出 `false`。Confirm 以 `{ name, path, size }` 條目發出 `confirm` 並自己關閉；選資料夾時發出單一條目。

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

那個迴圈的 Rust 一側就是交給它的 props：`current_path`、`entries`、`selected`、`loading` 與 `load_error` 是宿主的狀態，在 `on_navigate` / `on_selection_change` / `on_confirm` 時寫回。靜止幀不執行其中任何一個，所以卡片顯示你傳入的狀態。

## 無障礙

- 對話框是鏡像的 `Modal` 框架：`role="dialog"`、`aria-modal="true"`，而無障礙名稱從 `title` 回落到本地化的「Browse files」/「Browse folders」。Vue 另外鎖住 Tab、在開啟時把焦點移入並在關閉時還原；`[D]` Rust 框架不附焦點管理，所以宿主必須自己放置與回復焦點。
- 路徑條是 `<nav aria-label="Current path">`，它的祖先是按鈕，當前段是 `<span data-current>`；複製路徑按鈕名為「Copy path」。
- 每個檔案列都是帶 `aria-pressed` 的真按鈕，所以螢幕閱讀器播報選取狀態；欄頭是 `aria-hidden="true"`，值隨每一列傳遞。
- 在 Vue 裡工具列操作是帶 `aria-label` 的按鈕（`title` 為滑鼠使用者鏡像該名稱），而版面切換是純圖示的 `role="radiogroup"`，各選項帶 `aria-checked`、靠懸停 tooltip 標名。`[D]` Rust 工具列只帶 Refresh，而它的型別篩選是標為「All」的原生 `<select>`——一個普通表單控制項而不是 `HkSelect`。
- 改名提示吞掉 Enter 與 Escape，好讓它們永遠到不了對話框的 Escape 關閉；只有 Vue 有那個提示，因為 Rust 對話框不鏡像檔案管理操作。
- 載入失敗是帶 Retry 按鈕的 `role="alert"` 帶——那是對話框唯一不靠焦點移動就宣告自己的地方。

## 相關元件

- [HkFileField](./file-field.md) —— 在遠端模式掛載這個對話框的條目值欄位。
- [HkFilePickerField](./file-picker-field.md) —— `remote` 後端掛載這個對話框的路徑欄位。
- [File Upload](./file-upload.md) —— 兩半上那隻裸的虛線選取框，當目標是本機檔案時。
- [HkModal](./modal.md) —— 兩種實作都把這個表面放進去的視窗框架。
- [HkInput](./input.md) —— 不需要瀏覽的路徑所用的純文字欄位。
- [HkSliderField](./slider-field.md) —— 欄位家族的裝框列，當對話框的輸入是數值設定時。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**屬性** — `FileBrowserDialog`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) —— 欄位家族裡帶同樣雙面表面的手足頁。
