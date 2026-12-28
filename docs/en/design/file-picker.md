# The File Picker: One Surface for the Family

The file-picker family has ONE browsing surface: `HkFilePicker`. It renders an
OS-file-manager-like browser entirely in hikari’s own UI language — the host
supplies a `RemoteFsAdapter` and hikari owns every control the operator
touches: the breadcrumb bar, the quick-link chips, the clipboard/rename
toolbar on the standard icon-button strip, the icon-only list/grid switch,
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

## List and grid: the icon-only switch

The layout switch is the standard icon-only selector (HkIconButtonGroup,
single mode) — two glyphs named by hover tooltips instead of visible text
labels (the 2026-12-28 ruling). View mode is controlled-or-uncontrolled:
hosts may own `viewMode` or just listen to `update:viewMode` and persist
the preference.

The list head pins: scrolling a long directory keeps the Name/Size/Modified
head visible — it rides the shared scroll-pin contract, and the list clips
its corners WITHOUT becoming a scroll container (the 2026-12-28 report: an
`overflow: hidden` list used to trap the pin, so the head rode away with
the content).

## The discrete grid-size ladder

A persistent ⋯ button sits at the right of the layout switch — OUTSIDE
the group, so the group never reflows under the pointer (the 2026-12-27
ruling; it replaced a hover-revealed action attached to the grid option,
which made the group deform on hover). The button is clickable in BOTH
layouts (the 2026-12-28 ruling): in list it edits the size the grid will
use when switched back. It opens a real popover (a bottom sheet on phones)
hosting a slider that drives the grid size through a DISCRETE ladder —
never an arbitrary pixel value:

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

Closing the popover or closing the dialog tears the surface down through
the popup manager — no orphan popover ever survives its anchor. The ⋯
anchor persists across layouts: a host-driven layout change keeps an open
popover, while clicking the layout switch dismisses it through the standard
outside-click contract — ⋯ re-opens it in the new layout.

## The contract in one line

A host wires an adapter and (optionally) persists two preferences — view
mode and grid-size stop; hikari owns everything else.