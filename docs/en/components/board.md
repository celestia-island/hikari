---
title: Board
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board

`HkBoard` is the shared node-and-edge surface every graph-like page builds on: one world camera, an always-on engineering dot grid, node shells positioned in world coordinates, and SVG edges routed between them through optional junction nodes. The board owns the *feel* of the graph — zoom ladder, pan clamping, fit, node dragging, minimap — and the page owns the layout.

- Reach for it when the content is a set of boxes at fixed world positions that things connect between: a topology map, an operations scene, a hand-placed diagram.
- A lane board whose cards move between columns is [Kanban](./kanban.md); a blank full-bleed mount for a renderer is [BlankCanvas](./blank-canvas.md); a camera over free-form content with no node model is [NodeCanvas](./node-canvas.md). The three are deliberately separate — the board is not a kanban and never was.
- Node *layout* stays the page's business: the board standardizes how things connect and move, it never forces an arrangement.

The board carries the in-page card's rounded corners itself: the root takes its radius from the theme's `--radius-lg` and clips its own layers, so a host no longer wraps it in a rounded frame. A full-bleed host sets `--hk-surface-radius: 0` on the board (Vue) or on an ancestor — the Rust form has no style prop, so the knob rides a host class or wrapper.

## Import

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

The Vue form is exported as `HkBoard`; there are also `HBoard` and `HKanban`-style aliases in the barrel, so an existing page importing either spelling keeps working. In Rust the mirror is a plain function, `Board(BoardProps { … })`.

## Nodes, coordinates and hidden junctions

A node is a **world rectangle**: `id`, `x`, `y`, `w`, `h`, plus optional `label`, `kind`, `hidden`, `passthrough`, `draggable` and a free-form `data` payload the scoped slot receives. Positions are world units — the camera maps `screen = world · k + (x, y)` with `transform-origin: 0 0` — so node coordinates never change when the user zooms or pans.

`hidden: true` is the junction idiom: the node paints nothing but still counts as an edge endpoint, which is how a page bakes a right-angle corner into a route. `kind` becomes the `hk-board-node--{kind}` modifier, and a node whose scoped slot is omitted falls back to the provided shell showing `label`.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const nodes: BoardNodeInput[] = [
  { id: "ingest", x: 40, y: 40, w: 140, h: 56, label: "Ingest", kind: "source" },
  { id: "corner", x: 220, y: 150, w: 0, h: 0, hidden: true },
  { id: "store", x: 300, y: 120, w: 150, h: 56, label: "Store", kind: "sink" },
];
const edges: BoardEdgeInput[] = [
  { id: "e1", from: "ingest", to: "corner" },
  { id: "e2", from: "corner", to: "store", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { id: "ingest".to_string(), x: 40.0, y: 40.0, w: 140.0, h: 56.0, label: "Ingest".to_string(), kind: "source".to_string(), ..Default::default() },
    BoardNode { id: "corner".to_string(), x: 220.0, y: 150.0, hidden: true, ..Default::default() },
    BoardNode { id: "store".to_string(), x: 300.0, y: 120.0, w: 150.0, h: 56.0, label: "Store".to_string(), kind: "sink".to_string(), ..Default::default() },
];
let edges = vec![
    BoardEdge::new("e1", "ingest", "corner"),
    BoardEdge { dashed: true, ..BoardEdge::new("e2", "corner", "store") },
];
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: nodes,
            edges: edges,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

The Rust mirror renders the same DOM from the same data — but it renders it in the **controlled** camera you pass, not in a camera it fitted for you: Vue fits on mount (`fitOnMount` defaults to `true`), and the mirror has no mount to hook, so it paints whatever `camera` says. That is the first difference the next section unpacks.

## Edges, anchors and routing

An edge is `id`, `from`, `to`, an optional `via` list of junction ids, a route `style`, an anchor mode at each end, `ink`, `dashed` and `width`. Anchors pick where the line leaves a box — center, nearest side, top, top-left, or the `fan` spread that gives every edge out of the same node its own slot — and the route decides the shape between the two anchor points. `via` chains the edge through junction nodes' centers, which is how a plain orthogonal run becomes a staircase.

`width` defaults to 1.5 and `ink` to `rgb(var(--color-primary) / 38%)`. A **blank string** for `ink` is not "no ink": it is a blank stroke, because the fallback only applies to an absent value.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "280px" };

