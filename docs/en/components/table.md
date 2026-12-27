---
title: Table
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table

`HkTable` is the library's one data grid, and it is the base the rest of this group stands on. You describe the table with a **column list** and hand it an array of **rows**; it renders a `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` shell whose column header is drawn exactly once at the top, and whose body is either one flat `<tbody>` or one `<tbody>` per group (the `sections` mode). Everything else — a checkbox column, a drag-grip column, a trailing ⋯ column, click-to-sort, inline cells, an empty state — is an opt-in layer on top of that pair.

- A grid whose cells are **editable** is [HkEditableTable](./editable-table.md): it is this component plus editors, a remove column and per-row validation, pushed through the cell slots documented below.
- A vertical list of records that reads better as rows than as columns is [HkCardList](./card-list.md); the scrolling pill that counts a long list is [HkScrollProgressDock](./scroll-progress-dock.md).
- The filter chips above a roster are [HkFilterBar](./filter-bar.md) — this component has neither a filter row nor a pager in its markup.

## Import

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

The Rust form is a plain function, `Table(TableProps { … })`, and it is the **same component** in its controlled shape: the three pieces of state Vue keeps in closure refs (`sortKey` / `sortDirection` / `selectedRowKeys`) are props there (`sort_column` / `sort_direction` / `selected_keys`), and every transition leaves through a callback. Inside `rsx!` every prop may be omitted except `columns`. `SortDirection`, `SortConfig` and `ColumnAlign` are published by the crate root only — they are **not** in the prelude, so a host that names them imports them from the crate root (see the import block above).

## Columns and rows

