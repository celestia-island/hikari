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

`HkTable` 是本库唯一的数据网格，也是本组其余组件所立足的基座。你用一份**列清单**描述表格，再交给它一组**行**；它渲染出 `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` 这套外壳，列头只在顶部画一次，表体则要么是一个平坦的 `<tbody>`，要么每组一个 `<tbody>`（`sections` 模式）。除此之外的一切——复选框列、拖拽抓手列、尾部 ⋯ 列、点击排序、内联单元格、空状态——都是叠在这副「列 + 行」之上的可选层。

- 单元格可以**编辑**的网格是 [HkEditableTable](./editable-table.md)：它是本组件加上编辑器、删除列与逐行校验，通过下面记录的单元格插槽接入。
- 一条条记录竖向排开、读起来比按列排版更顺的字面列表是 [HkCardList](./card-list.md)；给长列表计数的滚动药丸是 [HkScrollProgressDock](./scroll-progress-dock.md)。
- 名册上方的筛选芯片是 [HkFilterBar](./filter-bar.md)——本组件的标记里既没有筛选行，也没有分页器。

## 导入

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

Rust 形态是普通函数 `Table(TableProps { … })`，而且它是**同一个组件**的受控形态：Vue 保存在闭包 ref 里的三份状态（`sortKey` / `sortDirection` / `selectedRowKeys`）在那里是 prop（`sort_column` / `sort_direction` / `selected_keys`），每一次状态转换都经由回调出去。在 `rsx!` 里除 `columns` 外每个 prop 都可以省略。`SortDirection`、`SortConfig` 与 `ColumnAlign` 只从 crate 根导出——它们**不在** prelude 里，所以要指名它们的宿主须从 crate 根导入（见上面的导入块）。

## 列与行

Vue 的一列是 `{ key, title }` 加上八个可选字段（见下表），行这一侧则是本库最朴素的一种形状：`rows` 可以是任意对象数组（`HkTableRow = object`，所以一个 interface 就行——怎么索引它是组件的事；只有向外的载荷（`update:selectedRows`、`manage`）会交给你 `Record<string, unknown>`）。单元格按 `row[column.key]` 读取，**值原样渲染**：字符串或数字直接打印，其余按 Vue 的常规子节点规则处理（单元格是 `false` / `null` / `undefined` 时什么都不打印）。要渲染结构化的内容——徽标、芯片、按钮——就用 `cell-<key>` 插槽接管那一列；它的载荷是 `{ row, value, index }`，其中 `index` 是当前表体内的**显示**序号（分组模式下则是组内序号）。

| 字段 | 作用 |
| --- | --- |
| `key` | 单元格读取的行字段；同时也是插槽名（`cell-<key>`）与排序键 |
| `title` | 列头的可见标签 |
| `headerLabel` | 给列头单元格的 `aria-label`，与它（可能有的）可见 `title` 并存——它被记录下来的职责是为字形 / ⋯ 这类列命名而让可见列头保持为空；它从不渲染文字，也从不参与排序 |
| `width` | 原样写进列头单元格的 `style="width: …"` |
| `sortable` | 即使表格级的 `sortable` 关着，也为这一列启用点击排序 |
| `align` | `left` / `center` / `right`；在列头与单元格上都输出表格样式表的 `hk-text-*` 辅助类 |
| `copyable` | 设为 `false` 让这一列退出点击复制层（纯控件列、可编辑预览列） |
| `singleLine` | 标识/名称列只占一行——超出 `width` 的部分以省略号截断而不是换行——悬停 title 始终携带完整值（未截断时也无害）；请与 `width` 搭配给出截断边界。Rust 镜像还接受把列 `width` 写成完整声明（`"width:12rem"`——旧式直传拼法），并会归一化为裸值。 |
| `minWidth` | `singleLine` 列的下限（表头与单元格的 `min-width`），短值也保住列的可读宽度 |
| `sticky` | `"start"` / `"end"` 把这一列钉在横向滚动区的某个**逻辑**边（RTL 自动镜像）。相邻的同边固定列按各自 `width` 累加，所以多列身份块整块钉住；跨边各自重新起算。`width` 请写成 `px`（其它拼写不参与累加），并且必须 ≥ 该列最宽内容，否则同边后续列会压住前一列。需要宿主提供既横又纵的滚动容器（见「吸顶表头与固定列」） |

