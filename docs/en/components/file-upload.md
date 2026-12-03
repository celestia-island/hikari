---
title: File Upload (legacy)
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# File Upload (legacy)

`FileUpload` is a legacy Rust surface: a dashed drop box around a transparent native `<input type="file">`, with a large upload glyph, a line of copy and an optional list of the picked names. It is kept so existing Rust pages keep building — new code should reach for [HkFileField](./file-field.md), which has a Vue counterpart and the full field chrome.

- Reach for it only while migrating a Rust page that already draws this shape. On a new surface use [HkFileField](./file-field.md): a caption, a message line, a clear button and the same hidden native input, with behaviour that is documented on both sides.
- It has **no Vue counterpart**: no `HkFileUpload` exists in the Vue barrel, so there is no live TSX example on this page and no Vue half to compare the Rust component against.
- The affordance says "Click or drag file to upload", but only the click half is real today — see the drop note below.
- For a path string instead of a file, use [HkFilePickerField](./file-picker-field.md).

## Import

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The component is a plain function, `FileUpload(FileUploadProps { … })`, and every field may be omitted inside `rsx!`. It takes no `id`, no `label` and no message line — the copy inside the box is `upload_text`, and the only reporting channels are `on_files` and `on_error`.

## The box, the copy and the preview list

The box is `.hk-file-upload` (a 2px dashed border, 2rem of padding, centered content) inside a `.hk-file-upload-wrapper` that takes the full width; `class` and `style` are appended to that wrapper, not to the box. The content is an `Icon { MdiIcon::Upload }` at 32, the `upload_text` line, and — while `show_preview` is on and files have been recorded — one `.hk-file-upload-file` row per name.

`accept` is a plain string on the native input (empty by default, so no filter), `multiple` forwards to the input, and `max_size` (10 MB by default) is declared on the props but never read: nothing in the component compares a size. The names in the preview are exactly what the input's `change` value contained, split on commas.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

The card is a still frame, so the preview list is absent: the names are recorded by the change handler, and a snapshot never runs one. What the card does show is the tagline the copy produces.

## The status enum and the report channel

`FileUploadStatus` has five variants — `Idle` (the default), `Dragging`, `Uploading`, `Success`, `Error` — and each maps to a modifier class on the box (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Only one of them is ever reached by the component itself: a non-empty change sets `Success`. `Uploading`, `Error` and the asset's `on_error` are declared surface that no code path writes, so treat them as unreachable until something sets them.

`[D]` **The drop half is deliberately removed on this host.** The zone used to bind `dragover` / `dragleave` / `drop`, but the browser glue routes every `drag*` event through the generic channel, whose payload carries only the type string — the typed handlers never ran, and `DataTransfer.files`, the only source of dropped names, is not on that channel. Removing it was the call: a highlight that invites a drop it cannot honour advertises an affordance the component cannot satisfy, and the browser default (navigating to the dropped file) is at least honest. That is why `FileUploadStatus::Dragging` and the `.hk-file-upload-dragging` rule are unreachable, and why the default copy still says "Click or drag file to upload".

The report channel is one `ChangeEvent`: the value is split on commas, trimmed and filtered, then handed to `on_files` as `Vec<String>` in the same breath as the preview list is stored. A change with an empty value returns early — nothing is recorded, nothing is reported.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

With `show_preview: false` the box keeps only the glyph and the line, which is the shape to use when your own list lives outside the component.

## Interaction and the replacement

There is nothing interactive to demonstrate on this page — the component has **no** Vue half, and a Rust snapshot executes nothing, so a TSX fence here would have nothing to compile against. The behaviour to know is the `change` path: the operator presses the box (the transparent input fills it), the browser opens its picker, the change value arrives as a fake path, and the component reports those raw strings, not leaf names. `[D]` [HkFileField](./file-field.md) covers the same ground better: it recovers leaf names from the fake path (`picked_files_from_change_value`), it draws a caption and a message line, it offers a clear button and a selection summary, and it is mirrored in Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

The second box in the card is the replacement side by side — the same hidden native input under a documented field.

## Accessibility

- The native `<input type="file">` is the interactive element: it is absolutely positioned to cover the box at `opacity: 0`, so it is reachable by Tab, Enter and Space with the browser's own file-picker semantics. There is no `label` element, no caption and no `aria-label` in the markup — the visible copy is a `<p>` outside the input, and assistive technology gets no name from it.
- The area it covers is `pointer-events: none`, which keeps the click on the input; the glyph and the text are therefore not separate targets.
- The upload glyph is an `Icon` with no text alternative, and the preview rows are plain `div`s with no list semantics.
- The copy promises a drop the component does not handle, which is a wording problem as much as a behaviour one — pass your own `upload_text` if the promise matters.
- There is no error, hint or busy announcement: `on_error`, `Uploading` and `Error` are unreachable, and nothing writes `aria-live`.

## Related components

- [HkFileField](./file-field.md) — the replacement: mirrored, captioned, with a message line and a clear button.
- [HkFilePickerField](./file-picker-field.md) — when the value is a path rather than a file.
- [HkFileBrowserDialog](./file-browser-dialog.md) — when the file lives on a remote filesystem.
- [HkInput](./input.md) — the plain text field, when nothing is being uploaded.

<!-- api:start -->
## API

### Rust

**Props** — `FileUpload`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
