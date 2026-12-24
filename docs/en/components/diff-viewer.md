---
title: DiffViewer
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer

`HkDiffViewer` renders a unified diff as **grouped, collapsible hunks**. It parses the diff into hunks, draws every hunk as a foldable card, and collapses the unchanged regions between hunks into expander rows — so a change is always seen in a neighbourhood rather than as a flat `<pre>` of tinted lines.

Unchanged content is not part of a diff, so expansion is asynchronous on the Vue side: pass `loadContext(start, count)` (1-based, new-side numbering) and the component fetches the hidden lines on demand over whatever transport the host rides. Without it, the expander rows render as static dividers. Failures render inline and the next click retries.

- A code sample is [MarkdownRenderer](./markdown-renderer.md); a diff is a change, and this component is the only one that parses one.
- A side-by-side view is not a Vue feature: the mirror ships `diff_split_rows` as a Rust-side extension that pairs each deletion run with the addition run replacing it.
- Both forms share the same parser semantics (`parse_unified_diff` / `compute_gaps` are straight ports of `diffParse.ts`), so a diff that parses in one parses in the other.

## Import

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` is the barrel's default export for the module. `DiffViewer` is a plain function at the crate root, `DiffViewer(DiffViewerProps { … })`; `DiffViewerProps` is in the prelude while the row/line shapes (`DiffLineKind`, `DiffContextLine`) are crate-root names.

## Hunks, gaps and the raw fallback

The diff text goes through `parseUnifiedDiff`: file headers are skipped, hunk headers (`@@ -a,b +c,d @@` with an optional section) are parsed, and every body line is classified as context, addition (`+`) or deletion (`-`). Old and new line numbers are tracked independently and are 1-based; a zero-count hunk anchor follows the usual unified-diff rule; CRLF is tolerated; a hunk that runs into an unknown line ends there rather than failing the whole document.

From the parsed hunks, `computeGaps` derives the **unchanged regions** between them, and `totalLines` (the current, new-side line count) lets the last gap exist at all — without it there is no trailing region. Each gap knows the hunk it precedes, whether it anchors at the start or the end of that neighbourhood, and how many lines it holds.

If the input yields **no hunks at all**, the component does not render nothing: it degrades to a `pre.hk-diff-viewer__raw` holding the diff verbatim, so an unparseable paste is still readable text rather than an empty box.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

Both cards render the same hunk head (`@@ -1,3 +1,4 @@` with `+2` / `−1` stats), the same five lines with their two gutters and their `+` / `−` / blank signs, and the same trailing `5 unchanged lines` divider — because `total_lines` / `totalLines` is `9` and the hunk covers four of them. The trailing divider is a **static** `div` here (no expand handler was passed), which is the honest default.

## Folding, expansion and the scroll map

`contextChunk` (default 40) is how many lines one expand click reveals. A gap's state machine on the Vue side is `idle` → `loading` → either more rows revealed (or `failed`, which renders inline and makes the next click retry). The hunk heads are buttons: pressing one folds or unfolds that hunk's body, and the head is the only chrome in a hunk — it carries no document extent.

`scroll-map` is emitted on the Vue side specifically so a diff can drive a scroll container honestly: the map's document units are **new-side file lines** (deleted rows carry none — they do not exist in the current file), its DOM units are measured pixels of the rows that render, and the total is **fold-invariant**, so expanding a region moves its extent from the divider's rung onto real rows without changing the document. Bind it to a scroll container's `mapSegments` and the scrollbar stays a map of the whole file whatever is folded.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

The rendered Rust card carries two hunks and two interactive gap dividers (`37 unchanged lines` between them, `39 unchanged lines` after the second, which `total_lines: 80` makes exist) — and the two cards show the two halves of the interaction. The Rust card passes `collapsed: Some(vec![1])`, so its **second hunk is folded**: only the head is painted, `aria-expanded="false"`, and the first hunk keeps its body with `aria-expanded="true"`. It also wires `on_toggle_hunk` and `on_expand_gap`, which is what makes its gap dividers real `button`s with `data-state="idle"` instead of static divs. The TSX card shows the async half: `loadContext` present means the same dividers are pressable and the component fetches on demand.

**[D] the fold state is a prop in Rust and a `Set` in Vue, and the fetch becomes a list.** Vue keeps `collapsedHunks` in a `ref<Set<number>>` and owns the fetch lifecycle (`loading` / `failed` states belong to the round-trip). The mirror has no signal state, so `collapsed: Option<Vec<usize>>` is the fold state (`None` = every hunk open), `on_toggle_hunk` reports the index to flip, and the async fetcher plus `contextChunk` are replaced by a **controlled `revealed` list**: the host fetches and hands the lines back as `DiffContextLine { new_no, text }`, and the mirror decides where they render by their new-side line number inside each gap. The gap divider therefore has two states only — `idle` (interactive, an `on_expand_gap` handler is present) and `static`; the `loading` and `failed` states have no meaning without a round-trip. A gap whose range the host has already covered with `revealed` lines loses its divider entirely and renders those lines as ordinary context rows instead.

**[D] no syntax highlighting in Rust.** `language` is a Vue-only prop; the mirror has no grammar engine and does not model it, so line text is a plain text node (escaped by tairitsu, never `innerHTML`). Vue highlights lazily through the shared `useHighlight` infrastructure and re-colours rows once the grammar lands, with a memo keyed by `(language, text)` that is dropped when the wasm module arrives.

**[D] no `scroll-map` in Rust.** The emit is a *measured pixel* map for a scroll container; without a layout engine there is nothing to measure. A Rust host that needs a proportional scrollbar builds it from `total_lines` and the hunk ranges.

**[D] no `annotations` in Rust.** The gutter badge is an interactive affordance for a consumer that owns a discussion model (which lines carry threads, how many, which need attention); the mirror renders a diff and has no such model to consult. A Rust host that needs it composes the badge outside the mirror.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**Props** — `DiffViewer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- A hunk head is a `<button>` with `aria-expanded` — `"true"` while the body is open, `"false"` while folded — and its content is the range text plus the `+n` / `−n` stats, so the announced name reads like `@@ -1,3 +1,4 @@ +2 −1`. Fold state is therefore stated, not just painted.
- The chevron follows the state (down when open, right when folded) and is decoration; nothing depends on seeing it.
- Line numbers are plain `<span>`s, one for the old side and one for the new side, with an empty span where a side has no number (a deletion has no new line). They are read as text in document order, so a screen reader hears `2`, *(empty)*, `−`, `println!("old");` for a deletion — the sign gutter is what carries the meaning.
- Gap dividers are `<button>`s when interactive and `<div>`s when static. The label is the only text (`5 unchanged lines`), so an actionable divider announces its count and nothing about what pressing it does; keep the surrounding context ("load more context") in the host if that distinction matters. The icon inside is decorative.
- The unparseable-input fallback is a `<pre>` with the raw diff — no roles, no interactive elements, fully readable as plain text.
- The hunk heads, the interactive gap dividers and every annotation badge are focusable; the rows themselves are not stops, so a long file is a reasonable number of stops rather than one per line. A screen reader hears a badge's label between its line number and the sign.

- The scroll map (Vue) is a data channel, not an accessibility feature: it improves the scrollbar's honesty for sighted users and adds nothing to the accessibility tree.

## Related components