镜像的行是**按位置排列的字符串单元格**，而不是对象：`TableRow::new(vec!["Ada", "36"])` 按下标与列清单配对，较短的一行只是让它尾部的单元格留空。对于 Vue 挂在行上的字段，有两个构建器：`.key("…")` 即 Vue 的 `rowKey` 值，`.manage(TableManageMode::Disabled)` 即后面「行操作」一节会切换到的逐行裁决。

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

`state` 列在两边都是文本单元格——这一波 Rust 一侧没有逐单元格插槽，所以镜像打印的是 `healthy` / `degraded`，而 TSX 卡片画出的是徽标。这是两种形态之间最大的一处差异，且它是结构性的，而不是样式上的缺口：镜像渲染的唯一结构化内容，是它自己绘制的字形（复选框对勾、排序雪佛龙、拖拽抓手与 ⋯ 触发器）。

## 选择

`selectable` 会增加一列 40px 宽的前置复选框列。**列头**复选框一次性选中或清空所有已显示的行；行复选框切换单个键。Vue 把这份状态保存在本地 `Set` 里，并通过 `update:selectedRows` 上报（上报的是行，不是键），所以想要驱动它的宿主保留自己的数组并把结果传回去。行身份在 `rowKey` 指定的字段非空时取该字段的值，否则取显示序号——因此一张未设键的表格在顺序变化时会**重新认定**它的行，排序一旦启用的那一刻这就变得相关。

`v-model:selectedRows` 是应当使用的绑定：`HkTable` 会发出 `update:selectedRows`，却并不声明自己的 `selectedRows` prop，所以能通过类型检查的是 `v-model` 写法——给组件传一对裸的 `selectedRows` / `onUpdate:selectedRows` 会报 `TS2322`。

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

镜像送出的是**键**，不是行（`on_selected_change: Option<EventHandler<Vec<String>>>`），并且它会渲染一种 Vue 从不绘制的状态：当已显示的行中只有*部分*被勾选时，列头输入框带 `aria-checked="mixed"`，而 Vue 画的是二态复选框。留在 `selected_keys` 里的一条过期键也无法把列头的开关倒过来——镜像问的是三态，而不是「这个集合是否与行数一样大」。

## 排序

点击排序是**三态**的，第三次点击正是它的意义所在：升序 → 降序 → 不排序，后者把顺序恢复成宿主交进来的样子。新列总是从升序开始，且同一时刻只有一列参与排序。表格级 `sortable` 开启**或**该列自身的 `sortable` 为真时，这一列接受点击；被排序的列头带 `ChevronUp` 字形，在降序状态下旋转半圈。

排序是*派生*出来的——Vue 从不重排你的数组。比较器读取原始单元格值：数字按数值比较，字符串按字典序比较，类型不同的值则经由 JavaScript 自己的 `<` / `>` 强制转换比较，所以一个装着数字的数值列按数字排序，而同一列装的是数字**字符串**时就按文本排序。缺失的单元格（`null` / `undefined`）在**两个方向上都沉到底部**，因为处理 null 的分支先于方向乘数执行。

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

镜像的 `sort_column` + `sort_direction` 是**受控的**，点击处理器会带着下一个 `SortConfig` 调用 `on_sort_change`——那个值是三态循环*会*产生的值（`table_next_sort`），而不是组件保存的状态。它下面坐着一处已记录的偏差：Rust 的行是字符串，所以镜像的比较器先把两个单元格都按数字解析，解析不了才退回文本顺序。在上面的示例里，这让镜像中的降序成为 `1204, 311, 96`——而单元格是真正数字的 Vue 形态，同样把这三行按同样的顺序排出；只有某一列装的是看起来像数字的**字符串**时，两种形态才分道扬镳：Vue 按文本比较，镜像按数字比较。

