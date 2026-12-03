---
title: File Field
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field

`HkFileField` is the visible file-input field: a caption, a bordered box, a trigger that says what pressing it does (a file-plus glyph plus the placeholder or the current selection), a clear button once something is picked, the message line under the box, and in local mode its own hidden native `<input type="file">`. Hosts never render a bare file input again

- `modelValue` is a list of picked files, so the field is the same whether one entry is allowed or many (`multiple`). Each entry carries a `name`, and in remote mode a remote `path`; the Vue entry also carries the browser `File` when one was picked locally.
- The field names the selection, it does not transport it: Vue hands you `File` objects, FileUpload (legacy, see [File Upload (legacy)](./file-upload.md)) draws a dashed click/drop zone, and a path string the operator can also type belongs in [HkFilePickerField](./file-picker-field.md).
- For a folder tree on the remote filesystem, the field's remote mode mounts [HkFileBrowserDialog](./file-browser-dialog.md) itself.

## Import

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `FileField(FileFieldProps { … })`. Every prop may be omitted inside `rsx!`, and the omitted defaults match Vue's: no selection, `mode: FileFieldMode::Local`, `multiple: false`. The selection is controlled on both sides — Vue emits `update:modelValue`, the mirror calls `on_files` — and the trigger press is a separate channel, `on_pick` in Rust. `[D]` The header delta says it plainly: Vue opens its own picker (the native input's `click()`, or an internally mounted dialog), the mirror cannot, so a Rust trigger only reports the press and the host opens whatever picker it has.

## Local mode: the native picker and the selection summary

In `local` mode a press calls `click()` on the field's own `<input type="file">`, which the component keeps inside the box. The input is `tabindex="-1"` and `aria-hidden="true"`, so assistive technology and the Tab order never land on it; the visible trigger is the affordance. When the change arrives, Vue maps `input.files` onto entries (`name`, `size`, `file`), keeps the first one unless `multiple`, and resets the input's value so picking the same file twice fires again.

The trigger text is the placeholder while nothing is picked and a compact summary after: one name as it is, several as `first +N`. `accept` goes straight onto the native input — the browser's own filter, the component filters nothing.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

The Rust card is a still frame: nothing on it runs, and the trigger text is the plain text of the current props plus the sheet styling.

The empty-state field on the left is not a defect — a still frame has no change event to report. `[D]` In the mirror the native input's `change` reports the browser's fake path string, not a `File` list — `picked_files_from_change_value` recovers the leaf names (`C:\fakepath\a.csv` → `a.csv`, comma-joined entries are split) and drops the size and the path it cannot see. Vue reads `input.files` and keeps both.

## Remote paths, states and the message line

`mode="remote"` changes three things in Vue: the trigger gains `aria-haspopup="dialog"`, the placeholder switches to the remote copy, and a press opens [HkFileBrowserDialog](./file-browser-dialog.md) over your `adapter` seeded with `quickLinks`, `initialPath` and `dialogTitle`. The dialog's `confirm` becomes the field's new selection as `{ name, path, size }`, and an external clear (a form reset writing `[]`) closes the dialog too. A remote field with no `adapter` is deliberately inert — the press does nothing rather than opening a dialog that cannot list.

`disabled` dims the box, disables the trigger and the native input, and takes the clear button away. `error` turns the box red and replaces `hint` on the message line; an empty string for either renders no line at all. `required` appends `*` to the caption and exposes `required` on the control.

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## Interaction

The Vue card keeps the selection in a `ref` and answers both channels: a pick writes the entries back, and the clear button emits the empty list. The paragraph under the field is a plain read of the same ref, so the card shows that the controlled prop is really the only state — the component keeps none of its own.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

The Rust channel is the same shape: `on_files` receives the next selection (a native change, or the empty list from the clear button) and `on_pick` receives the press. A still frame never runs either, so a Rust host reads `model_value` as the truth and writes the callbacks back into its own state. Only one of the two may write: the mirror stores nothing, so a host that ignores the callback shows the stale selection forever.

Source defect worth knowing before you wire the trigger: the mirror's clear button is the shared `IconButton`, which renders its own `<button>`, and the `hk-file-clear` class is handed to that inner element. The clear affordance therefore arrives wrapped (`span.hk-icon-button-icon > .hk-file-clear`) instead of being the box's sibling button that Vue renders, so a `.hk-file-box > .hk-file-clear` rule of your own will not match it.

A second, smaller one: the present-state markers are written as bare attributes, so the markup reads `data-filled="data-filled"` rather than Vue's boolean `data-filled` — attribute-presence selectors still match, but rules written against an exact value will not.

## Accessibility

- The caption is a real `<label>` bound to the trigger: Vue generates the id with `useId()` when `id` is omitted, so `label` plus `for` work out of the box. `[D]` The mirror writes `for` only when you pass `id` — supply one whenever a caption and its trigger must be programmatically bound.
- The trigger is a `<button type="button">` named by its own text (the placeholder or the selection summary), so the visible copy is the accessible name. `aria-haspopup="dialog"` is emitted only in remote mode, where pressing really does open a dialog.
- The native input is not a second target: `tabindex="-1"` and `aria-hidden="true"` keep it out of the Tab order and out of the accessibility tree. Keyboard users reach the trigger and the clear button, both ordinary buttons.
- The clear button is an `HkIconButton` named by the i18n key `hikari::filePicker.fieldClear` ("Clear selection"); it is present only while something is picked and the field is enabled.
- `error` is visible text under the box, not a live region: pair it with your own `aria-describedby` if the announcement must survive a re-render, and keep `required` on the field so the requirement is announced.

## Related components

- [HkFilePickerField](./file-picker-field.md) — the path-string sibling: the same chrome around a typed path.
- [HkFileBrowserDialog](./file-browser-dialog.md) — the remote browser this field mounts in remote mode.
- [File Upload (legacy)](./file-upload.md) — the legacy Rust dashed drop zone; prefer this field in new code.
- [HkImagePreview](./image-preview.md) — when the picked file is an image that should preview in place.
- [HkInput](./input.md) — the plain text field with the same caption and message line.
- [HkSliderField](./slider-field.md) — the other boxed row in the fields family: a live slider instead of a file trigger.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**Props** — `FileField`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->

## Related components

- [HkSliderField](./slider-field.md) — a sibling page in the fields family with the same two-sided surface.
