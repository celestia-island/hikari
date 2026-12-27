---
title: 表格
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table 表格

`HkTable` 是函式庫唯一的資料網格，也是這個群組其餘部分所立足的基礎。你用**欄清單**描述表格、交給它一個**列**陣列；它渲染 `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` 外殼，其欄頁首只在頂端畫一次，而它的內容體是單一平的 `<tbody>` 或每組一個 `<tbody>`（`sections` 模式）。其他一切——核取方塊欄、拖曳握把欄、尾端 ⋯ 欄、點擊排序、行內格、空狀態——都是那一對之上的選用層。

- 格是**可編輯**的網格是 [HkEditableTable](./editable-table.md)：它是這個元件加上編輯器、移除欄與逐列驗證，經由下方記載的格插槽推入。
- 讀起來像列比像欄更好的記錄直欄清單是 [HkCardList](./card-list.md)；為長清單計數的捲動藥丸是 [HkScrollProgressDock](./scroll-progress-dock.md)。
- 名冊上方的篩選晶片是 [HkFilterBar](./filter-bar.md)——這個元件的標記裡既沒有篩選列也沒有分頁器。

## 匯入

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

Rust 形態是普通函式 `Table(TableProps { … })`，而它是**同一個元件**的受控形狀：Vue 放在閉包 refs 裡的三塊狀態（`sortKey` / `sortDirection` / `selectedRowKeys`）在那裡是 props（`sort_column` / `sort_direction` / `selected_keys`），而每個轉換都經由回呼離開。在 `rsx!` 裡除了 `columns` 每個 prop 都可以省略。`SortDirection`、`SortConfig` 與 `ColumnAlign` 只由 crate 根發布——它們**不在** prelude，所以指名它們的宿主從 crate 根匯入（見上方匯入區塊）。

## 欄與列

Vue 的欄是 `{ key, title }` 加七個選填欄位（下表），而列那一側是函式庫裡最樸素的形狀：`rows` 是任何物件陣列（`HkTableRow = object`，所以介面也行——索引它是元件的事；只有外送方向的負載（`update:selectedRows`、`manage`）交給你 `Record<string, unknown>`）。格讀作 `row[column.key]`，而**值原樣渲染**：字串或數字印出，其他一切遵循 Vue 尋常的子節點規則（`false` / `null` / `undefined` 格什麼都不印）。要渲染結構化的東西——徽章、晶片、按鈕——請用 `cell-<key>`插槽接管那一欄；它的負載是 `{ row, value, index }`，其中 `index` 是當前內容體裡的**顯示**索引（分組模式下是區段內）。

| 欄位 | 它做什麼 |
| --- | --- |
| `key` | 格所讀的列欄位；也是插槽名（`cell-<key>`）與排序 key |
| `title` | 頁首的可見標籤 |
| `headerLabel` | 頁首格上的 `aria-label`，與它所有的可見 `title`（或沒有）並列——它已記載的工作是在可見頁首留空時命名字形／⋯ 那類欄；它永不渲染文字，也永不加入排序 |
| `width` | 逐字寫進頁首格的 `style="width: …"` |
| `sortable` | 即使表格層級 `sortable` 關著，也為這一欄上膛點擊排序 |
| `align` | `left` / `center` / `right`；在頁首與格兩處發出樣式表的 `hk-text-*` 輔助類 |
| `copyable` | `false` 讓這一欄退出點擊複製層（純控制項欄、可編輯預覽） |
| `singleLine` | 標識/名稱欄只佔一行——超出 `width` 的部分以省略號截斷而不是換行——懸停 title 始終攜帶完整值（未截斷時也無害）；請與 `width` 搭配給出截斷邊界。Rust 鏡像還接受把欄 `width` 寫成完整宣告（`"width:12rem"`——舊式直傳拼法），並會歸一化為裸值。 |
| `minWidth` | `singleLine` 欄的下限（表頭與儲存格的 `min-width`），短值也保住欄的可讀寬度 |
| `sticky` | `"start"` / `"end"` 把這一欄釘在橫向捲動區的某個**邏輯**邊（RTL 宿主自動鏡像）。相鄰同邊的固定欄按各自 `width`（只認 `px`）累加；`width` 請不小於該欄最寬的內容。需要宿主提供**兩軸**都會捲動的容器（見「吸頂表頭與固定欄」） |

