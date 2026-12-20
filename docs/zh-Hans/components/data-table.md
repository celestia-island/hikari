---
title: 数据表
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkDataTable
---

# 数据表

`HkDataTable` 是类型化字段的表格——飞书/Airtable 那种形状——**组合在** [HkTable](./table.md) 之上而非另起炉灶。列来自字段模型（`HkDataField`：文本、数字、单选、多选、日期、布尔、状态、公式、关联），行是带稳定 id 的记录，单元格按字段键寻址。网格（表头节奏、分组带、滚动注册、可访问性）留在 HkTable；本组件补上字段表头（`header-<key>` 插槽）、类型化单元格渲染（`cell-<key>` 插槽）、排序、编辑，以及公式/关联接缝。

它是 **Vue 独有**——没有 Rust 镜像，所以本页没有 `hikari rust` 围栏。数据层是 `HkDataTable.ops.ts` 里的一组纯函数（排序、过滤、搜索、coerce、CSV、分组、分页、汇总、虚拟化窗口、关联 helper）；组件只是它们之上的薄壳。

### 类型化字段

- `text` / `date` / `select` / `status` / `multi-select` 按文本渲染；编辑器是文本框（多选按逗号拆分，select/status 会 trim）。
- `number` 渲染数字并用数字输入编辑；解析不了的输入保留原文，而不是悄悄变成 0。
- `boolean` 为真时画勾，编辑按 coerced 的真/假值。
- `formula` 渲染计算值，永不可编辑。
- `relation` 走宿主钩子或原始目标 id，；`editable` 下按纯文本编辑（目标 id 逗号分隔）——想要选择器的宿主自备 `cell-<key>` 插槽。

### 排序、搜索与过滤

每个表头格都带排序控件，依次循环 升序 → 降序 → 关闭，并发出 `sort-change`。`search` 是跨格子串匹配；`filters` 把字段键映射到期望值（select / status / boolean 精确，其余大小写不敏感子串）。两者都是 prop——组件不拥有工具栏。

### 公式

`formula` 字段携带表达式文本，由 hikari-wasm-formula 引擎经 `useFormula` 求值。记录按批经 `evalFormulaBatch` 计算，由 `toFormulaCells` 投影到引擎的值域（数组按逗号连接，对象读作空白）。引擎错误把该格染成警示色，并把 `code` / `detail` 放在 title 里。

### 关联

关联单元格只存目标记录 id。组件从不解析别的表：传入 `relationDisplay(field, value)`，由宿主自己做查找；不传时原始 id 按逗号连接。

### 编辑

完全**受控**：双击单元格，Enter 或失焦提交，Escape 取消。组件发出 `update:records`（新数组）与 `cell-change`，从不改动宿主的数组——忽略 `update:records` 的宿主保持旧值。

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

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
