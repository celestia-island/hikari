---
title: StarSystem
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem

`HkStarSystem` is a ready-made 3D business scene: hubs sit at the origin and on a golden-angle ring as system suns, nodes orbit them as planets, and each body carries a label chip with its name, status and detail. It belongs to the board-3d composite because it renders [Board3D](./board-3d.md) and nothing else — the root, the canvas slot, the label layer and the overlay are all the board's.

The host owns the roster and the selection; the component owns the deterministic **layout**: which star a planet belongs to, its orbit radius, its period and its spin. That split is the point — the layout never guesses topology, it derives positions from stable hashes of the ids so the same roster always draws the same scene.

### When to use it

- Reach for it when a page shows a fleet, a cluster or any hub-and-spoke topology that reads better as a system than as a graph.
- The board alone, with the page's own objects, is [Board3D](./board-3d.md); the corner minimap it docks is [Minimap3D](./minimap-3d.md).
- A 2D topology is [Board](./board.md); this component is a scene, not a graph editor.

## Import

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` is required on both sides and is the only input the layout needs. On the Vue side each body is `{ id, label, role, status, online, endpointCount?, detail? }` with `role` either `"star"` or `"planet"`; on the Rust side it is a `StarSystemBodyInput` with `role: StarSystemRole` and the same fields, with `endpoint_count: u32` and `detail: String` positional. Every field but the id is data the layout copies onto the chips, not something it interprets — except `role`, which decides sun or planet, and `endpoint_count`, which draws the moon system.

`minimap_slot` is required on the Rust mirror and mounts the host's [Minimap3D](./minimap-3d.md); `children` is the overlay layer.

## The layout grammar

One hub sits at the origin as the system sun. Several hubs take a golden-angle ring — the gap wide enough that no two suns stack. A planet is assigned to a star by a stable hash of its own id, which is layout only and never topology; its orbit radius comes from its order within that star's brood, so radii never collide inside one system. Periods are Kepler-flavoured (`T ∝ r^1.5`) and spins scale with tier, so an outer planet visibly takes longer than an inner one.

The hash is ported byte for byte from the Vue source, including the detail that its last multiply is a JavaScript double multiply whose rounded product decides the low bits. That matters: a "cleaner" integer hash would assign planets to different suns than the Vue scene does, and the two previews would disagree about the same roster.

Moons are capped per body — a hub with sixty stations must not bury the scene in pebbles — while the label chip still reports the true count.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Labels, selection and the camera

Each body's chip shows `label · status · detail`, joined with a middle dot and skipping empty parts; the roster's core chip says "Core" by default. The chips are the DOM counterpart of the board's CSS2D labels, so they sit in the page's accessibility tree as text and can be clicked to select. Selecting emits `update:selectedId`; an explicit click on the already-selected body still re-centres the camera, and only a **deselect** is idempotent. A selection whose body leaves the roster is cleared and emitted as `null`.

The camera is the board's, pinned by this component: `fov` 45, distance window 3 … 420, a transparent background and an initial eye at `[22, -19, 34]`. The scene flies when a selection is explicit, but a **remount restores the cursor without a flight** — a scene → list → scene round trip must not hijack the camera. Vue also exposes `focusBody(id)` and `frameFleet(ms)` for a host that wants to drive those flights directly.

`[D]` The two sides carry the scene differently. Vue builds a `holographicFleetScene` on the board's engine — polyhedra, coronae, moons, orbit rings, lights — and disposes every GPU resource itself. The Rust mirror composes the mirrored board surface and hands it the camera the fleet would use plus the projected chips; everything a host needs to draw the bodies is exported (`star_system_build_spec`, `star_system_body_position_at`, `star_system_satellite_orbit`, `star_system_fleet_enclosure`, `star_system_focus_flight_pose`, `star_system_apply_follow`).

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## The clock, the chip formatter and what is the host's

Vue's scene runs on the board's animation loop and poses every body at `elapsed`; the frames come from the renderer, so the host's only job is the roster. `makeLabel` and `makeCoreLabel` let a host mint its own chip elements — localized, enriched, with its own click behaviour — while the default builds a `div.hk-star-system-chip` with the joined text.

`[D]` The Rust mirror replaces all three: `t` is a **controlled prop** (seconds since scene start), so the projection, the anchors and the framing are pure functions of `(bodies, t)`; and `label_formatter` is a body → string callback, because a WASI renderer cannot mint DOM nodes. The chip's chrome (`.hk-star-system-chip[.is-core]`) is the sheet's on both sides and identical.

`[D]` The vanished-selection watcher becomes a pure predicate on the Rust side (`star_system_selected_still_exists`), so the host's own reducer applies it without a watcher. `[D]` The Rust `bodies` list re-lays-out on every render — the deterministic layout makes that cheap — while Vue rebuilds the scene only when the roster reference changes.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**Props** — `StarSystem`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## Accessibility

- The scene inherits the board's accessibility: **no role, no name and no tabindex** on the root, and all camera interaction is pointer-only. The chips are the only content a screen reader reaches.
- The chips are real DOM text (`label · status · detail`), so a reader hears each body's identity and state even though the bodies themselves are 3D meshes. Vue's `makeLabel` lets a host put a stronger shape there (a heading, a button); the Rust `label_formatter` returns text only, so its chips cannot carry a role of their own.
- Chips are clickable to select, which makes them pointer affordances with no keyboard path; a host that needs selection from the keyboard should render its own roster in the overlay slot and drive `selectedId` from it.
- There is no live region announcing a selection change or a body going offline — `online` only changes the drawing. A host that reports status transitions should do it in its own chrome, inside the overlay.
- The minimap the board docks carries its own names on every button; see [Minimap3D](./minimap-3d.md).
- With `failed` the board swaps to its fallback slot, which the host supplies; make that slot a real message rather than an empty element, since nothing announces the swap.

## Related components

- [Board3D](./board-3d.md) — the 3D surface this scene renders on, and the page that documents the camera, label layer and picking contract.