鏡像的列是**位置式字串格**，不是物件：`TableRow::new(vec!["Ada", "36"])` 依索引與欄清單配對，而短的列就讓尾端格空著。Vue 在列上攜帶的欄位有兩個建構子：`.key("…")` 是 Vue 的 `rowKey` 值，`.manage(TableManageMode::Disabled)` 是後面列動作一節所切換的逐列判定。

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```

`state` 欄在兩側都是文字格——Rust 面在這一波沒有逐格插槽，所以鏡像印 `healthy` / `degraded` 的地方 TSX 卡片畫徽章。那是兩種形態之間最大的單一差異，而它是結構性的而不是樣式缺口：鏡像唯一渲染的結構化內容是它自己畫的字形（核取方塊勾選、排序雪佛龍、拖曳握把與 ⋯ 觸發器）。

## 選取

`selectable` 加上 40px 前導核取方塊欄。**頁首**核取方塊一次選取或清除每個顯示列；列核取方塊切換一個 key。Vue 把那個狀態留在本機 `Set` 並以 `update:selectedRows`（列，不是 key）回報，所以想驅動它的宿主保留自己的陣列並把結果傳回。列身分在 `rowKey` 欄位非 null 時是它的值，否則為顯示索引——所以無 key 的表格在順序改變時就**重新辨識**它的列，那在排序作用中時立刻要緊。

`v-model:selectedRows` 是要用的綁定：`HkTable` 發出 `update:selectedRows` 且不宣告自己的 `selectedRows` prop，所以 `v-model` 形式才有型別——把裸 `selectedRows` / `onUpdate:selectedRows` 對傳給元件是 `TS2322`。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```

鏡像附的是 **keys**，不是 rows（`on_selected_change: Option<EventHandler<Vec<String>>>`），而它渲染一個 Vue 永不畫的狀態：只有*部分*顯示列被勾選時，頁首 input 帶 `aria-checked="mixed"`，而 Vue 畫二元核取方塊。`selected_keys` 裡的過期 key 也無法反轉頁首切換——鏡像問的是三向狀態，不是「這個集合大小等於列數嗎」。

## 排序

點擊排序是**三態**，而第三次點擊是重點：遞增 → 遞減 → 未排序，那還原宿主交進來的順序。新欄永遠從遞增開始，而一次只有一欄排序。表格層級 `sortable` 開著**或**該欄自己的 `sortable` 為真時那一欄接點擊；已排序列的頁首帶 `ChevronUp` 字形，在遞減狀態旋轉半圈。

