---
title: 数据表
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# 数据表

`HkDataTable` 是类型化字段的表格——飞书/Airtable 那种形状——**组合在** [HkTable](./table.md) 之上而非另起炉灶。列来自字段模型（`HkDataField`：文本、数字、单选、多选、日期、布尔、状态、公式、关联），行是带稳定 id 的记录，单元格按字段键寻址。网格（表头节奏、分组带、滚动注册、可访问性）留在 HkTable；本组件补上字段表头（`header-<key>` 插槽）、类型化单元格渲染（`cell-<key>` 插槽）、排序、编辑，以及公式/关联接缝。

Rust 侧是一个**只读镜像**，组合在 Rust 的 `Table` 之上：它用同样的类型字形表头渲染类型化记录，顺序由宿主给定。它从不求值公式（公式单元格显示宿主已算好的值），也不带编辑、排序、搜索或过滤——这些都在 Vue 组件里。数据层是 `HkDataTable.ops.ts` 里的一组纯函数。Vue 组件接了排序、过滤、搜索、coerce 与公式投影这几组 helper，外加分组（`groupBy`）、分页（`pageSize` / `page`）、列汇总（`summaries`）与固定行高的虚拟化窗口（`virtual`）。只有 CSV 的 helper 留在宿主侧——没有导入/导出工具栏。

## 快速开始
一张表需要字段模型与记录列表。编辑是受控的：`records` 归宿主所有，宿主应用 `update:records`（忽略它就保持旧值）。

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

## 类型化字段

下面三节描述的是 **Vue** 组件。Rust 镜像渲染同样的单元格，但不带任何编辑、排序、搜索或过滤行为——其边界见下文「Rust 镜像」。

- `text` / `date` / `select` / `status` / `multi-select` 按文本渲染；编辑器是文本框（多选按逗号拆分，select/status 会 trim）。
- `number` 渲染数字并用数字输入编辑；解析不了的输入保留原文，而不是悄悄变成 0。
- `boolean` 为真时画勾，编辑按 coerced 的真/假值。
- `formula` 渲染计算值，永不可编辑。
- `relation` 走宿主钩子或原始目标 id，；`editable` 下按纯文本编辑（目标 id 逗号分隔）——想要选择器的宿主自备 `cell-<key>` 插槽。

字段还可以带 `width`（任意 CSS 长度）与 `align`（`"left" | "center" | "right"`）。两者直接落到表格的列模型上，所以数值列无需消费方样式表就能又窄又右对齐；省略 `width` 时列按内容自适应。

## 排序、搜索与过滤

每个表头格都带排序控件，依次循环 升序 → 降序 → 关闭，并发出 `sort-change`（上报排序栈的主列）。两个排序 prop 都不传时保持单列：点另一列会**替换**当前列。

`defaultSort` 给不受控表格预置一个 `{ field, direction }` 优先级栈（`index 0` 为主列）并切到多列排序；`multiSort` 是受控形态（`v-model:multiSort`），数组归宿主所有，切换通过 `update:multiSort` 上报。整栈按字典序生效：每个表头各自维护 升序 → 降序 → 关闭，且**不会**清掉其他列；切换后 `sorts-change` 上报完整栈。`search` 是跨格子串匹配；`filters` 把字段键映射到期望值（select / status / boolean 精确，其余大小写不敏感子串）。这些都是 prop——组件不拥有工具栏。

## 分组、分页与大表

`groupBy` 把行放在以该字段为键的分组带下（按**显示值**分组——公式结果、关联文本，与搜索、过滤、排序读的是同一个值；带的标签就是该值，按首次出现顺序）。`pageSize` 配 `page`（`v-model:page`）在表格下方渲染分页器；页码归宿主所有，宿主收到 `update:page`。`virtual` 接受 `{ height, rowHeight, overscan }`：正的 height 让表格成为自己的固定高度滚动容器，只渲染可见切片、以上下占位保持滚动高度。`groupBy` 只关闭这个**窗口**、不关闭滚动容器：分组后的表格仍保有同一个固定高度视口，并渲染全部分组行——分组带必须和它的行待在一起。`scrollDock` 在该视口上挂载 [HkScrollProgressDock](./scroll-progress-dock.md)（药丸按已加载行计数——折叠节实际隐藏了行时只计可见行），并让它在文档外壳停靠之下也接管表格自己的滚动区。`summaries` 把数字字段映射到汇总模式，并在搜索与过滤放行的所有行（全部页）上渲染一行页脚；`footer-<key>` 插槽可覆盖单个单元格。 `collapsibleSections`、`collapsedSections`（`v-model:collapsedSections`）、`defaultCollapsedSections` 与 `sectionCells` 原样转给 HkTable，`section` / `band-label` / `section-<key>` 插槽同样透传；`update:collapsedSections` 与 `section-toggle` 事件照原样转出。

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

