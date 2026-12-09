---
title: File Picker Field
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# File Picker Field

`HkFilePickerField` is the path-valued sibling of [HkFileField](./file-field.md): a folder badge, an editable text input, and a Browse button pinned to the right edge inside one bordered box, with a caption above and a message line below. Where the file field hands back entries, this one holds a **path string** the operator can also type by hand.

- Use it when the value is a location, not a payload: a workspace root, an export directory, a config file path.
- The field never opens a picker itself on the Vue side — it asks your backend to. Three backends are addressable through `backend`: `hook` (the host resolves a path), `remote` (the bundled [HkFileBrowserDialog](./file-browser-dialog.md) over an adapter) and `native` (the browser's FS Access pickers). `auto`, the default, resolves hook → remote → native from whichever props are present.
- For an actual file selection with file objects, use [HkFileField](./file-field.md); for the dialog on its own, use [HkFileBrowserDialog](./file-browser-dialog.md).

## Import

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `FilePickerField(FilePickerFieldProps { … })`. Every prop may be omitted inside `rsx!`. `[D]` The mirror collapses the three backends into one request channel: `backend` is not mirrored at all, because each backend needs something this host cannot do (await a host promise, mount an async adapter, call the FS Access API). What is left is the same DOM — a press that asks the host to open whichever picker it has — and `directory` survives because it still picks the placeholder copy and tells the host what kind of target it wants.

## Directory targets and the typed path

`directory` defaults to `true`, and it decides two things: the placeholder copy ("Choose a folder…" versus "Choose a file…"), and, in Vue's remote backend, the dialog's `pickDirectory`. The input itself is free text with `spellcheck="false"`; every keystroke emits the whole value. `mono` defaults to `true` and only publishes a marker on the box (`.hk-file-picker-box[data-mono]`), which the shared sheet uses for the monospace face — paths are code, so it is on unless you turn it off.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

The Rust card is a still frame: both inputs show their `model_value`, the folder copy is on the first one, and the custom placeholder on the second wins over the copy. Note the Browse buttons: the mirror disables one whenever no `on_browse` handler is wired, and neither field in this fence wires one, so both render disabled there. That is the documented gate — the button arms once the host has something to open.

## Backends, the Browse gate and the dialog

In Vue the browse press runs the resolved backend: `hook` awaits your `pick()` and writes the resolved string back if it is truthy; `remote` opens [HkFileBrowserDialog](./file-browser-dialog.md) and writes the confirmed entry's `path`; `native` calls `showDirectoryPicker` / `showOpenFilePicker` and can only read the handle's leaf name — fine for a relative target, useless for an absolute one, which is why installers use the hook. A dismissed native picker is swallowed silently.

The Browse button is disabled while the field is disabled **or** the resolved backend cannot run (`canBrowse`): the hook without `pick`, the remote backend without `adapter`. The mirror keeps exactly that gate with `on_browse` standing in for "has a backend".

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

The first Rust field is the only one whose Browse button renders armed — it is the only one with `on_browse`. The other two are disabled for the two different reasons the gate has: a missing channel and a disabled field.

## Interaction

Typing and browsing both end in the same prop. The Vue card keeps the path in a `ref`; the `pick` hook below stands in for a real host dialog, so pressing Browse writes a path straight into the field without any dialog of the component's own.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

The Rust channel is the same two writes: `oninput` carries the field's whole text, `on_browse` reports the press, and the host opens its picker and writes the answer back through `model_value`. Nothing inside the mirror holds a path.

## Accessibility

- The caption is a real `<label>` pointing at the input: Vue generates the id with `useId()` when `id` is omitted. `[D]` The mirror writes `for` only when you pass `id`, so pass one whenever the caption must be programmatically bound.
- The folder badge is `aria-hidden="true"` decoration — it repeats what the caption and the placeholder already say, and the field's name still comes from the label.
- The Browse button is the crate's standard button (ghost, small) rendering the i18n copy `hikari::filePicker.browse` ("Browse…"), so it is a keyboard-reachable control in the Tab order right after the input; its disabled state tells a screen-reader user that no picker is available.
- `error` and `hint` share one paragraph class; the error variant is the one that carries `data-error`. Neither is a live region — wire your own `aria-describedby` if the message must be announced on change.
- The input keeps `spellcheck="false"`, which stops browsers from red-underlining paths that are not words.

## Related components

- [HkFileField](./file-field.md) — the entry-valued sibling: file objects instead of a path string.
- [HkFileBrowserDialog](./file-browser-dialog.md) — the remote browsing surface the `remote` backend mounts.
- [File Upload](./file-upload.md) — the bare dashed picker box around a native file input, on both halves.
- [HkInput](./input.md) — the plain text field when no badge or Browse button is needed.
- [HkSliderField](./slider-field.md) — the boxed row with a live control inside, for a value that is a number rather than a path.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Props** — `FilePickerField`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — a sibling page in the fields family with the same two-sided surface.
