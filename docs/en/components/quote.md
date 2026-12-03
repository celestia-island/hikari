---
title: Quote
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote

`HkQuote` is the Markdown-blockquote-style info block: a vertical accent bar on the inline-start edge in the tone's colour, the message set as quoted prose beside it and an optional action row under the prose. It is the house grammar for a surface that has something to say rather than something to show, and it deliberately has no card chrome — no icon, no background, no radius, no shadow. The bar *is* the visual.

- For a passage of running prose that is not a message, set it directly; the quote is a statement with a tone, not a typography variant.
- A key cap in prose is [HkKbd](./kbd.md), and an inline direction mark is an [Arrow](./arrow.md)-style glyph — neither is a quote.
- The quote is not an empty-state card: it carries no illustration and no fill. When the message needs to fill a body, pass `fit="fill"` and let the block centre itself in the host rather than growing chrome.

## Import

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` holds no state of its own: `title` is the lead line, `description` is the follow-up prose, the default slot adds further body content and the `action` slot is the quiet button row. It is a `role="note"` region by default, and props you do not declare — `role`, `class`, `aria-*` — fall through onto the root element.

## Title and description

`title` is the quoted statement itself — bold, primary ink, one line per paragraph. `description` is the muted, smaller follow-up that says what it means or where to go next. Each renders only when it is non-empty, so a one-line quote is a `title` with no description and neither text leaves an empty row behind.

The default slot sits under both, in the same body column, for a link, a short list or a scaled-up figure that the two props cannot express.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## Tones

`tone` selects the bar's colour and nothing else: `primary` (the default), `neutral`, `danger`, `warning` and `success` each map to one house colour token, while the text keeps the standard primary and secondary slots in every tone. A tone is therefore a claim about the message's weight, not a redesign.

For an error message, the component's own default role of `note` is a passive region, not an announcement; `role` is not a declared prop, so a call site that needs the message read out as it appears passes `role="alert"` as an attribute and Vue's fall-through wins over the rendered default. In TSX that attribute has no type: `vue-tsc` rejects `<HkQuote role="alert" …>` with TS2322, so a Vue host that needs the announcement renders the component through `h(HkQuote, { …, role: "alert" })` or a wrapper template instead.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## Fit and actions

`fit` decides what the outer box does, never what the block looks like: `fill` (the default) makes the box take the host's full width and height and centres the quote block inside it, which is the "empty panel body" case; `page` keeps the block on its own line, capped at a comfortable measure on wide screens and centred horizontally, for a standalone note in a column of content.

The `action` slot renders a wrapping row of quiet buttons under the prose — "Edit panel" and "Retry" — and is a sibling of the body, so it keeps the mark's own spacing rather than the tighter gap inside the body.

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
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
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## Accessibility

- The root is a `role="note"` region, so the quote is reachable as an aside rather than as body text; `note` is not a live region, so a message that must interrupt needs `role="alert"` passed at the call site (see Tones — the attribute has no TSX type).
- The accent bar is decoration and every tone keeps the standard text inks, so the colour is never the only thing carrying the message — say the weight in the `title`.
- The bar reads in the writing direction (`border-inline-start`), so the quote follows the surrounding `dir` instead of pinning itself to the left.
- `fit` changes layout only: no focusable element is added, and a quote with no `action` slot has no stop in the Tab order.
- The action row is the caller's own markup, so the names, roles and focus ring of its buttons are the buttons' business; `HkQuote` only spaces them.

## Related components

- [HkKbd](./kbd.md) — the key-cap atom, for a shortcut named inside a quoted message.
- [Typography](./typography.md) — the Rust text atom that sets the prose a quote would otherwise carry.
- [Comment](./comment.md) — the comment block, for a threaded message with an author and a timestamp.
