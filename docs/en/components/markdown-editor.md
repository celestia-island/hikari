---
title: MarkdownEditor
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor

`HkMarkdownEditor` is the family's standard two-pane markdown editor. On the left is a textarea; above it a toolbar whose every action is a pure string transform over the current selection; on the right the live rendering of that source through [MarkdownRenderer](./markdown-renderer.md). A segmented control at the right end of the toolbar picks which panes show — source alone, both, or rendering alone.

The editor deliberately owns no document model, no persistence and no upload path. Image drops and pastes are *reported* (one `imageDrop` event per file) and never embedded or uploaded: the host owns the upload and inserts its own marker.

This is a **composite**. Its four children each have a page:

- [MarkdownRenderer](./markdown-renderer.md) — the renderer that paints the preview pane.
- [MermaidDiagram](./mermaid-diagram.md) — the diagram surface a ` ```mermaid ` fence becomes, when the host registered an engine.
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — the older Rust-only editor with the same name and no shared code.
- [RichTextEditor](./rich-text-editor.md) — the Rust-only toolbar shell, a different component with no Vue side.

### When to use it

- Reach for it when the user writes markdown and wants to see the result without leaving the field; a template editor, a message composer, a report body.
- A read-only rendering is [MarkdownRenderer](./markdown-renderer.md) alone — this component is the editing half.
- The three-pane behaviour is not a mode the user picks in the data model: `view` is a prop and the control emits `update:view`, so the host decides whether the choice is remembered.

## Import

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

Both sides pass plain props. `[D]` The two names describe **different components**, not two spellings of one: the Vue export is `HkMarkdownEditor` (and it is the composite main page), while the crate-root `MarkdownEditor` is the older Rust-crate-native editor (the pre-mirror original) documented as [MarkdownEditor (Rust)](./markdown-editor-rust.md). There is no Rust mirror of `HkMarkdownEditor`; the Rust bus in this page's examples is that original, and every difference is marked below.

The two pure helpers this module exports — `applyWrap` and `applyLinePrefix` — are usable on their own by a host that wants the same selection semantics in its own toolbar.

## The two panes and the three views

`view` is one of `"text"`, `"both"` (the default) or `"preview"`. The source pane stays **mounted** and merely hides in preview view, because unmounting the textarea would throw away its undo history, caret and scroll position on every round trip; the preview pane is stateless and mounts only while it shows.

Geometry is a contract here: the root is `overflow: hidden` and every pane wrapper is a `min-height: 0` flex item. A host that bounds the root — a `flex: 1` + `min-height: 0` chain, or an explicit height — gets two panes that scroll inside themselves under the house overlay rail, so a long rendering never grows the editor past its host. A host that leaves the root content-sized gets a 12 rem floor and the editor may grow with the rendering.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## The toolbar and the pure selection transforms

Every formatting action is a pure function of `(source, selectionStart, selectionEnd)` returning the rewritten source plus the selection to restore: `applyWrap` for bold `**`, italic `*`, strikethrough `~~` and inline code, `applyLinePrefix` for bullet, ordered, heading and quote lines. An ordered list numbers its lines from 1 upward. The **link** action is the one wrap that moves the caret out of the wrapped text: the selection becomes the link text and the caret always parks in the empty URL slot.

The action is disabled while the source pane is hidden, since a formatting action with no visible selection would read as a no-op. After an action the textarea takes focus and the restored selection, one patch later, so the next keystroke lands where the user expects.

`[D]` The Rust-side toolbar (the pre-mirror original's) is a different animal: its actions wrap the **whole current value** rather than the selection — pressing bold on `abc` produces `**abc**`, not a pair of markers around a highlighted run — and it has no link/URL caret rule. The Vue toolbar's selection semantics are the family standard; the original's is preserved as-is.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## View control, images and the disabled state

The view control is the family's single-choice pill strip: the picker shows one of three pills and a press replaces the selection, emitting `update:view`. Submitting a stale binding (the retired `view="split"`) fails the prop validator in development rather than silently rendering no active pill.

`imageDrop` (default on) reports drag-dropped and pasted image files through one `imageDrop` event per file. The component never embeds or uploads: it claims image payloads only, lets everything else fall through to the browser default, and marks the source pane while a drag is over it. The host listens, uploads, and inserts its own marker.

`disabled` propagates to the textarea, the formatting actions and the view pills together, so the whole editor reads as inert rather than as a field with a live toolbar. `placeholder` goes to the textarea, and the textarea carries its own accessible name rather than relying on the placeholder.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

### Rust

**Props** — `MarkdownEditor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Accessibility

- The textarea carries an explicit accessible name ("Message body"), a real `<label>`-less naming that still works for a screen reader, and `placeholder` is advisory only.
- The preview pane is a `role="region"` named "Preview", so a screen-reader user can jump into the rendered result rather than tabbing through it as loose text.
- The formatting actions are icon buttons with accessible names ("Bold", "Italic", "Strikethrough", "Inline code", "Link", "Heading", "Bullet list", "Ordered list", "Quote"); their icon is `aria-hidden`, so the name is the only announcement.
- The view pills are `role="group"` pills with `aria-pressed`; the active pill is the only pressed one, so the current view is stated rather than implied by position.
- Disabling is collective: the textarea is natively `disabled` and the buttons and pills carry the disabled attribute, so nothing in the toolbar stays reachable while the field is inert.
- The drop highlight is an attribute, not a colour-only cue, and a dropped image produces a host-level event with no change to the editor's own DOM — so there is no silent state change a sighted user would see and a screen-reader user would miss.
- `[D]` The Rust crate-native editor renders unlabelled `<button>`s whose `title` is the only name ("Bold", "Italic", …), and its mode buttons ("Edit", "Preview", "Split") have no `aria-pressed`; its textarea has a placeholder but no accessible name. A Rust-only host has to supply names itself.

## Related components

- [MarkdownRenderer](./markdown-renderer.md) — the preview renderer this editor mounts, and the component to use when the content is read-only.
