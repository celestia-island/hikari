---
title: ImageLightbox
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox

`HkImageLightbox` is the immersive fullscreen viewer for one image — the surface behind a thumbnail's click-to-enlarge. It is a "special modal" built entirely from standard parts: the [Modal](./modal.md) frame, opened with `closable: false`, hosting an image viewer plus a floating close chip over a stage that fills the window.

- Reach for it when the user asked to see the picture itself: zoom past the layout, pan around a screenshot. For a picture that is generic to the whole app rather than to one item, [Modal](./modal.md) is the more explicit host — it says why the picture is there.
- The viewer inside owns the camera; this page only covers the frame, its chrome and its dismissal contract.
- The Rust `ImageLightbox` is the same frame in component form, rendering **in place** — a snapshot paints the open state statically, and the camera is a controlled `viewer` props struct rather than internal state.

## Import

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

The Rust form is a plain function, `ImageLightbox(ImageLightboxProps { … })`. Inside `rsx!` every prop may be omitted; `open` defaults to `false` and a closed lightbox renders nothing at all.

## Open state and the two dismissal paths

`modelValue` is the only state on Vue (`open` in Rust). The ✕ chip emits `update:modelValue` with `false`; nothing else does. Unlike [Modal](./modal.md) the frame is opened `closable={false}`, so the mask and the frame's own Escape handler are inert — a stray tap on the dark area around the picture will not throw the viewer away.

Vue pairs that with a `window`-level `keydown` listener installed for as long as `modelValue` is true and removed on close and on unmount. It reads `event.defaultPrevented` before acting, so a nested control that already consumed Escape keeps it — the same precedence rule [Modal](./modal.md) documents.

**[D]** The Rust form has no page-global listener at all: the platform layer exposes element-scoped listeners only, and there is no unmount hook to retract a window-level one. `on_close` therefore carries the ✕ alone, and a Rust host closes on Escape from its own surface.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

Both cards paint the open frame statically: a snapshot never runs the close path, so the ✕ chip only paints there. In the TSX card nothing answers the press while the snapshot renders — wire `onUpdate:modelValue` to a `ref` (see the interaction example) and the chip and Escape both close it.

## The frame: width, immersive layout and the close chip

The frame is [Modal](./modal.md) with `contentClass="hk-image-lightbox"` (Rust: `content_class`), `width="min(96vw, 80rem)"`, no title row and `surfaceTitle` set to the localized "Image viewer" — a header-less surface still needs an accessible name. The sheet flattens the modal's body chain into pure flex so the stage fills the window, and the stage class `hk-image-lightbox-stage` hosts the viewer and the close chip.

The chip carries two class sets at once: the shared `.hk-window-close` chrome and the lightbox's own placement/ink class `hk-image-lightbox-close`. Its ink comes from [IconButton](./icon-button.md) (32px, ghost); the glyph is `close` at 16px. There is no ✕ in an (absent) header, because the modal is not closable.

**[D]** The Rust form takes no `class` seam: the immersive chrome class has to ride the modal frame and Vue hard-codes that too, so restyling goes through the sheet's own variables or through the nested `viewer` props, never through a host class.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

The frame is identical in both cards — a fullscreen dark stage with the picture fitted and the close chip floating near the top inline-end corner. What the camera does inside it is the next section.

## The viewer under the frame, and who owns the camera

Vue hard-codes `<HImageViewer src alt />` and lets the viewer own its camera: zoom, pan and load state live inside it. The Rust mirror cannot do that — a component in this release has no per-instance state — so `ImageViewerProps` travels as a **controlled prop**. `ImageLightboxProps.viewer` carries the camera (`scale`, offsets, drag flag), the load flags and the gesture pass-throughs; the lightbox mounts the viewer with its own `src` / `alt` injected on top, so the lightbox stays the single image source even if the nested struct still holds a stale path.

That also means the mirror cannot reload the image by itself: `viewer.loading` defaults to `true` (Vue's pre-load state), and a host that wants the spinner gone writes `viewer: ImageViewerProps { loading: false, ..Default::default() }`. A snapshot shows whichever state the props describe — the first card above is pre-load, the one below is a loaded, zoomed picture.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

The TSX card opens a real viewer (press "Open viewer", then the ✕ or Escape closes it); its viewer loads the image itself and owns the zoom. The Rust card declares the same frame in its loaded state and leaves the camera at the resting fit — the viewer's own prop surface (camera, offsets, load flags) is documented in `packages/components/src/display/image_viewer.rs`.

## Interaction

The interactive example keeps the open flag in a `ref`; `update:modelValue` is the only channel out of the component, so the host always decides whether the picture is on screen. The Rust side of this card is the declarative shape above: a snapshot runs no handler.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Props** — `ImageLightbox`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## Accessibility

- The frame is `role="dialog"` with `aria-modal="true"` and its `aria-label` is the localized "Image viewer" (`surfaceTitle` in Vue, the same string in Rust) — a lightbox has no visible title, so that label is the only name.
- The close chip is a real button with `aria-label` "Close" (localized). It is the only keyboard-reachable verb inside the frame; [IconButton](./icon-button.md) gives it the focus ring.
- The mask is inert by construction: with `closable={false}` it is not a dismissal path, so a pointer tap around the picture is a no-op for keyboard and pointer users alike.
- Tab focus moves into the frame on open and returns to the opener on close — that is the [Modal](./modal.md) focus trap, not this component's own code. In Rust there is no trap and no focus management: the host places focus and restores it.
- `alt` is required on Vue and defaults to `""` in Rust. Pass the sentence a sighted reader would take from the picture; an empty `alt` is only right for a purely decorative image — and a lightbox opened directly from a thumbnail normally has the thumbnail's own alt text to reuse.

## Related components

- [Modal](./modal.md) — the frame this surface is built on, with the focus trap and the z-band.
- [Image](./image.md) — the inline picture, and the entry point for the viewer's own props.
- [IconButton](./icon-button.md) — the close chip's chrome and ink.
- [Drawer](./drawer.md) — the edge-docked alternative when the viewer should not cover the page.
