---
title: JSON 樹
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree JSON 樹

`HkJsonTree` 是可互動的 **JSON 檢視器**：給它原始 JSON 字串（`text`）或已解析的物件（`value`），它渲染負載的可展開樹——每個 key 一列，值依型別（`null` / `boolean` / `number` / `string`）著色並在旁邊帶型別提示，容器關閉時以裁切的一行摘要、開啟時收合成 `{n}` / `Array(n)` 徽標。非容器輸入**什麼都不渲染**，所以元件可以不加防護地餵入任何工具輸出。

- 一般的巢狀列檢視——任意標籤、圖示與狀態而不是 JSON 負載——是 [Tree](./tree.md)；兩者共用切換雪佛龍與內縮子節點的文法，別的沒有。
- JSON 樹預設**唯讀**，並刻意*禁止文字選取*（見「複製、選取與動態」）；負載改經由它的複製可負擔性取出。
- Vue 的 `editable` 模式（選單驅動的鍵／值編輯）僅限 Vue；鏡像沒有編輯路徑——見「鏡像沒有的東西」。

## 匯入

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

Rust 形態是普通函式 `JsonTree(JsonTreeProps { … })`。只有 `JsonTreeProps` 在 prelude 裡；`JsonValue` 與 `JsonNode`（以及 `json_*` 解析器輔助項）來自 crate 根。Vue barrel 以**兩種拼法**匯出元件——`HkJsonTree` 與別名 `HJsonTree`——外加 `buildJsonTree` 與 `HJsonNode` 型別；任一個名稱都能編譯。

## 餵它一份負載

Vue 先讀 `value`，否則回落到 `text`；`text` 路徑執行 `JSON.parse` 且只保留物件與陣列，所以裸純量或語法錯誤什麼都不渲染。`maxDepth`（預設 8）封頂樹**建構**的深度——更深的容器仍會渲染，但它們底下沒有子節點。

鏡像取 `text`（內部解析，只保留容器）或優先於它的預先解析 `value`，並實作自己的 RFC 8259 讀取器，因為 crate 不依賴 `serde_json`。那個讀取器接受 `JSON.parse` 拒絕的非嚴格拼法（`1.` 與 `+1`），保留重複物件 key 的原始順序，而 `JSON.parse` 保留最後一個值並把類整數 key 重排在前；對 `1e999` 這類溢位報錯，而 `JSON.parse` 得到 `Infinity`；並把巢狀封頂在 128 層。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## 折疊：開啟集合，與鏡像的受控對應件

Vue 用**根加上它的直接容器**種下展開集合，並在樹重建時（新的節點 id）重設它；之後每次折疊都是內部狀態，而元件不對此發出任何東西——它唯一的 emit 是 `update:value`，只有可編輯路徑使用它。

鏡像把該集合當 `expanded` prop 取：`None` 重現 Vue 的初始集合（`json_initial_expanded`），而切換以節點 id 經由 `on_toggle` 回報。id 在遞迴之後（後序）編號，與 Vue 編號完全相同，所以想預先折疊特定節點的宿主必須走 `JsonNode.children`，而不是猜索引。**長字串**（超過 72 字元，`JSON_STR_PREVIEW_LEN`）在折疊意義上被當成容器：關閉時顯示前 72 字元與 `string (n)` 提示，開啟時每行一列。

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

上面兩個快照是靜止圖：Rust 形態畫出交給它的折疊狀態，什麼都不執行。

## 複製、選取與動態

按**葉**列在 Vue 裡複製負載，在鏡像裡以原始 JSON 觸發 `on_copy`（wasm 目標上沒有剪貼板）。按**父**列反而切換、永不複製——根的按壓處理器跳過任何 `.s-jt-row[data-parent]`。`selectable` 讓宿主選擇啟用列文字選取；沒有它時樣式表禁止選取，好讓意在切換或複製的點擊不會留下半份被選取的負載，而在已選擇啟用的樹裡開始的選取拖曳會被保留，而不是觸發它的處理器。