排序是*推導的*——Vue 永不重排你的陣列。比較器讀原始格值：數字以數值比較、字串以字典序比較，而不同值經由 JavaScript 自己的 `<` / `>` 強轉比較，所以持數字的數字欄以數字排序，而同一個欄持數字**字串**時以文字排序。缺席的格（`null` / `undefined`）**兩個方向都沉到底部**，因為 null 分支在方向乘數之前跑。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```

鏡像的 `sort_column` + `sort_direction` 是**受控**的，而點擊處理器以下一個 `SortConfig` 呼叫 `on_sort_change`——那是三態循環*會*產生的值（`table_next_sort`），不是元件所存的狀態。它底下有一個已記載的分歧：Rust 列是字串，所以鏡像的比較器先把兩格解析成數字，只在失敗時回落到文字序。上面的樣本裡那讓鏡像的遞減順序是 `1204, 311, 96`——而格是真數字的 Vue 形態以同樣方式排同樣三列；兩種形態只在欄持看起來像數字的**字串**時分道，那裡 Vue 以文字比較而鏡像以數字比較。

## 分組內容體（區段）

`sections` 以 `{ key, label, rows }` 群組清單取代 `rows`，而內容體變成**每區段一個 `<tbody>`**，各以一個帶列（`<th scope="rowgroup">`，`colspan` 橫跨每欄）領頭。欄頁首仍在頂端畫一次。排序在每個區段*之內*執行且永不重排區段本身；選取橫跨整個表格（頁首核取方塊觸及每個區段）；拖曳重排在按的那一列的區段內夾限。空區段保留它的帶——那就是這個模式的重點——而每個區段都空時尾端「no data」列仍在帶底下渲染。

區段的 `key` 必須唯一：它們是區段內容體的 Vue key，也是拖曳引擎解析夾限條帶的方式。

`collapsibleSections` 讓每條帶成為揭露控制（真正的 `<button>`，帶 `aria-expanded` 與裝飾性的 chevron）：列在 `collapsedSections`（`v-model:collapsedSections`）中或由 `defaultCollapsedSections` 播種的區段保留它的帶但隱藏其列，而選擇與 `reorder` 所用的平坦索引空間（含各區段偏移）維持不變。`update:collapsedSections` 攜帶整份新的收合鍵清單，`section-toggle` 攜帶 `{ key, collapsed }`。`sectionCells` 把帶畫成每欄一格、與欄頁首對齊（而非單一 `colspan` 頭格）：第一個資料欄承載揭露控制＋標籤，除非它自己的 `section-<key>` 插槽接手該格；每個 `section-<key>` 插槽收到 `{ section, index, col, collapsed, toggle }`——逐欄彙總的座位。帶的標籤內容由 `band-label` 插槽（負載 `{ section, index, collapsed }`）在揭露控制內替換；`section` 插槽在帶模式接管整條帶（負載 `{ section, index, collapsed, toggle }`），在 `sectionCells` 模式落在第一個帶格（負載另帶 `col`；該欄同時給出 `section-<key>` 插槽時按欄插槽優先）。收合節實際隱藏了列時，捲動進度藥丸的分母是可見列數。`band-label` 內容保持短語級——節可收合時它騎在揭露按鈕裡。

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```

`sections` 僅限 Vue。鏡像把它略過，理由記載在原始碼檔頭：帶的渲染這一波沒有帶上，而只有區段夾限的*指標*條帶會需要逐區段 DOM 狀態——鍵盤那一半已經發出平的索引。需要帶的 Rust 頁面改渲染好幾個 `Table`（或宿主標記）；上面的平樣本是列的誠實鏡像，沒有那兩條帶。

## 列動作、拖曳握把與複製格

`manageable` 加上 36px 尾端欄，每列一顆 ⋯ 觸發器（處於觸發器模式的 `HkRowActions`），而按壓發出 `manage(row, opener)`——opener 元素在那裡是為了讓宿主的選單能在關閉時還原焦點。這個 prop 也取一個**閘**：作為函式它回傳 `true`（觸發器渲染）、`false`（空格——名冊慣例：沒有動作的列得不到 ⋯，不是死按鈕）或 `"disabled"`（可負擔性保持可見但拒絕按壓，用於唯讀列）。

`draggable` 加上前導握把欄，其手柄是 `span[role="button"]`——刻意不是 `<button>`，因為按鈕上的按壓是啟動，而重排引擎必須把它讀成拖曳。鍵盤路徑是一等的：聚焦的手柄接 ArrowUp / ArrowDown 並以**你的 `rows` 索引**發出 `reorder(from, to)`（標籤輸入的 `moveTo` 語意：條目取目標的位置，而中間的一切位移一格）。欄排序作用中時重排是**無作用的**——手柄畫成變暗、拒絕按壓並丟掉鍵盤雙胞胎——因為兩個索引無法描述推導排列裡的移動；按已排序頁首的第三次（回到未排序）是宿主取回拖曳的方式。

