---
title: Typography
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography

`Typography` is the Rust-only text atom: one class pair (`hk-typography` plus a `hi-typography-{variant}` step) wrapped around its children, with eleven variants covering headings, body copy, a caption, inline code, muted text and an overline. It is the one place the crate names a type scale, so a host that renders prose in Rust reaches for it instead of hand-writing a class list.

This page documents a **legacy migration surface**. `Typography` is one of the components that settled in the Rust crate before the component pages existed, and the design system has no Vue twin for it — `packages/vue/src` ships no `HkTypography`, so nothing in the Vue barrel exports one and the shared stylesheet mirror that the other pages describe has no counterpart here. The component is documented so that a Rust host can keep using it and so that the eventual replacement has an explicit contract to migrate from; treat its shape as frozen, not as the house pattern for new prose.

- The closest replacement is ordinary typesetting in the host's own prose: set the document's base type once and let real markup carry the structure, rather than spraying a text shell over every line.
- Only the class list and the element tag differ between variants; the type scale itself comes from the `--hi-*` variable family (a `1rem` base, `0.75rem`–`1.25rem` steps plus `1.5rem` for the display sizes, and `1.5rem`–`1.875rem` for the two largest headings), and nothing here binds the block to a theme provider: on a host that only wires the `--color-*` family the text keeps its size but takes no ink from the surrounding theme.
- A key cap is not a text variant: that is [HkKbd](./kbd.md). A quoted passage of prose is [HkQuote](./quote.md).

## Import

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` is a plain function, `Typography(TypographyProps { … })`; inside `rsx!` the element form is `Typography { … }` and `variant`, `class` and `style` may be omitted. The default slot is the `children` field, which has no default of its own — a block with no children renders an empty element.

## The type scale

Each variant is one class, and the classes differ only in size, weight and line height. `Body` is the base step; `H1`…`H6` descend through the scale with the first three getting a bottom margin; `Muted` and `Caption` are the quiet steps; `Overline` adds letter-spacing and uppercases its text; `Code` switches to the mono family and paints a quiet inline chip.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## Tags and prose shape

The tag follows the variant, not the caller: `Code` renders a `<code>` element and the six heading variants render a `<div>`; everything else renders a `<span>`. That means no variant produces a heading element — `H1` is a heading's *size*, not its role. When a block needs to be a real heading for the page outline, put the `Typography` block inside the heading element the host writes, so the outline and the type scale stay separate decisions.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## Variants and the escape hatch

Every variant pairs with `class` and `style`: `class` is appended after the component's own two classes, and `style` is written onto the same element, so a host can adjust one block without forking the sheet. The pair is the intended way to reach a size the scale does not offer.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `Typography`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- The block adds no role and no name of its own: what a screen reader announces is whatever the tag and the text say, and the scale is visual only.
- `H1`…`H6` render a `<div>`, so they add no focusable target and no outline entry. Heading semantics come from the element the host writes around the block; a page that used these variants *instead* of real headings would read as one undifferentiated run of text.
- `Code` is a `<code>` element, so assistive technology already announces it as code; pass the literal text as the child and let the sheet draw the chip — the component adds no `aria-label`.
- `caption`, `muted` and `overline` differ from `Body` by colour and size only. When the distinction carries meaning (a warning line, a required scale step), say it in the text as well; the sheet's ink is not a semantic cue.
- `style` and `class` are the only knobs: a host that overrides the size beyond the scale should also check the contrast of the result, because the ink still comes from the theme's text slot.

## Related components

- [HkQuote](./quote.md) — the quoted-prose block with an accent bar, for a passage that has something to say.
- [HkKbd](./kbd.md) — the key-cap atom, for a shortcut named in prose.
- [Comment](./comment.md) — the comment block, whose body is prose this atom sets.
