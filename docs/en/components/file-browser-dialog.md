---
title: File Browser Dialog
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# File Browser Dialog

`HkFileBrowserDialog` is the COMPATIBILITY export of the canonical [HkFilePicker](../design/file-picker.md) — the same component under the family's historical name (every prop, event and slot below is the canonical surface's).

It is the remote half of the file-picker family: a wide dialog that browses a filesystem behind a `RemoteFsAdapter` — a breadcrumb path bar with a copy-path button, quick-link chips, a toolbar with file-management ops, a list/grid layout toggle, an extension type filter, and a Cancel / Confirm footer. The adapter is the only data source; nothing is faked inside.

- Reach for it when the value is a **remote** path — a server-side directory tree, an object store listing, another machine's share — and the operator must navigate to it rather than type it.
- It is usually not mounted by hand: [HkFileField](./file-field.md) mounts it in remote mode, and [HkFilePickerField](./file-picker-field.md) mounts it as its `remote` backend. Mount it directly when the trigger lives somewhere else or when you want the dialog's `confirm` payload without a field around it.
- For a local browser picker of real `File` objects, use [HkFileField](./file-field.md); the dialog's Rust form is documented below and is a read-and-pick surface only.

## Import

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `FileBrowserDialog(FileBrowserDialogProps { … })`. Every prop may be omitted inside `rsx!`; the closed default renders nothing at all. `[D]` The largest delta in the family is here: **the adapter is gone** and the host supplies the listing. Vue takes a `RemoteFsAdapter` and awaits `adapter.list(path)` in its own state; tairitsu cannot await a host promise, so the listing arrives as `entries` together with the fetch status (`loading`, `load_error`), and each piece of state Vue owns by default (`currentPath`, `selected`, `viewMode`, `filterExt`) becomes a controlled prop (`viewMode`/`defaultViewMode` are a controlled-or-uncontrolled pair like any input's; only the uncontrolled form is internally owned) reported back through `on_navigate`, `on_selection_change`, `on_view_mode_change` and `on_filter_change`. Vue's open-watcher session reset therefore becomes the host's job as well: the mirror never resets a prop.

## Browsing: path bar, quick links, layout and the pick itself

The adapter contract is one required method, `list(path)`, returning the normalized `path` and its `entries`; `mkdir` / `rename` / `copy` / `move` are optional, and each toolbar op stays disabled until the matching handler exists, so a read-only host gets a read-only browser. Entries sort directories first, then by name; a directory row navigates into it, a file row selects it (`multiple` toggles, a single-select second click clears). A double-click on a file confirms it alone and closes, even in multiple mode.

`pickDirectory` turns the whole dialog into a folder chooser: rows only navigate and Confirm returns the directory currently listed, its leaf name as the display name (`/` stays `/`). `accept` seeds the type filter — its extensions become the filter options and a file must end with the chosen one, while directories always pass. `quickLinks` are bookmark chips for one-click jumps, and the path bar's copy button writes the current path to the clipboard with a toast.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

Both cards are stills. The Vue one really does list through its adapter when it renders; the Rust one paints the listing you handed it, with `contract.pdf` already selected, and executes nothing — a snapshot never runs the row handlers. The type filter in the Rust snapshot is a native `<select>` carrying `All`, `.csv` and `.pdf`.

## The Rust subset: read-and-pick, host-driven

The mirror keeps the browsing surface — crumbs, chips, toolbar, rows or tiles, the spinner, the error band with Retry, the empty hint, the footer — and drops the file-management ops: cut, copy, paste and rename each need an async adapter mutation plus staging state (the clipboard entry, the inline rename prompt and its validation), and the entries area stays read-only with only the always-available Refresh op. The type filter degrades to the native `<select>` inside the same filter box, because the mirrored `Select` would need two more controlled props. Copy-path no longer writes the clipboard: it reports the path through `on_copy_path` and your host (and its toast) decides.

`formatModified` cannot localize either — Vue renders epoch millis through `formatDateTime`, the mirror passes your string through verbatim, so hand it display strings. The toast-free chrome dismissal rides the mirrored [HkModal](./modal.md): ✕, overlay and Escape all end in `on_close`, and the frame is not closable at all when no `on_close` is wired.

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

Here the footer copy flips to the folder wording ("Choose this folder") and the Confirm button is armed with no selection at all, because the listed folder is the answer. The first card's Confirm is armed by the `selected` prop instead.

## Interaction

The dialog is fully controlled in Vue too: `modelValue` is the only open state, and the ✕, the overlay, Escape and Cancel all emit `false` through one `update:modelValue` channel. Confirm emits `confirm` with `{ name, path, size }` entries and closes itself; a folder pick emits a single entry.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

The Rust side of that loop is the props it was handed: `current_path`, `entries`, `selected`, `loading` and `load_error` are the host's state, written back on `on_navigate` / `on_selection_change` / `on_confirm`. A still frame executes none of them, so the card shows the state you passed.

## Accessibility

- The dialog is the mirrored `Modal` frame: `role="dialog"`, `aria-modal="true"`, and the accessible name falls back from `title` to the localized "Browse files" / "Browse folders". Vue additionally traps Tab, moves focus in on open and restores it on close; `[D]` the Rust frame ships no focus management, so a host must place and restore focus itself.
- The path bar is a `<nav aria-label="Current path">` whose ancestors are buttons and whose current segment is a `<span data-current>`; the copy-path button is named "Copy path".
- Every file row is a real button with `aria-pressed`, so a screen reader announces selection state; the column head is `aria-hidden="true"`, the values travel with each row.
- In Vue the toolbar ops and the layout toggle ride the standard icon-group strips — every item carries `aria-label`, the active layout item adds `aria-checked`, and the hover text is owned by tooltips rather than `title`. `[D]` The Rust toolbar carries only Refresh, and its type filter is a native `<select>` labelled "All" — a plain form control instead of `HkSelect`.
- The rename prompt swallows Enter and Escape so they never reach the modal's close-on-Escape; only Vue has that prompt, since the Rust dialog does not mirror the file-management ops.
- A load failure is a `role="alert"` band with a Retry button — the one place the dialog announces itself without a focus change.

## Related components

- [HkFileField](./file-field.md) — the entry-valued field that mounts this dialog in remote mode.
- [HkFilePickerField](./file-picker-field.md) — the path field whose `remote` backend mounts this dialog.
- [File Upload](./file-upload.md) — the bare dashed picker box on both halves, when the target is a local file.
- [HkModal](./modal.md) — the window frame both implementations put this surface inside.
- [HkInput](./input.md) — the plain text field for a path that does not need browsing.
- [HkSliderField](./slider-field.md) — the fields family's boxed row, when the dialog's input is a numeric setting.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**Props** — `FileBrowserDialog`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — a sibling page in the fields family with the same two-sided surface.
