---
title: Data Table
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
---

# Data Table

`HkDataTable` is the typed-field grid — the Feishu/Airtable shape — **composed on** [HkTable](./table.md) rather than forking it. Columns come from a field model (`HkDataField`: text, number, select, multi-select, date, boolean, status, formula, relation), rows are records with a stable id, and cells are addressed by field key. The grid (header rhythm, sections, scroll registration, accessibility) stays in HkTable; this component adds the field header (`header-<key>` slot), the typed cell renderer (`cell-<key>` slot), sorting, editing and the formula/relation seams.

It is **Vue only** — there is no Rust twin, so this page carries no `hikari rust` fences. The data layer is a set of pure functions in `HkDataTable.ops.ts`. The component wires the sorting, filtering, search, coercion and formula-projection helpers; the CSV, grouping, pagination, summary and virtualization helpers are there for a host that needs them and are not reachable through the component's own UI.

## Typed fields

- `text` / `date` / `select` / `status` / `multi-select` render as text; the editor is a text input (multi-select splits on commas, select/status are trimmed).
- `number` renders the number and edits through a number input; an unparsable input stays the raw string instead of silently becoming 0.
- `boolean` renders a check when true and edits through a coerced true/false value.
- `formula` renders the computed value and is never editable.
- `relation` renders through the host hook or the raw target ids; under `editable` it edits as plain text (target ids, comma-separated) — a host that wants a picker supplies its own `cell-<key>` slot.

## Sorting, search and filters

Every header cell carries a sort control that cycles ascending → descending → off and emits `sort-change`. `search` is a cross-cell substring match; `filters` maps field keys to expected values (exact for select / status / boolean, case-insensitive substring otherwise). Both are props — the component does not own a toolbar.

## Formulas

A `formula` field carries the expression text evaluated by the hikari-wasm-formula engine through `useFormula`. Records are batched through `evalFormulaBatch`, projected onto the engine's value domain by `toFormulaCells` (arrays join with commas, objects read as blank). An engine error paints the cell as a warning and puts `code` / `detail` in its title.

## Relations

A relation cell stores target record id(s) only. The component never resolves another table: pass `relationDisplay(field, value)` and the host does its own lookup; without it the raw ids join with commas.

## Editing

Fully **controlled**: double-click a cell (or focus it and press Enter / F2), Enter or blur commits, Escape cancels. The editor takes focus the moment it opens. Enter and Escape are consumed by the editor, so a host form around the table does not submit and an enclosing dialog does not close. The component emits `update:records` (a new array) and `cell-change`, and never mutates the host's array — a host that ignores `update:records` keeps the old value. Copies are shallow: the changed record and its `cells` are new objects, other records keep their references, and nested arrays are shared.

## Slots and payloads

A consumer `header-<key>` slot replaces the default sort control and receives `{ col, field, sortKey, sortDirection, toggleSort }` — THIS table's live sort state (HkTable's own sort is never on here). A consumer `cell-<key>` slot receives HkTable's `{ row, value, index }`, where `row` is the record's cells plus an internal `__id` key (the row identity); a field literally named `__id` is therefore reserved and gets overwritten. Record ids must be unique and non-empty — they are the row keys.

## Accessibility

The sort control's name is localized and carries its state (sorted ascending / descending). A true boolean cell is an icon with hidden text; an editable cell is focusable and opens the editor from the keyboard; the editor has a name. A formula error is shown as a warning glyph with `code: detail` in the cell's title (hover only).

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

**Emits**

| Event | Payload |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
