---
title: CodeEditor
icon: code
component:
  layer: layer3
  group: docs-code
  order: 540
  vue: HkCodeEditor
---

# CodeEditor

`HkCodeEditor` is the family's editable code surface: a line-number gutter on the left and a plain textarea beside it, framed like [CodeHighlight](./code-highlight.md) but *editable*. It exists for the raw-text lanes where a host today parks a bare `<textarea>` — a JSON-options modal, a config snippet field — and needs line numbers, controlled `v-model`, and one-button pretty-printing instead.

It is a Vue-only component (no Rust twin yet): the lanes it serves have no SSR renderer. The inline-end edge carries a **content minimap** (see [Minimap](#minimap)), drawn straight from the per-line geometry table (`HkCodeEditorLineGeometry`: one `{line, top, height}` row per logical line). That table is still the component's only exposed member (`ref.lineGeometry`), so a host can render its own overview from the same rows.

- A read-only card for the same text is [CodeHighlight](./code-highlight.md); this component is the editing half.
- An interactive JSON *tree* is [JsonTree](./json-tree.md) — structured editing of a parsed payload, not text editing of its source.

## Import

```tsx
import { HkCodeEditor, formatJsonSource, codeEditorIndent, codeEditorOutdent, type HkCodeEditorLineGeometry } from "@celestia-island/hikari";
```

The pure helpers are exported for hosts that want the same semantics outside the component: `formatJsonSource` is the `json` formatter (`JSON.parse` → `JSON.stringify(value, null, 2)`, `null` on unparseable input), and `codeEditorIndent` / `codeEditorOutdent` are the Tab / Shift+Tab string transforms. Formatting and indenting are **pure string transforms** — the component holds no document model and mutates nothing the host does not see through `update:modelValue`.

## The gutter
## The frame

The frame is the component's only chrome: a `rows`-line floor (a CSS-var-driven `min-height`, `--hk-code-editor-rows`) that the content scrolls **inside** — the textarea's intrinsic height never grows the frame, so a taller document just scrolls within it. `framed=false` hands the frame away entirely: an embedded pane drops the border/radius/shadow so the outer card owns the only frame (the [CodeHighlight](./code-highlight.md) semantics). `placeholder` writes straight onto the textarea and shows while it is empty.


The gutter numbers the lines `1..N` under the same rule [CodeHighlight](./code-highlight.md) documents: a trailing newline **ends** the last line rather than opening an empty one, so an editor and a highlight card agree line for line on the same text. The column's width is sized in `ch` to the widest number; it is chrome (`aria-hidden`), not content, and a selection spanning the code never picks the numbers up.

The gutter tracks the textarea's scroll: with `wrap` off, one logical line **is** one visual row, so the whole column translates by `-scrollTop` — exact by construction. With `wrap` on, a logical line may span several visual rows, so the editor measures a hidden mirror (a `visibility: hidden` div with the textarea's exact text metrics, one div per logical line) through `nextTick` + `ResizeObserver` and positions every number at its line's measured offset.

That mirror is the wrap mode's ceiling: it is an **O(lines) DOM**. Documents in the tens of thousands of lines should keep `wrap` off — the flow-mode gutter costs N number cells and no mirror.

## Minimap

The editor carries a **content minimap** on its inline-end edge: a scaled-down overview of the source, drawn on a `<canvas>` from the same per-line geometry table the gutter consumes (`HkCodeEditorLineGeometry` — no re-measuring). It is on by default and renders **only when the content overflows the frame vertically** — content that fits needs no map (the same rule VS Code uses). `lineNumbers=false` empties the geometry table and hides the column with it; `:minimap="false"` opts out explicitly.

The map draws one proportional bar per geometry row — 2 px tall in the sparse regime, floored at 1 px once the table outgrows the canvas rows, where rows are **sampled** (a pixel slot already painted is skipped). Bars are tinted per character class — whitespace skipped, word chars one tone, punctuation another, strings/numbers a third — with colors derived from the family's CSS custom properties, so the scheme follows the host theme and ships no fixed palette. Past 4,000 lines the per-character walk is dropped and each row paints as one block: that is the redraw ceiling, and the map stays proportional.

Interaction follows the overview-ruler primitive's jump-then-drag shape (`composables/useOverviewRuler.ts`), with one editor-specific difference: pointer down **jumps** so the clicked point becomes the viewport's **center** (the primitive itself is travel-proportional), then dragging steers (pointer capture during the drag; a click without drag is just the jump). The column is decorative — `aria-hidden`, no tabindex, the textarea remains the accessible surface — and a `disabled` editor still shows it, inert.

Redraw cost is split across two stacked canvases: the **map layer** repaints only on the geometry cadence (the same `nextTick` queue that re-measures the table — never per keystroke), the **cursor layer** only on scroll and resize. With the minimap on, the format dock shifts left by the column's width so the two never overlap.

## Formatting

Formatting is gated on `language`. Today only `"json"` ships a built-in formatter; an unknown or empty language hides the whole affordance — no dock button, and the keybinding stays inert (a format action the host cannot serve must not be offered).

Two triggers run the **same** path:

- the dock's icon button in the frame's bottom-right corner (`Sparkles`, `title`/`aria-label` localized);
- `Alt+Shift+F` on the textarea.

On success the text is replaced by the pretty-printed form, the scroll is restored **proportionally** (the old `scrollTop` scaled by the new content height — pretty-printed JSON is taller), and the caret parks at the end. On failure the text is untouched, `formatError` fires with a localized message, and a transient invalid chip (`role="status"`, `aria-live="polite"`) appears in the dock and auto-hides after ~2.5 s.

`Tab` inserts two spaces at the selection; `Shift+Tab` removes up to two leading spaces from each selected line. Both are pure transforms, both `preventDefault` (the browser's focus-cycling Tab never fires), and IME composition (`isComposing`) is never hijacked.

```hikari tsx
import { HkCodeEditor } from "@celestia-island/hikari";
import { ref } from "vue";

const source = ref('{"beta": true, "alpha": [1, 2, 3]}');
const invalid = ref("");

export default () => (
  <div>
    <HkCodeEditor
      modelValue={source.value}
      language="json"
      rows={8}
      ariaLabel="Options JSON"
      onUpdate:modelValue={(value: string) => { source.value = value; }}
      onFormatError={(detail: { message: string }) => { invalid.value = detail.message; }}
    />
    {invalid.value ? <p role="status">{invalid.value}</p> : null}
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `language` | `String` | `""` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `wrap` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `rows` | `Number` | `12` | — |
| `framed` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `ariaLabel` | `String` | `""` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `formatError` | `{ message: string }` |

<!-- api:end -->

## Accessibility

- The gutter is `aria-hidden` chrome; the textarea is the only editable stop.
- The minimap column is decorative too (`aria-hidden`, no tabindex): the textarea stays the only accessible surface, and map steering is pointer-only.
- The textarea's accessible name comes from `ariaLabel` — hosts that render a visible label pass it here.
- The invalid chip is a live region (`role="status"`, `aria-live="polite"`): a failed format is announced without moving focus.
- There is no focus trap: the tab order is the textarea, then the dock's button.

## Related components

- [CodeHighlight](./code-highlight.md) — the read-only code card this editor frames itself like; one trailing-newline counting rule.
- [JsonTree](./json-tree.md) — the structured viewer/editor for a parsed payload.
- [MarkdownEditor](./markdown-editor.md) — the writing surface; its toolbar actions follow the same pure-transform discipline.
- [Terminal](./terminal.md) — the interactive session; this component edits static text.
