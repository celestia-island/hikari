---
title: MarkdownEditor (Rust)
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor (Rust)

`MarkdownEditor` is a Rust-crate-native component (the pre-mirror original): the Rust crate's older markdown editor — a bordered container with an optional toolbar, a mode switch (Edit / Preview / Split) and a simplified renderer. It keeps existing Rust pages building, and it belongs to the markdown-editor composite only by name.

It is **not** a mirror of [MarkdownEditor](./markdown-editor.md). The Vue `HkMarkdownEditor` is a different component with a different anatomy: a two-pane editor whose toolbar actions are pure transforms of the current selection, a live preview through [MarkdownRenderer](./markdown-renderer.md), a three-way view control, and an image-drop report channel. Nothing in this file is shared with it.

### When to use it

- Reach for it while migrating a Rust page that already renders this shape; for new work use the Vue [MarkdownEditor](./markdown-editor.md).
- There is no Vue side: `packages/vue/src/index.ts` exports no `MarkdownEditor`, only `HkMarkdownEditor`.
- The Rust-only sibling with a similar shell is [RichTextEditor](./rich-text-editor.md), which has even less behaviour.

## Import

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

The component sits in `hikari_components::production` and is re-exported at the crate root, so the ordinary two lines are enough — this is the rare theme-family page with no scoping problem. Each is a plain function taking its props directly: `MarkdownEditor(MarkdownEditorProps { … })`. Every field has a default, so inside `rsx!` every prop may be omitted; a host that builds `MarkdownEditorProps` by hand should import it from `hikari_components::production` as the crate's own tests do.

`mode` and `size` have no `#[default(...)]` attribute in the props declaration, so the `#[define_props]` macro fills them from the enum's own `Default` — `Edit` and `Medium` — exactly like the fields that do carry an attribute. Every field of the struct therefore has a default and `MarkdownEditorProps::default()` is always valid.

## The toolbar and the simplified renderer

With `toolbar: true` (the default) the component renders a row of nine format buttons plus a divider and three mode buttons. The format buttons are Bold, Italic, Heading, Code Block, Link, Image, List, Numbered List and Quote; the mode buttons are Edit, Preview and Split, and the active one carries an extra class.

`[D]` Every format button wraps the **whole current value**, not the current selection: pressing Bold on `abc` yields `**abc**`, Link yields `[abc](url)`, Code Block wraps the entire text in a fenced block. The Vue editor's selection semantics do not apply here, and this is a defect against the family standard rather than a design choice — the buttons read like selection actions and behave like whole-document ones.

The preview is `render_markdown_simple`, a string-replacement pass, not a markdown parser: it escapes `<`, `>` and `&`, turns `\n# ` into headings, does `**` / `*` / `` ` `` into `<strong>` / `<em>` / `<code>` with a blind replacement, and finally turns every newline into `<br>`. The escaping runs first and the replacements after, so the emitted tags survive, but the result is unbalanced markup for any realistic document — a single `**` produces an orphan `<strong>`. Treat the preview as illustrative only.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## Modes, sizing and the height override

`mode` is the initial mode, not a live binding: the component copies it into internal state on mount, and the toolbar's mode buttons mutate that internal state. A host that re-renders with a different `mode` will not move the editor — this is the Rust-side controlled/uncontrolled mismatch worth knowing before wiring it.

`size` writes one of three classes with a minimum height — `150px`, `250px` or `400px` — and `height` prepends a raw `height: …;` declaration to the root's inline style, which wins over the minimum. `class` is appended after the container class and is the escape hatch for a host that wants its own sizing.

The container is a flex column: the toolbar keeps its natural height and the content region takes `flex: 1`, so the root is meant to be bounded by the host. Left unbounded it grows to the content's height.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## Content, change reporting and what has no counterpart

`value` seeds the content signal; `on_change` fires with the **whole field value** after each input, never the fragment the keystroke inserted — so a host that wants a diff has to keep the previous value itself. Editing happens in a plain textarea, which means the browser's undo stack, caret and scroll behaviour are the browser's, unlike the Vue editor's toolbar-driven selection restore.

`placeholder` goes to the textarea. There is no `disabled`, no read-only mode, no image-drop channel, no view control separate from the mode buttons, and no link to the renderer used by the rest of the family. `line_numbers` is declared on the props but **no code path reads it** — setting it changes nothing.

`[D]` The whole surface is one-way: the Rust crate renders markup and reports through `on_change`; there is no mechanism for the host to move the editor's internal mode or content after mount beyond re-mounting it.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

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

- The mode buttons are plain `<button>`s with visible text ("Edit", "Preview", "Split"), so they are named by their label; the active mode is conveyed by a class only, with **no `aria-pressed`** — a screen-reader user cannot tell which mode is current.
- The nine format buttons are unlabelled `<button>`s whose only name is a native `title` ("Bold", "Italic", "Heading", "Code Block", "Link", "Image", "List", "Numbered List", "Quote"); three of them show a text glyph (`H`, `Link`, `"`) and six show an icon. The `title` is the accessible name in practice, and it is the browser's tooltip too.
- The textarea carries a `placeholder` but **no accessible name** — no label, no `aria-label` — so a host that needs one has to wrap the component or supply its own text.
- The preview region is a plain `div` with `dangerous_inner_html`: its headings and emphasis reach the accessibility tree as markup, but there is no region role, no name and no live announcement when the content changes.
- Focus is not managed: mode switches and toolbar presses re-render the subtree without moving focus, so a keyboard user stays where the browser leaves them rather than being taken to the textarea.

## Related components

- [MarkdownEditor](./markdown-editor.md) — the Vue two-pane editor this component shares a name with; prefer it for new work.
