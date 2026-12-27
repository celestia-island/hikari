---
title: Data Table
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# Data Table

`HkDataTable` is the typed-field grid — the Feishu/Airtable shape — **composed on** [HkTable](./table.md) rather than forking it. Columns come from a field model (`HkDataField`: text, number, select, multi-select, date, boolean, status, formula, relation), rows are records with a stable id, and cells are addressed by field key. The grid (header rhythm, sections, scroll registration, accessibility) stays in HkTable; this component adds the field header (`header-<key>` slot), the typed cell renderer (`cell-<key>` slot), sorting, editing and the formula/relation seams.

The Rust side is a **read-only mirror** composed on the Rust `Table`: it renders typed records with the same type-glyph headers, in the order the host hands them over. It never evaluates formulas (a formula cell shows the value the host already computed), and it carries no editing, sorting, search or filters — those live in the Vue component. The data layer is a set of pure functions in `HkDataTable.ops.ts`. The Vue component wires the sorting, filtering, search, coercion and formula-projection helpers, plus grouping (`groupBy`), pagination (`pageSize` / `page`), column summaries (`summaries`) and a fixed-row-height virtual window (`virtual`). Only the CSV helpers stay host-side — there is no import/export toolbar.

## Getting started
A table needs a field model and a record list. Editing is controlled: the host owns `records` and applies `update:records` (or ignores it, in which case the cell keeps its old value).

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

## Typed fields