const nodes: BoardNodeInput[] = [
  { id: "hub", x: 30, y: 100, w: 130, h: 60, label: "Hub", draggable: true },
  { id: "a", x: 300, y: 20, w: 120, h: 52, label: "Branch A" },
  { id: "b", x: 300, y: 110, w: 120, h: 52, label: "Branch B" },
  { id: "c", x: 300, y: 200, w: 120, h: 52, label: "Branch C" },
];
const edges: BoardEdgeInput[] = [
  { id: "ha", from: "hub", to: "a", style: "bezier", anchorFrom: "fan" },
  { id: "hb", from: "hub", to: "b", style: "orthogonal", anchorFrom: "fan" },
  { id: "hc", from: "hub", to: "c", style: "straight", anchorFrom: "fan", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} gridSize={20} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { draggable: true, label: "Hub".to_string(), ..BoardNode::new("hub", 30.0, 100.0, 130.0, 60.0) },
    BoardNode { label: "Branch A".to_string(), ..BoardNode::new("a", 300.0, 20.0, 120.0, 52.0) },
    BoardNode { label: "Branch B".to_string(), ..BoardNode::new("b", 300.0, 110.0, 120.0, 52.0) },
    BoardNode { label: "Branch C".to_string(), ..BoardNode::new("c", 300.0, 200.0, 120.0, 52.0) },
];
let edges = vec![
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Bezier, ..BoardEdge::new("ha", "hub", "a") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Orthogonal, ..BoardEdge::new("hb", "hub", "b") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Straight, dashed: true, ..BoardEdge::new("hc", "hub", "c") },
];
rsx! {
    div { style: "position:relative;height:280px",
        Board {
            nodes: nodes,
            edges: edges,
            grid_size: 20.0,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 280.0),
        }
    }
}
```

`BoardEdgeStyle` and `BoardAnchorMode` in Rust are the same four route styles (straight / bezier / orthogonal, the default, / spine) and the same five anchor modes (center, nearest, top, top-left, fan) Vue names in string props, so the two cards draw the same three routes. A node with an empty `label` **and** no slot content renders an empty shell box on both sides — set the label or supply content.

## The camera: fitted in Vue, controlled in Rust

Vue owns the camera in a composable: a 5% geometric zoom ladder with an animated settle, wheel zoom anchored at the pointer, two-finger pinch, clamped background pan, fit and reset, plus a `ResizeObserver` that keeps the viewport measurement current. The mirror cannot hold any of that — the vnode layer owns no DOM node to measure and components may not hold signal state — so it takes the camera, the viewport and the minimap as **props** and ships the decision surface as pure functions instead:

- **Ladder** — `board_clamp_k`, `board_level_of`, `board_k_of`, `quantize_board_k`, `board_step_rung`.
- **Mapping** — `board_to_screen`, `board_to_world`, `board_zoom_at`.
- **Framing** — `board_clamp_pan`, `board_fit`, `board_tween_cam`, `board_ease_out_cubic`, `board_tween_progress`.
- **Content** — `board_bbox`, `board_content_bounds`.
- **Gestures** — `board_drag_position`, `board_drag_moved`, `board_press_is_click`.
- **Edges** — `board_fan_ordinals`, `board_anchor`, `board_edge_path`, `board_via_path`, `board_edge_paths`.

The same observer recovers a board that mounted without a box (a hidden tab, a collapsed panel, a card whose parent had not laid out yet): with `fitOnMount` (the prop that fits the board on mount) the first real size that follows an unplaced one is fitted again, so the diagram appears by itself instead of only after a reset. With `fitOnMount: false` there is no recovery fit — the camera stays where it was, `{0, 0, 1}` after an unplaced mount. That recovery fit also stands down once the host has driven the camera through the methods below — a host's framing is never taken back.

So a Rust host writes the camera it wants into `camera` and re-reads the gesture events to produce the next one. The defaults are Vue's: `min_k` 0.2, `max_k` 4, `grid_size` 24, a viewport of 800×600, and a fit cap of 1.25 unless `fit_cap` overrides it. **[D]** One prop is deliberately not forwarded: `on_wheel` is declared but the mirror binds its own wheel listener only to `preventDefault` (an interactive board must not let the page scroll under the gesture) and never calls it. That is a choice, not a platform limit — the camera is the host's, driven through `camera`.

```hikari rust
rsx! {
    div { style: "position:relative;height:240px",
        Board {
            nodes: vec![
                BoardNode::new("zoomed", 40.0, 40.0, 160.0, 64.0),
                BoardNode::new("neighbour", 260.0, 140.0, 160.0, 64.0),
            ],
            grid: false,
            minimap: false,
            camera: BoardCamera::new(-60.0, -30.0, 1.6),
            viewport: BoardViewport::new(560.0, 240.0),
        }
    }
}
```

This is the controlled still frame the Rust fold shows: a camera at 1.6× focused off-origin, with the grid off so the transform is legible in one snapshot. Nothing in it is animating, because a snapshot never runs a tween.

## Interaction

Vue's board is interactive by default (`interactive`): the wheel zooms about the pointer, a drag on the background pans within the clamp, a `draggable` node moves in world coordinates and emits `node-move` with the live node reference plus the new `x` / `y`, and any node press on release emits `nodeClick`. `minimap` mounts `HkMinimap` pinned to the bottom-right, wired to the same camera.

The Rust mirror forwards the raw events instead: `on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel` (all gated by `interactive`, exactly like Vue's handlers) and, per node, `on_node_pointer_down` carrying the node's world rect plus the typed pointer. Chromium's `pxScale()` correction is the host's, fed into `board_drag_position`'s `px_scale`.

- **`nodeClick` is derived differently.** Vue tracks the press on the root and applies a 3px slop, so a drag that ends on a node is not a click. The mirror fires `on_node_click` from the node box's own `click` event — a native click has **no displacement threshold**, so a drag ending on the same node also fires it. A host that must swallow drag-trailing clicks gates it with `board_press_is_click`.
- **The end of a gesture is recovered, not observed.** Vue listens on `window` for the release; a component here cannot. The root's own pointerup covers every release inside the board, and the first pointer-move reporting no buttons held while the press is still latched is reported as the release that happened elsewhere.
- **Two-finger pinch is out of reach.** The mirror tracks one press, so the pinch cannot be reconstructed from its own events; `board_zoom_at` stays exported for a host that tracks real pointer ids.

**[D]** `snap` is Vue-only: the landing rule ships as the pure function `snapGridPoint`, so a host decides whether a dragged node lands on the lattice and in which units; `board_drag_position` stays the unsnapped landing (whole world units) and is not taught a grid argument. This is the same split as `on_wheel` above: the gesture belongs to the host, and the mirror ships GEOMETRY ONLY — it carries no snapping rule, so a Rust host that wants the same landing ports `snapGridPoint` and applies it to the raw landing (`start + delta`), not to the already-rounded `board_drag_position`. It is independent of `grid`: that prop only paints the dots, so `grid: false` with `snap: true` still snaps to undrawn boundaries.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const layout: BoardNodeInput[] = [
  { id: "left", x: 40, y: 90, w: 140, h: 60, label: "Drag me", draggable: true },
  { id: "right", x: 320, y: 90, w: 140, h: 60, label: "Target" },
];
const edges: BoardEdgeInput[] = [{ id: "l-r", from: "left", to: "right" }];

export default () => {
  const nodes = ref<BoardNodeInput[]>(layout.map((node) => ({ ...node })));
  const moves = ref(0);
  return (
    <div>
      <div style={frame}>
        <HkBoard
          nodes={nodes.value}
          edges={edges}
          minimap={false}
          onNodeMove={(node: BoardNodeInput, x: number, y: number) => {
            moves.value += 1;
            const target = nodes.value.find((candidate) => candidate.id === node.id);
            if (target) {
              target.x = x;
              target.y = y;
            }
          }}
        />
      </div>
      <p>Node moves reported: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: vec![
                BoardNode { draggable: true, label: "Drag me".to_string(), ..BoardNode::new("left", 40.0, 90.0, 140.0, 60.0) },
                BoardNode { label: "Target".to_string(), ..BoardNode::new("right", 320.0, 90.0, 140.0, 60.0) },
            ],
            edges: vec![BoardEdge::new("l-r", "left", "right")],
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

The Vue sample is the interactive one: the board mutates the node object **in place** during a drag and emits the live reference, so the host must pass deep-reactive, mutable node objects and not frozen copies. The Rust sample is the same graph as a still frame — a snapshot never runs a gesture, so the "Drag me" box stays where the data puts it.

## Methods

Through a template ref the board hands the host its camera. Every **method** below is a host decision about the framing: its first call marks the camera as the host's, and a later re-layout of a board that mounted without a box (a hidden tab growing into a real one — the recovery fit described in the camera section) no longer re-fits over it. There is one exception at call time: a `flyToNode` taken against a viewport with no box yet marks nothing — the flight is held, and the replay marks the camera when the board has a real size (if the node is gone by then, the replay claims nothing and the recovery fit runs instead). The two read-only rows, `camera` and `viewportSize`, are not calls and mark nothing. The board's own chrome — the minimap's reset — does not count as a host call either.

| Member | Signature | Behaviour |
| --- | --- | --- |
| `fit` | `() => void` | Fit the whole content bbox into the viewport, animated. |
| `reset` | `() => void` | The same as `fit`. |
| `zoomIn` | `() => void` | One rung up the zoom ladder. |
| `zoomOut` | `() => void` | One rung down the zoom ladder. |
| `zoomToPercent` | `(percent, anchor?) => void` | Zoom to a percent, keeping the screen `anchor` fixed. |
| `camera` | `BoardCamera` | The live camera `{ x, y, k }` — the `viewportChange` payload, readable at any time. |
| `viewportSize` | `() => BoardViewport` | A fresh copy of the measured viewport box, `{ w, h }` in board pixels: what every framing is solved against. |
| `setCamera` | `(cam, { animate?, durationMs? }) => void` | Move the camera to `cam`, clamped like every gesture. It snaps unless `animate` is set; `durationMs` is the tween's length and defaults to the board's own settle (about 170 ms). A `durationMs` that is not a positive finite number snaps instead — there is no tween to run (an `Infinity` one would never advance). |
| `flyToNode` | `(id, { durationMs?, padding? }) => boolean` | Fly to a node at the scale that fits it plus `padding` screen pixels (the fit's own padding when unset): its rect centred in the viewport, except on any axis where the content fits the viewport at that scale under `pan="clamp"` — that axis is content-centred instead; `pan="float"` never re-centres. Reduced motion snaps instead of flying, and a non-finite `durationMs` snaps like a non-positive one. An unknown id, or one whose rect is not finite yet, reports `false` and leaves the camera where it was; against a viewport with no box yet the flight is held (it reports `true`) and flown on the board's first real size. |

`flyToNode` is the one a data-driven page wants — a search hit, a deep link, a "focus this cluster" button — because it solves the framing from the node the page already rendered:

```ts
const board = ref<{ flyToNode: (id: string, opts?: { padding?: number; durationMs?: number }) => boolean } | null>(null);
// <HkBoard ref={board} … />
board.value?.flyToNode("node-42", { padding: 80, durationMs: 600 });
```

A flight may zoom in as far as the board's `maxK` (the fit's cap does not apply to it — flying to a small node is the point), honours `fitEndReserve` so the node centres in the area the minimap leaves free, and lands on a rung of a percent board's ladder. On the geometric ladder a node too large for the viewport is framed whole even below `minK`, exactly as a fit of a very wide board is; on a percent board the readable floor holds instead, and such a node is cropped at `minK` rather than shrunk into illegibility — a 4000×4000 node on an 800×600 board lands at 20% with 800 pixels of it drawn into 600.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<BoardNodeInput[]>` | `() => []` | — |
| `edges` | `Array as PropType<BoardEdgeInput[]>` | `() => []` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `true` | — |
| `gridSize` | `Number` | `24` | — |
| `snap` | `Boolean` | `false` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `zoomLadder` | `String as PropType<BoardZoomLadder>` | `"geometric"` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `pan` | `String as PropType<BoardPanMode>` | `"clamp"` | — |
| `minK` | `Number` | `0.2` | — |
| `maxK` | `Number` | `4` | — |
| `fitCap` | `Number` | `undefined` | — |
| `fitEndReserve` | `Number` | `0` | — |
| `animated` | `Boolean` | `true` | — |
| `fitOnMount` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**Props** — `Board`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<BoardNode>` | `[]` | The nodes, in paint order (Vue `nodes`). |
| `edges` | `Vec<BoardEdge>` | `[]` | The edges (Vue `edges`). |
| `interactive` | `bool` | `true` | Wire wheel / pointer gestures (Vue `interactive`; node presses always reach the host, because Vue tracks them for clicks regardless). |
| `grid` | `bool` | `true` | The engineering dot grid (Vue `grid`). |
| `grid_size` | `f64` | `BOARD_DEFAULT_GRID_SIZE (24.0)` | World units per grid step (Vue `gridSize`). |
| `minimap` | `bool` | `true` | The minimap dock (Vue `minimap`). |
| `camera` | `BoardCamera` | `Default::default()` | The camera — CONTROLLED (Vue: `useBoardCamera`'s `camera` ref). |
| `viewport` | `BoardViewport` | `Default::default()` | The measured viewport box (Vue: `viewportSize`, fed by the ResizeObserver). |
| `min_k` | `f64` | `BOARD_DEFAULT_MIN_K (BOARD_K_MIN)` | The ladder's floor (Vue `minK`). |
| `max_k` | `f64` | `BOARD_DEFAULT_MAX_K (BOARD_K_MAX)` | The ladder's ceiling (Vue `maxK`). |
| `fit_cap` | `Option<f64>` | `None` | Ceiling for the fit zoom (Vue `fitCap`; `None` keeps `BOARD_FIT_CAP`). |
| `animated` | `bool` | `true` | Animate camera settles (Vue `animated`; a reduced-motion host snaps instead, which is its call). |
| `fit_on_mount` | `bool` | `true` | Fit the board on mount and after an unplaced start (Vue `fitOnMount`). |
| `minimap_content` | `Option<Element>` | `None` | The rendered minimap (see the header note on the dock). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel gesture (Vue: the imperative non-passive listener). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer press (Vue `onPointerDown`). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer move (Vue `onPointerMove`). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer release (Vue `onPointerUp`; Vue resolves a node click here — see `board_press_is_click`). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer cancel (Vue `onPointerCancel`: an aborted gesture must never synthesise a click). |
| `on_node_pointer_down` | `Option<EventHandler<BoardNodePress>>` | `None` | A press that started on a node (Vue `onNodePointerDown`). |
| `on_node_click` | `Option<EventHandler<BoardNodeRef>>` | `None` | A node's click (Vue `nodeClick`). |

<!-- api:end -->

## Accessibility

- The board root is a div with no role and no accessible name, and the node shells are divs: the graph is announced as a run of text, with no notion of nodes, edges or connections. A host that needs the graph navigable should expose a parallel text or list representation of the same data.
- Nothing on the surface is focusable. There is no keyboard pan, no keyboard zoom, and no focusable node — a keyboard user cannot reach the graph at all. The minimap does not change that.
- `draggable` nodes report a click **and** a press; Vue's 3px slop is what keeps a drag from becoming a click there, and the Rust mirror does not have that guard (see the interaction section), so a Rust host must gate it.
- Mouse and pen drive the mirror's gestures through the real pointer family; a touch screen produces a working tap and a working single-finger pan only where the host forwards the pointer chain, and there is no pinch.
- The dot grid is decorative (`pointer-events: none`) and is not announced; `grid: false` removes it visually but keeps the element mounted.

## Related components

- [Kanban](./kanban.md) — the lane-and-card board, for work items moving between columns rather than nodes wired together.