## 分组表体（sections）

`sections` 用一组 `{ key, label, rows }` 分组取代 `rows`，表体随之变成**每个分组一个 `<tbody>`**，每组以一行色带行开头（`<th scope="rowgroup">`，`colspan` 横跨所有列）。列头仍然只在顶部画一次。排序在*每个分组内部*进行，从不重排分组本身；选择横跨整张表（列头复选框能触达每个分组）；拖拽重排被限制在被按住的行的所属分组内。空分组保留它的色带——这正是该模式的意义所在——而当所有分组都为空时，尾部那行「无数据」仍然渲染在色带之下。

分组的 `key` 必须唯一：它们既是分组表体的 Vue key，也是拖拽引擎解析被限定的条带的方式。

`collapsibleSections` 让每个分组带变成披露控件（真正的 `<button>`，带 `aria-expanded` 与装饰性 chevron）：列在 `collapsedSections`（`v-model:collapsedSections`）里或由 `defaultCollapsedSections` 播种的分组保留色带、隐藏其行，而选择与 `reorder` 所用的平坦索引空间（含各组偏移）保持原样。`update:collapsedSections` 携带整份新的收起键列表，`section-toggle` 携带 `{ key, collapsed }`。`sectionCells` 把色带画成每列一个与列头对齐的单元格（而不是单个 `colspan` 头格）：第一个数据列承载披露控件 + 标签，除非它自己的 `section-<key>` 插槽接管该格；每个 `section-<key>` 插槽收到 `{ section, index, col, collapsed, toggle }`——按列聚合的落位。带标签内容由 `band-label` 插槽（载荷 `{ section, index, collapsed }`）在披露控件内替换；`section` 插槽在色带模式接管整个色带（载荷 `{ section, index, collapsed, toggle }`），在 `sectionCells` 模式落在第一个带格（载荷另带 `col`；该列同时给出 `section-<key>` 插槽时按列插槽优先）。折叠节实际隐藏了行时，滚动进度药丸的分母是可见行数。`band-label` 内容保持短语级——节可折叠时它骑在披露按钮里。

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

`sections` 仅限 Vue。镜像的页头把它列为差异之一并解释了原因：色带渲染这一波没有跟进，而且只有受分组限定的*指针*条带才需要逐分组的 DOM 状态——键盘那一半本来就发出平坦的索引。需要色带的 Rust 页面改为渲染几个 `Table`（或宿主自己的标记）；上面那个平坦示例就是这些行的如实镜像，只是少了这两条色带。

## 行操作、拖拽抓手与复制单元格

`manageable` 增加一列 36px 宽的尾部列，每行放一个 ⋯ 触发器（处于触发器模式的 `HkRowActions`），按下会发出 `manage(row, opener)`——传入 opener 元素是为了让宿主的菜单在关闭时能把焦点还回去。这个 prop 还接受一道**闸门**：作为函数时返回 `true`（渲染触发器）、`false`（空单元格——名册的惯例：没有动作的行就不给 ⋯，而不是给一个死按钮）或 `"disabled"`（能力仍可见但拒绝按下，用于只读行）。

`draggable` 增加一列前置抓手列，其手柄是 `span[role="button"]`——刻意不是 `<button>`，因为在按钮上的按下是一次激活，而重排引擎必须把它读作拖拽。键盘路径是一等公民：获得焦点的手柄接收 ArrowUp / ArrowDown，并以**你 `rows` 中的索引**发出 `reorder(from, to)`（tag-input 的 `moveTo` 语义：该项占据目标的位置，两者之间的一切各平移一格）。**列排序生效期间重排是惰性的**——手柄渲染为变暗、拒绝按下并收起它们的键盘孪生——因为两个索引无法描述一次派生排列内的移动；让宿主重新拿回拖拽的方式，是在已排序的列头上第三次点击（回到不排序）。

