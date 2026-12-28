---
title: ZoomToolbar
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar

`HkZoomToolbar` is the floating zoom cluster that rides on top of an image or scene viewer: a zoom-out button, a percentage readout, a zoom-in button and — only while the view is away from its resting state — a reset button. It reflects the viewer's state through its props and forwards intents through its events; it performs no zoom of its own.

- Reach for it when the viewer already owns the zoom level and simply needs the chrome the user clicks; the component is stateless on both sides, so the camera stays where it belongs.
- The Rust mirror, `ZoomToolbar`, is a one-to-one mirror of this component (same classes, same three intents, same render gate) and is the intended replacement for the older [ZoomControls](./zoom-controls.md) (mirrored on both halves, `HkZoomControls` / `ZoomControls`), which carries its own signal, its own `--hi-*` token family and a different class family.
- A full camera surface that ships its own pan and zoom is [NodeCanvas](./node-canvas.md); the toolbar is the chrome you mount over one.

## Import

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

In Vue the component is exported only under its `Hk*` name. In Rust the mirror is a plain function, `ZoomToolbar(ZoomToolbarProps { … })`; inside `rsx!` the element form is `ZoomToolbar { … }` and every prop may be omitted.

## The scale, the percentage and the render gate

`zoom` is a **scale**, not a percentage: `1` is 100%, and the label is `Math.round(zoom * 100)` followed by `%`. The component renders nothing at all while the view is both unzoomed and unable to zoom out:

```text
if (!isZoomed && !canZoomOut) return null;
```

That gate is the whole reason the toolbar can be mounted unconditionally over a viewer: at rest — fitted, or zoomed all the way out — there is nothing to undo, so the chrome disappears and the image keeps the full surface.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

