---
title: 後台表格頁
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage 後台表格頁

`HkAdminTablePage` 是管理端名冊所依附的 CRUD 表格頁骨架：[PageHeader](./page-header.md) 加上選填的篩選外觀、載入轉圈、錯誤警告、空狀態與一個 [Table](./table.md)，三種內容體狀態透過交叉淡入互換，整個再包在頁面自己的滾動進度停靠裡。它**不附樣式表**——它是純組合，門面來自它所排列的原語。

- 當一個頁面就是「一份可以建立、編輯、翻頁的清單」時用它。骨架沒涵蓋的（篩選小工具、建立與編輯對話框、逐格渲染器）都以插槽傳入。
- 錯誤模型是值得學的部分：`error` 是**硬**失敗，會取代表格；`staleError` 是重新整理失敗後、**畫面上仍在的列上方的橫幅**，所以失敗的重新載入永遠不會把使用者已有的資料藏起來。兩者依構造互斥。
- 要的是可編輯網格而不是一個頁面，就用 [EditableTable](./editable-table.md)；讀起來列比欄更合適的名冊，用 [MasterDetail](./master-detail.md)。

## 匯入

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` 是住在 `HkAdminTablePage.tsx`、屬於 barrel 的介面；Rust 一側取鏡像表格自己的 `TableColumn` / `TableRow`。在 `rsx!` 裡每個 prop 都可以省略——空的 `rows` / `columns` 會渲染空狀態，也就是「還沒有資料」已記載的形狀。

## 頁首帶、篩選與計數讀數

`title` 渲染一個 [PageHeader](./page-header.md)，並把 `subtitle`、`icon` 與 `dense` 轉發給它。當 `title` 為空、但 `actions` 插槽有填時，頁首退化成一列單純靠右對齊的動作，所以沒有標題的骨架仍留有放建立按鈕的位置——而兩者都沒有的骨架完全不會渲染這條帶。

`countReadout`（預設 true）在頁首動作列的**最右端**、頁面自身動作之後放一個「N in total」讀數。它優先取 `total`（分頁清單背後的伺服器計數），否則回落到已交付的列數，並且**在零時隱藏**，好讓剛開的清單不會在自己的空狀態旁邊閃出「0 in total」。把計數渲染在別處的頁面，將它設為 `false`。

`filter` 插槽介於頁首與內容體之間，位於 `div.hk-admin-table-page-filter` 之內——一個宿主作用域的類別，不是元件的類別，所以間距由宿主自己設樣式。

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

Rust 形態**沒有 `total`**，也沒有計數讀數——它的頁首帶就是鏡像的 `PageHeader` 加上動作，就這些。使用鏡像時，計數是宿主自己渲染的。

## 三個內容體世代與過期橫幅

內容體在五個分支中擇一，而交叉淡入的 key 把它們收成三個世代（`error` / `placeholder` / `content`），因為 spinner → 空白是資料抵達，不是值得動畫的插槽身分變化：

| 條件 | 渲染內容 | 交叉淡入 key |
| --- | --- | --- |
| `error` 已設定 | 帶訊息的 `Alert` | `error` |
| `loading` 且**沒有**列 | 置中的 `Spinner` | `placeholder` |
| 沒有列 | 空狀態（`emptyTitle` / `emptyDescription` / `empty-action` 插槽） | `placeholder` |
| `body` 插槽 | 宿主自己在 `div.hk-admin-table-page-body` 內的複合內容 | `content` |
| 其他 | 包著 `Table` 的 `Card`（無內距） | `content` |

`loading` 只在**沒有列**時接管：畫面上有資料時的重新整理會保留表格，並在其上方顯示 `staleError`。這一條規則，就是「每次輪詢都清空的控台」與「始終可讀的控台」之間的差別。

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## 列、key、重排與列動作欄

`rowKey`（預設 `"id"`）指定表格用作列身分的欄位；鏡像表格沒有這個 prop，因為 Rust 的列自己帶著 key（`TableRow::key`）。在這個差異之下，兩側其餘把同樣三種行為轉發給表格：

- `draggable` 加上左側握把欄，並發出 `reorder(from, to)`——`rows` 的扁平索引——骨架原樣再發出。
- `manageable` 加上尾端的 ⋯ 欄。Vue 接受布林值**或**逐列判斷函式（`HkRowManageGate`）；Rust 取布林值，而逐列的判斷搭在 `TableRow::manage` 上，因為函式 prop 不能是 `PartialEq` 的 props 欄位。事件也不同：Vue 交 `(row, opener)`，Rust 交解析後的列 key。
- `cell-<key>` 插槽只在 Vue 裡送進表格。鏡像表格渲染的是**文字格**，所以 Rust 頁面沒有逐格插槽——`body` 插槽才是自訂複合內容的逃生口。

### 進度停靠

`progressDock`（預設 true）在內容體交叉淡入之外掛載頁面自己的 `HkScrollProgressDock`，讓表格向它自我註冊、藥丸浮在滾動視窗區之上。它與每個停靠閘門一樣在 setup 時**只解析一次**：靜態設定它，要翻轉就重新掛載。Rust 鏡像完全沒有停靠。

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**屬性** — `AdminTablePage`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## 無障礙

- 頁首透過鏡像／實例化的 [PageHeader](./page-header.md) 是一個 `h1`，所以骨架給頁面恰好一個頂層標題——這就是為什麼沒有標題的骨架只為動作列存在，而不是預設形狀。
- 三個內容體世代透過交叉淡入互換，而它們都不是即時區域：焦點在別處時完成的載入**不會被播報**。需要播報抵達事件的宿主，請在旁邊放自己的 `role="status"` 內容。
- 錯誤與過期警告透過 `HkAlert` / `Alert` 渲染；它們帶可見文字，那正是讓它們可達的通道——沒有焦點被移到橫幅上。
- 空狀態（`HkEmptyState`、`boxed`）帶解析後的 `emptyTitle`（回落到本地化的「No data」）與 `emptyDescription`；`empty-action` 插槽的動作是離開它的唯一方式，所以要給它真正的按鈕（重試、建立）。
- 表格本身是 [Table](./table.md)：欄標題語意、點擊排序的切換與列動作觸發器都是那個元件的契約，骨架既不加也不覆寫。

## 相關元件

- [Table](./table.md) —— 預設內容體所包裝的網格，也是查閱欄、選取與排序行為的地方。