`copyCells`（默认**开启**）是 2026-10-18 那条「单元格不是散文」的契约：点击单元格的纯文本会经由本库带提示条的剪贴板路径复制它，而在表格上拖拽框选被禁用（`data-copy-cells` 限定了不选中样式）。它只复制**文本叶子**——点击芯片外面的布局包装器什么也不做，而不是把每个后代的文字都扫一遍——而交互式后代（按钮、链接、输入框、`[data-no-copy]`）保留自己的点击。

镜像忠实携带了列标志（`copyable`、`align`、`width`、`sortable`、`singleLine`、`minWidth`）与 `data-copy-cell` / `title` 标记，但它的 `copy_cells` 开关**默认为 `false`**，因为这一波 Rust 一侧没有接入任何剪贴板运行时：设成 `True` 会给出宿主一套 Vue 的能力（不选中的单元格与 `title` 提示），实际的复制行为则由宿主负责。`cell-<key>` 插槽同样没有对应物；只有 `empty` 插槽被镜像了。

镜像里的 ⋯ 触发器是镜像版 `IconButton`（ghost、尺寸 28、`DotsHorizontal`）——与 `HkRowActions` 渲染的是同一个按钮——而 `on_manage` 交给宿主的是解析后的行 **key**，而不是行对象加 opener。**指针**拖拽引擎（抬起的幽灵克隆、相邻行的 FLIP 位移、实时的条带测量）没有镜像：它依赖逐实例 ref 与布局测量，框架在这里表达不了，所以 Rust 的抓手列只有键盘那一半。Vue 的闸门——一个逐行的*函数*——同样无法成为 props 字段，因此裁决挪到了行上。

## 空状态与说明文字

空状态是一行横跨所有列（`colspan` = 列数 + 可选的选中 / 拖拽 / 操作列）的行，而且当没有任何可显示的行时，它是表体渲染的唯一一行——被排序到空、或被筛到空的表格仍然显示它的列头。`empty` 插槽覆盖文本；`emptyText` 默认为 `""`，而空字符串会落到本地化的「No data」字符串上，所以默认值永远不会是一个空白单元格。

`caption` 渲染一个仅供屏幕阅读器的 `<caption>`——在附近没有标题的宿主里，这是表格名称的正确位置；它不是可见的标题。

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

## 尺寸、密度与宿主的滚动

`size` 选择密度档（`sm` / `md` / `lg`，默认 `md`），也是唯一的度量旋钮：它把 `hk-table-{size}` 写到 `table.hk-table` 根节点上，行高、单元格内边距与字号档随之由样式表掌管。`bordered` 画出网格线与外框，`striped` 给交替行染色，`hover` 加上行的悬停底色——三者是彼此独立的布尔量，而随包附带的 `HkTable.scss` 是两种形态共用的同一份样式表，所以标志相同的 Vue 表格与 Rust 表格看起来一样。

横向滚动器属于组件，而不属于宿主：根是 `div.hk-table-host`，里面唯一带 `overflow-x: auto` 的元素是 `div.hk-table-wrapper`，正因如此一张宽表会在自己的边界内滚动，而不是把页面撑宽。标记里没有分页——分页是另一个独立组件。

### 吸顶表头与固定列（2026-12-19 用户裁决）

两枚钉住开关都在**组件里**，不再由宿主样式表各自复刻：`stickyHeader` 把表头行钉在滚动祖先的顶部，列的 `sticky: "start" | "end"` 把该列钉在横向滚动区的某个**逻辑**边（`inset-inline-start` / `inset-inline-end`，所以 RTL 宿主自动镜像）。相邻的同边固定列按各自 `width`（只认 `px` 拼写）**累加**，多列身份块整块钉住；`end` 边的排布是逆向的（第一列贴最右、第二列在其左侧）。固定格的底色不透明且为 `border-box`，代价是它不显示所在行的 hover / 条纹底色。

