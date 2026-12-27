---
title: MarkdownRenderer
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer

`HkMarkdownRenderer` turns a markdown string into painted prose: headings, paragraphs, lists, blockquotes, tables, fenced code and links, sanitised before they reach the DOM. It is the read-only half of the markdown family and the preview pane of [MarkdownEditor](./markdown-editor.md); it belongs to that composite.

It is also the streaming renderer: a reply that arrives one chunk at a time coalesces its parses, so a body growing token by token does not pay a full parse per chunk. A chat transcript, an agent trace and a report being assembled all use the same component.

### When to use it

- Reach for it whenever a host has markdown text and wants the rendered result — a message body, a document viewer, a comment thread.
- The editing half is [MarkdownEditor](./markdown-editor.md); this page is the rendering alone.
- A ` ```mermaid ` fence becomes a live diagram through [MermaidDiagram](./mermaid-diagram.md) when the host registered an engine; without one it renders as an ordinary code block.

## Import

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` is required and is the only input that drives the output. `[D]` The two sides do **not** share a parser. Vue lazy-loads `marked` (GFM on, `breaks: true`), overrides its code and table renderers, and sanitises the result with DOMPurify plus a post-sanitise sweep for dangerous `href` / `src` values. The Rust crate may not add dependencies, so the mirror ships its own deterministic GFM **subset** tokenizer and renderer — see the second section for exactly which constructs it covers.

## What the Vue renderer handles

Vue renders full GFM: headings, paragraphs, nested lists, tables, blockquotes, fenced code and inline emphasis, with `breaks: true`, so a single newline becomes a `<br>`. Fenced code gets the host's syntax highlighting if the consumer installs `highlight.js` as a global — the same convention the mermaid engine uses — and an escaped `<pre>` block otherwise.

Two overrides sit on top of `marked`. Links whose target is a dangerous scheme render as an inert `<span>` with no `href` at all, so there is nothing to intercept and nothing to open; and after sanitising, a second sweep walks every anchor `href` and image `src` in the final HTML, because raw HTML written straight into the markdown never passes through the link-token override. Everything rendered in a body activates through one link coordinator, and the webview itself never navigates.

`linkContext` is an opaque per-surface tag carried on every link activation — the host's coordinator scopes its resolution with it. hikari never interprets it.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` is an opaque per-surface tag carried on every link activation — the host's coordinator scopes its resolution with it. hikari never interprets it.

### Images and media links

An image in the prose, or a link whose target reads as a media file by extension (png/jpg/gif/webp/avif/svg/bmp, mp4/webm/mov/m4v/mkv, mp3/wav/ogg/m4a/aac/flac, pdf/docx/doc/pptx/ppt/xlsx/xls), fires `mediaActivate` with `{ kind, src }` when the host listens — the report media entry opens it in a viewer, an attachment window, or whatever the host decides. Without a listener nothing changes: a bare image has no default, an image inside a link and a media link fall back to the ordinary link path, and a plain link always goes through the coordinator. The kind is judged by extension only; the renderer never fetches the target.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## The Rust subset, and what it leaves out

The mirror's supported blocks are ATX headings `#`…`######`, fenced code with an info string (` ``` ` or `~~~`), GFM tables with a header and delimiter row, `-` / `*` / `+` and `1.` lists, `>` blockquotes, the three rule forms and paragraphs. Supported inline is `**strong**`, `*em*`, `~~strike~~`, `` `code` ``, `[text](href)`, `![alt](src)` and a bare newline as `<br>`.

What it deliberately does not do: underscore emphasis (never guessed, so `snake_case` stays literal), nested blocks inside list items (an indented marker starts a sibling), setext headings, reference links, footnotes, task lists, HTML passthrough (escaped, never parsed) and highlight.js colouring (no grammar engine — the `hljs` class is still emitted so host CSS can colour it). Table alignment markers are parsed but not emitted.

Safety differs in mechanism, not in intent: the mirror runs no sanitiser because it never emits caller-controlled markup — every caller string passes `md_escape`, fence languages are whitelisted with Vue's own `[a-zA-Z0-9+#._-]{1,32}` rule, and every link and image target passes `markdown_sanitize_url`, which rejects active schemes (`javascript:`, `vbscript:`, `data:`, `file:`, `blob:`) after folding whitespace and case. A rejected target renders as literal text, never as an anchor.

If you write a Rust snapshot that depends on a construct outside that subset, the two previews will not match; the table above is the list to check against.

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## Streaming, loading and plain mode

A body that arrives in chunks is the streaming case, and it is where the Vue component is not a thin `innerHTML`. Every chunk used to run the whole pipeline — parse, sanitise, the URL sweep, an innerHTML replacement, a full mermaid re-mount — which is O(n·L) work for O(L) of visible text. Chunks landing inside a 50 ms window now collapse into one parse against the latest props: the leading edge renders at once when the renderer is idle, a change inside the window defers to its end, and the trailing edge guarantees the final chunk always renders. A newer parse always wins over an older one finishing late.

Mermaid diagrams survive a re-parse by being **reused**, not rebuilt: a fence whose text did not change hands its live mounted diagram into the new body, so a body growing a later paragraph does not re-lay-out every diagram above it.

`loading` drops a spinner veil over the body. `plain` skips markdown entirely and escapes the whole source into one `<pre>` — the right mode for a log or a raw payload.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**Props** — `MarkdownRenderer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- The output is ordinary prose in block elements — headings stay headings, lists stay lists, tables stay tables — so a screen-reader user navigates the rendered body by heading and by table, not by position.
- The link coordinator intercepts every anchor activation, including modified clicks; the anchors keep their `href`, so assistive technology still announces them as links and offers "open in new tab", and the coordinator decides where it actually goes.
- A dangerous target is not an anchor at all: it is a span carrying the link's text and a `title` saying the link was removed, so the text is not lost and the unsafe action is not offered.
- Code blocks and table scrollers take the house overlay scrollbars, which do not steal the Tab order; a wide table scrolls inside its own frame instead of pushing the page sideways.
- `loading` renders a spinner veil over the body while the content stays in the DOM, so the text does not blink out between chunks; `[D]` the Rust mirror renders the same veil but its content is a single deterministic pass, so there is nothing to stream.
- A mermaid fence without a registered engine — and every fence under the Rust mirror — is a plain `<pre><code>`, announced as code, which is the honest fallback rather than an empty frame.

## Related components

- [MarkdownEditor](./markdown-editor.md) — the two-pane editor whose preview pane mounts this renderer.
