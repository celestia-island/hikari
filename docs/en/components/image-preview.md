---
title: Image Preview
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview

`HkImagePreview` is the thumbnail tile with its three states built in: a shimmer-and-spinner placeholder while the image loads, the image itself once it does, and a broken-image panel with a Retry button when it fails. With `zoomable` (on by default) the tile is a button that opens the full-size view, and the whole tile carries the enlarge affordance only once the pixels are actually up.

- Reach for it wherever a thumbnail can fail — remote URLs, user uploads, theme wallpapers — so a broken image degrades to an honest panel instead of an empty box.
- For an image that is simply part of the layout (an avatar, a logo) use [HkImage](./image.md); for a full-window viewer over a gallery, use [HkImageLightbox](./image-lightbox.md).
- Vue bundles its own lightbox inside the tile; the Rust mirror reports the request instead — see the `[D]` notes below.

## Import

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `ImagePreview(ImagePreviewProps { … })`. Every prop may be omitted inside `rsx!`; `src` and `alt` default to empty strings here, because Rust props must be constructible without arguments (Vue declares `src` required).

`[D]` The states are controlled in Rust. Vue keeps `status` and the retry `attempt` in refs; tairitsu 0.5.22 has no per-instance component state, so the mirror takes `status: ImagePreviewStatus` as a prop, reports the image's own `load` / `error` events through `on_load` / `on_error`, and lets the host flip it.

## Loading, loaded and error

The initial state is `loading`: the `<img>` is mounted but marked `.is-pending` (faded), and the overlay shows the small spinner over the skeleton the sheet draws. On `load` the tile moves to `loaded` — the pending class drops and, with `zoomable` on, the tile becomes `role="button"` with `tabindex="0"`. On `error` the `<img>` is removed from the tree entirely, so a retry cannot be a replay of the broken element: the broken-image glyph, the localized "Couldn't load image" copy and a ghost Retry button replace it, and the `error` emit fires once per failure.

`ratio` is a CSS `aspect-ratio` value shaping the tile (`16 / 9` by default) and `objectFit` is `cover` (the default) or `contain`. A `src` change resets the state to `loading`; a `zoomable` false tile never becomes a button and never opens anything.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

The Rust card is painted from the props you pass: the first two are `Loaded` (the first is also a button, the second is not), the third is `Error` and shows the retry panel with no `<img>` at all. Nothing is fetched while rendering and no handler runs — which is exactly what makes the snapshot deterministic.

## Retry, and the reload channel

In Vue, Retry resets the state to `loading` and bumps an internal `attempt` counter; the `<img>` is keyed by `src` plus that counter, so it is destroyed and re-created, which makes the browser re-request the URL instead of replaying the cached miss. That detail matters: retrying after a transient network failure only works because the element is new.

`[D]` tairitsu has no keyed child diffing to force that re-creation, so the mirror takes `attempt` as a prop and appends a `hk-retry` query parameter to the URL — the same "actually fetch it again" intent, visible in the DOM. Opaque URLs (`data:`, `blob:`, a bare `#` fragment) cannot carry a query and are left untouched, so a data URL cannot be retried through this channel. `on_retry` reports the press; the host bumps `attempt` and sets `status` back to `loading`.

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

The second tile shows the error panel, and the URL it *would* request is the `src` plus `&hk-retry=2` — the error state hides the `<img>`, so the parameter is only visible once the host flips `status` back. `ratio` is passed as a raw CSS value, and an empty one omits the style attribute entirely (Vue renders no declaration for `aspect-ratio: ""`).

## Interaction

Clicking a loaded, zoomable tile opens Vue's bundled lightbox and emits `open`; Enter and Space do the same from the keyboard, and both call `preventDefault` first. The card below keeps the zoom state in the parent so the emit is visible: the tile itself only asks.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` The Rust tile does not mount a lightbox: a mirror cannot own the `lightboxOpen` state that Vue keeps beside the tile. Both guarded paths (click and Enter/Space, each gated on `zoomable && status == Loaded`) report through `on_open`, and your host mounts [HkImageLightbox](./image-lightbox.md) with its own `open`. The tile's own chrome — cursor, `role`, `tabindex`, `aria-label`, focus ring — is unchanged.

## Accessibility

- The tile only becomes a button once it can actually be enlarged: `role="button"`, `tabindex="0"` and the accessible name from the i18n key `hikari::imagePreview.enlarge` ("View larger") are present in the `loaded` state with `zoomable` on, and absent otherwise. The Rust mirror emits them from the same guard, so a `zoomable: false` tile leaves no role, no tab stop and no name behind.
- Enter and Space are handled explicitly on the tile and both `preventDefault` before opening, so the browser does not also scroll on Space.
- `alt` is the image's text alternative and is required to be meaningful — the tile's name is the "View larger" label, but the `<img>` inside still carries `alt` for assistive technology. An empty `alt` makes the image decorative and leaves only the button name.
- The state changes are visible, not spoken: the spinner and the error panel carry no `aria-live`, so a failed load is only announced if the user is already exploring the tile. Announce failures yourself (a toast or a status line) when they matter.
- Retry is a real button inside the tile — reachable by Tab once the tile shows the error state, at which point the tile itself is no longer a button.

## Related components

- [HkImage](./image.md) — the plain image element, when there is no loading or error chrome to own.
- [HkImageLightbox](./image-lightbox.md) — the full-size viewer the Rust tile hands its `on_open` to.
- [HkFileField](./file-field.md) — the field that picks the file an image preview then shows.
- [HkSkeleton](./skeleton.md) — the placeholder primitive behind the loading state.
- [HkSpinner](./spinner.md) — the small indicator the loading overlay draws.
- [HkSliderField](./slider-field.md) — the fields family's live row, when the preview sits next to an editable value.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**Props** — `ImagePreview`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md) — a sibling page in the fields family with the same two-sided surface.
- [HkFileBrowserDialog](./file-browser-dialog.md) — a sibling page in the fields family with the same two-sided surface.