**两枚钉住都需要宿主提供在两轴都能滚动的滚动容器**（`HkScrollContainer axis="both"`、`overflow: auto` 的面板或页面）：组件自己的包装器只在横向滚动、高度又恒等于表格，所以 `top: 0` 钉在它身上永远不动；带 sticky 表头的表会把包装器的滚动角色让给这个祖先（`:has(> .hk-table-sticky-header)` 时 `overflow-x: visible`），横向与纵向都由宿主容器承担。没有这样的祖先时该开关是 no-op（横向滚动也随之消失）。另外请给 `sticky` 一个不小于该列最宽内容的 `px` `width`，否则同边后续列会压住前一列。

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

两张卡片只在密度标志上不同，而那个很长的首单元格正是让包装器自身的滚动在两边都可见的原因——420px 的框永远不会变宽。第二张表上的 `total` 是仅 Vue 的集成项：它只在包着它的滚动进度停靠里才有意义（见下）。

### 跨列行（span row，2026-12-19 用户裁决）

有些行不属于列模型：对比表的「不适用」行、舰载机汇总行——整组列合为一格只放一个标签。给行对象带上导出常量 `HkTableRowSpanField`（值 `true`）即为**跨列行**：它渲染**所有 `sticky: "start"` 身份列**（冻结块照常对齐与钉住，空格子也一样），其余列折叠为**一个** `colspan` 格，内容来自 `span-row` 插槽（载荷 `{ row, index }`；不传插槽则该格为空（请用插槽或字符串值））。

跨列行是**惰性**的：不参与选择、拖拽排序与点击复制；`selectable` / `draggable` / `manageable` 开启时它仍渲染这些前导格（**空**），保证列对齐而不承诺任何操作。Rust 镜像暂不携带跨列行（与 `sections` 同列 Vue-only delta）。

### 自定义列头（2026-12-20 用户裁决）

组合消费方有时需要一个表格无法预知的表头格——字段类型图标、逐列菜单、必填标记。`header-<key>` 插槽只接管**标签**：`<th>`、它的类、粘性内缩与排序能力仍归表格所有，所以这一列照常钉住与排序，而消费方画自己想画的。

载荷是 `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`。`toggleSort()` 走表格自己的排序，`canSort` 为假时惰性。`sortKey` / `sortDirection` 是**表格**的活排序状态，所以逐列指示器要拿 `sortKey` 与 `col.key` 比较，相等时才读 `sortDirection`。`colIndex` 数的是**列**，不是 DOM 单元格：工具列（选择、拖拽、行操作）可能排在数据列前面。

点插槽**内部**的控件是那个控件自己的动作——不会顺带冒泡成排序（与复制层对单元格内容的规则相同）。想要自己处理点击的非控件内容标上 `data-no-copy`，同样不会被排序吞掉。

插槽替换的是标签的内联包裹：块级根元素可能把表格自己的排序箭头挤到第二行，插槽文本也会继承表头的 uppercase / nowrap / `user-select: none`。纯图标表头必须设 `Column.headerLabel`——插槽拿掉了 `<th>` 唯一的文本名，此时由 `aria-label` 承担可访问名（两者都在时它优先于可见的插槽文本）。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**属性** — `Table`

| 属性 | 类型 | 默认值 | 说明 |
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

上面生成的表格有三件事无法展示，因为它们不是 prop 声明：

