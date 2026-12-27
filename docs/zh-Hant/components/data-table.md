---
title: 資料表
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# 資料表

`HkDataTable` 是型別化欄位的表格——飛書/Airtable 那種形狀——**組合在** [HkTable](./table.md) 之上而非另起爐灶。欄來自欄位模型（`HkDataField`：文字、數字、單選、多選、日期、布林、狀態、公式、關聯），列是帶穩定 id 的記錄，儲存格按欄位鍵定址。網格（欄頭節奏、分組帶、捲動註冊、可及性）留在 HkTable；本元件補上欄位欄頭（`header-<key>` 插槽）、型別化儲存格渲染（`cell-<key>` 插槽）、排序、編輯，以及公式/關聯接縫。

Rust 側是一個**唯讀鏡像**，組合在 Rust 的 `Table` 之上：它用同樣的型別字形欄頭渲染型別化記錄，順序由宿主給定。它從不求值公式（公式儲存格顯示宿主已算好的值），也不帶編輯、排序、搜尋或過濾——這些都在 Vue 元件裡。資料層是 `HkDataTable.ops.ts` 裡的一組純函式。Vue 元件接了排序、過濾、搜尋、coerce 與公式投影這幾組 helper，外加分組（`groupBy`）、分頁（`pageSize` / `page`）、欄彙總（`summaries`）與固定列高的虛擬化視窗（`virtual`）。只有 CSV 的 helper 留在宿主側——沒有匯入/匯出工具列。

## 快速開始
一張表需要欄位模型與記錄清單。編輯是受控的：`records` 歸宿主所有，宿主套用 `update:records`（忽略它就保持舊值）。

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## 型別化欄位

下面三節描述的是 **Vue** 元件。Rust 鏡像渲染同樣的儲存格，但不帶任何編輯、排序、搜尋或過濾行為——其邊界見下文「Rust 鏡像」。

- `text` / `date` / `select` / `status` / `multi-select` 按文字渲染；編輯器是文字框（多選按逗號分割，select/status 會 trim）。
- `number` 渲染數字並用數字輸入編輯；解析不了的輸入保留原文，而不是悄悄變成 0。
- `boolean` 為真時畫勾，編輯按 coerced 的真/假值。
- `formula` 渲染計算值，永不可編輯。
- `relation` 走宿主掛鉤或原始目標 id，；`editable` 下按純文字編輯（目標 id 逗號分隔）——想要選擇器的宿主自備 `cell-<key>` 插槽。

欄位還可以帶 `width`（任意 CSS 長度）與 `align`（`"left" | "center" | "right"`）。兩者直接落到表格的欄位模型上，所以數值欄無須消費端樣式表就能又窄又靠右對齊；省略 `width` 時欄位依內容自適應。

## 排序、搜尋與過濾

每個欄頭格都帶排序控制項，依次循環 升冪 → 降冪 → 關閉，並發出 `sort-change`（回報排序堆疊的主欄）。兩個排序 prop 都不傳時維持單欄：點另一欄會**替換**目前欄。

`defaultSort` 為非受控表格預置一個 `{ field, direction }` 優先序堆疊（`index 0` 為主欄）並切到多欄排序；`multiSort` 是受控形態（`v-model:multiSort`），陣列歸宿主所有，切換透過 `update:multiSort` 回報。整個堆疊依字典序生效：每個欄頭各自維護 升冪 → 降冪 → 關閉，且**不會**清掉其他欄；切換後 `sorts-change` 回報完整堆疊。`search` 是跨格子字串比對；`filters` 把欄位鍵映射到期望值（select / status / boolean 精確，其餘大小寫不敏感子字串）。這些都是 prop——元件不擁有工具列。

## 分組、分頁與大表

`groupBy` 把列放在以該欄位為鍵的分組帶下（按**顯示值**分組——公式結果、關聯文字，與搜尋、過濾、排序讀的是同一個值；帶的標籤就是該值，按首次出現順序）。`pageSize` 配 `page`（`v-model:page`）在表格下方渲染分頁器；頁碼歸宿主所有，宿主收到 `update:page`。`virtual` 接受 `{ height, rowHeight, overscan }`：正的 height 讓表格成為自己的固定高度捲動容器，只渲染可見切片、以上下佔位保持捲動高度。`groupBy` 只關閉這個**視窗**、不關閉捲動容器：分組後的表格仍保有同一個固定高度視口，並渲染全部分組列——分組帶必須與它的列待在一起。`scrollDock` 在該視口上掛載 [HkScrollProgressDock](./scroll-progress-dock.md)（藥丸按已載入列計數——收合節實際隱藏了列時只計可見列），並讓它在文件外殼停靠之下也接管表格自己的捲動區。`summaries` 把數字欄位映射到彙總模式，並在搜尋與過濾放行的所有列（全部頁）上渲染一列頁尾；`footer-<key>` 插槽可覆蓋單一儲存格。 `collapsibleSections`、`collapsedSections`（`v-model:collapsedSections`）、`defaultCollapsedSections` 與 `sectionCells` 原樣轉給 HkTable，`section` / `band-label` / `section-<key>` 插槽同樣透傳；`update:collapsedSections` 與 `section-toggle` 事件照原樣轉出。

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