The cluster is `position: absolute` in its sheet (top-right, inset by the surface's spacing token), so it needs a positioned ancestor — a `position: relative` frame, or the viewer's own canvas wrapper. Mounted against the page body it pins to the document's top-right corner instead.

## The three buttons, their guards and the reset gate

The buttons, in the sheet's order:

| Slot | Glyph | Class | `disabled` when |
| --- | --- | --- | --- |
| Zoom out | lucide `zoom-out` at 14px | `hk-zoom-btn` | `!canZoomOut` |
| Readout | — | `hk-zoom-label` | (not a control) |
| Zoom in | lucide `zoom-in` at 14px | `hk-zoom-btn` | `!canZoomIn` |
| Reset | lucide `rotate-ccw` at 14px | `hk-zoom-btn hk-zoom-reset-btn` | never — it is rendered or absent |

`isZoomed` does double duty: it is one half of the component gate above **and** the reset button's own render gate. The two step buttons always exist while the cluster does; they are disabled rather than removed, so the cluster keeps its width and the user sees that a limit was reached instead of watching a button vanish. The reset button divides away from the step buttons with an inline-start border, which is why the order out → label → in → reset is fixed rather than a styling preference.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

The first cluster is at the ceiling — zoom-in greyed out, reset present. The second is at the floor: it is unzoomed but can still zoom out, so the cluster renders with zoom-out greyed and **no reset button at all**. Note that both clusters are absolutely positioned in the same frame, so in the preview they overlap; that is the sheet's positioning, not a stacking bug.

## Label rounding and the non-finite case

Vue rounds with `Math.round(zoom * 100)`, which is half **up** toward +∞: `1.005` reads `101%`, `0.995` reads `100%`, and `-0.004` reads `0%` — JavaScript never prints `-0`. The Rust mirror reproduces that with its own `js_round` rather than `f64::round` (which sends ties away from zero and would disagree at exactly `x.5`), and adds one case Vue has no answer for: a non-finite `zoom` (a `NaN` from a failed camera computation) resolves to `0` in the mirror, where JavaScript would print `NaN%`. Every other value renders byte-identically.

The mirror also carries the same i18n keys for its three `aria-label`s (`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`, with the English literals as fallbacks); Vue reads `hikari::zoomToolbar.*` with the same fallbacks, so the English DOM is identical on both sides.

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## Interaction

Both forms are stateless: every press emits an intent and writes nothing back. There is no `update:zoom` — a host that ignores an event sees the label stay put while the camera moves, so wiring the intents is mandatory, not optional.

The Vue events are `zoomIn`, `zoomOut` and `reset`, all with no payload. The host is expected to move its own scale, recompute `canZoomIn` / `canZoomOut` / `isZoomed` from it, and pass them back down. Because the guards are props, a host that forgets to recompute them leaves buttons live that do nothing or dead that should work — the component never derives the guards itself.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

There is no Rust fence for this one on purpose: the mirror's only state is the props, so the snapshot for the interactive sample would be the same still frame as the first section. A Rust host writes the intents itself — read the new scale from an event, re-derive the three guards, pass them back as `zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed`.

The touch path is the same three buttons — there is no gesture on the toolbar itself, no double-tap and no long-press. Wheel and pinch belong to the viewer underneath, which is why the toolbar carries no gesture handlers at all.

## Rust: a controlled camera, and what the mirror leaves out

The mirror is a pure function of its props. `zoom` defaults to `1.0` (Vue marks it required; a Rust prop must be `Default`-constructible), the three guards default to `false`, and the three intents are `on_zoom_in` / `on_zoom_out` / `on_reset` of type `Option<EventHandler<MouseEvent>>`. The buttons are the mirrored `Button` at `variant: ghost, size: sm`, exactly as Vue renders `HButton` — the sheet's `.hk-zoom-btn.hk-btn` rule only matches when both class families land on one element, so hand-rolled button elements would lose the 24×24 sizing.

The deltas the source header documents:

- **No fit control.** The canonical source has exactly three intents (out / in / reset). There is no "fit" button and no ladder here: the zoom level belongs to the viewer that feeds `zoom`, and the only level maths in the component is the percentage label. The ±5% / ±15% ladders live in the minimap family, not here.
- **The glyphs are trusted static markup.** The mirror mounts lucide's path data through `dangerous_inner_html` on its own `display:contents` host (an `rsx!` `svg {}` child would be created in the HTML namespace and never paint). Each wrapper carries lucide's own `class="lucide lucide-{name}-icon lucide-{name}"` plus `aria-hidden="true"`, so the button's `aria-label` stays the accessible name in both forms.
- **The labels come from i18n keys.** The mirror reads `components.hk.zoomToolbar.*` where Vue hard-codes the English literals in its render function; the fallbacks are the same words, so the English DOM is identical and only a localized build differs.
- **`zoom` has a default.** Vue's `required` marker has no Rust equivalent on a `Default`-constructible props struct, so an omitted `zoom` renders `100%` instead of failing to build.

One consequence of that last point shows up in the snapshot itself: `zoom` is the only prop that differs between the two forms at the call site in a way that changes pixels **when it is omitted**, and the guards are what gate the buttons — so always pass all four explicitly and the two previews match.

Snapshots never run an event handler, so the Rust side of every example above is a still frame: the buttons carry their `disabled` attribute or the reset button is absent, and nothing can be pressed.

*Rust snapshot note:* the card shows the static HTML the mirror emits — attribute-for-attribute what Vue renders before interactivity, not a live widget.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**Emits**

| Event | Payload |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**Props** — `ZoomToolbar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## Accessibility

- Each button's accessible name is its `aria-label` — "Zoom out", "Zoom in", "Reset zoom" — and the glyphs are `aria-hidden` decoration. Nothing is announced from the glyph, so the labels are the whole contract.
- The percentage readout is a plain span with `user-select: none`. It is not a `role="status"` and it does not announce itself: a host that wants the new level spoken must announce it, because a silently changing readout is invisible to a screen reader.
- `disabled` removes a step button from the Tab order only for the duration of the limit — it is a native disabled button, so the browser handles focus loss; the reset button is never disabled, it is absent, which is the correct shape for "there is nothing to reset".
- The cluster is `position: absolute` and carries no role of its own: it is not a toolbar landmark, so it does not appear in the landmark list. Put it inside the viewer's own labelling when the viewer needs to be navigable as a group.
- Contrast: the readout uses the muted ink token on an 85%-opacity surface with a backdrop blur. Over a busy photograph the blur is what keeps it legible; a host that removes the backdrop filter (a browser without support) gets plain muted ink on a semi-transparent panel.

## Related components

- [ZoomControls](./zoom-controls.md) — the older zoom cluster, mirrored on both halves (`HkZoomControls` / `ZoomControls`), with its own signal and token family; prefer this component for new surfaces.
