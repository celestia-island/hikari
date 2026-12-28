---
title: Attachment Strip
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# Attachment Strip

`HkAttachmentStrip` is the composer attachment row as a presentational part: media tiles for images and videos, compact chips for everything else, an upload-progress overlay, and a centered scrim action row (preview eye plus remove X) that reveals on hover, keyboard focus, or the click pin.

The host owns every item and the upload itself. The strip renders the list it is handed and asks for two things through events: `preview` reports the eye press (only while the item is ready) and `remove` reports the X press (always). It does not upload, mutate, or delete anything.

- Reach for it wherever a composer accepts files and the upload state lives in the host -- chat, mail, a report form -- so the tile row, progress and actions stay one standard part instead of a hand-drawn row per product.
- For a single durable image with load and error states, use [HkImagePreview](./image-preview.md); for the full-window viewer a preview opens into, use [HkImageViewer](./image-viewer.md).
- For the controls themselves, this part rides [HkIconButton](./icon-button.md) for the action pair and [HkProgressRing](./progress-ring.md) for the upload progress.

## Import

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `AttachmentStrip(AttachmentStripProps { ... })`. Every prop may be omitted inside `rsx!`; `items` defaults to the empty strip, so a host can render it with nothing configured.

## Getting started

Feed the list from host state. The eye only reports; the host decides what "preview" means. The X reports the id, and a host that wants a delete filters its own list.

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

The row renders media tiles first, then file chips, whatever order the list arrives in. That keeps the artwork row stable while files fill in behind it.

## Media tiles and file chips

An item rides a media tile when its `mediaType` starts with `image/` or `video/` AND it carries a `preview` URL. Everything else -- including a media MIME type with no preview yet -- rides the compact file chip.

- The media tile is a 72 by 48 pixel frame with a rounded border and clipped overflow. Images render as `<img>`; videos render as `<video muted playsinline preload="metadata">` under a centered 25% black dim carrying a 16px Play glyph.
- The file chip is an inline row: the name (ellipsized at 140px) plus the formatted size in mono. Its 24px minimum height is what the 16px icon rung needs for its focus ring.
- Sizes come from the shared `formatBytes` helper, so a chip reads `1.5 KiB`, `2.5 MiB`, `3.0 GiB` exactly like the rest of the chat kit.

## Progress and readiness

`progress` is 0 to 100; absent or 100 means ready. While an item is uploading:

- a media tile covers the artwork with a 30% black overlay and a centered 20px progress ring (stroke 2),
- a file chip shows the 14px inline ring before the name,
- the eye is disabled and never emits `preview`;
- the remove X stays live and keeps emitting `remove`.

Readiness is a plain threshold, not a status machine: `(item.progress ?? 100) >= 100`. A host that wants an error state should paint its own error affordance and keep the row presentation out of it.

## The action row

Every tile carries one actions row: a full-tile overlay (`position: absolute` plus `inset: 0`) painted in a 55% black scrim, centering its buttons on both axes with a half-rem gap. The pair is always the same:

1. the preview eye (ghost icon button), then
2. the remove X (ghost icon button).

The rung comes from the hikari ladder, never from the seat: 24 on the 48px media tile and 16 on the file chip. The seat sheet overrides INK AND WASH ONLY (`--hi-icon-button-icon-color`, `--hi-icon-button-icon-color-active`, `--hi-icon-button-bg-hover`, `--hi-icon-button-bg-active`) because the row is a dark scrim. The box, glyph and focus ring stay the icon button own, so the standard control never resizes inside a tile.

## Reveal and pinning

At rest the row is `opacity: 0` with `pointer-events: none`. It becomes visible and interactive on any of:

- tile hover (pointer devices),
- `:focus-within` (keyboard focus reaches the remove button even while the row is transparent),
- the `.is-revealed` click pin (touch devices have no hover).

A click on a tile pins it open; a second click unpins it; clicking another tile switches the pin. A click anywhere outside the component clears it, and removing the pinned item also clears it. A click that lands on the actions row itself must not bounce into the pin -- a disabled button is `pointer-events: none`, so its tap targets the row, and the tile handler ignores anything inside `.hk-attachment-strip-actions`.

## The Rust mirror

`AttachmentStrip` is the static mirror: the same tiles, the same media-first order, the same action pair and the same progress overlays, with no upload and no state. It renders the resting snapshot by default; pass `force_revealed` to render every tile with `.is-revealed` (the revealed snapshot) for docs, screenshots and touch-only surfaces.

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

Deltas vs Vue (documented, not accidental):

- `[D]` NO TILE PIN OR HOVER STATE MACHINE. Vue owns `revealedId`, the document click listener and the click/outside-click choreography, and lets CSS reveal the row on hover and focus. The mirror has no per-instance component state, so it renders resting or `force_revealed`; a host that wants the interactive row drives its own state.
- `[D]` THE EYE GLYPH IS INNER MARKUP. hikari-icons has no Eye member; the mirror mounts the same lucide eye markup through `dangerous_inner_html` inside the icon button slot (the HkPasswordSurface precedent).
- `[D]` FILE SIZES follow the Vue `formatBytes` strings; Rust formatting rounds decimal ties half-to-even where JavaScript `toFixed` rounds away from zero (the same text in all non-tie inputs).
- `[D]` NO MEDIA ELEMENT DRIVING. The mirror writes the `<img>` and `<video>` markup and never subscribes to load or metadata events -- the host owns the sources and the upload.

## Accessibility

- Both buttons carry localized names: `hikari::attachmentStrip.preview` ("Preview") and `hikari::attachmentStrip.remove` ("Remove"). The eye is a real `disabled` button while uploading, so assistive technology reports it unavailable; the remove button stays enabled.
- Keyboard users reach the pair through `:focus-within`, which reveals the row without a hover. The buttons keep the standard icon button focus ring.
- The image alternative text is the item name. The video frame is decorative preview chrome: the action pair carries the names, and the host owns any visible duration or status copy.
- The progress rings are `role="progressbar"` with an `aria-valuenow` from `HkProgressRing`, so an uploading item announces its percentage instead of being a silent dim.

## Related components

- [HkImagePreview](./image-preview.md) -- the single durable image tile with loading and error states.
- [HkImageViewer](./image-viewer.md) -- the full-window surface a preview can open into.
- [HkIconButton](./icon-button.md) -- the standard icon button the action pair rides.
- [HkProgressRing](./progress-ring.md) -- the ring behind the upload progress overlay.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**Props** — `AttachmentStrip`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
