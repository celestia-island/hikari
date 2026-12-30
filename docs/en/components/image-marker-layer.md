---
title: ImageMarkerLayer
icon: message-square-dot
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkImageMarkerLayer
---

# ImageMarkerLayer

`HkImageMarkerLayer` is the danmaku half of image annotation: every shape that carries a `note` gets a marker at its badge point — the very point the exporter numbers — collapsed to a dot until the user hovers or taps it. The open marker shows the note in an [Popover](./popover.md): anchored beside the dot on a desktop viewport, rising as a bottom sheet on a phone, the note body in a height-capped scroll container. The `editor` slot is where a host mounts its own input; the layer owns only the open state and the `update` round trip.

- Markers are `<circle>` elements in image pixels inside the viewer's `overlay` slot; the dot stays a constant screen size through `zoom`. A shape without a note gets no marker — the note is the marker.
- A click, Enter or Space toggles the marker; hover opens it after a short delay when `openOnHover` (desktop default); Escape, the backdrop or an outside click close it. The open dot grows to 18 screen pixels (or keeps `dotSize` when the host makes it larger) and recolours.
- The popover title is the shape's printed number (array order), so the note reads against the same number the exported bitmap carries.
- The popover carries a content inset — `popoverPadding`, the shared container-padding step, `sm` (8px) by default — not the glass chrome's 4px menu inset: the `editor` slot is typically a bordered input box, and at 4px its corners collided with the panel's, while 12px read as a loose gap around it (user report 2026-12-30). A host retunes the step per instance.
- The note body scrolls inside `HkScrollContainer` (desktop: capped to `min(40vh, 14rem)`; the sheet form is capped by the popover's own max-height). Notes longer than `maxNoteLength` are truncated with an ellipsis.
- The `editor` slot receives `{ shape, note, commit, close }`: call `commit(text)` to emit `update(id, text)`; an empty note asks the host to clear it — the marker closes once the host writes the empty note back. The host owns the shapes array and applies the update.
- A marker whose shape disappears or loses its note closes by itself — also when that happens inside the hover delay; resizing the image (`width` / `height` change) closes the layer. A zoom change re-anchors the open popover to its dot's new position (the host sees no close/open pair for it).
- The popover's accessible name (and the phone sheet heading) is the printed number, or whatever `markerTitle(index, note)` returns — the layer carries no copy of its own. A dot's accessible name is the note's first line, excerpted to `ariaExcerptLength`.
- Mounted beside its sibling editor inside the same viewer overlay, the markers yield the pointer while the editor holds a selection (`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`), so a corner that carries both a dot and a handle stays draggable; the marker is clickable again once the selection clears. The `:has()` selector needs an evergreen engine (Chrome/Edge 105+, Firefox 121+, Safari 15.4+), the same floor hikari's other `:has()` sheets assume.
- The instance exposes `open(id)` (anchors to that shape's dot; a shape without a note is refused, as is a shape whose dot is not rendered yet — call it after the render), `close()` and `openId` for a host that drives the layer from its own toolbar.
- `[D]` Vue-only: there is no Rust mirror for this component.

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## Composing with the viewer

The overlay slot hands the layer its image-space frame; the host keeps the shape list and writes notes back.

```hikari tsx
import { ref } from "vue";
import {
  HkImageMarkerLayer,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([
  { id: "s1", kind: "rect", x: 120, y: 80, width: 300, height: 200, color: "#e11d48", strokeWidth: 3, note: "This total does not add up" },
]);

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageMarkerLayer
            width={width}
            height={height}
            zoom={zoom}
            shapes={shapes.value}
            onUpdate={(id: string, note: string) => {
              shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

## Editing the note in the host's input

The editor slot is unopinionated: a textarea and two buttons here, the conversation composer (voice included) in chest.

```hikari tsx
import { ref } from "vue";
import { HkButton, HkImageMarkerLayer, HkTextarea } from "@celestia-island/hikari";
import type { HkImageAnnotationShape } from "@celestia-island/hikari";

const shapes = ref<HkImageAnnotationShape[]>([]);
const draft = ref("");

export default {
  setup() {
    return () => (
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <HkImageMarkerLayer
          width={800}
          height={600}
          shapes={shapes.value}
          onUpdate={(id: string, note: string) => {
            shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
          }}
        >
          {{
            editor: ({ note, commit, close }: { note: string; commit: (next: string) => void; close: () => void }) => (
              <div>
                <HkTextarea modelValue={note} onUpdate:modelValue={(v: string) => (draft.value = v)} rows={3} />
                <HkButton size="sm" variant="primary" onClick={() => commit(draft.value)}>Save</HkButton>
                <HkButton size="sm" variant="ghost" onClick={close}>Cancel</HkButton>
              </div>
            ),
          }}
        </HkImageMarkerLayer>
      </div>
    );
  },
};
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `shapes` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `dotSize` | `Number` | `14` | — |
| `maxNoteLength` | `Number` | `2000` | — |
| `label` | `String` | `undefined` | — |
| `openOnHover` | `Boolean` | `true` | — |
| `markerTitle` | `Function as PropType<(index: number, note: string) => string>` | `undefined` | — |
| `ariaExcerptLength` | `Number` | `80` | — |
| `popoverPadding` | `String as PropType<HkPad>` | `"sm"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
