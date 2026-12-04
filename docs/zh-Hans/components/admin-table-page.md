---
title: AdminTablePage 后台表格页
icon: table-2
component:
  layer: layer3
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage 后台表格页

`HkAdminTablePage` 是后台名册所挂靠的 CRUD 表格页脚手架：[PageHeader](./page-header.md) 加上可选的筛选外壳、一个加载转圈、一条错误提示、一个空状态和一张 [Table](./table.md)，主体的三种状态经交叉淡入互换，整体包在页面自己的滚动进度停靠里。它**不带任何样式表**——它是纯组合，穿的是它所编排的那些原语给的衣裳。

- 当一页的定位是「一个能新建、能编辑、能翻页的列表」时用它。脚手架没有覆盖的一切（筛选控件、新建与编辑对话框、逐格渲染器）都以插槽的形式到来。
- 错误模型是值得学的那部分：`error` 是**硬**失败，会顶替整张表；`staleError` 是**刷新失败后仍留在屏上的行上方的一条横幅**，所以一次失败的重新加载绝不会藏起用户已经拿到的数据。两者按构造互斥。
- 可编辑的网格而不是整页是 [EditableTable](./editable-table.md)；读起来更适合行而不是列的名册是 [MasterDetail](./master-detail.md)。

## 导入

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` 是一个住在 `HkAdminTablePage.tsx` 里、并且属于 barrel 的接口；Rust 一侧用的是镜像表格自己的 `TableColumn` / `TableRow`。在 `rsx!` 里每个 prop 都可以省略——其实是一个都不必给：空的 `rows` / `columns` 组合渲染空状态，这正是「还没有数据」的成文形状。

## 头部色带、筛选与计数读数

`title` 渲染一个 [PageHeader](./page-header.md)，并把 `subtitle`、`icon` 与 `dense` 转发给它。当 `title` 为空但 `actions` 插槽有内容时，头部退化成一条只有右对齐动作的裸行动作行，所以一个无标题的脚手架仍然有地方放它的新建按钮——两者都没有的脚手架则完全不渲染色带。

`countReadout`（默认 true）把「共 N 条」的读数放在头部动作行的**最右**端，排在页面自己的动作之后。它优先用 `total`（分页列表背后的服务器计数），回落到已送达的行数，并且**在零时隐藏**，免得一个新列表在自己的空状态旁边闪一下「共 0 条」。在别处渲染自己计数的页面把它设成 `false`。

`filter` 插槽位于头部与主体之间，在 `div.hk-admin-table-page-filter` 里——这是一个宿主作用域的类、不是组件的类，所以间距由宿主自己加样式。

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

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
          <input type="search" placeholder="Filter by provider" />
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
                Input { placeholder: Some("Filter by provider".to_string()) }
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

Rust 形态**没有 `total`**，也没有计数读数——它的头部色带就是镜像的 `PageHeader` 加上动作，仅此而已。用镜像时，计数由宿主自己渲染。

## 主体的三代与陈旧横幅

主体从五个分支里挑一个，而交叉淡入的键把它们收拢成三代（`error` / `placeholder` / `content`），因为转圈 → 空状态是一次数据到达，而不是一次值得做动画的插槽身份变化：

| 条件 | 渲染 | 交叉淡入键 |
| --- | --- | --- |
| `error` 已设 | 带消息的 `Alert` | `error` |
| `loading` 且**没有**行 | 居中的 `Spinner` | `placeholder` |
| 没有行 | 空状态（`emptyTitle` / `emptyDescription` / `empty-action` 插槽） | `placeholder` |
| `body` 插槽 | 宿主自己的组合件，放在 `div.hk-admin-table-page-body` 里 | `content` |
| 其他 | `Card`（不加内边距）包着 `Table` | `content` |

`loading` 只在**没有行**时接管：屏上已有数据的刷新保住表格，并在它上方显示 `staleError`。就这一条规则，区分了一个每次轮询都变白的控制台与一个始终可读的控制台。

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

## 行、键、重排与行操作列

`rowKey`（默认 `"id"`）指明表格用作行标识的字段；镜像表格没有这个 prop，因为 Rust 的行自带它的键（`TableRow::key`）。在这个差异之下，两边其余部分把同样三种行为转发给表格：

- `draggable` 加上左侧抓手列，并发出 `reorder(from, to)`——`rows` 里的扁平索引——脚手架原样再发出去。
- `manageable` 加上尾部 ⋯ 列。Vue 接受布尔值**或者**一个逐行的闸门函数（`HkRowManageGate`）；Rust 收一个布尔值，逐行的裁决走 `TableRow::manage`，因为函数 prop 不能是 `PartialEq` 的 props 字段。事件也不同：Vue 给 `(row, opener)`，Rust 给解析后的行键。
- `cell-<key>` 插槽只在 Vue 里传给表格。镜像表格渲染的是**文本格**，所以 Rust 页面没有逐格插槽——`body` 插槽是自定义组合件的逃生口。

### 进度停靠

`progressDock`（默认 true）把页面自己的 `HkScrollProgressDock` 挂在主体交叉淡入周围，好让表格向它自行登记、那颗药丸浮在滚动视口之上。它像每一道停靠闸一样在 setup 时**只解析一次**：静态地设定它，只有重挂载才能翻转。Rust 镜像完全没有停靠。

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

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**Props** — `AdminTablePage`

| Prop | Type | Default | Description |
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

## 无障碍

- 页头是经由镜像/实例化的 [PageHeader](./page-header.md) 得到的一个 `h1`，所以脚手架给了页面恰好一个顶层标题——这也是无标题的脚手架只存在于动作行形态、而不是默认形态的原因。
- 主体的三代经交叉淡入互换，而它们没一个是活动区域：一次焦点在别处时完成的加载**不会被播报**。需要播报这次到达的宿主，在它旁边放自己的 `role="status"` 内容。
- 错误与陈旧两条提示经 `HkAlert` / `Alert` 渲染；它们带可见文字，这正是让它们可达的那条通道——不会把焦点移到横幅上。
- 空状态（`HkEmptyState`，`boxed`）携带解析出的 `emptyTitle`（回落到本地化的「No data」）以及 `emptyDescription`；`empty-action` 插槽里的动作是走出它的唯一通路，所以请给它一个真正的按钮（重试、新建）。
- 表格本身是 [Table](./table.md)：列头语义、点击排序的开关与行操作触发器都是那个组件的契约，脚手架既不加也不覆盖它们。

## 相关组件

- [Table](./table.md)——默认主体所包裹的那张网格，也是查列、选择与排序行为该去的地方。
