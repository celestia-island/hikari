---
title: RichTextEditor
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor

`RichTextEditor` is a Rust-only styled container that looks like a rich text editor: a bordered frame with an optional toolbar of three buttons (B / I / U) and a content area showing the current text. It belongs to the markdown-editor composite as a sibling of the Rust editor, and it is the thinnest component in that group.

The component's own header says it plainly: it is a **basic implementation** that provides a styled container with toolbar UI, and a host that wants real rich text editing — `contenteditable`, `execCommand`, an editing model — should integrate ProseMirror, Tiptap or Quill instead. The buttons carry no handlers.

### When to use it

- Reach for it only if a Rust page already mounts it and the visual shell is all that page needs; nothing here edits.
- The working editors are [MarkdownEditor](./markdown-editor.md) (Vue, two panes) and its Rust-crate-native namesake [MarkdownEditor (Rust)](./markdown-editor-rust.md).
- There is no Vue side: `packages/vue/src/index.ts` exports no `RichTextEditor`, and no `HkRichTextEditor` exists.

## Import

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` sits in `hikari_components::production` and is re-exported at the crate root. Every field has a default — `content` and `placeholder` are empty strings, `toolbar` is on, and `height`, `class` and `style` are empty — so `RichTextEditorProps::default()` always renders a valid component.

## The frame and the toolbar

The root is the `.hk-rich-text-editor` container: bordered, rounded, with a `:focus-within` highlight. It is a plain block, not a flex column, so the content's natural height sets the box unless `height` is given.

`toolbar` (default on) renders a row of three buttons labelled `B`, `I` and `U`. They are inert: no `onclick`, no state, no effect on the content. They exist so the shell reads as an editor, and the component's header is explicit that this is a styled container rather than a working editor.

`[D]` That is the whole toolbar. The Vue editor's actions are real (pure transforms of the selection) and the Rust-crate-native editor's actions are real (whole-value wraps); these three are decoration.

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## Content, height and the style escape hatch

`content` is copied into an internal signal on mount and printed as the editor body's text. There is no change channel, no input element and no editing surface: the body is a `div` whose text is the content, and a host that re-renders with different `content` does not move it, because the signal was seeded once.

`height` is prepended to the root's inline style as `height: …;` and `style` is appended verbatim after it, so the two compose: a host that wants a fixed box plus its own padding passes both. `placeholder` is declared on the props but **no code path reads it** — the CSS rule that would show an empty-state placeholder through `attr(data-placeholder)` needs an attribute the component never writes, so setting it changes nothing.

Because `style` is a raw string written into the root's style attribute, this component is the one place in the family where a host's CSS text goes straight into the markup; treat it as the host's own responsibility.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## Class, styling and what is missing

`class` is appended after the container class, so a host can target the frame without forking it. The compiled sheet styles the container, the toolbar, the three buttons (including a hover state that tints to the primary colour) and the body's paragraph margins.

Everything an editor needs beyond the shell is absent: no cursor, no selection, no undo, no paste handling, no formatting state, no image handling, no read-only mode, and no event. The CSS rules for paragraphs (`.hk-rich-text-editor-editor p`) and the empty-state placeholder describe a DOM this component never produces — it writes text, never paragraph elements, and never the `data-placeholder` attribute — so those rules stay dark for any consumer.

`[D]` For a Rust page that genuinely needs editing, the Rust-crate-native [MarkdownEditor (Rust)](./markdown-editor-rust.md) is the component that has a textarea and a change channel; this one has neither.

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `RichTextEditor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accessibility

- The container is a plain `div` with **no role, no name and no tabindex**: it is not announced as an editor, a text box or a region, and a keyboard user cannot focus it. Whatever text it shows is read as loose text in document order.
- The three toolbar buttons are real `<button>` elements but carry only a visible `B` / `I` / `U` as their name — no `aria-label`, no `title`, and no `aria-pressed` — so a screen-reader user hears "B", "I", "U" with no indication that they would mean bold, italic and underline if they did anything.
- They are also reachable in the Tab order even though activating them does nothing, which is the worst combination: focus stops that promise an action and deliver none.
- There is no live region, no edit field and no change announcement, because there is no editing: the content is static text once mounted.
- A host that needs an accessible editing surface should not use this component; the Rust-crate-native editor at least has a real `<textarea>`, and the Vue editor names its textarea and its preview region.

## Related components

- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — the Rust editor with a real textarea and a change channel, when a Rust page actually needs input.
