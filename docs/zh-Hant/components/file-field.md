---
title: File Field 檔案欄位
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field 檔案欄位

`HkFileField` 是可見的檔案輸入欄位：一個說明、一個帶框線的盒子、一個說出按下去會做什麼的觸發器（檔案加號字形加上佔位或當前選取）、選到東西之後的清除按鈕、盒子下方的訊息行，以及本機模式下它自己那個隱藏的原生 `<input type="file">`。宿主再也不用渲染裸檔案輸入。

- `modelValue` 是已選檔案的清單，所以不論允許一個還是多個（`multiple`），欄位都相同。每個條目帶 `name`，遠端模式另帶遠端 `path`；Vue 的條目在本機選取時還帶瀏覽器的 `File`。
- 欄位命名選取，不運送選取：Vue 交給你 `File` 物件，FileUpload（舊版，見 [File Upload (legacy)](./file-upload.md)）畫虛線的點擊／拖放區，而操作者也能手打的字串路徑屬於 [HkFilePickerField](./file-picker-field.md)。
- 遠端檔案系統上的資料夾樹，由欄位的遠端模式自己掛載 [HkFileBrowserDialog](./file-browser-dialog.md)。

## 匯入

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `FileField(FileFieldProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而省略時的預設與 Vue 相符：沒有選取、`mode: FileFieldMode::Local`、`multiple: false`。選取在兩側都是受控的——Vue 發出 `update:modelValue`，鏡像呼叫 `on_files`——而觸發器按壓是另一條通道，在 Rust 是 `on_pick`。`[D]` 檔頭的差異說得很直白：Vue 開自己的選擇器（原生 input 的 `click()`，或內部掛載的對話框），鏡像做不到，所以 Rust 觸發器只回報按壓，由宿主開它有的任何選擇器。

## 本機模式：原生選擇器與選取摘要

`local` 模式下，按壓會呼叫欄位自己 `<input type="file">` 的 `click()`，元件把它留在盒子裡。該 input 是 `tabindex="-1"` 與 `aria-hidden="true"`，所以輔助技術與 Tab 順序永遠不會落在它上面；可見的觸發器才是可負擔性。變更到達時，Vue 把 `input.files` 對映成條目（`name`、`size`、`file`），除非 `multiple` 否則保留第一個，並重設 input 的值，好讓同一個檔案選兩次仍會再觸發。

沒有選取時觸發器文字是佔位，選取後是緊湊摘要：一個就是它的名稱，多個則是 `first +N`。`accept` 直接放到原生 input 上——那是瀏覽器自己的篩選，元件什麼都不篩。

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

Rust 卡片是靜止幀：上面沒有任何東西在跑，而觸發器文字是當前 props 的純文字加上樣式表的外觀。

左邊那個空狀態欄位不是缺陷——靜止幀沒有變更事件可回報。`[D]` 在鏡像裡，原生 input 的 `change` 回報的是瀏覽器的假路徑字串，不是 `File` 清單——`picked_files_from_change_value` 還原葉名（`C:\fakepath\a.csv` → `a.csv`，逗號連接的條目會被切開）並丟掉它看不到的大小與路徑。Vue 讀 `input.files`，兩者都保留。

## 遠端路徑、狀態與訊息行

`mode="remote"` 在 Vue 裡改變三件事：觸發器得到 `aria-haspopup="dialog"`、佔位切換成遠端文案，而按壓會在你的 `adapter` 上用 `quickLinks`、`initialPath` 與 `dialogTitle` 種下的 [HkFileBrowserDialog](./file-browser-dialog.md) 開啟。對話框的 `confirm` 成為欄位的新選取，形狀為 `{ name, path, size }`，而外部清除（表單重設寫入 `[]`）也會關閉對話框。沒有 `adapter` 的遠端欄位刻意無作用——按壓什麼都不做，而不是開一個列不出東西的對話框。

`disabled` 讓盒子變暗、停用觸發器與原生 input，並拿走清除按鈕。`error` 把盒子變紅並取代訊息行上的 `hint`；任一為空字串就完全不渲染那一行。`required` 在說明後附加 `*`，並在控制項上暴露 `required`。

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## 互動

Vue 卡片把選取放在 `ref` 裡，並回應兩條通道：選取把條目寫回，清除按鈕發出空清單。欄位下方的段落是對同一個 ref 的單純讀取，所以卡片展示了受控 prop 真的是唯一狀態——元件自己什麼都不保留。

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

Rust 通道形狀相同：`on_files` 收到下一個選取（原生變更，或清除按鈕的空清單），而 `on_pick` 收到按壓。靜止幀從不執行任一個，所以 Rust 宿主把 `model_value` 當真相，並把回呼寫回自己的狀態。兩者只能有一個寫：鏡像什麼都不存，所以忽略回呼的宿主永遠顯示過期的選取。

接觸發器之前值得知道的原始碼缺陷：鏡像的清除按鈕是共用的 `IconButton`，它渲染自己的 `<button>`，而 `hk-file-clear` 類別交給那個內層元素。所以清除可負擔性到達時是被包著的（`span.hk-icon-button-icon > .hk-file-clear`），而不是 Vue 所渲染的盒子兄弟按鈕，因此你自己的 `.hk-file-box > .hk-file-clear` 規則配不到它。

第二個小一點的：呈現狀態標記寫成屬性**值**而不是裸布林：渲染器把 key 寫進值槽，所以標記讀作 `data-filled="data-filled"`，而 Vue 寫的是無值 `data-filled`。存在性選擇器（`[data-filled]`）兩種都配得到；寫死某個值的規則則不行。

## 無障礙

- 說明是綁到觸發器的真 `<label>`：省略 `id` 時 Vue 用 `useId()` 生成，所以 `label` 加 `for` 開箱即用。`[D]` 鏡像只在你傳 `id` 時寫 `for`——每當說明與它的觸發器必須程式化綁定，就請傳一個。
- 觸發器是 `<button type="button">`，由它自己的文字命名（佔位或選取摘要），所以可見文案就是無障礙名稱。`aria-haspopup="dialog"` 只在遠端模式發出，那裡按壓真的會開對話框。
- 原生 input 不是第二個目標：`tabindex="-1"` 與 `aria-hidden="true"` 讓它留在 Tab 順序之外、也在無障礙樹之外。鍵盤使用者到達觸發器與清除按鈕，兩者都是普通按鈕。
- 清除按鈕是 `HkIconButton`，由 i18n key `hikari::filePicker.fieldClear`（「Clear selection」）命名；它只在有選取且欄位啟用時存在。
- `error` 是盒子下方的可見文字，不是即時區域：若播報必須活過重新渲染，請搭配你自己的 `aria-describedby`，並把 `required` 留在欄位上，好讓需求被播報。

## 相關元件

- [HkFilePickerField](./file-picker-field.md) —— 路徑字串手足：同樣外觀包著手打的路徑。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 這個欄位在遠端模式所掛載的遠端瀏覽器。
- [File Upload (legacy)](./file-upload.md) —— 舊版 Rust 虛線拖放區；新程式碼請偏好這個欄位。
- [HkImagePreview](./image-preview.md) —— 當選到的檔案是該就地預覽的圖片時。
- [HkInput](./input.md) —— 帶同樣說明與訊息行的純文字欄位。
- [HkSliderField](./slider-field.md) —— 欄位家族另一個裝框列：活的滑桿而不是檔案觸發器。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**屬性** — `FileField`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->
