---
title: AdminTablePage
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage

`HkAdminTablePage` is the CRUD table-page scaffold the admin rosters hang on: [PageHeader](./page-header.md) plus optional filter chrome, a loading spinner, an error alert, an empty state and a [Table](./table.md), with the three body states exchanged through a crossfade and the whole thing wrapped in the page's own scroll-progress dock. It ships **no stylesheet** — it is pure composition, and the dress comes from the primitives it arranges.

- Reach for it when a page is "a list you can create, edit and page through". Everything the scaffold does not cover (filter widgets, create and edit dialogs, per-cell renderers) arrives as slots.
- The error model is the part worth learning: `error` is the **hard** failure and replaces the table; `staleError` is a **banner above rows that are still on screen** after a failed refresh, so a failed reload never hides data the user already had. The two are mutually exclusive by construction.
- An editable grid rather than a page is [EditableTable](./editable-table.md); a roster that reads better as rows than columns is [MasterDetail](./master-detail.md).

## Import

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` is an interface that lives in `HkAdminTablePage.tsx` and is part of the barrel; the Rust side takes the mirrored table's own `TableColumn` / `TableRow`. Inside `rsx!` every prop may be omitted except nothing — an empty `rows` / `columns` pair renders the empty state, which is the documented shape of "no data yet".

## The header band, the filter and the count readout

`title` renders a [PageHeader](./page-header.md) with `subtitle`, `icon` and `dense` forwarded to it. When `title` is empty but the `actions` slot is filled, the header degrades to a bare right-aligned actions row, so a headerless scaffold still has a place for its create button — and a scaffold with neither renders no band at all.

`countReadout` (default true) puts a "N in total" readout at the **rightmost** end of the header's action row, after the page's own actions. It prefers `total` (the server count behind a paged list) and falls back to the delivered row count, and it is **hidden at zero** so a fresh list does not flash "0 in total" next to its own empty state. Pages that render their own count elsewhere set it to `false`.

The `filter` slot sits between the header and the body, inside `div.hk-admin-table-page-filter` — a host-scoped class, not a component class, so the host styles its own spacing.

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

The Rust form has **no `total`** and no count readout — its header band is the mirrored `PageHeader` plus the actions, full stop. A count is the host's to render when the mirror is used.

## The three body generations and the stale banner

The body picks one of five branches, and the crossfade key collapses them into three generations (`error` / `placeholder` / `content`) because spinner → empty is a data arrival, not a slot identity change worth animating:

| Condition | Rendered | Crossfade key |
| --- | --- | --- |
| `error` set | an `Alert` with the message | `error` |
| `loading` and **no** rows | a centered `Spinner` | `placeholder` |
| no rows | the empty state (`emptyTitle` / `emptyDescription` / `empty-action` slot) | `placeholder` |
| `body` slot | the host's own compound inside `div.hk-admin-table-page-body` | `content` |
| otherwise | `Card` (unpadded) wrapping `Table` | `content` |

`loading` only takes over while there are **no rows**: a refresh with data on screen keeps the table and shows `staleError` above it instead. That single rule is the difference between a console that blanks on every poll and one that stays readable.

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

## Rows, keys, reordering and the row-actions column

`rowKey` (default `"id"`) names the field the table uses as row identity; the mirrored table has no such prop, because a Rust row carries its key itself (`TableRow::key`). Under that difference the two sides otherwise forward the same three behaviours to the table:

- `draggable` adds the left grip column and emits `reorder(from, to)` — flat indices into `rows` — which the scaffold re-emits verbatim.
- `manageable` adds the trailing ⋯ column. Vue accepts a boolean **or** a per-row gate function (`HkRowManageGate`); Rust takes a boolean and the per-row verdict rides `TableRow::manage`, because a function prop cannot be a `PartialEq` props field. The event differs too: Vue hands `(row, opener)`, Rust hands the resolved row key.
- The `cell-<key>` slots go to the table in Vue only. The mirrored table renders **text cells**, so the Rust page has no per-cell slots — the `body` slot is the escape hatch for a custom compound.

### The progress dock

`progressDock` (default true) mounts the page's own `HkScrollProgressDock` around the body crossfade so the table self-registers against it and the pill floats over the scrolling viewport. It resolves **once** at setup like every dock gate: set it statically, and flip it only with a remount. The Rust mirror has no dock at all.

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

## Accessibility

- The page header is an `h1` through the mirrored/instantiated [PageHeader](./page-header.md), so the scaffold gives the page exactly one top-level heading — which is why a title-less scaffold exists only for the actions row and not as the default shape.
- The three body generations exchange through the crossfade, and none of them is a live region: a load that finishes while focus is elsewhere is **not announced**. A host that needs the arrival announced puts `role="status"` content of its own beside it.
- The error and stale alerts render through `HkAlert` / `Alert`; they carry visible text, which is the channel that makes them reachable — there is no focus move to the banner.
- The empty state (`HkEmptyState`, `boxed`) carries the resolved `emptyTitle` (falling back to the localized "No data") plus `emptyDescription`; the `empty-action` slot's action is the only way out of it, so give it a real button (Retry, Create).
- The table itself is [Table](./table.md): column header semantics, the click-to-sort toggles and the row-actions trigger are all that component's contract, and the scaffold neither adds nor overrides them.

## Related components

- [Table](./table.md) — the grid the default body wraps, and the place to look for columns, selection and sorting behaviour.