The three sections below describe the **Vue** component. The Rust mirror renders the same cells but carries none of the editing, sorting, search or filter behaviour — see [The Rust mirror](#the-rust-mirror) for its boundary.

- `text` / `date` / `select` / `status` / `multi-select` render as text; the editor is a text input (multi-select splits on commas, select/status are trimmed).
- `number` renders the number and edits through a number input; an unparsable input stays the raw string instead of silently becoming 0.
- `boolean` renders a check when true and edits through a coerced true/false value.
- `formula` renders the computed value and is never editable.
- `relation` renders through the host hook or the raw target ids; under `editable` it edits as plain text (target ids, comma-separated) — a host that wants a picker supplies its own `cell-<key>` slot.

A field may also carry `width` (any CSS length) and `align` (`"left" | "center" | "right"`). Both go straight to the table's column model, so a numeric column can be narrow and right-aligned without a consumer stylesheet; an omitted `width` sizes the column to its content.

## Sorting, search and filters

Every header cell carries a sort control that cycles ascending → descending → off and emits `sort-change`, which reports the stack's primary column. With neither sort prop the table stays single-column: a new column REPLACES the active one.

`defaultSort` seeds an uncontrolled priority stack of `{ field, direction }` (`index 0` = primary) and switches the table to multi-column sort; `multiSort` is the controlled form (`v-model:multiSort`), so the host owns the array and receives `update:multiSort`. The whole stack sorts lexicographically: each header keeps its own asc → desc → off state without clearing the other columns, and `sorts-change` reports the full stack after every toggle. `search` is a cross-cell substring match; `filters` maps field keys to expected values (exact for select / status / boolean, case-insensitive substring otherwise). All of them are props — the component does not own a toolbar.

## Grouping, pages and large tables

`groupBy` puts the rows under band rows keyed by that field (grouped by the DISPLAY value — a formula result, a relation's text, the same value search, filters and the sort read; the band's label is that value, in order of first appearance). `pageSize` with `page` (`v-model:page`) renders a pager under the grid; the host owns the page and receives `update:page`. `virtual` takes `{ height, rowHeight, overscan }`: a positive height makes the table its own fixed-height scrollport, and only the visible slice renders between spacers. `groupBy` turns off only that WINDOW, not the scrollport: a grouped table keeps the same fixed-height viewport and renders every grouped row, because a section band must stay attached to its rows. `scrollDock` mounts [HkScrollProgressDock](./scroll-progress-dock.md) over that viewport (its pill counts the loaded rows — or only the visible rows while a collapsed section hides rows) and lets it take over the table's own subtree even under a document-shell dock. `summaries` maps number fields to a mode and renders a footer row over every row the search and filters let through (all pages); a `footer-<key>` slot overrides one cell. `collapsibleSections`, `collapsedSections` (`v-model:collapsedSections`), `defaultCollapsedSections` and `sectionCells` forward to HkTable, as do the `section` / `band-label` / `section-<key>` slots; `update:collapsedSections` and `section-toggle` are re-emitted.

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

`rangeSelect` turns the grid into a range picker for a host that maps a selection back to its own coordinates (a spreadsheet note over `Sheet1!B2:D5`). Pass `{ mode }` where `mode` is `cells`, `rows`, `cols` or `any`; the selection is reported through `v-model:range` as an `HkDataRange` — `{ r1, c1, r2, c2, kind }`, 0-based, inclusive and normalised, in the DISPLAY index space: rows over every page in the sorted, filtered order, columns in `fields` order. A host maps it to a sheet range or a record id list without caring how the table paged or windowed the data. A press on a cell anchors a rectangle a drag extends; Shift+press on a header picks whole columns (a plain header press sorts, and a column pick never does); a press on the row-head strip — present when rows may be picked — picks whole rows. Shift+press on a cell extends from the existing anchor. The anchor cell takes focus, so arrow keys walk it, Shift+arrows extend a cell rectangle, and Escape clears; rows and columns are picked with the pointer. The editable cell's double-click keeps its own meaning: a drag never opens the editor and a press without a move selects without editing. A host that sorts or filters itself clears the range, since the display indices name different rows afterwards.

`visible-range` (`{ r1, r2 }`, global display rows) is emitted whenever a virtual window shows a NEW band of rows — a scroll that stays inside the same band reports nothing, and an empty window reports nothing. It is independent of `rangeSelect`: it serves a host that fetches a large sheet on demand and prefetches the band it names.

## Formulas

A `formula` field carries the expression text evaluated by the hikari-wasm-formula engine through `useFormula`. Records are batched through `evalFormulaBatch`, projected onto the engine's value domain by `toFormulaCells` (arrays join with commas, objects read as blank). An engine error paints the cell as a warning and puts `code` / `detail` in its title.

## The Rust mirror

A read-only Rust `DataTable` composes the Rust `Table`: typed records, the same type-glyph headers, in the order given. A formula cell shows the value the host already computed; a relation cell joins its ids (or an em dash when it has no members); a boolean says the localized word. There is no editing, sorting, search or filter on this side — arrange the records before handing them over.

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

## Relations

A relation cell stores target record id(s) only. The component never resolves another table: pass `relationDisplay(field, value)` and the host does its own lookup; without it the raw ids join with commas.

## Editing

Fully **controlled**: double-click a cell (or focus it and press Enter / F2), Enter or blur commits, Escape cancels. The editor takes focus the moment it opens. Enter and Escape are consumed by the editor, so a host form around the table does not submit and an enclosing dialog does not close. The component emits `update:records` (a new array) and `cell-change`, and never mutates the host's array — a host that ignores `update:records` keeps the old value. Copies are shallow: the changed record and its `cells` are new objects, other records keep their references, and nested arrays are shared.

## Range selection

`rangeSelect` turns the grid into a range picker for a host that maps a selection back to its own coordinates (a spreadsheet note over `Sheet1!B2:D5`). Pass `{ mode }` where `mode` is `cells`, `rows`, `cols` or `any`; the selection is reported through `v-model:range` as an `HkDataRange` — `{ r1, c1, r2, c2, kind }`, 0-based, inclusive and normalised, in the DISPLAY index space: rows over every page in the sorted, filtered order, columns in `fields` order. A host maps it to a sheet range or a record id list without caring how the table paged or windowed the data. A press on a cell anchors a rectangle a drag extends; Shift+press on a header picks whole columns (a plain header press still sorts); a press on the row-head strip — present when rows may be picked — picks whole rows. Shift+press on a cell extends from the existing anchor. Arrow keys walk the anchor, Shift+arrows extend, Escape clears. The editable cell's double-click keeps its own meaning: a drag never opens the editor and a press without a move selects without editing.

## Slots and payloads

A consumer `header-<key>` slot replaces the default sort control and receives `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }` — THIS table's live sort state (HkTable's own sort is never on here). `colIndex` is the index in `fields`; `sortKey`/`sortDirection` speak for that column, while `sorts` is the whole priority stack and `sortIndex` its 0-based position (-1 when the column is inactive). A consumer `cell-<key>` slot receives HkTable's `{ row, value, index }`, where `row` is the record's cells plus an internal `__id` key (the row identity); a field literally named `__id` is therefore reserved and gets overwritten. Record ids must be unique and non-empty — they are the row keys. A `footer-<key>` slot overrides one summary cell (payload `{ col, colIndex }`) and — as on HkTable — a footer row renders whenever ANY footer slot exists, with or without `summaries`.

## Accessibility

The sort control's name is localized and carries its state (sorted ascending / descending); with several columns sorting, every active header names its own direction and the priority rank glyph is decorative. A true boolean cell is an icon with hidden text; an editable cell is focusable and opens the editor from the keyboard; the editor has a name. A formula error is shown as a warning glyph with `code: detail` in the cell's title (hover only).

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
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

**Props** — `DataTable`

| Prop | Type | Default | Description |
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

## Known limits
- The CSV helpers live in the ops layer, not in a toolbar: a host wires its own import/export. A single-column table's all-blank record cannot round-trip (it is indistinguishable from an empty line in the text).