`copyCells`（預設**開**）是 2026-10-18 的「格不是散文」契約：點格的純文字經由函式庫的剪貼板加輕提示路徑複製它，而表格上的拖曳大量選取是死的（`data-copy-cells` 界定不可選樣式）。它只複製**文字葉節點**——點晶片周圍的版面包裝什麼都不做，而不是掃掉每個後代的文字——而互動後代（按鈕、連結、input、`[data-no-copy]`）保有自己的點擊。

鏡像忠實攜帶欄旗標（`copyable`、`align`、`width`、`sortable`、`singleLine`、`minWidth`）與 `data-copy-cell` / `title` 標記，但它的 `copy_cells` 開關**預設 `false`**，因為這一波沒有剪貼板執行期接到 Rust 一側：`True` 給宿主 Vue 的可負擔性（不可選的格與 `title` 提示），而實際的複製行為於是歸宿主。`cell-<key>` 插槽也沒有對應物；只有 `empty` 插槽被鏡像。

鏡像裡的 ⋯ 觸發器是鏡像 `IconButton`（ghost、size 28、`DotsHorizontal`）——`HkRowActions` 所渲染的同一顆按鈕——而 `on_manage` 交給宿主的是解析後的列 **key** 而不是列物件加 opener。**指標**拖曳引擎（提起的鬼影複製、鄰居的 FLIP 位移、活的條帶量測）沒有鏡像：它依賴逐實例 refs 與框架在此表達不了的版量測，所以 Rust 握把欄只含鍵盤那一半。Vue 的閘——逐列*函式*——也不能是 props 欄位，因此判定移到列上。

## 空狀態與說明

空狀態是橫跨每欄的一列（`colspan` = 欄數 + 選填的選取／拖曳／管理欄），而它是沒有顯示列時內容體唯一渲染的列——排序到空或篩選到空的表格仍顯示頁首。`empty` 插槽覆寫文字；`emptyText` 預設 `""`，而空字串落到本地化的「No data」字串，所以預設永不是空白格。

`caption` 渲染僅供螢幕閱讀器的 `<caption>`——宿主沒有附近標題時表格名稱的正確位置；它不是可見標題。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```

## 尺寸、密度與宿主的捲動

`size` 選密度級（`sm` / `md` / `lg`，預設 `md`）且是唯一的度量旋鈕：它在 `table.hk-table` 根上寫 `hk-table-{size}`，而樣式表為每一級擁有列高、格內距與字級。`bordered` 畫格線與外框、`striped` 為隔列淡染、`hover` 加上列淡染——三者是獨立布林，而內附的 `HkTable.scss` 是兩面共同編譯的樣式表，所以同樣旗標的 Vue 表格與 Rust 表格看起來一樣。

水平捲動器屬於元件而不是宿主：根是 `div.hk-table-host`，而唯一有 `overflow-x: auto` 的元素是裡面 `div.hk-table-wrapper`，那就是為什麼寬表格在自己的邊緣捲動而不是撐大頁面。分頁是另一個元件。兩個釘住都在元件裡：`stickyHeader` 把表頭列釘在捲動祖先的頂端，欄的 `sticky: "start" | "end"` 把該欄釘在邏輯邊（見上方釘住一節）。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```

兩張卡片只差密度旗標，而長的第一格是讓包裝自己的捲動在兩者都看得見的東西——420px 框架永不變寬。第二張表格的 `total` 是僅限 Vue 的整合：它只在包圍的捲動進度停靠下才有意義（見下）。

### 吸頂表頭與固定欄（2026-12-19 使用者裁決）

兩個釘住都在**元件裡**，不再由宿主樣式表各自複刻：`stickyHeader` 把表頭列釘在捲動祖先的頂端，欄的 `sticky: "start" | "end"` 把該欄釘在**邏輯**邊（`inset-inline-start` / `inset-inline-end`，RTL 宿主自動鏡像）。相鄰同邊的固定欄按各自 `width`（只認 `px` 拼寫）**累加**，多欄的身分區塊整塊釘住；`end` 邊的排布是逆向的（第一欄貼最右、第二欄在其左側）。固定格的底色不透明且為 `border-box`，代價是它不顯示所在列的 hover / 條紋底色。