- **插槽。** `cell-<key>`（载荷 `{ row, value, index }`）、`header-<key>`（载荷 `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`）、`span-row`（载荷 `{ row, index }`：section 内显示序号）、`section`（载荷 `{ section, index, collapsed, toggle }`）与 `empty` 是本组件的 Vue 插槽：把它们作为子节点对象传入（`{{ "cell-state": … , empty: () => … }}`），绝不要作为 prop——它们没有一个出现在属性表里。 `footer-<key>` 插槽渲染该列的页脚单元格（载荷 `{ col, colIndex }`）：只要有一个页脚插槽，表格就渲染一行 `<tfoot>`（其余列留空）。 `band-label` 插槽（载荷 `{ section, index, collapsed }`）为披露控件的标签命名；`section-<key>` 插槽（载荷 `{ section, index, col, collapsed, toggle }`，`<key>` = 列 key）在 `sectionCells` 模式填一个带格。
- **列字段。** `Column` 接口（`key`、`title`、`headerLabel`、`width`、`sortable`、`align`、`copyable`、`singleLine`、`minWidth`、`sticky`）是 `columns` 的元素类型；表格列出的是这个 prop，而不是它的元素形状——形状在「列与行」一节里。
- **没有 `selectedRows` prop。** 组件在 `emits` 里只声明了 `update:selectedRows`，所以受支持的绑定是 `v-model:selectedRows`；字面写一对 `selectedRows` / `onUpdate:selectedRows` 会以 `TS2322` 通不过类型检查（已针对本页自己的示例实测）。

## 无障碍

- 表格是真正的 `<table>` 加 `<thead>` / `<tbody>`，所以列头是按列播报的。`caption` 会变成 `<caption>`（仅供屏幕阅读器的样式），是那些宿主页面自身没有标题的表格的预期名称。
- 可排序的列头是一个可点击的 `<th>`，两种形态都不带 `aria-sort`：当前方向由字形（`ChevronUp`，降序时旋转）和 `hk-table-header-sorted` 类承载。关于这次变化什么都不播报——列头不是按钮，也没有按下状态——所以由服务端排序的表格应当在文本里报告它的顺序（一行说明文字、一行状态），而不是依赖那颗雪佛龙。
- 选择复选框是 `<label>` 里的原生输入框，所以列头复选框与行复选框像任何复选框一样被触达和切换。镜像为部分选中状态加了 `aria-checked="mixed"`；Vue 的列头复选框是二态的，所以部分选中在那里读作未选中。
- 纯字形的列通过 `headerLabel` 得到可访问名（仅 Vue——镜像的 `TableColumn` 没有这个字段，所以空 title 在那里是真正没有名字的列头）。⋯ 列的列头在两边都是 `sr-only` 的「Row actions」span，拖拽列的列头则是 `aria-hidden`。
- 拖拽手柄可聚焦（`tabindex="0"`、`role="button"`），名称取自该行首个单元格的「Reorder …」，并声明 `aria-keyshortcuts="ArrowUp ArrowDown"`。排序生效期间它是 `aria-disabled` 的，并且同时拒绝指针与按键，所以惰性状态是被播报的，而不是静默的。
- 点击复制在两种形态上都是增强，并且需要打开它的那个标志：Vue 默认开启 `copyCells`，并用 `pointer` 光标加本地化的 `title` 提示标记处于复制态的单元格；镜像的 `copy_cells` 默认**关闭**（没有接入剪贴板运行时），所以每次都由宿主设定之前，Rust 表格根本什么也不复制——一旦设定，`data-copy-cells`、单元格标记与 `title` 提示会随 Vue 所用的同一谓词全部出现。交互式后代在两种形态上都保留自己的激活行为，所以被复制单元格里的按钮仍然是一个按钮。
- 包装器是一个 `overflow-x: auto` 的盒子：它本身不是可聚焦的滚动区域，所以键盘滚动是经由获得焦点的单元格到达它，而不是靠一个 Tab 停靠点。Vue 形态的覆盖式滚动条是叠在它上面的指针拖拽装饰。

## 相关组件

- [HkEditableTable](./editable-table.md)——本组件加上编辑器、删除列与校验行。
- [HkCardList](./card-list.md)——同样的记录，以列表行的形式而不是列的形式呈现，带图标芯片与尾部通道。
- [HkScrollProgressDock](./scroll-progress-dock.md)——本表格向其登记的视口药丸，以及它用到的 `total` 分母。
- [HkFilterBar](./filter-bar.md)——在名册到达表格之前把它收窄的那一行芯片。
- [HkRowActions](./row-actions.md)——操作列渲染的 ⋯ 触发器，以及它的触发器与菜单两种模式。