鏡像保留折疊狀態但不保留動態：靜態鏡像裡的雪佛龍由原生 `open` 屬性旋轉（Vue 的 div 群組由 `data-open` 旋轉），**高度折疊僅限 Vue**（JS 量測的過渡；tairitsu 渲染器沒有過渡機制），而 Vue 另外在兩種狀態都把每個節點包進 `.s-jt-group`，好讓它的折疊過渡有穩定的家。Vue 的折疊也尊重減少動態與全域動畫開關，以猛跳代替動畫。原生 `<details>` 折疊只切換雪佛龍與子節點的顯隱：summary 上的徽章或截斷預覽保持初始渲染時的內容（鏡像沒有程式碼去重寫它）。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## 鏡像沒有的東西

- **沒有 `editable`。** Vue 的選單驅動編輯（API 表裡的 `Editable`）每列開一個右鍵選單、把它翻成行內編輯器，並把每次提交經由 `update:value` 交回。鏡像既沒有這個 prop 也沒有 `update:value` emit：它唯一的對外訊號是 `on_toggle` 與 `on_copy`。
- **沒有過渡。** Rust 一側沒有東西隨時間折疊；最終狀態就是渲染出的東西。
- **`value` 的複製負載不同。** Vue 以兩格縮排字串化 `value`（`JSON.stringify(value, null, 2)`）；鏡像以 `json_serialize` **緊凑地**序列化它。
- **渲染宿主不同。** 根保留舊版 `s-tool-json-tree` 類別，因為宿主以它為目標，而它被限制在 320px 最大高度並帶自己的覆蓋捲動器；鏡像編譯同一份樣式表，所以上限與捲動條相符。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:value` | — |

### Rust

**屬性** — `JsonTree`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 根是 `role="tree"`，並從 `ariaLabel` / `aria_label` 取 `aria-label`——空字串在兩種形態都不寫屬性，所以頁面上有超過一棵樹時務必命名。
- **可折疊群組是原生 `<details>/<summary>`。** 它們的列是 `summary.s-jt-row`（葉列仍是 `div.s-jt-row`），依然沒有 `role="treeitem"` 與 `aria-level`，所以被播報的結構仍是「一棵含純文字的樹」；螢幕閱讀器得到鍵／值文字，位置與折疊狀態則由群組承載。開啟狀態落在語義上：`details` 的 `open` 屬性與旋轉的雪佛龍；Vue 形態用 `data-open` 標記開啟的群組。原生折疊不會重寫 summary 文案——顯示的徽章或截斷預覽是渲染時的狀態。
- **可折疊群組原生支援鍵盤。** 容器與長字串群組是 `summary.s-jt-row`，瀏覽器原生支援 Tab 聚焦與 Enter/Space 折疊展開；葉列的複製仍是純指標操作，樹本身也沒有 `tabindex` 與漫遊游標，逐列游標存取的宿主要用自己的控件驅動 `expanded`。
- 複製可負擔性是按葉列，沒有按鈕、標籤或播報——螢幕閱讀器使用者搆不到。若複製要緊，請在樹旁放真按鈕並呼叫同一條程式路徑（鏡像裡的 `on_copy` 就是為此留的接縫）。
- 長字串與容器**刻意被裁切**（`.s-jt-clamp` / `.s-jt-preview`）：收合的文字不是完整值，所以永遠不要把看得見的當成負載。
- 選取預設被禁止，那也把值從想複製片段的讀者手中拿走；`selectable` 是刻意的選擇啟用，不改變輔助技術播報的任何東西。
- 顏色是值型別的唯一訊號（`.s-jv-null` / `bool` / `num` / `str`），所以型別也以純文字寫在值旁（`s-jt-type`），那是沒有樣式表也活下來的那部分。

## 相關元件

- [Tree](./tree.md) —— 帶標籤、圖示與狀態的一般巢狀列檢視。
- [TreeNode](./tree-node.md) —— 舊版節點，在兩半上鏡像（`HkTreeNode` / `TreeNode`）：一個帶自己箭頭／內容／標籤標記的葉。
- `HkToolBlock` —— 為它的 JSON 結果消費這個檢視器的聊天工具輸出窗格。
- [Collapse](./collapse.md) —— 舊版動畫折疊，若宿主想要 Rust JSON 樹沒有的高度過渡。