`rangeSelect` 把网格变成区域拾取器，供宿主把选区映射回自己的坐标（例如 `Sheet1!B2:D5` 上的表格备注）。传 `{ mode }`，`mode` 为 `cells` / `rows` / `cols` / `any`；选区经 `v-model:range` 以 `HkDataRange` 上报——`{ r1, c1, r2, c2, kind }`，0 基、两端含、已归一，位于**显示索引空间**：行是排序、过滤后跨所有页的顺序，列按 `fields` 顺序；宿主据此映射到 sheet 范围或记录 id 列表，不必关心表格如何分页或开窗。按下单元格锚定一个矩形，拖拽延伸；Shift+点表头选整列（普通点击表头排序，选列的点击绝不排序）；按下行头条（允许选行时出现）选整行；Shift+点单元格从既有锚点延伸。锚点单元格获得焦点，方向键走锚点、Shift+方向键扩单元格矩形、Esc 清除；整行与整列用指针选择。可编辑单元格的双击保持原义：拖拽不会打开编辑器，只按不拖只选中不编辑。自行排序或过滤的宿主应清除选区——此后显示索引指向的是别的行。

`visible-range`（`{ r1, r2 }`，全局显示行）在虚拟窗口显示**新**一行带时发出——停在同一带内的滚动不发，空窗口不发。它与 `rangeSelect` 无关：服务于按需拉取大表的宿主预取它点名的行带。

## 公式

`formula` 字段携带表达式文本，由 hikari-wasm-formula 引擎经 `useFormula` 求值。记录按批经 `evalFormulaBatch` 计算，由 `toFormulaCells` 投影到引擎的值域（数组按逗号连接，对象读作空白）。引擎错误把该格染成警示色，并把 `code` / `detail` 放在 title 里。

## Rust 镜像

只读的 Rust `DataTable` 组合在 Rust 的 `Table` 之上：类型化记录、同样的类型字形表头、按给定顺序。公式单元格显示宿主已算好的值；关联单元格连接其 id（没有成员时是一个破折号）；布尔输出本地化的词。这一侧没有编辑、排序、搜索或过滤——请在交出记录之前排好。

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

## 关联

关联单元格只存目标记录 id。组件从不解析别的表：传入 `relationDisplay(field, value)`，由宿主自己做查找；不传时原始 id 按逗号连接。

## 编辑

完全**受控**：双击单元格（或聚焦后按 Enter / F2），Enter 或失焦提交，Escape 取消。编辑器一打开就获得焦点。Enter 与 Escape 被编辑器消费——表格外的宿主表单不会提交，外层对话框也不会关闭。组件发出 `update:records`（新数组）与 `cell-change`，从不改动宿主的数组——忽略 `update:records` 的宿主保持旧值。复制是浅的：被改的记录及其 `cells` 是新对象，其余记录保持引用，嵌套数组共享。

## 区域选择

`rangeSelect` 把网格变成区域拾取器，供宿主把选区映射回自己的坐标（例如 `Sheet1!B2:D5` 上的表格备注）。传 `{ mode }`，`mode` 为 `cells` / `rows` / `cols` / `any`；选区经 `v-model:range` 以 `HkDataRange` 上报——`{ r1, c1, r2, c2, kind }`，0 基、两端含、已归一，位于**显示索引空间**：行是排序、过滤后跨所有页的顺序，列按 `fields` 顺序；宿主据此映射到 sheet 范围或记录 id 列表，不必关心表格如何分页或开窗。按下单元格锚定一个矩形，拖拽延伸；Shift+点表头选整列（普通点击表头仍是排序）；按下行头条（允许选行时出现）选整行；Shift+点单元格从既有锚点延伸。方向键走锚点，Shift+方向键扩选，Esc 清除。可编辑单元格的双击保持原义：拖拽不会打开编辑器，只按不拖只选中不编辑。虚拟窗口移动时发

## 插槽与载荷

消费方的 `header-<key>` 插槽替换默认排序控件，收到 `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }`——这是**本表**的活排序状态（这里从不打开 HkTable 自己的排序）：`sortKey`/`sortDirection` 说的是该列自己的状态，`sorts` 是整个优先级栈，`sortIndex` 是它的 0 起位置（该列未激活时为 -1）。消费方的 `cell-<key>` 插槽收到 HkTable 的 `{ row, value, index }`，其中 `row` 是记录的 cells 加一个内部 `__id` 键（行标识）；因此名为 `__id` 的字段是保留的、会被覆盖。记录 id 必须唯一且非空——它们就是行键。`colIndex` 是它在 `fields` 中的下标。 消费方的 `footer-<key>` 插槽可覆盖单个汇总单元格（载荷 `{ col, colIndex }`）；与 HkTable 一样，只要有**任一** footer 插槽，页脚行就会渲染——有没有 `summaries` 都一样。

## 无障碍

排序控件的名字已本地化并带状态（升序 / 降序）；多列排序时每个激活表头各自说明方向，优先级序号字形只是装饰。为真的布尔单元格是图标加隐藏文本；可编辑单元格可聚焦并能从键盘打开编辑器；编辑器有名字。公式错误显示为警示字形，单元格 title 带 `code: detail`（仅悬停）。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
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

**属性** — `DataTable`

| 属性 | 类型 | 默认值 | 说明 |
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
- CSV 的 helper 在数据层而不是工具栏里：导入/导出由宿主自行接线。单列表的「全空记录」无法往返（在文本里与空行不可区分）。
