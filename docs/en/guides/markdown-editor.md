# The Markdown Editor: the View Contract

`HkMarkdownEditor` is the family's standard two-pane rich-text editor: the
source textarea on one side, the live rendering of that source through
`HkMarkdownRenderer` on the other. This page documents the one decision
hosts must get right — which panes show — and the geometry contract that
keeps a long rendering from breaking the host's page.

## The view: one prop, three states

The editor's right-hand control is the family's segmented control
(`HkPillToggleGroup`, single-choice host) over one v-model:

```ts
const view = ref<HkMarkdownEditorView>("both"); // "text" | "both" | "preview"
```

```vue
<HkMarkdownEditor v-model="body" v-model:view="view" />
```

| View | Panes | Use |
| --- | --- | --- |
| `text` | source only | concentrated writing; the strip stays live |
| `both` (default) | source + rendering | the working view — write and watch |
| `preview` | rendering only | reading what will be sent; the strip goes inert |

- `text` and `preview` are not modes of the *content* — they are views of
  the same document. Switching never mutates the model value.
- Re-clicking the active view emits nothing (radio semantics).
- A binding the validator does not know (e.g. the retired
  `view="split"`) trips a dev warning and renders no active pill — a
  stale host fails loudly in development instead of silently.

## There is no content dialect

Older versions had a `markdown | plain` mode pair (`v-model:mode`,
`HkMarkdownEditorMode`) that decided whether the *sent* artifact was
rendered. It is gone, deliberately: the source is the document and the
preview is its rendering — a host that wants plain text simply does not
render it. The editor never decides how output is sent; the host does.
A mail composer, for example, always sends rendered
(`multipart/alternative`: the raw text as the plain part, the rendering
as the HTML part) and needs no switch for it.

Migration:

| Retired | Replacement |
| --- | --- |
| `v-model:mode="mode"` | remove — no replacement |
| `mode="plain"` / `HkMarkdownEditorMode` | remove — views are about panes, not content |
| `view="split"` | `view="both"` (or omit — `both` is the default) |
| `view="edit"` | `view="text"` |
| `hikari::mdEditor.markdown` / `.plain` keys | `hikari::mdEditor.viewText` / `.viewBoth` / `.viewPreview` / `.viewLabel` |

## Geometry: bound hosts scroll, unbounded hosts grow

The root is `overflow: hidden` and every pane wrapper is a `min-height: 0`
flex item. That makes the contract one-sided and strict:

- **Host bounds the editor** (a `flex: 1` + `min-height: 0` chain from a
  definite-height ancestor, or an explicit height): both panes scroll
  INSIDE themselves under the house overlay scrollbar. A long rendering
  can never grow the editor past its host.
- **Host leaves it content-sized**: the editor grows with the rendering
  above a `12rem` floor, and the page scrolls. Bound it when the page
  must not.

The classic failure lives in the HOST, not the editor: a flex item's
automatic minimum is its content height, and the one content that grows
without bound is the rendered preview. If any column-flex link between
the bounded ancestor and the editor misses `min-height: 0`, the
rendering's height propagates up, the editor outgrows its stage, and an
`overflow: hidden` ancestor scrolls silently to the caret — no scrollbar,
no way back. Close every link.

## What survives a view switch

The source pane is hidden — not unmounted — in `preview` view (the
`hidden` attribute; the sheet restates `display: none` because the
pane's own `display: flex` outranks the UA rule). The textarea keeps its
undo history, caret and scroll position across any round trip, and its
overlay rail attaches exactly once for the editor's lifetime. The
rendering is stateless, so the preview pane and its rail mount only
while they show. With the source hidden, the formatting strip reads
inert (every item disabled) — there is no source to act on.

## Host quick-checklist

1. Bind `v-model` (the text) and, when the host remembers the pane
   choice, `v-model:view`.
2. Bound host? Close the flex chain — every column-flex link between
   the definite height and the editor carries `min-height: 0`.
3. Sending the content somewhere? The host renders it (or not) — the
   editor's view is chrome, never the output format.
4. Reading state in tests: `data-view` on the root and the body mirrors
   the prop; the view control is `.hk-md-editor-views`, the strip is
   `.hk-md-editor-actions`.
