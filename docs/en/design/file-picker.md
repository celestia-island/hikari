# The File Picker: One Surface for the Family

The file-picker family has ONE browsing surface: `HkFilePicker`. It renders an
OS-file-manager-like browser entirely in hikari\u2019s own UI language — the host
supplies a `RemoteFsAdapter` and hikari owns every control the operator
touches: the breadcrumb bar, the quick-link chips, the clipboard/rename
toolbar on the standard icon-button strip, the segmented list/grid switch,
and the footer actions. No host-native select, button, slider or input
chrome appears inside the surface.

## The adapter boundary

The component is transport-agnostic: `adapter.list(path)` is the only
required method, and `mkdir` / `rename` / `copy` / `move` are optional.
Every toolbar op that lacks its handler is hidden or disabled, so a
read-only host ships a read-only browser. Nothing inside the surface
fetches data another way — the adapter is the ONLY data source.

`HkFileBrowserDialog` is the compatibility export of the same component:
every prop, event and slot of the former dialog keeps working unchanged,
and new code imports `HkFilePicker`. `HkFilePickerField` mounts the
canonical component for its `remote` backend.

## List and grid: the segmented grammar

The layout switch is the standard segmented control (HkTabs,
`variant="segmented"`) — the same component family as the theme panel\u2019s
color-mode group. View mode is controlled-or-uncontrolled: hosts may own
`viewMode` or just listen to `update:viewMode` and persist the preference.

## The discrete grid-size ladder

When GRID is active, the grid option carries a hover-revealed ⋯ more
action, exactly like the theme panel\u2019s AUTO option. The action opens a
real popover (a bottom sheet on phones) hosting a slider that drives the
grid size through a DISCRETE ladder — never an arbitrary pixel value:

```text
small → medium → large → xlarge   (FILE_PICKER_GRID_SIZES)
```

The slider is indexed into that ladder (min = 0, max = stops − 1,
step = 1, one tick per stop), so every emitted value is a valid stop, and
the component reports the stop NAME through `update:gridSize` for hosts
that persist it. The selected stop lands on the surface root as
`data-grid-size`; the stylesheet resolves it into three design-token
custom properties (tile width, tile height, icon scale). The column
grammar stays responsive auto-fill, so no ladder stop can overflow the
narrowest mobile frame.

Closing the popover, switching back to list, or closing the dialog all
tear the surface down through the popup manager — no orphan popover ever
survives its anchor.

## The contract in one line

A host wires an adapter and (optionally) persists two preferences — view
mode and grid-size stop; hikari owns everything else.