`rangeSelect` 把網格變成區域拾取器，供宿主把選區映射回自己的座標（例如 `Sheet1!B2:D5` 上的表格備註）。傳 `{ mode }`，`mode` 為 `cells` / `rows` / `cols` / `any`；選區經 `v-model:range` 以 `HkDataRange` 回報——`{ r1, c1, r2, c2, kind }`，0 基、兩端含、已歸一，位於**顯示索引空間**：列是排序、篩選後跨所有頁的順序，欄依 `fields` 順序；宿主據此映射到 sheet 範圍或記錄 id 清單，不必關心表格如何分頁或開窗。按下儲存格錨定一個矩形，拖曳延伸；Shift+點表頭選整欄（一般點擊表頭排序，選欄的點擊絕不排序）；按下列頭條（允許選列時出現）選整列；Shift+點儲存格從既有錨點延伸。錨點儲存格取得焦點，方向鍵走錨點、Shift+方向鍵擴儲存格矩形、Esc 清除；整列與整欄用指標選取。可編輯儲存格的雙擊保持原義：拖曳不會打開編輯器，只按不拖只選取不編輯。自行排序或篩選的宿主應清除選區——此後顯示索引指向的是別的列。

`visible-range`（`{ r1, r2 }`，全域顯示列）在虛擬視窗顯示**新**一列帶時發出——停在同一帶內的捲動不發，空視窗不發。它與 `rangeSelect` 無關：服務於按需拉取大表的宿主預取它點名的列帶。

## 公式

`formula` 欄位攜帶運算式文字，由 hikari-wasm-formula 引擎經 `useFormula` 求值。記錄按批經 `evalFormulaBatch` 計算，由 `toFormulaCells` 投影到引擎的值域（陣列按逗號連接，物件讀作空白）。引擎錯誤把該格染成警示色，並把 `code` / `detail` 放在 title 裡。

## Rust 鏡像

唯讀的 Rust `DataTable` 組合在 Rust 的 `Table` 之上：型別化記錄、同樣的型別字形欄頭、按給定順序。公式儲存格顯示宿主已算好的值；關聯儲存格連接其 id（沒有成員時是一個破折號）；布林輸出在地化的詞。這一側沒有編輯、排序、搜尋或過濾——請在交出記錄之前排好。

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## 關聯

關聯儲存格只存目標記錄 id。元件從不解析別的表：傳入 `relationDisplay(field, value)`，由宿主自己做查找；不傳時原始 id 按逗號連接。

## 編輯

完全**受控**：雙擊儲存格（或聚焦後按 Enter / F2），Enter 或失焦提交，Escape 取消。編輯器一打開就取得焦點。Enter 與 Escape 被編輯器消費——表格外的宿主表單不會提交，外層對話框也不會關閉。元件發出 `update:records`（新陣列）與 `cell-change`，從不改動宿主的陣列——忽略 `update:records` 的宿主保持舊值。複本是淺的：被改的記錄及其 `cells` 是新物件，其餘記錄保持參照，巢狀陣列共享。

## 區域選取

`rangeSelect` 把網格變成區域拾取器，供宿主把選區映射回自己的座標（例如 `Sheet1!B2:D5` 上的表格備註）。傳 `{ mode }`，`mode` 為 `cells` / `rows` / `cols` / `any`；選區經 `v-model:range` 以 `HkDataRange` 回報——`{ r1, c1, r2, c2, kind }`，0 基、兩端含、已歸一，位於**顯示索引空間**：列是排序、篩選後跨所有頁的順序，欄依 `fields` 順序；宿主據此映射到 sheet 範圍或記錄 id 清單，不必關心表格如何分頁或開窗。按下儲存格錨定一個矩形，拖曳延伸；Shift+點表頭選整欄（一般點擊表頭仍是排序）；按下列頭條（允許選列時出現）選整列；Shift+點儲存格從既有錨點延伸。方向鍵走錨點，Shift+方向鍵擴選，Esc 清除。可編輯儲存格的雙擊保持原義：拖曳不會打開編輯器，只按不拖只選取不編輯。虛擬視窗移動時發

## 插槽與載荷

消費方的 `header-<key>` 插槽取代預設排序控制項，收到 `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }`——這是**本表**的活排序狀態（這裡從不開啟 HkTable 自己的排序）：`sortKey`/`sortDirection` 說的是該欄自己的狀態，`sorts` 是整個優先序堆疊，`sortIndex` 是它的 0 起位置（該欄未啟用時為 -1）。消費方的 `cell-<key>` 插槽收到 HkTable 的 `{ row, value, index }`，其中 `row` 是記錄的 cells 加一個內部 `__id` 鍵（列識別）；因此名為 `__id` 的欄位是保留的、會被覆寫。記錄 id 必須唯一且非空——它們就是列鍵。`colIndex` 是它在 `fields` 中的索引。 消費方的 `footer-<key>` 插槽可覆蓋單一彙總儲存格（載荷 `{ col, colIndex }`）；與 HkTable 一樣，只要有**任一** footer 插槽，頁尾列就會渲染——有沒有 `summaries` 都一樣。

## 無障礙

排序控制項的名稱已在地化並帶狀態（升冪 / 降冪）；多欄排序時每個啟用欄頭各自說明方向，優先序號字形只是裝飾。為真的布林儲存格是圖示加隱藏文字；可編輯儲存格可聚焦並能從鍵盤開啟編輯器；編輯器有名稱。公式錯誤顯示為警示字形，儲存格 title 帶 `code: detail`（僅懸停）。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**屬性** — `DataTable`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## 已知限制
- CSV 的 helper 在資料層而不是工具列裡：匯入/匯出由宿主自行接線。單列表的「全空記錄」無法往返（在文字裡與空行不可區分）。