A Vue column is `{ key, title }` plus seven optional fields (the table below), and the row side is the plainest shape in the library: `rows` is any array of objects (`HkTableRow = object`, so an interface works — indexing it stays the component's business; only the out-direction payloads (`update:selectedRows`, `manage`) hand you `Record<string, unknown>`). A cell is read as `row[column.key]`, and **the value is rendered as-is**: a string or number prints, anything else follows Vue's normal child rules (a `false` / `null` / `undefined` cell prints nothing). To render something structured — a badge, a chip, buttons — take over that column with a `cell-<key>` slot; its payload is `{ row, value, index }` where `index` is the **display** index inside the current body (section-local in grouped mode).

| Field | What it does |
| --- | --- |
| `key` | the row field the cell reads; also the slot name (`cell-<key>`) and the sort key |
| `title` | the header's visible label |
| `headerLabel` | an `aria-label` on the header cell, alongside whatever visible `title` it has (or none) — its documented job is naming the glyph / ⋯ style column while the visible header stays empty; it never renders text and never joins sorting |
| `width` | written verbatim into the header cell's `style="width: …"` |
| `sortable` | arms click-to-sort for this column even when the table-level `sortable` is off |
| `align` | `left` / `center` / `right`; emits the sheet's `hk-text-*` helper on both header and cells |
| `copyable` | `false` opts this column out of the click-to-copy layer (controls-only columns, editable previews) |
| `singleLine` | identity/label columns render ONE line — past `width` the cell clips to an ellipsis instead of wrapping — the hover title always carries the full value (harmless when nothing clips); pair it with `width`, which bounds the clip. The Rust mirror also accepts a column `width` written as a full declaration (`"width:12rem"` — the legacy passthrough spelling) and normalizes it to the bare value. |
| `minWidth` | floor for a `singleLine` column (`min-width` on its header and cells) so short values keep the column legible |
| `sticky` | `"start"` / `"end"` pins this column to a **logical** edge of the horizontal scrollport (an RTL host mirrors it). Consecutive pins on one edge accumulate their `width` values so a multi-column identity block pins as a block; each edge keeps its own running total. Spell `width` in `px` (other units do not contribute) and make it at least the widest content of that column, or the next pin on the same edge overlaps it. Needs a host scroll container that pans in BOTH axes (see the sticky section) |

The mirror's rows are **positional string cells**, not objects: `TableRow::new(vec!["Ada", "36"])` pairs index-wise with the column list, and a short row simply leaves its trailing cells empty. Two builders exist for the fields Vue carries on the row: `.key("…")` is Vue's `rowKey` value and `.manage(TableManageMode::Disabled)` is the per-row verdict the later row-actions section switches to.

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

The `state` column is a text cell on both sides — the Rust face has no per-cell slot in this wave, so the mirror prints `healthy` / `degraded` where the TSX card paints a badge. That is the single largest difference between the two forms, and it is structural rather than a styling gap: the only structured content the mirror renders is the glyphs it draws itself (the checkbox check, the sort chevron, the drag grip and the ⋯ trigger).

## Selection

`selectable` adds a 40px leading checkbox column. The **header** checkbox selects or clears every displayed row at once; a row checkbox toggles one key. Vue keeps that state in a local `Set` and reports it with `update:selectedRows` (the rows, not the keys), so a host that wants to drive it keeps its own array and passes the result back. Row identity is `rowKey`'s field value when that field is non-null, and the display index otherwise — an unkeyed table therefore *re-identifies* its rows whenever the order changes, which matters the moment a sort is active.

`v-model:selectedRows` is the binding to use: `HkTable` emits `update:selectedRows` and declares no `selectedRows` prop of its own, so the `v-model` form is what types — passing a bare `selectedRows` / `onUpdate:selectedRows` pair to the component is a `TS2322`.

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

The mirror ships **keys**, not rows (`on_selected_change: Option<EventHandler<Vec<String>>>`), and it renders one state Vue never paints: when only *some* displayed rows are ticked the header input carries `aria-checked="mixed"`, where Vue paints a binary checkbox. A stale key held in `selected_keys` cannot invert the header toggle either — the mirror asks the three-way state, not "is the set the same size as the row count".

## Sorting

Click-to-sort is **tri-state**, and the third click is the point of it: ascending → descending → unsorted, which restores the order the host handed in. A new column always starts ascending, and only one column sorts at a time. A column takes clicks when the table-level `sortable` is on **or** that column's own `sortable` is true; the sorted header carries the `ChevronUp` glyph, rotated a half turn in the descending state.

The sort is *derived* — Vue never reorders your array. The comparator reads the raw cell values: numbers compare numerically, strings lexicographically, and unlike values are compared through JavaScript's own `<` / `>` coercion, so a number column that holds numbers sorts as numbers and the same column holding numeric **strings** sorts as text. A missing cell (`null` / `undefined`) sinks to the **bottom in both directions**, because the null arms run before the direction multiplier.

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

The mirror's `sort_column` + `sort_direction` are **controlled**, and the click handler calls `on_sort_change` with the next `SortConfig` — the value the tri-state cycle *would* produce (`table_next_sort`), not a state the component stores. One documented divergence sits under it: Rust rows are strings, so the mirror's comparator parses both cells as numbers first and only falls back to text order. In the sample above that makes the descending order `1204, 311, 96` in the mirror — while the Vue form, whose cells are real numbers, sorts the same three rows the same way; the two forms part company only when a column holds numeric-looking **strings**, where Vue compares them as text and the mirror compares them as numbers.

## Grouped bodies (sections)

`sections` replaces `rows` with a list of `{ key, label, rows }` groups, and the body becomes **one `<tbody>` per section**, each led by a band row (`<th scope="rowgroup">`, `colspan` across every column). The column header is still drawn once at the top. Sorting runs *within* each section and never reorders the sections themselves; selection spans the whole table (the header checkbox reaches every section); drag-to-reorder is clamped to the pressed row's own section. An empty section keeps its band — that is the point of the mode — and when every section is empty the trailing "no data" row still renders under the bands.

Section `key`s must be unique: they are the Vue keys of the section bodies and how the drag engine resolves a clamped strip.

`collapsibleSections` turns each band into a disclosure control (a real `<button>` carrying `aria-expanded` and a decorative chevron): a section listed in `collapsedSections` (`v-model:collapsedSections`) or seeded by `defaultCollapsedSections` keeps its band but hides its rows, while the flat index space selection and `reorder` speak — section offsets included — stays exactly as it was. `update:collapsedSections` carries the whole next collapsed-key list and `section-toggle` carries `{ key, collapsed }`. `sectionCells` draws the band as one cell per column aligned under the column headers instead of one `colspan` header cell: the first data column carries the disclosure + label unless its own `section-<key>` slot takes the cell over, and every `section-<key>` slot receives `{ section, index, col, collapsed, toggle }` — the seat for a per-column aggregate. The band label content is replaced by the `band-label` slot (payload `{ section, index, collapsed }`) inside the disclosure; the `section` slot takes the whole band in band mode (payload `{ section, index, collapsed, toggle }`) or the first band cell in `sectionCells` mode (its payload also carries `col`, and a per-column `section-<key>` slot on that column wins when both are given). While a collapsed section hides rows the scroll-progress pill's denominator is the visible row count. Keep the `band-label` content to phrasing — while the section is collapsible it rides the disclosure button.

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

`sections` is Vue-only. The mirror leaves it out, and the reason is recorded in the source header: the band render is not carried this wave, and only the section-clamped *pointer* strip would have needed per-section DOM state — the keyboard half already emits flat indices. A Rust page that needs bands renders several `Table`s (or host markup) instead; the flat sample above is the honest mirror of the rows, without the two bands.

## Row actions, drag grips and copy cells

`manageable` adds a 36px trailing column holding one ⋯ trigger per row (an `HkRowActions` in its trigger mode), and a press emits `manage(row, opener)` — the opener element is there so a host's menu can restore focus on close. The prop also takes a **gate**: as a function it returns `true` (trigger renders), `false` (empty cell — the roster convention: a row without actions gets no ⋯, not a dead button) or `"disabled"` (the affordance stays visible but refuses the press, for read-only rows).

`draggable` adds a leading grip column whose handle is a `span[role="button"]` — deliberately not a `<button>`, because a press on a button is an activation and the reorder engine must read it as a drag. The keyboard path is first-class: the focused handle takes ArrowUp / ArrowDown and emits `reorder(from, to)` with **indices into your `rows`** (the tag-input `moveTo` semantics: the entry takes the target's place and everything between shifts one slot). Reordering is **inert while a column sort is active** — the handles render dimmed, refuse presses and drop their keyboard twin — because two indices cannot describe a move inside a derived arrangement; the third click on the sorted header (back to unsorted) is how a host gets dragging back.

`copyCells` (default **on**) is the 2026-10-18 "cells are not prose" contract: a click on a cell's plain text copies it through the library's clipboard-with-toast path, and drag mass-selection over the table is dead (`data-copy-cells` scopes the no-select style). It only copies **text leaves** — a click on a layout wrapper around chips does nothing rather than sweeping every descendant's text — and interactive descendants (buttons, links, inputs, `[data-no-copy]`) keep their own clicks.

The mirror carries the column flags (`copyable`, `align`, `width`, `sortable`, `singleLine`, `minWidth`) and the `data-copy-cell` / `title` markers faithfully, but its `copy_cells` switch **defaults to `false`** because no clipboard runtime is wired into the Rust side this wave: `True` gives a host Vue's affordance (the no-select cells and the `title` hint), and the actual copy behaviour is then the host's. `cell-<key>` slots have no counterpart either; only the `empty` slot was mirrored.

The ⋯ trigger in the mirror is the mirrored `IconButton` (ghost, size 28, `DotsHorizontal`) — the same button `HkRowActions` renders — and `on_manage` hands the host the resolved row **key** rather than the row object plus opener. The **pointer** drag engine (the lifted ghost clone, the FLIP shift of the neighbours, live strip measurement) is not mirrored: it relies on per-instance refs and layout measurement the framework cannot express here, so the Rust grip column is the keyboard half only. Vue's gate — a per-row *function* — cannot be a props field either, hence the verdict moved onto the row.

## Empty and caption

The empty state is one row spanning every column (`colspan` = columns + the optional selection / drag / manage columns) and it is the only row the body renders when there are no display rows — a sorted-to-nothing or filtered-to-nothing table still shows its header. The `empty` slot overrides the text; `emptyText` defaults to `""`, and an empty string falls through to the localized "No data" string, so the default is never a blank cell.

`caption` renders a screen-reader-only `<caption>` — the right place for the table's name in a host that has no nearby heading; it is not a visible title.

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

## Sizes, density and the host's scroll

`size` picks the density step (`sm` / `md` / `lg`, default `md`) and is the only metric knob: it writes `hk-table-{size}` on the `table.hk-table` root, and the sheet owns the row height, the cell padding and the font step for each one. `bordered` draws the grid lines and the outer box, `striped` tints alternate rows, and `hover` adds the row wash — the three are independent booleans, and the bundled `HkTable.scss` is the sheet both faces compile, so a Vue table and a Rust table with the same flags look the same.

The horizontal scroller belongs to the component, not the host: the root is `div.hk-table-host` and the only element with `overflow-x: auto` is `div.hk-table-wrapper` inside it, which is why a wide table scrolls at its own edge instead of stretching the page. Paging is a separate component. Both pins live in the component: `stickyHeader` keeps the header row at the top of the scrolling ancestor, and a column's `sticky: "start" | "end"` pins it to a logical edge (see the sticky section above).

### Sticky header and pinned columns (2026-12-19 user ruling)

The two pins live in the **component** instead of being recopied by every host stylesheet: `stickyHeader` keeps the header row at the top of the scrolling ancestor, and a column's `sticky: "start" | "end"` pins it to a **logical** edge (`inset-inline-start` / `inset-inline-end`, so an RTL host mirrors it with no call-site change). Consecutive pins on one edge **accumulate** their `width` (px spellings only), so a multi-column identity block pins as one block; the `end` edge lays out in reverse (the first pinned column sits at the right edge). A pinned cell is opaque and `border-box` — the accepted trade is that it does not show its row's hover / stripe tint.

Both pins need a scroll container the HOST supplies and that pans in **both** axes (an `HkScrollContainer axis="both"`, an `overflow: auto` panel): the component's own wrapper only scrolls horizontally and its height equals the table, so a `top: 0` pin can never travel there. A table with a sticky header therefore hands the wrapper's scroller role to that ancestor (`overflow-x: visible` while `:has(> .hk-table-sticky-header)`), which then carries both axes; without such an ancestor the flag is a no-op and the table loses its own horizontal scroll with it. Also give `sticky` a `px` `width` at least as wide as the column's widest content.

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

The two cards differ only in the density flags, and the long first cell is what makes the wrapper's own scroll visible in both — the 420px frame never widens. `total` on the second table is a Vue-only integration: it only means anything under an enclosing scroll-progress dock (see below).

### Span rows (2026-12-19 user ruling)

Some rows are not columnar: a compare table's not-applicable row or an air-wing summary row collapses a whole column group into one label. Mark the row object with the exported constant `HkTableRowSpanField` (value `true`) to make it a **span row**: it renders **every `sticky: "start"` identity column** (the frozen block stays aligned and pinned, empty cells included) and folds the rest into ONE `colspan` cell fed by the `span-row` slot (payload `{ row, index }`; without the slot the cell is empty (use the slot or a string value)).

A span row is **inert**: it joins no selection, no drag-reorder and no copy layer; with `selectable` / `draggable` / `manageable` on it still renders those leading cells **EMPTY** so the columns stay aligned without promising any affordance. The Rust mirror does not carry span rows yet (a Vue-only delta alongside `sections`).

### Custom column headers (2026-12-20 user ruling)

A composing consumer sometimes needs a header cell the table cannot know how to draw — a field-type icon, a per-column menu, a required marker. The `header-<key>` slot takes over the **label only**: everything else (the `<th>`, its classes, the sticky inset, the sort affordance) stays the table's, so the column keeps pinning and sorting while the consumer draws whatever it needs.

Its payload is `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`. `colIndex` counts **columns**, not DOM cells: the utility columns (selection, drag, row actions) can precede the data ones. `toggleSort()` runs the table's own sort and is inert when `canSort` is false. `sortKey` / `sortDirection` are the **table's** live sort state, so a per-column indicator compares `sortKey` with `col.key` and reads `sortDirection` only then.

A press on a control INSIDE the slot belongs to that control — it does not also bubble into a sort (the same rule the copy layer applies to cell content). Non-control content that wants its own click marks itself `data-no-copy` and is left alone too.

The slot replaces the label's inline wrapper: a block-level root can push the table's sort chevron onto a second line, and the slot's text inherits the header's uppercase / nowrap / `user-select: none`. An icon-only header must set `Column.headerLabel` — the slot removes the `<th>`'s only text name, and `aria-label` then carries the accessible one (it also wins over visible slot text when both are present).

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**Props** — `Table`

| Prop | Type | Default | Description |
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

Three things the generated tables above cannot show, because they are not prop declarations:

- **Slots.** `cell-<key>` (payload `{ row, value, index }`), `header-<key>` (payload `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`), `span-row` (payload `{ row, index }`: section-local display index), `section` (payload `{ section, index, collapsed, toggle }`) and `empty` are this component's Vue slots: pass them as the children object (`{{ "cell-state": … , empty: () => … }}`), never as props — none of them appears in the props table. A `footer-<key>` slot renders that column's footer cell (payload `{ col, colIndex }`): with any footer slot present the table renders a `<tfoot>` row, empty cells included. A `band-label` slot (payload `{ section, index, collapsed }`) names the disclosure's label; a `section-<key>` slot (payload `{ section, index, col, collapsed, toggle }`, `<key>` = the COLUMN key) fills one band cell in `sectionCells` mode.
- **Column fields.** The `Column` interface (`key`, `title`, `headerLabel`, `width`, `sortable`, `align`, `copyable`, `singleLine`, `minWidth`, `sticky`) is the element type of `columns`; the table lists the prop, not its element shape — the shape is the `Columns and rows` section above.
- **No `selectedRows` prop.** The component declares only `update:selectedRows` in `emits`, so the supported binding is `v-model:selectedRows`; a literal `selectedRows` / `onUpdate:selectedRows` pair fails type-checking with `TS2322` (probed against this page's own example).

## Accessibility

- The table is a real `<table>` with `<thead>` / `<tbody>`, so column headers are announced per column. `caption` becomes a `<caption>` (screen-reader-only styling) and is the intended name for a table whose host page has no heading of its own.
- A sortable header is a clickable `<th>` with no `aria-sort` in either form: the current direction is carried by the glyph (`ChevronUp`, rotated when descending) and by the `hk-table-header-sorted` class. Nothing about the change is announced — the header is not a button and has no pressed state — so a table sorted server-side should report its order in text (a caption line, a status row) rather than relying on the chevron.
- The selection checkboxes are native inputs inside `<label>`s, so the header checkbox and the row checkboxes are reached and toggled like any other checkbox. The mirror adds `aria-checked="mixed"` for the partial state; Vue's header checkbox is binary, so a partial selection reads as unchecked there.
- A glyph-only column gets its accessible name from `headerLabel` (Vue only — the mirror's `TableColumn` has no such field, so a blank title is a genuinely unnamed header there). The ⋯ column's header is a `sr-only` "Row actions" span on both sides, and the drag column's header is `aria-hidden`.
- The drag handle is focusable (`tabindex="0"`, `role="button"`), named "Reorder …" from the row's first cell, and advertises `aria-keyshortcuts="ArrowUp ArrowDown"`. While a sort is active it is `aria-disabled` and refuses both the pointer and the keys, so the inert state is announced rather than silent.
- Click-to-copy is an enhancement on both faces, and it needs the flag that enables it: Vue turns `copyCells` on by default and marks a copying cell with a `pointer` cursor plus a localized `title` hint; the mirror's `copy_cells` defaults to **off** (no clipboard runtime is wired), so a Rust table copies nothing at all until the host sets it — `data-copy-cells`, the cell marker and the `title` hint then all appear with the same predicate Vue uses. Interactive descendants keep their own activation on both faces, so a button inside a copied cell is still a button.
- The wrapper is an `overflow-x: auto` box: it is not a focusable scroll region of its own, so keyboard scrolling reaches it through a focused cell rather than as a Tab stop. The Vue form's overlay scrollbar is pointer-drag chrome on top of that.

## Related components

- [HkEditableTable](./editable-table.md) — this component plus editors, a remove column and validation lines.
- [HkCardList](./card-list.md) — the same records as list rows rather than columns, with icon chips and a trailing lane.
- [HkScrollProgressDock](./scroll-progress-dock.md) — the viewport pill this table registers with, and its `total` denominator.
- [HkFilterBar](./filter-bar.md) — the chip row that narrows a roster before it reaches the table.
- [HkRowActions](./row-actions.md) — the ⋯ trigger the manage column renders, in its trigger and menu modes.
