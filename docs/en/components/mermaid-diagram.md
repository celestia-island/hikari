---
title: MermaidDiagram
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram

`HkMermaidDiagram` renders a mermaid source string as a real diagram: the parse produces a laid-out node-and-edge model, and the model is painted on the library's board surface — a world camera with pan and zoom, optional minimap and zoom controls. It belongs to the markdown-editor composite because [MarkdownRenderer](./markdown-renderer.md) mounts it for ` ```mermaid ` fences.

The component never bundles the parser. A host that wants diagrams installs an engine on `globalThis.hkMermaidParser` — exactly the convention that gives syntax highlighting through `globalThis.hljs` — and a first-party engine is available behind the `@celestia-island/hikari/mermaid` subpath. With no engine, a parse failure or an unsupported diagram type, the source falls back to a plain code block: never a broken surface.

This page is **Vue only**: `packages/components/src` declares no `#[component] pub fn MermaidDiagram`, so there is no Rust snapshot for it. Every example below is a TSX fence.

### When to use it

- Reach for it directly when a host has mermaid source it renders on its own — a design doc, an architecture view — rather than inside a markdown body.
- Inside markdown, you get it for free through the renderer; you only need to be aware of what the host must register.
- The camera, zoom ladder and minimap are the board's contract, so the interaction vocabulary is the same as [Board](./board.md); this page covers the diagram-specific parts only.

## Import

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` is the raw mermaid text and is the only required input; the component parses it on every change. The engine registry is not reactive — register at boot, before the first body renders, the way a host wires `hljs` — so a diagram mounted before the engine exists stays in its loading state until the engine module settles and then parses on its own.

## Source, engines and the fallback ladder

Parsing runs through `getMermaidEngine()`, which reads the global. The result is either a parsed document (nodes, edges, classes, notes, subgraphs), a `null` from a failed parse, or `null` because the engine was not there yet — and those last two are treated differently on purpose. While the engine module is still loading, the component shows a spinner rather than the raw source; showing raw text would be a dishonest preview of a diagram that is about to appear. Only a **settled** failure falls back to the code block.

When the fallback does fire, it renders as a framed (or flush) note containing the source verbatim, so the content is never lost — the reader sees the source instead of an empty box.

The engine loads asynchronously, so a reactive epoch re-runs the parse once it settles; without that, the first parse would cache the failure forever.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## The board it paints on

The laid-out model becomes board nodes and edges: shapes carry their own outline painters — rounded boxes, diamonds, pills, subroutines, cylinders, hexagons, parallelograms, trapezoids, flags and double circles — and edges carry their style, anchors, dashes, arrowheads and labels, including class multiplicities. Edge ink is set to 62% of the primary colour rather than the board's subdued default, because a diagram's edges *are* its content and have to sit in the same legibility band as the node borders.

`height: "auto"` (the default) uses the layout's suggested height, capped by `maxHeight` (default `40vh`; `"none"` opts out). An explicit number or CSS length replaces both. The defaults are deliberately readable: a tall graph pans at a 50% floor rather than auto-fitting into an unreadable miniature, and `fitCap: 1` stops a small diagram from being enlarged past its natural size.

`framed` (default true) gives a standalone diagram its own border; an embedded card passes `false` so the outer card owns the only frame. `grid` is off by default — a diagram is not a map.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## Chrome, interaction and the two hosts it has

`interactive` gates canvas gestures — dragging and wheel-zooming — while node taps keep working either way. `minimap` turns on the board's full overview (node map, live viewport rectangle, pan gesture and the zoom controls); `minimapCollapsible` lets that map fold to its standard icon button, and `minimapFitReserve` keeps the default camera from parking nodes underneath the overview.

The zoom governance is a percent ladder rather than an abstract scale: `minZoomPercent` (50), `maxZoomPercent` (200) and `zoomStepPercent` (5) are the rungs, and `fitCap` (1) is the ceiling for the automatic fit.

There are two ways in, and they differ. **Standalone**, the host mounts this component and owns every prop. **Inside markdown**, [MarkdownRenderer](./markdown-renderer.md) mounts it for each ` ```mermaid ` fence with `minimap: false` and `interactive: true` — a report context is a narrow reading pane where the overview is noise — and it *reuses* a mounted diagram when a re-parse meets a byte-identical fence, so streaming a body does not re-lay-out every diagram above the growing paragraph.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## Accessibility

- A rendered diagram is `role="img"` with an accessible name built from the diagram kind and its first non-comment source line (`mermaid graph diagram: graph TD`), so a screen-reader user gets an identity for the picture and the code block is not announced as a pile of labels.
- The loading state is `role="status"` named "Loading mermaid diagram" and contains a spinner, so the wait is announced rather than appearing as an empty box.
- The fallback is `role="note"` holding the source in a `<pre><code>`, which is announced as code and stays fully readable — a parse failure degrades to text rather than to nothing.
- The canvas is a pointer instrument: panning and zooming are drag and wheel gestures with no keyboard equivalent, and the zoom controls the minimap offers are real buttons with names ("Zoom in", "Zoom out", "Reset view"). A reader who cannot use a pointer can still reach the node labels as text through the board's DOM label layer.
- In a markdown body the diagram is mounted as its own sub-application inside the rendered HTML, so its labels participate in the page's accessibility tree like any other content; the renderer's own links and the diagram's nodes are separate activation paths.

## Related components

- [MarkdownRenderer](./markdown-renderer.md) — the renderer that mounts this component for mermaid fences, and the page that documents the engine registration a host performs once.