**兩個釘住都需要宿主提供在兩軸都能捲動的捲動容器**（`HkScrollContainer axis="both"`、`overflow: auto` 的面板或頁面）：元件自己的包裝器只在橫向捲動、高度又恆等於表格，所以 `top: 0` 釘在它身上永遠不動。帶 sticky 表頭的表會把包裝器的捲動角色讓給這個祖先（`:has(> .hk-table-sticky-header)` 時 `overflow-x: visible`），橫向與縱向都由宿主容器承擔。沒有這樣的祖先時該開關是 no-op（橫向捲動也隨之消失）。另外請給 `sticky` 一個不小於該欄最寬內容的 `px` `width`，否則同邊後續欄會壓住前一欄。

### 跨欄列（span row，2026-12-19 使用者裁決）

有些列不屬於欄模型：對比表的「不適用」列、艦載機彙總列——整組欄合為一格只放一個標籤。給列物件帶上匯出常數 `HkTableRowSpanField`（值 `true`）即為**跨欄列**：它渲染**所有 `sticky: "start"` 身份欄**（凍結區塊照常對齊與釘住，空格子也一樣），其餘欄摺疊為**一個** `colspan` 格，內容來自 `span-row` 插槽（載荷 `{ row, index }`；不傳插槽則該格為空（請用插槽或字串值））。

跨欄列是**惰性**的：不參與選擇、拖拽排序與點擊複製；`selectable` / `draggable` / `manageable` 開啟時它仍渲染這些前導格（**空**），保證欄對齊而不承諾任何操作。Rust 鏡像暫不攜帶跨欄列（與 `sections` 同列 Vue-only delta）。

### 自訂欄頭（2026-12-20 使用者裁決）

組合消費方有時需要一個表格無法預知的欄頭格——欄位型別圖示、逐欄選單、必填標記。`header-<key>` 插槽只接管**標籤**：`<th>`、它的類、黏性內縮與排序能力仍歸表格所有，所以這一欄照常釘住與排序，而消費方畫自己想畫的。

載荷是 `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`。`toggleSort()` 走表格自己的排序，`canSort` 為假時惰性。`sortKey` / `sortDirection` 是**表格**的活排序狀態，所以逐欄指示器要拿 `sortKey` 與 `col.key` 比較，相等時才讀 `sortDirection`。`colIndex` 數的是**欄**，不是 DOM 儲存格：工具欄（選擇、拖曳、列操作）可能排在資料欄前面。

點插槽**內部**的控件是那個控件自己的動作——不會順帶冒泡成排序（與複製層對儲存格內容的規則相同）。想要自己處理點擊的非控件內容標上 `data-no-copy`，同樣不會被排序吞掉。

插槽替換的是標籤的內聯包裹：塊級根元素可能把表格自己的排序箭頭擠到第二行，插槽文字也會繼承欄頭的 uppercase / nowrap / `user-select: none`。純圖示欄頭必須設 `Column.headerLabel`——插槽拿掉了 `<th>` 唯一的文字名，此時由 `aria-label` 承擔可及名稱（兩者都在時它優先於可見的插槽文字）。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**屬性** — `Table`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->

上面生成的表展示不了的三件事，因為它們不是 prop 宣告：

