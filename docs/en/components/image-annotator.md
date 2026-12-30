---
title: ImageAnnotator
icon: brush
component:
  layer: layer3
  group: media-viewer
  order: 631
  vue: HkImageAnnotator
---

# ImageAnnotator

`HkImageAnnotator` is the editor half of the image-annotation pair. Mount it in [ImageViewer](./image-viewer.md)'s `overlay` slot with the slot's `{ width, height, zoom }` and a `v-model` of shapes: the viewer owns the camera, the annotator owns the marks. It draws in image pixels, so its shapes track the picture through pan, zoom and the armed glide.

- Shapes are `rect`, `ellipse` or `arrow`, in image-pixel coordinates. Their array order is the printed 1..N; a shape carries an optional `note` that this component preserves but does not display — the marker layer renders and edits notes.
- `tool` is host-driven (`select`, `rect`, `ellipse`, `arrow`); `select` moves shapes, resizes them from their handles and deselects on an empty press. The other tools draw a new shape on a drag.
- Screen-pixel references convert through `zoom`: `strokeWidth` is the screen width of a fresh stroke (stored per shape in image pixels), a draft shorter than four screen pixels is discarded, and handles stay ten screen pixels across zoom changes.
- While the canvas has focus: Delete/Backspace removes the selected shape, Escape cancels a draft or clears the selection, Ctrl/Cmd+Z undoes and Shift+Ctrl/Cmd+Z (or Ctrl+Y) redoes.
- A host owns the toolbar: drive `tool`, call the exposed `undo()`, `redo()`, `deleteSelected()`, `setSelectedColor(color)` and `clearSelection()`, and read the exposed `canUndo` / `canRedo` for disabled states.
- The colour picker is the host's to lay out and hikari's to feed: `ANNOTATION_COLOR_PRESETS` is the six-swatch palette (red / green / blue / yellow / black / white, led by `DEFAULT_ANNOTATION_COLOR`), `annotationColorSwatch(color)` renders one swatch for an icon-button group's `icon`, and `setSelectedColor` repaints the selected shape as one undo step — answering `false` when nothing is selected, so the host then only keeps the colour as the default for new strokes.
- Export with `exportAnnotatedImage(src, shapes, options)` (or the synchronous `renderAnnotatedImageCanvas(image, shapes, options)`): the original bitmap is drawn first, shapes follow in array order, numbers are drawn last at each shape's badge point. The original image is never modified — send the original and the annotated copy side by side. Pass `numberOffset` to start the badges at a running number when one send spans several images.
- `[D]` Vue-only: there is no Rust mirror for this component.

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## Composing with ImageViewer

The overlay slot hands the annotator its image-space frame; the host keeps the shape list and the tool.

```hikari tsx
import { ref } from "vue";
import {
  HkImageAnnotator,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageAnnotationTool,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const tool = ref<HkImageAnnotationTool>("rect");

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageAnnotator
            width={width}
            height={height}
            zoom={zoom}
            tool={tool.value}
            modelValue={shapes.value}
            onUpdate:modelValue={(next: HkImageAnnotationShape[]) => {
              shapes.value = next;
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

Under the `select` tool the empty picture is the viewer's own grab surface: the hit rect carries `data-hk-viewer-pan` (see [ImageViewer](./image-viewer.md)), so a drag on empty space pans the picture with the viewer's hand cursor (`grab` when zoomed, `grabbing` while panning) and still deselects on the press, while shapes and handles keep their own gestures. The drawing tools own the whole surface instead (a stroke never pans), and a `readonly` overlay offers no grab.

## Exporting the annotated image

The exporter uses the same geometry helpers as the live overlay, so screen and bitmap agree. Options cover the fallback colour and stroke width, the number badge radius and colours, and `crossOrigin` for remote sources.

```hikari tsx
import { ref } from "vue";
import { exportAnnotatedImage, type HkImageAnnotationShape } from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const annotatedUrl = ref("");

async function exportAnnotatedCopy() {
  const blob = await exportAnnotatedImage(src, shapes.value, { type: "image/png" });
  annotatedUrl.value = URL.createObjectURL(blob);
}

export default {
  setup() {
    return () => (
      <div>
        <button onClick={() => void exportAnnotatedCopy()}>Export annotated copy</button>
        {annotatedUrl.value && <img src={annotatedUrl.value} alt="Annotated copy" />}
      </div>
    );
  },
};
```

## Picking a colour

The palette, the swatch and the recolour all come from the library; the host wires them into an `HkIconButtonGroup` and names the swatches from hikari's own six keys.

```hikari tsx
import { ref } from "vue";
import {
  ANNOTATION_COLOR_PRESETS,
  annotationColorSwatch,
  HIconButtonGroup,
  useI18n,
} from "@celestia-island/hikari";

const color = ref<string>(ANNOTATION_COLOR_PRESETS[0]);
const annotator = ref<{ setSelectedColor: (color: string) => boolean } | null>(null);
const { t } = useI18n();

// The six names travel with every hikari bundle; the key order is the palette's.
const NAMES = ["red", "green", "blue", "yellow", "black", "white"];
const palette = ANNOTATION_COLOR_PRESETS.map((hex, index) => ({
  key: hex,
  label: t(`hikari::attachment.annotate.color.${NAMES[index]}`, hex),
  icon: annotationColorSwatch(hex),
}));

// A press recolours the selection when there is one; either way it becomes
// the colour of the next stroke.
function pick(next: string | string[]) {
  const hex = Array.isArray(next) ? next[0] : next;
  if (!hex) return;
  annotator.value?.setSelectedColor(hex);
  color.value = hex;
}

export default () => (
  <HIconButtonGroup mode="single" options={palette} modelValue={color.value} onUpdate:modelValue={pick} size="sm" />
);
```

A host that wants other colours passes its own list — the presets are a palette, not a constraint.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `tool` | `String as PropType<HkImageAnnotationTool>` | `"select"` | — |
| `color` | `String` | `DEFAULT_ANNOTATION_COLOR` | — |
| `strokeWidth` | `Number` | `DEFAULT_ANNOTATION_STROKE_WIDTH` | — |
| `readonly` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
