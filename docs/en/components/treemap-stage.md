---
title: TreemapStage
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage

`HkTreemapStage` is the treemap you can **click to zoom into**. Clicking a group cell drills into it — its children re-lay out at the full canvas, so cells that were slivers suddenly have room for labels, meta and nested structure — and a breadcrumb plus a floating back control appear so you can climb out again. Clicks on a leaf emit a selection instead of drilling.

The stage is not a second renderer: it reuses `HkTreemap`'s pure layout (squarify, theme mortar) and its cell chrome verbatim, and it always imports `HkTreemap` rather than the other way round. That direction is deliberate and unusual: the composite parts of the library are normally mounted *by* their parent, while here **the stage depends on the chart**, because the stage is the chart plus a camera and a drill path. Neither page sets `parent` on the other — see the note at the end of the first section.

- The static chart, with no drill-down, no camera and no keyboard-activatable cells, is [Treemap](./treemap.md). Use it when the composition is read, not operated.
- A hierarchy that wants a tree with expandable rows rather than area encoding is `Tree` / `DragDropTree`.
- The Rust form, `TreemapStage`, keeps the same layout and cell chrome; the camera and drill path become controlled props, and the minimap and zoom bar have no counterpart.

## Import

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` is the barrel's default export for the module (alias `HTreemapStage`); it takes the same `HkTreemapNode` shape the chart takes, which is the import-level sign of the dependency described above. `TreemapStage` is a plain function at the crate root, `TreemapStage(TreemapStageProps { … })`, and `TreemapStageProps` is in the prelude while `TreemapNode` is not.

## Drilling, the preview and the breadcrumb

Every cell is an activatable control: groups **drill** on click, leaves **select** (`select` with the leaf's id). Both paths are also on the keyboard — a cell is a `role="button"` with `tabindex="0"` and handles Enter and Space with `preventDefault`, so the whole drill interaction has a keyboard equivalent.

A group large enough to subdivide paints its children **in place** as a non-interactive preview, so an operator sees part of the composition before choosing to drill. The thresholds are the same on both sides: a group paints its preview from 120×90 zoomed pixels, recurses below 90×70, stops at depth 3 and enforces a 2px minimum — and the preview uses the same zoom-aware ladder as the labels, so a group that becomes large at a higher zoom rung reveals its inside too.

At the root there is **no header and no title**. Once drilled, a `header` appears with a `nav` breadcrumb: a root button labelled with the `ariaLabel`, then one `span` per hop containing a separator and a button for that hop, with `data-last` and `aria-current="page"` on the last one. Pressing any crumb truncates the path to that depth. The floating back control in the bottom-right cluster (beside the minimap) pops one level.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage nodes={nodes} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

Both cards are at the **root** level, and that is the snapshot's honest limit: the Rust form is a still image, so it cannot show a drilled level unless the host passes one. What it does show is the preview — the `api` group cell already paints its two children inside itself as `hk-treemap-stage__nested-cell` blocks at `data-depth="0"` — and those previews are exactly what makes a group look drillable before you click it. In the TSX card, pressing `api` moves to that level and the breadcrumb appears.

## The camera: zoom, pan and the minimap

The camera scales and translates the cell layer. The zoom bar hangs off the collapsible minimap in the bottom-right corner and steps between 50% and 200% in 10% rungs; dragging the minimap pans; the wheel zooms about the pointer's local canvas point. Larger rungs enlarge cells, which pushes more of them over the label/meta ladder floors — "detail appears when you zoom" is a property of the layout, not of a separate renderer.

The minimap defaults **collapsed** to its semi-transparent map-icon button (hover makes it opaque), and the minimize button in its zoom bar folds it back. Both `zoomPercent` and `minimapCollapsed` are optionally controlled: pass them to drive the camera from outside, omit them and the component owns the state and still emits `update:zoomPercent` / `update:minimapCollapsed`.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

This pair is the drill state the first pair could not show. The Rust card is handed `drill_path: ["api"]`, so it renders the drilled level: the `header` with the breadcrumb (root crumb "Treemap", then the `api` crumb with `aria-current="page"`), the two children re-laid at the full canvas, and the floating back button. The TSX card keeps the same data with an **externally controlled zoom** to show the other protocol — `v-model:zoomPercent` hands the camera to the host, and `onSelect` reports a leaf activation.

**[D] the camera and drill path are props in Rust and refs in Vue.** Vue owns `drillPath`, `zoom` and `pan` internally and emits only the zoom/collapse protocols; the mirror has no signal state anywhere in the crate, so the host owns them and the component exposes the activation edges: `on_drill` (a group was activated — append this id to `drill_path`), `on_select` (a leaf was activated) and `on_pop` (a crumb or the back button asked for `drill_path[..len]`). The pure helpers `treemap_stage_resolve_drill`, `treemap_stage_rescale_pan`, `treemap_stage_step_zoom` and `treemap_stage_clamp_zoom` let a host reproduce Vue's behaviour exactly, including the "a refresh that removed a hop truncates the path and resets the camera" rule — which becomes an explicit host decision rather than a watcher.

## What the mirror leaves to the host

Three pieces of the stage have no Rust counterpart, and each is a deliberate absence rather than an oversight:

- **No minimap and no zoom bar.** `HkMinimap` is not mirrored in this wave, and the wheel gesture needs `drawnScale` / pointer geometry the crate does not own. `minimap_collapsed` therefore only drives the **back button's logical inset** (`12 + (30|160) + 8`), so a host that mounts its own control cluster in that corner gets Vue's exact placement; the rungs are exported as `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM`.
- **No measurement API.** Vue measures the canvas (`clientWidth` / `clientHeight`); the mirror takes the box as `width` / `height` props (320 each by default). Pass the real rendered width.
- **No per-cell tooltip.** Vue wraps each cell in `HkTooltip`; the mirrored `Tooltip` cannot be the absolute cell frame, so the cell carries a native `title` beside its `aria-label` — same text, platform presentation.

The i18n keys follow the same pattern as the rest of the layer: Vue reads `hikari::treemap.drillPath` / `hikari::treemap.back`, the mirror reads `components.hk.treemap.*` with the same English fallbacks ("Drill path", "Back").

**A note on this page pair.** `HkTreemapStage` imports `HkTreemap`; the reverse is never true. The two pages are therefore **flat siblings** in the navigation — `order` 490 and 500, both without a `parent` — rather than a composite and its child. A composite group would imply that the stage is a part of the chart, when the dependency runs the other way: the chart is the reusable layout core and the stage is the surface built on it. If you are looking for the layout rules a cell obeys, they are documented on [Treemap](./treemap.md); if you want to operate the composition, you are on the right page.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**Props** — `TreemapStage`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## Accessibility

- The canvas is a `role="application"` named by `ariaLabel` (default "Treemap"). That is a strong role — it tells assistive technology the host owns the interaction model — and it is honest here, because the stage really does intercept arrows, Enter and Space rather than leaving them to the browser's scroll and button semantics.
- Every cell is a `role="button"` with `tabindex="0"`, its name is the cell's full text (`label: value · percent`), and Enter / Space activate it with `preventDefault`. Groups drill, leaves select, and the two are indistinguishable from the outside — a screen-reader user is told "api: 64 · 64%, button" and only the outcome reveals which kind it was.
- The nested preview blocks inside a group cell are `aria-hidden="true"` on both sides, so the preview never doubles the announcement of the children you are about to drill into.
- The breadcrumb is a `nav` with `aria-label` "Drill path"; separators are `aria-hidden`, and the current level's crumb carries `aria-current="page"`. Each crumb is a real button, so climbing out is a normal Tab-and-Enter path and the back control is an extra, not the only way out.
- The back control is a button whose only name is `aria-label` "Back"; the chevron glyph is decorative.
- The empty states are text: `.hk-treemap__empty` when there is no data at all, and the stage-level `.hk-treemap-stage__empty` when a drilled level went empty (a group whose children all disappeared after a refresh). Both are announced as ordinary text.
- Zoom and pan have no keyboard equivalent in either implementation — the zoom bar and minimap are pointer affordances, and the wheel is pointer-only. A keyboard user can drill and come back, but cannot change the camera; if a page depends on a particular rung to be readable, set `zoomPercent` from the host rather than asking the user to scroll.

## Related components

- [Treemap](./treemap.md) — the static chart this stage builds on: the same layout core, the same cell chrome, and the aria-summary it inherits.