- **插槽。** `cell-<key>`、`header-<key>`（載荷 `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`）, `span-row`（負載 `{ row, index }`）、`section`（負載 `{ section, index, collapsed, toggle }`）與 `empty` 是這個元件的 Vue 插槽：以 children 物件傳它們（`{{ "cell-state": … , empty: () => … }}`），永不以 props——它們沒有一個出現在 props 表裡。 `footer-<key>` 插槽渲染該欄的頁尾儲存格（載荷 `{ col, colIndex }`）：只要有一個頁尾插槽，表格就渲染一列 `<tfoot>`（其餘欄留空）。 `band-label` 插槽（負載 `{ section, index, collapsed }`）為揭露控制的標籤命名；`section-<key>` 插槽（負載 `{ section, index, col, collapsed, toggle }`，`<key>` = 欄 key）在 `sectionCells` 模式填一個帶格。
- **欄欄位。** `Column` 介面（`key`、`title`、`headerLabel`、`width`、`sortable`、`align`、`copyable`、`singleLine`、`minWidth`）是 `columns` 的元素型別；表格列的是 prop，不是它的元素形狀——形狀是上面的 `Columns and rows` 一節。
- **沒有 `selectedRows` prop。** 元件在 `emits` 只宣告 `update:selectedRows`，所以支援的綁定是 `v-model:selectedRows`；字面的 `selectedRows` / `onUpdate:selectedRows` 對在型別檢查以 `TS2322` 失敗（對本頁自己的範例探測過）。

## 無障礙

- 表格是真 `<table>` 配 `<thead>` / `<tbody>`，所以欄頁首逐欄被播報。`caption` 成為 `<caption>`（僅供螢幕閱讀器的樣式）而那是宿主頁沒有自己標題時表格的預期名稱。
- 可排序列頁首是可點擊的 `<th>`，兩種形態都沒有 `aria-sort`：當前方向由字形（`ChevronUp`，遞減時旋轉）與 `hk-table-header-sorted` 類別承載。變更沒有任何東西被播報——頁首不是按鈕也沒有按下狀態——所以伺服器端排序的表格應該以文字回報它的順序（一行說明、一列狀態），而不是依賴雪佛龍。
- 選取核取方塊是 `<label>` 裡的原生 inputs，所以頁首核取方塊與列核取方塊像任何其他核取方塊被到達與切換。鏡像為部分狀態加上 `aria-checked="mixed"`；Vue 的頁首核取方塊是二元的，所以部分選取在那裡讀作未勾選。
- 純字形欄的無障礙名稱來自 `headerLabel`（僅 Vue——鏡像的 `TableColumn` 沒有那種欄位，所以空白標題在那裡是真的無名頁首）。⋯ 欄的頁首兩側都是 `sr-only` 的「Row actions」span，而拖曳欄的頁首是 `aria-hidden`。
- 拖曳手柄可聚焦（`tabindex="0"`、`role="button"`），由列的第一格命名「Reorder …」，並宣告 `aria-keyshortcuts="ArrowUp ArrowDown"`。排序作用中時它是 `aria-disabled` 並拒絕指標與按鍵，所以無作用狀態被播報而不是沉默。
- 點擊複製兩面都是增強，而它需要啟用它的旗標：Vue 預設開 `copyCells` 並以 `pointer` 游標加本地化 `title` 提示標記複製格；鏡像的 `copy_cells` 預設**關**（沒有接到剪貼板執行期），所以 Rust 表格在宿主設定之前完全不複製——`data-copy-cells`、格標記與 `title` 提示於是全都以 Vue 所用的同一個判斷式出現。互動後代兩面都保有自己的啟動，所以被複製格裡的按鈕仍是按鈕。
- 包裝是 `overflow-x: auto` 盒：它不是自己可聚焦的捲動區域，所以鍵盤捲動經由聚焦的格到達它，而不是作為 Tab 停靠點。Vue 形態的覆蓋捲動條是那之上的指標拖曳外觀。

## 相關元件

- [HkEditableTable](./editable-table.md) —— 這個元件加上編輯器、移除欄與驗證行。
- [HkCardList](./card-list.md) —— 同樣的記錄作為清單列而不是欄，帶圖示晶片與尾端泳道。
- [HkScrollProgressDock](./scroll-progress-dock.md) —— 這張表格所註冊的視窗區藥丸，以及它的 `total` 分母。
- [HkFilterBar](./filter-bar.md) —— 在名冊到達表格之前縮小它的晶片列。
- [HkRowActions](./row-actions.md) —— 管理欄所渲染的 ⋯ 觸發器，在它的觸發器與選單模式。
