---
title: File Upload
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload` in Vue and `FileUpload` in Rust are the same component: a dashed box around a transparent native `<input type="file">`, with an upload glyph, one line of copy and an optional list of the picked names. The box is the hit area, the input underneath is the control, and the only behaviour either half has is the change path — a press opens the browser's picker and the reported names come back as the input's raw value, split on commas. Both halves take the same nine fields, and both deliberately do **not** handle a drop (see "Status, and the drop that was removed").

- When the box needs to behave like a field — a caption, a message line, a clear button, leaf names recovered from the picker's fake path — reach for [HkFileField](./file-field.md); it covers the same input with real field chrome on both halves.
- When the value is a path string rather than a file, use [HkFilePickerField](./file-picker-field.md).
- When the file lives on a remote filesystem, use [HkFileBrowserDialog](./file-browser-dialog.md).

## Import

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

The Rust form is a plain function, `FileUpload(FileUploadProps { … })`, and every field may be omitted inside `rsx!`. It takes no `id`, no `label` and no message line — the copy inside the box is `uploadText` / `upload_text`, and the only reporting channels are `onFiles` / `on_files` and the declared-but-unused `onError` / `on_error`. Vue's spelling is the camel form of the Rust fields: `maxSize`, `showPreview`, `uploadText`, `onFiles`, `onError`.

## The box, the wrapper and the copy

The box is `.hk-file-upload` (a 2px dashed border, 2rem of padding, centered content) inside a `.hk-file-upload-wrapper` that takes the full width. `class` and `style` land on that **wrapper**, not on the dashed box, so a host skin reaches the box through a descendant selector. Inside are the upload glyph, the `uploadText` line, and — while `showPreview` is on and names have been recorded — one `.hk-file-upload-file` row per name.

`accept` is a plain string passed straight to the native input (empty by default, which means no filter — there is no validation on either half), and `multiple` forwards to the input. `maxSize` (10 MB by default) is declared on both halves and **never compared**: nothing in either component measures a file, so a host that needs a limit checks it in its own `onFiles` handler.

The default copy is the crate's own English literal on both sides (`"Click or drag file to upload"`), not a catalogue key — so it is the caller's job to pass a translated `uploadText`, and the caller's judgement whether the sentence should promise a drag at all.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

The card is a still frame, so the preview list is absent: names are recorded by the change handler, and a snapshot never runs one.

## The change path and the preview list

The transparent input covers the box — absolutely positioned, `opacity: 0`, `cursor: pointer` — and the visible area underneath is `pointer-events: none`, so a press anywhere on the box lands on the input and opens the picker. When the value arrives, both halves do the same thing: split on commas, trim each part, drop the empties, store the list, report it through `onFiles` / `on_files`, and set the status to `Success`. An empty value returns early — nothing recorded, nothing reported.

The reported strings are exactly what the input's `value` contained: the browser's fake path (`C:\fakepath\\…` on some platforms, a directory-prefixed name on others), not leaf names. A host that needs names alone should parse them, which is what [HkFileField](./file-field.md) does for you.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

The Rust half is a snapshot, so the handler is declared and never called; the Vue half is live and the readout moves when a file is picked.

## Status, and the drop that was removed

`FileUploadStatus` has five variants — `Idle` (the default), `Dragging`, `Uploading`, `Success` and `Error` — and each maps to a modifier class on the box (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Only one is ever written by either component: a non-empty change sets `Success`. `Dragging`, `Uploading`, `Error` and `onError` / `on_error` are declared surface that **no code path writes** — and no prop exposes the status either: the flag is private on both halves, so a host cannot drive these states through the declared surface at all. The variants and the modifier classes stay for their stable shape. Treat them as unreachable until something else sets them.

The drop half is deliberately absent on both halves, and the reasoning is worth knowing because the copy still promises it. The box used to bind `dragover` / `dragleave` / `drop`, but the browser glue routes every `drag*` event through a generic channel whose payload carries only the type string: the typed handlers never ran, and `DataTransfer.files` — the only source of dropped names — is not on that channel at all. Restoring the highlight alone was rejected, because a zone that invites a drop it cannot honour advertises an affordance the component cannot satisfy, and accepting the drop would mean swallowing the browser's own default (navigating to the dropped file) to discard the user's file silently. Picking files still works: the input's `change` event is a typed channel.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

With `showPreview: false` the box keeps only the glyph and the line, which is the shape to use when the list lives outside the component.

## Accessibility

- The native `<input type="file">` is the interactive element: it covers the box at `opacity: 0`, so it is reachable by Tab, Enter and Space with the browser's own file-picker semantics.
- There is no `label` element, no caption and no `aria-label` in either half's markup. The visible copy is a `<p>` outside the input, so assistive technology gets **no name** for the control — pair the box with your own visible `<label for>` or an `aria-label`.
- The covered area is `pointer-events: none`, which keeps the press on the input; the glyph and the text are therefore not separate targets.
- The glyph is decorative: the Vue half marks it `aria-hidden="true"`, the Rust half passes the same class and size to `Icon` with no label. The preview rows are plain `div`s with no list semantics.
- The default copy promises a drop the component does not handle. That is a wording problem as much as a behaviour one: pass your own `uploadText` if the promise matters.
- There is no error, hint or busy announcement: `onError`, the `Uploading` and `Error` variants are unreachable, and nothing writes `aria-live`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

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

## Related components

- [HkFileField](./file-field.md) — the same input with a caption, a message line and a clear button.
- [HkFilePickerField](./file-picker-field.md) — when the value is a path rather than a file.
- [HkFileBrowserDialog](./file-browser-dialog.md) — when the file lives on a remote filesystem.
- [HkInput](./input.md) — the plain text field, when nothing is being uploaded.
